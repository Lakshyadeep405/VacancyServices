import os
import json
import asyncio
import random
import re
import time
from typing import Any, Dict, List, Optional
from groq import Groq
import google.generativeai as genai
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

class LLMManager:
    def __init__(self):
        # Groq Setup
        groq_key = os.environ.get("GROQ_API_KEY")
        self.groq_client = Groq(api_key=groq_key) if groq_key else None
        
        # Gemini Setup
        gemini_key = os.environ.get("GEMINI_API_KEY")
        if gemini_key:
            genai.configure(api_key=gemini_key)
            self.gemini_model = genai.GenerativeModel('gemini-2.5-flash')
        else:
            self.gemini_model = None
        
        # Prioritized list of models. We switch if one hits a limit.
        self.models = [
            {"provider": "groq", "name": "groq/compound"},
            {"provider": "groq", "name": "groq/compound-mini"},
            {"provider": "groq", "name": "openai/gpt-oss-120b"},
            {"provider": "groq", "name": "openai/gpt-oss-20b"},
            {"provider": "gemini", "name": "gemini-2.5-flash"}
        ]
        
        self.executor = ThreadPoolExecutor(max_workers=10)
        # Use a single semaphore for each model to avoid flooding
        self.semaphores = {m["name"]: asyncio.Semaphore(3) for m in self.models}
        self._usage_stats = {m["name"]: {"tokens": 0, "calls": 0, "errors": 0} for m in self.models}
        self._cooldowns = {m["name"]: 0 for m in self.models} # Timestamp when model becomes usable again

    def _parse_wait_time(self, error_msg: str) -> float:
        """Extract wait time from Groq/Gemini error messages."""
        # Groq: "Please try again in 9.3312s"
        match = re.search(r"try again in ([\d\.]+)s", error_msg)
        if match:
            return float(match.group(1))
        # Groq: "Please try again in 1m13.2672s"
        match = re.search(r"try again in (\d+)m([\d\.]+)s", error_msg)
        if match:
            return int(match.group(1)) * 60 + float(match.group(2))
        return 5.0 # Default fallback

    def _is_model_on_cooldown(self, model_name: str) -> bool:
        return time.time() < self._cooldowns.get(model_name, 0)

    async def call_llm(self, prompt: str, system_prompt: str = "You are a helpful assistant.", 
                       max_tokens: int = 1000, temperature: float = 0.1, 
                       json_mode: bool = False) -> Optional[str]:
        """Unified LLM caller with automatic provider/model fallback."""
        
        # Filter out models on cooldown
        available_models = [m for m in self.models if not self._is_model_on_cooldown(m["name"])]
        
        if not available_models:
            # If all are on cooldown, find the one with the shortest remaining wait
            shortest_cooldown_model = min(self.models, key=lambda m: self._cooldowns[m["name"]])
            wait_time = max(0.1, self._cooldowns[shortest_cooldown_model["name"]] - time.time())
            
            # If wait is too long, return None to trigger instant fallback
            if wait_time > 15:
                 print(f"  ⏳ All LLM models on cooldown (shortest wait: {wait_time:.1f}s). Skipping LLM call.")
                 return None
                 
            print(f"  ⏳ All models on cooldown. Waiting {wait_time:.1f}s for {shortest_cooldown_model['name']}...")
            await asyncio.sleep(wait_time)
            available_models = [shortest_cooldown_model]

        for model_cfg in available_models:
            model_name = model_cfg["name"]
            provider = model_cfg["provider"]
            
            async with self.semaphores[model_name]:
                for attempt in range(2): # 2 retries per model
                    try:
                        loop = asyncio.get_running_loop()
                        
                        if provider == "groq":
                            if not self.groq_client:
                                break # Skip Groq if key not provided
                            extra_args = {}
                            current_prompt = prompt
                            current_sys_prompt = system_prompt
                            if json_mode:
                                extra_args["response_format"] = {"type": "json_object"}
                                if "json" not in current_prompt.lower() and "json" not in current_sys_prompt.lower():
                                    current_prompt += " (Return output as JSON)"

                            response = await loop.run_in_executor(
                                self.executor,
                                lambda: self.groq_client.chat.completions.create(
                                    model=model_name,
                                    messages=[
                                        {"role": "system", "content": current_sys_prompt},
                                        {"role": "user", "content": current_prompt}
                                    ],
                                    temperature=temperature,
                                    max_tokens=max_tokens,
                                    **extra_args
                                )
                            )
                            content = response.choices[0].message.content.strip()
                        
                        elif provider == "gemini":
                            # Use thread pool for Gemini sync call
                            response = await loop.run_in_executor(
                                self.executor,
                                lambda: self.gemini_model.generate_content(
                                    f"SYSTEM: {system_prompt}\n\nUSER: {prompt}",
                                    generation_config=genai.types.GenerationConfig(
                                        candidate_count=1,
                                        max_output_tokens=max_tokens,
                                        temperature=temperature,
                                        response_mime_type="application/json" if json_mode else "text/plain"
                                    )
                                )
                            )
                            content = response.text.strip()

                        self._usage_stats[model_name]["calls"] += 1
                        return content

                    except Exception as e:
                        err_str = str(e)
                        self._usage_stats[model_name]["errors"] += 1
                        
                        # Handle Rate Limits (429)
                        if "429" in err_str or "rate limit" in err_str.lower() or "quota" in err_str.lower():
                            wait_time = self._parse_wait_time(err_str)
                            self._cooldowns[model_name] = time.time() + wait_time + 2.0
                            
                            # Daily limit detection
                            if any(x in err_str.lower() for x in ["tokens per day", "tpd", "requests per day", "rpd"]):
                                print(f"  🚨 Daily limit reached for {model_name}. Switching...")
                                self._cooldowns[model_name] = time.time() + 7200 # 2 hour cooldown for daily limits
                                break
                            
                            print(f"  ⚠️ Rate limit for {model_name}. Cooldown {wait_time:.1f}s, switching model...")
                            break # Try next model immediately
                        
                        # Handle Server Errors (500, 503)
                        elif any(x in err_str for x in ["500", "503", "overloaded", "deadline"]):
                            print(f"  ⚠️ {provider.upper()} Server error ({model_name}). Retrying...")
                            await asyncio.sleep(2 * (attempt + 1))
                            continue
                            
                        else:
                            print(f"  ❌ {provider.upper()} Error ({model_name}): {err_str}")
                            self._cooldowns[model_name] = time.time() + 30 
                            break # Try next model
                            
        return None

    def parse_json(self, text: str) -> Any:
        """Robustly parse JSON from LLM response."""
        if not text:
            return None
            
        # Strip markdown fences
        text = re.sub(r"```(?:json)?([\s\S]*?)```", r"\1", text).strip()
        
        # Find the first { or [ and last } or ]
        json_start_obj = text.find('{')
        json_start_arr = text.find('[')
        
        start = -1
        if json_start_obj != -1 and (json_start_arr == -1 or json_start_obj < json_start_arr):
            start = json_start_obj
            end = text.rfind('}')
        elif json_start_arr != -1:
            start = json_start_arr
            end = text.rfind(']')
            
        if start != -1 and end != -1:
            text = text[start:end+1]
            
        try:
            return json.loads(text.strip())
        except Exception:
            try:
                # Last ditch effort: try to clean up some common issues
                cleaned = text.replace("'", '"').strip()
                return json.loads(cleaned)
            except:
                return None

    async def call_groq(self, *args, **kwargs):
        """Legacy compatibility wrapper."""
        return await self.call_llm(*args, **kwargs)

    def call_groq_sync(self, prompt: str, system_prompt: str = "You are a helpful assistant.", 
                        max_tokens: int = 1000, temperature: float = 0.1, 
                        json_mode: bool = False) -> Optional[str]:
        """Synchronous version for legacy sync code (uses Gemini fallback)."""
        # Simplest way: wrap async call in a temporary loop or run synchronously
        # For simplicity in this legacy method, we'll just try the first few models sync
        for model_cfg in self.models:
            model_name = model_cfg["name"]
            provider = model_cfg["provider"]
            try:
                if provider == "groq":
                    if not self.groq_client:
                        continue
                    extra_args = {}
                    if json_mode and ("llama-3" in model_name or "mixtral" in model_name):
                        extra_args["response_format"] = {"type": "json_object"}
                    
                    response = self.groq_client.chat.completions.create(
                        model=model_name,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=temperature,
                        max_tokens=max_tokens,
                        **extra_args
                    )
                    return response.choices[0].message.content.strip()
                elif provider == "gemini":
                    response = self.gemini_model.generate_content(
                        f"SYSTEM: {system_prompt}\n\nUSER: {prompt}",
                        generation_config=genai.types.GenerationConfig(
                            max_output_tokens=max_tokens,
                            temperature=temperature,
                        )
                    )
                    return response.text.strip()
            except Exception:
                continue
        return None

# Singleton instance
llm_manager = LLMManager()
