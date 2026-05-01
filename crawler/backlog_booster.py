import os
import asyncio
import json
import random
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()
supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])

from llm_utils import llm_manager

async def extract_skills_for_job(job):
    prompt = f"""Extract technical skills from this job description. 
Return ONLY a JSON object with a 'skills' key containing an array of strings (max 10).

Title: {job.get('title')}
Description: {job.get('description', '')[:500]}

JSON object:"""
    try:
        text = await llm_manager.call_groq(
            prompt=prompt,
            system_prompt="You extract skills from job descriptions. Output ONLY a valid JSON object with a 'skills' key.",
            max_tokens=200,
            json_mode=True
        )
        
        if not text:
            return False
            
        result_dict = llm_manager.parse_json(text)
        if result_dict and isinstance(result_dict, dict) and "skills" in result_dict:
            skills = result_dict["skills"]
            if isinstance(skills, list):
                supabase.table("jobs").update({"skills_required": skills}).eq("id", job["id"]).execute()
            print(f"  ✅ {job['title'][:30]}")
            return True
        return False
    except Exception as e:
        print(f"  ❌ {job.get('title', 'Unknown')[:30]}: {e}")
        return False

async def main():
    while True:
        result = supabase.table("jobs").select("id,title,description").is_("skills_required", "null").limit(90).execute()
        jobs = result.data
        if not jobs:
            print("No more jobs to enrich!")
            break
            
        print(f"Enriching batch of {len(jobs)} jobs...")
        tasks = []
        for job in jobs:
            tasks.append(extract_skills_for_job(job))
        
        await asyncio.gather(*tasks)
        print("Batch complete. Continuing...")

if __name__ == "__main__":
    asyncio.run(main())
