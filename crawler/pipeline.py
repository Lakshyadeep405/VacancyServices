import os
import json
from groq import Groq
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_ROLE_KEY"]
)

from llm_utils import llm_manager

CATEGORIES = [
    "Software Engineering",
    "Data Science & Analytics",
    "Product Management",
    "Design & Creative",
    "Marketing & Sales",
    "Customer Support",
    "Operations & HR",
    "Finance & Legal",
    "Other"
]

def categorize_jobs_batch(jobs: list[dict]) -> list[dict]:
    """Use Groq to categorize a batch of jobs."""
    if not jobs:
        return jobs
    
    try:
        job_list = [{"index": i, "title": j.get("title", ""), "description": j.get("description", "")[:100]} 
                    for i, j in enumerate(jobs)]
        
        prompt = f"""Categorize these jobs into one of these categories:
{", ".join(CATEGORIES)}

Jobs:
{json.dumps(job_list, ensure_ascii=False)}

Return ONLY a JSON object: {{"categorized_jobs": [{{"index": 0, "category": "Software Engineering"}}, ...]}}"""

        text = llm_manager.call_groq_sync(
            prompt=prompt,
            system_prompt="You categorize job listings. Output ONLY a valid JSON object.",
            max_tokens=1000,
            json_mode=True
        )
        
        if not text:
            raise Exception("Empty response from LLM")

        data = llm_manager.parse_json(text)
        if isinstance(data, dict) and "categorized_jobs" in data:
            categories = data["categorized_jobs"]
        elif isinstance(data, list):
            categories = data
        else:
            categories = None

        if categories and isinstance(categories, list):
            for item in categories:
                idx = item.get("index")
                if idx is not None and idx < len(jobs):
                    jobs[idx]["category"] = item.get("category", "Other")
        else:
            raise Exception("Invalid JSON format from LLM")

    except Exception as e:
        print(f"  Categorization failed: {e}")
        for job in jobs:
            if not job.get("category"):
                job["category"] = "Other"
    
    return jobs

def upsert_jobs(jobs: list[dict]) -> list[str]:
    inserted_ids = []
    
    # Categorize uncategorized jobs in batches of 50
    uncategorized = [j for j in jobs if not j.get("category")]
    for i in range(0, len(uncategorized), 50):
        batch = uncategorized[i:i+50]
        categorize_jobs_batch(batch)
    
    for job in jobs:
        try:
            if "location" in job and job["location"]:
                if not job.get("city"):
                    job["city"] = job["location"]
                del job["location"]
            
            clean_job = {k: v for k, v in job.items() if v is not None}
            
            result = supabase.table("jobs").upsert(
                clean_job,
                on_conflict="apply_url"
            ).execute()
            
            if result.data:
                inserted_ids.append(result.data[0]["id"])
                
        except Exception as e:
            print(f"Upsert failed for job {job.get('title')}: {e}")
            continue
            
    return inserted_ids

def log_failed_crawl(company: str, url: str, reason: str):
    try:
        supabase.table("failed_crawls").insert({
            "company": company,
            "url": url,
            "reason": str(reason)[:500],
            "resolved": False
        }).execute()
    except Exception as e:
        print(f"Failed to log crawl error: {e}")
