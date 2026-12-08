import os
import json
import asyncio
import re
import time
from typing import Any, Dict, List, Optional
import requests
from groq import Groq
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))


class LLMManager:
    def __init__(self):
        # FreeLLMAPI Setup (local unified gateway at http://localhost:3001/v1)
        self.freellmapi_url = os.environ.get("FREELLMAPI_URL", "http://localhost:3001/v1").rstrip("/")
        self.freellmapi_key = os.environ.get("FREELLMAPI_API_KEY")
        self.freellmapi_model = os.environ.get("FREELLMAPI_MODEL", "auto")

        # Groq Setup
        groq_key = os.environ.get("GROQ_API_KEY")
        self.groq_client = Groq(api_key=groq_key) if groq_key else None

        # Gemini Setup - lazy initialized to prevent startup DNS/gRPC hangs on macOS
        self.gemini_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        self._gemini_client = None

        # Prioritized list of models
        self.models = []
        if self.freellmapi_key:
            self.models.extend([
                {"provider": "freellmapi", "name": self.freellmapi_model, "display": f"FreeLLMAPI:{self.freellmapi_model}"},
                {"provider": "freellmapi", "name": "auto:smart", "display": "FreeLLMAPI:auto:smart"},
                {"provider": "freellmapi", "name": "gemini-3.8-flash", "display": "FreeLLMAPI:gemini-3.8-flash"},
                {"provider": "freellmapi", "name": "glm-5.3-flash", "display": "FreeLLMAPI:glm-5.3-flash"},
            ])
        if self.groq_client:
            self.models.extend([
                {"provider": "groq", "name": "llama-3.3-70b-versatile", "display": "Groq:llama-3.3-70b"},
            ])
        if self.gemini_key:
            self.models.append(
                {"provider": "gemini", "name": "gemini-2.5-flash", "display": "Gemini-Direct:gemini-2.5-flash"}
            )

        self.executor = ThreadPoolExecutor(max_workers=10)
        self.semaphores = {m["display"]: asyncio.Semaphore(3) for m in self.models}
        self._usage_stats = {m["display"]: {"tokens": 0, "calls": 0, "errors": 0} for m in self.models}
        self._cooldowns = {m["display"]: 0.0 for m in self.models}

    @property
    def gemini_client(self):
        if self._gemini_client is None and self.gemini_key:
            try:
                from google import genai
                self._gemini_client = genai.Client(api_key=self.gemini_key)
            except Exception as e:
                print(f"Warning: could not initialize genai.Client: {e}")
                self._gemini_client = None
        return self._gemini_client

    def call_freellmapi_sync(
        self,
        messages: List[Dict[str, Any]],
        model: Optional[str] = None,
        max_tokens: int = 2400,
        temperature: float = 0.2,
        json_mode: bool = False,
        tools: Optional[List[Dict[str, Any]]] = None,
        timeout: int = 18,
    ) -> Optional[Dict[str, Any]]:
        """Call the local FreeLLMAPI OpenAI-compatible endpoint and return the raw completion payload."""
        if not self.freellmapi_key:
            return None

        candidate_models = [model or self.freellmapi_model, "auto:fast"]
        # Deduplicate while preserving order
        seen = set()
        models_to_try = [m for m in candidate_models if m and not (m in seen or seen.add(m))]

        for m in models_to_try:
            display = f"FreeLLMAPI:{m}"
            if self._cooldowns.get(display, 0) > time.time():
                continue
            try:
                payload: Dict[str, Any] = {
                    "model": m,
                    "messages": messages,
                    "max_tokens": max_tokens,
                    "temperature": temperature,
                }
                if json_mode and not tools:
                    payload["response_format"] = {"type": "json_object"}
                if tools:
                    payload["tools"] = tools
                    payload["tool_choice"] = "auto"

                resp = requests.post(
                    f"{self.freellmapi_url}/chat/completions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {self.freellmapi_key}",
                    },
                    json=payload,
                    timeout=timeout,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    if data.get("choices"):
                        return data
                elif resp.status_code == 429:
                    self._cooldowns[display] = time.time() + 15
                else:
                    # If tools aren't supported on routed model, skip tool fallback on retry
                    if tools and resp.status_code == 400:
                        continue
            except Exception:
                self._cooldowns[display] = time.time() + 5
        return None

    def call_groq_sync(self, prompt: str, system_prompt: str = "", max_tokens: int = 1500, json_mode: bool = False) -> str:
        """Groq sync call."""
        if not self.groq_client:
            return ""
        try:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})
            kwargs: Dict[str, Any] = {
                "model": "llama-3.3-70b-versatile",
                "messages": messages,
                "max_tokens": max_tokens,
                "temperature": 0.15,
            }
            if json_mode:
                kwargs["response_format"] = {"type": "json_object"}
            resp = self.groq_client.chat.completions.create(**kwargs)
            return resp.choices[0].message.content or ""
        except Exception:
            return ""

    def generate_sync(
        self,
        prompt: str,
        system_prompt: str = "",
        max_tokens: int = 2400,
        temperature: float = 0.2,
        json_mode: bool = False,
        prefer_smart: bool = False,
    ) -> str:
        """Unified text generation: FreeLLMAPI -> Groq -> Gemini Direct."""
        messages: List[Dict[str, Any]] = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        preferred_model = "auto:smart" if prefer_smart else self.freellmapi_model
        data = self.call_freellmapi_sync(
            messages=messages,
            model=preferred_model,
            max_tokens=max_tokens,
            temperature=temperature,
            json_mode=json_mode,
        )
        if data:
            content = (data["choices"][0].get("message", {}).get("content") or "").strip()
            if content:
                return content

        groq_res = self.call_groq_sync(prompt, system_prompt=system_prompt, max_tokens=max_tokens, json_mode=json_mode)
        if groq_res:
            return groq_res.strip()

        if self.gemini_client:
            try:
                full_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
                resp = self.gemini_client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=full_prompt,
                )
                if resp and resp.text:
                    return resp.text.strip()
            except Exception:
                pass
        return ""

    async def generate_async(
        self,
        prompt: str,
        system_prompt: str = "",
        max_tokens: int = 2400,
        temperature: float = 0.2,
        json_mode: bool = False,
        prefer_smart: bool = False,
    ) -> str:
        return await asyncio.to_thread(
            self.generate_sync,
            prompt,
            system_prompt,
            max_tokens,
            temperature,
            json_mode,
            prefer_smart,
        )

    def chat_json(
        self,
        prompt: str,
        system_prompt: str = "",
        max_tokens: int = 2400,
        prefer_smart: bool = False,
    ) -> Any:
        text = self.generate_sync(
            prompt=prompt,
            system_prompt=system_prompt,
            max_tokens=max_tokens,
            temperature=0.15,
            json_mode=True,
            prefer_smart=prefer_smart,
        )
        return self.parse_json(text) if text else None

    def parse_json(self, text: str) -> Any:
        if not text:
            return None
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            return json.loads(cleaned)
        except Exception:
            m = re.search(r"\{.*\}", cleaned, re.DOTALL)
            if m:
                try:
                    return json.loads(m.group(0))
                except Exception:
                    pass
            m = re.search(r"\[.*\]", cleaned, re.DOTALL)
            if m:
                try:
                    return json.loads(m.group(0))
                except Exception:
                    pass
        return None


llm_manager = LLMManager()
