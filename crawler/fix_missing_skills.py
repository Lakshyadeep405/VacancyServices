import asyncio
import os
import json
from groq import Groq
from supabase import create_client
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor

load_dotenv()

supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_ROLE_KEY"]
)
groq_client = Groq(api_key=os.environ["GROQ_API_KEY"])

# Groq is fast, let's use 10 parallel workers
SEM = asyncio.Semaphore(10)
EXECUTOR = ThreadPoolExecutor(max_workers=10)

async def extract_skills_for_job(job):
    async with SEM:
        try:
            prompt = f"""Extract 5-15 key technical skills from this job description.
Return ONLY a JSON array of strings.

Title: {job['title']}
Description: {job['description'][:2000]}

JSON array only:"""
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                EXECUTOR,
                lambda: groq_client.chat.completions.create(
                    model="llama-3.1-8b-instant",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.1,
                    max_tokens=300
                )
            )
            
            text = response.choices[0].message.content.strip()
            if "```" in text:
                text = text.split("```")[1]
                if text.startswith("json"): text = text[4:]
            
            skills = json.loads(text.strip())
            if isinstance(skills, list):
                supabase.table("jobs").update({"skills_required": skills}).eq("id", job["id"]).execute()
                return True
        except Exception as e:
            print(f"  Error fixing {job['id']}: {e}")
        return False

async def main():
    print("Starting Mass Enrichment...")
    
    # Fetch jobs missing skills in chunks of 500
    while True:
        result = supabase.table("jobs") \
            .select("id,title,description") \
            .is_("skills_required", "null") \
            .limit(500) \
            .execute()
            
        jobs = result.data or []
        if not jobs:
            print("All jobs enriched!")
            break
            
        print(f"Processing chunk of {len(jobs)} jobs...")
        tasks = [extract_skills_for_job(j) for j in jobs]
        results = await asyncio.gather(*tasks)
        success_count = sum(1 for r in results if r)
        print(f"✅ Successfully enriched {success_count}/500 jobs in this chunk.")

if __name__ == "__main__":
    asyncio.run(main())
