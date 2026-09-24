import os
import json
from groq import Groq
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

supabase_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_key:
    raise ValueError("Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in environment.")

supabase = create_client(supabase_url, supabase_key)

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

from location_filter import is_indian_job

def upsert_jobs(jobs: list[dict]) -> list[str]:
    inserted_ids = []
    if not jobs:
        return inserted_ids

    # Filter out non-Indian / foreign jobs
    indian_jobs = [j for j in jobs if is_indian_job(j)]
    if len(indian_jobs) < len(jobs):
        print(f"  🇮🇳 Location Filter: Kept {len(indian_jobs)}/{len(jobs)} Indian/Remote jobs (filtered out {len(jobs) - len(indian_jobs)} foreign listings)")
    jobs = indian_jobs

    if not jobs:
        return inserted_ids
        
    # Categorize uncategorized jobs in batches of 50
    uncategorized = [j for j in jobs if not j.get("category")]
    for i in range(0, len(uncategorized), 50):
        batch = uncategorized[i:i+50]
        categorize_jobs_batch(batch)
    
    clean_jobs = []
    for job in jobs:
        if "location" in job and job["location"]:
            if not job.get("city"):
                job["city"] = job["location"]
            del job["location"]
        
        clean = {k: v for k, v in job.items() if v is not None}
        if clean.get("apply_url"):
            clean_jobs.append(clean)

    # Upsert in batches of 50 to prevent DNS / payload overhead
    batch_size = 50
    for i in range(0, len(clean_jobs), batch_size):
        batch = clean_jobs[i:i + batch_size]
        for retry in range(3):
            try:
                result = supabase.table("jobs").upsert(
                    batch,
                    on_conflict="apply_url"
                ).execute()
                
                if result.data:
                    for item in result.data:
                        inserted_ids.append(item["id"])
                break
            except Exception as e:
                if retry < 2:
                    import time
                    time.sleep(1)
                else:
                    print(f"  ❌ Batch upsert failed (size {len(batch)}): {e}")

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
