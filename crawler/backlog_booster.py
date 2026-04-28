import os
import asyncio
import json
import random
from groq import Groq
from supabase import create_client
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor

load_dotenv()

supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
groq_client = Groq(api_key=os.environ["GROQ_API_KEY"])

# Use verified active models
MODELS = ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"]
SEM = asyncio.Semaphore(6) # 2 per model
EXECUTOR = ThreadPoolExecutor(max_workers=6)

async def extract_skills_for_job(job, model_name):
    async with SEM:
        await asyncio.sleep(2.0) # Small delay to be safe
        prompt = f"""Extract technical skills from this job description. 
Return ONLY a JSON array of strings (max 10).

Title: {job.get('title')}
Description: {job.get('description', '')[:500]}

JSON array:"""
        try:
            loop = asyncio.get_running_loop()
            response = await loop.run_in_executor(
                EXECUTOR,
                lambda: groq_client.chat.completions.create(
                    model=model_name,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.1,
                    max_tokens=200,
                )
            )
            text = response.choices[0].message.content.strip()
            if "```" in text:
                text = text.split("```")[1].replace("json", "").strip()
            skills = json.loads(text)
            
            supabase.table("jobs").update({"skills_required": skills}).eq("id", job["id"]).execute()
            print(f"  ✅ [{model_name[:5]}] {job['title'][:30]}")
            return True
        except Exception as e:
            if "429" in str(e):
                print(f"  ⚠️ Rate limit on {model_name}")
            else:
                print(f"  ❌ {job.get('title', 'Unknown')[:30]}: {e}")
            return False

async def main():
    while True:
        result = supabase.table("jobs").select("id,title,description").is_("skills_required", "null").limit(90).execute()
        jobs = result.data
        if not jobs:
            print("No more jobs to enrich!")
            break
            
        print(f"Enriching batch of {len(jobs)} with {len(MODELS)} models...")
        tasks = []
        for i, job in enumerate(jobs):
            model = MODELS[i % len(MODELS)]
            tasks.append(extract_skills_for_job(job, model))
        
        await asyncio.gather(*tasks)
        print("Batch complete. Continuing...")

if __name__ == "__main__":
    asyncio.run(main())
