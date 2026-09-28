import os
import json
import re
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
    "Other",
]

ROLE_CATEGORY_PATTERNS = [
    (r"(?i)\b(software|developer|engineer|frontend|backend|fullstack|full-stack|devops|sre|qa|quality assurance|test engineer|android|ios|flutter|cloud|architect|programmer|tech lead|golang|python|java|react|node|embedded|web development)\b", "Software Engineering"),
    (r"(?i)\b(data scientist|data analyst|analytics|analyst|data science|machine learning|deep learning|ai engineer|big data|business intelligence|bi analyst|nlp|computer vision|database)\b", "Data Science & Analytics"),
    (r"(?i)\b(product manager|product owner|apm|technical product|group product)\b", "Product Management"),
    (r"(?i)\b(ui/ux|ui ux|ux designer|product designer|graphic designer|designer|design|creative|art director|animator|illustrator|visual designer|motion)\b", "Design & Creative"),
    (r"(?i)\b(sales|business development|bde|b2b|account executive|marketing|seo|growth|content writer|copywriter|digital market|social media|lead gen|telecalling|telecaller|caller)\b", "Marketing & Sales"),
    (r"(?i)\b(customer support|customer success|customer service|help desk|technical support|bpo|call center)\b", "Customer Support"),
    (r"(?i)\b(hr|human resources|recruiter|recruitment|talent partner|talent acquisition|operations|supply chain|logistics|procurement|admin|administrator|executive assistant|founder's office)\b", "Operations & HR"),
    (r"(?i)\b(accountant|accounting|accounts|finance|financial|tax|gst|audit|auditor|chartered accountant|ca|legal|counsel|compliance|wealth manager|banking|trader)\b", "Finance & Legal"),
]

def quick_match_category(title: str) -> str | None:
    for pattern, category in ROLE_CATEGORY_PATTERNS:
        if re.search(pattern, title):
            return category
    return None

def categorize_jobs_batch(jobs: list[dict]) -> list[dict]:
    """Fast regex categorization first, with LLM fallback for ambiguous roles."""
    if not jobs:
        return jobs
    
    # 1. Fast regex match (covers 95%+ of jobs in 0ms)
    needs_llm = []
    for j in jobs:
        if not j.get("category"):
            matched = quick_match_category(j.get("title", ""))
            if matched:
                j["category"] = matched
            else:
                needs_llm.append(j)

    if not needs_llm:
        return jobs

    # 2. LLM fallback only for unresolved titles
    try:
        job_list = [{"index": i, "title": j.get("title", ""), "description": j.get("description", "")[:100]} 
                    for i, j in enumerate(needs_llm)]
        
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
        
        if text:
            data = llm_manager.parse_json(text)
            categories = data.get("categorized_jobs") if isinstance(data, dict) else (data if isinstance(data, list) else None)
            if categories and isinstance(categories, list):
                for item in categories:
                    idx = item.get("index")
                    if idx is not None and idx < len(needs_llm):
                        needs_llm[idx]["category"] = item.get("category", "Other")

    except Exception:
        pass

    # Ensure all have a category
    for j in needs_llm:
        if not j.get("category"):
            j["category"] = "Other"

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

        # Ensure job_type is cleanly separated ('job' vs 'internship')
        if not job.get("job_type"):
            title_lower = (job.get("title") or "").lower()
            emp_lower = (job.get("employment_type") or "").lower()
            url_lower = (job.get("apply_url") or "").lower()
            if (
                "intern" in title_lower 
                or "intern" in emp_lower 
                or "trainee" in title_lower
                or "/internship" in url_lower
            ):
                job["job_type"] = "internship"
                if not job.get("employment_type"):
                    job["employment_type"] = "Internship"
            else:
                job["job_type"] = "job"
        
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
