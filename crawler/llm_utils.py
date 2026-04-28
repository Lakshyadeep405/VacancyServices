import os
import json
import asyncio
import random
import re
import time
from typing import Any, Dict, List, Optional
from groq import Groq
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor

load_dotenv()

class LLMManager:
    def __init__(self):
        self.groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY"))
        # Prioritized list of models. We switch if one hits a limit.
        self.models = [
            "llama-3.3-70b-versatile",
            "llama-3.1-8b-instant",
            "mixtral-8x7b-32768",
            "gemma2-9b-it"
        ]
        self.executor = ThreadPoolExecutor(max_workers=10)
        self.semaphores = {model: asyncio.Semaphore(2) for model in self.models}
        self._usage_stats = {model: {"tokens": 0, "calls": 0, "errors": 0} for model in self.models}
        self._cooldowns = {model: 0 for model in self.models} # Timestamp when model becomes usable again

    def _parse_wait_time(self, error_msg: str) -> float:
        """Extract wait time from Groq error messages."""
        # Example: "Please try again in 9.3312s"
        match = re.search(r"try again in ([\d\.]+)s", error_msg)
        if match:
            return float(match.group(1))
        # Example: "Please try again in 1m13.2672s"
        match = re.search(r"try again in (\d+)m([\d\.]+)s", error_msg)
        if match:
            return int(match.group(1)) * 60 + float(match.group(2))
        return 5.0 # Default fallback

    def _is_model_on_cooldown(self, model: str) -> bool:
        return time.time() < self._cooldowns.get(model, 0)

    async def call_groq(self, prompt: str, system_prompt: str = "You are a helpful assistant.", 
                        max_tokens: int = 1000, temperature: float = 0.1, 
                        json_mode: bool = False) -> Optional[str]:
        """Call Groq with automatic retry, backoff, and model fallback."""
        
        # Filter out models on cooldown
        available_models = [m for m in self.models if not self._is_model_on_cooldown(m)]
        if not available_models:
            # If all are on cooldown, wait for the one with the shortest cooldown
            shortest_cooldown_model = min(self.models, key=lambda m: self._cooldowns[m])
            wait_time = max(0.1, self._cooldowns[shortest_cooldown_model] - time.time())
            print(f"  ⏳ All models on cooldown. Waiting {wait_time:.1f}s for {shortest_cooldown_model}...")
            await asyncio.sleep(wait_time)
            available_models = [shortest_cooldown_model]

        for model in available_models:
            async with self.semaphores[model]:
                for attempt in range(3):
                    try:
                        loop = asyncio.get_running_loop()
                        
                        extra_args = {}
                        if json_mode:
                            # Groq supports json mode for some models
                            if "llama-3" in model or "mixtral" in model:
                                extra_args["response_format"] = {"type": "json_object"}
                                if "json" not in prompt.lower():
                                    prompt += " (Return as JSON)"

                        response = await loop.run_in_executor(
                            self.executor,
                            lambda: self.groq_client.chat.completions.create(
                                model=model,
                                messages=[
                                    {"role": "system", "content": system_prompt},
                                    {"role": "user", "content": prompt}
                                ],
                                temperature=temperature,
                                max_tokens=max_tokens,
                                **extra_args
                            )
                        )
                        
                        content = response.choices[0].message.content.strip()
                        self._usage_stats[model]["calls"] += 1
                        # Note: actual token usage can be tracked from response.usage if needed
                        return content

                    except Exception as e:
                        err_str = str(e)
                        self._usage_stats[model]["errors"] += 1
                        
                        if "429" in err_str:
                            wait_time = self._parse_wait_time(err_str)
                            
                            # If it's a daily limit (TPD), put model on long cooldown
                            if "tokens per day" in err_str.lower() or "TPD" in err_str:
                                print(f"  🚨 Daily limit reached for {model}. Switching models...")
                                self._cooldowns[model] = time.time() + 3600 # 1 hour cooldown (or until reset)
                                break # Switch to next model
                            
                            # If it's a rate limit (RPM/TPM), wait and retry
                            print(f"  ⚠️ Rate limit for {model}. Retrying in {wait_time:.1f}s...")
                            await asyncio.sleep(wait_time + 0.5)
                            continue
                        
                        elif "503" in err_str or "500" in err_str:
                            print(f"  ⚠️ Groq Server error ({model}): {err_str}. Retrying...")
                            await asyncio.sleep(2 * (attempt + 1))
                            continue
                            
                        else:
                            print(f"  ❌ Groq Error ({model}): {err_str}")
                            break # Try next model or fail
                            
        return None

    def parse_json(self, text: str) -> Any:
        """Robustly parse JSON from LLM response."""
        if not text:
            return None
            
        # Strip markdown fences
        if "```" in text:
            # Find the content between fences
            matches = re.findall(r"```(?:json)?([\s\S]*?)```", text)
            if matches:
                text = matches[0].strip()
            else:
                # If only one fence or weird formatting
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
        
        # Try to find the first { or [ and last } or ]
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
            # Last ditch effort: try to clean up some common issues
            try:
                # Replace common non-standard JSON bits if any
                cleaned = text.replace("'", '"').strip()
                return json.loads(cleaned)
            except:
                return None

    def call_groq_sync(self, prompt: str, system_prompt: str = "You are a helpful assistant.", 
                        max_tokens: int = 1000, temperature: float = 0.1, 
                        json_mode: bool = False) -> Optional[str]:
        """Synchronous version of call_groq for legacy sync code."""
        # Simple implementation for sync context - try primary model then secondary
        models_to_try = [self.models[0], self.models[1]]
        
        for model in models_to_try:
            for attempt in range(2):
                try:
                    extra_args = {}
                    if json_mode and ("llama-3" in model or "mixtral" in model):
                        extra_args["response_format"] = {"type": "json_object"}
                        if "json" not in prompt.lower():
                            prompt += " (Return as JSON)"

                    response = self.groq_client.chat.completions.create(
                        model=model,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=temperature,
                        max_tokens=max_tokens,
                        **extra_args
                    )
                    return response.choices[0].message.content.strip()
                except Exception as e:
                    if "429" in str(e) and attempt == 0:
                        time.sleep(2)
                        continue
                    break
        return None

# Singleton instance
llm_manager = LLMManager()
