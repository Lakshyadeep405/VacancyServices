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

groq_client = Groq(api_key=os.environ["GROQ_API_KEY"])

CATEGORIES = [
    "Software Engineering", "Data Science", "Product Management",
    "Design", "Marketing", "Finance", "Operations", "Sales",
    "Human Resources", "Legal", "Healthcare", "Education",
    "Engineering", "Customer Service", "Content & Media",
    "Business Development", "Consulting", "Research", "Other"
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

Return ONLY a JSON array like:
[{{"index": 0, "category": "Software Engineering"}}, ...]

One entry per job, same order."""

        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
            max_tokens=1000,
        )
        text = response.choices[0].message.content.strip()
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        
        categories = json.loads(text.strip())
        for item in categories:
            idx = item.get("index")
            if idx is not None and idx < len(jobs):
                jobs[idx]["category"] = item.get("category", "Other")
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
