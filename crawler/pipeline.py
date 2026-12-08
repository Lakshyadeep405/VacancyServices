import socket

# Force IPv4 resolution to eliminate macOS IPv6 DNS connection timeouts
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_first_getaddrinfo(*args, **kwargs):
    responses = _orig_getaddrinfo(*args, **kwargs)
    ipv4 = [r for r in responses if r[0] == socket.AF_INET]
    return ipv4 if ipv4 else responses
socket.getaddrinfo = _ipv4_first_getaddrinfo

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
    (r"(?i)\b(sales|business development|bde|b2b|account executive|marketing|seo|growth|content writer|copywriter|digital market|social media|lead gen)\b", "Marketing & Sales"),
    (r"(?i)\b(customer support|customer success|customer service|help desk|technical support)\b", "Customer Support"),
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
from job_filter import filter_jobs

_has_job_type_col = None

def has_job_type_column() -> bool:
    global _has_job_type_col
    if _has_job_type_col is not None:
        return _has_job_type_col
    try:
        supabase.table("jobs").select("job_type").limit(1).execute()
        _has_job_type_col = True
    except Exception:
        _has_job_type_col = False
    return _has_job_type_col

def upsert_jobs(jobs: list[dict]) -> list[str]:
    global _has_job_type_col
    inserted_ids = []
    if not jobs:
        return inserted_ids

    # 1. Filter out non-Indian / foreign jobs
    indian_jobs = [j for j in jobs if is_indian_job(j)]
    if len(indian_jobs) < len(jobs):
        print(f"  🇮🇳 Location Filter: Kept {len(indian_jobs)}/{len(jobs)} Indian/Remote jobs (filtered out {len(jobs) - len(indian_jobs)} foreign listings)")
    jobs = indian_jobs

    if not jobs:
        return inserted_ids

    # 2. Filter out BPO, Calling, and Chat Process jobs
    allowed_jobs, excluded_jobs = filter_jobs(jobs)
    if excluded_jobs:
        print(f"  🚫 Role Filter: Filtered out {len(excluded_jobs)} BPO / Calling / Chat process jobs (kept {len(allowed_jobs)})")
        for exc in excluded_jobs[:3]:
            print(f"     - Filtered: {exc.get('title')} ({exc.get('_exclusion_reason')})")
    jobs = allowed_jobs

    if not jobs:
        return inserted_ids
        
    # Categorize uncategorized jobs in batches of 50
    uncategorized = [j for j in jobs if not j.get("category")]
    for i in range(0, len(uncategorized), 50):
        batch = uncategorized[i:i+50]
        categorize_jobs_batch(batch)
    
    supports_job_type = has_job_type_column()
    clean_jobs = []
    for job in jobs:
        if "location" in job and job["location"]:
            if not job.get("city"):
                job["city"] = job["location"]
            del job["location"]

        # Ensure employment_type and job_type are cleanly separated
        title_lower = (job.get("title") or "").lower()
        emp_lower = (job.get("employment_type") or "").lower()
        url_lower = (job.get("apply_url") or "").lower()
        
        is_intern = (
            job.get("job_type") == "internship"
            or "intern" in title_lower 
            or "intern" in emp_lower 
            or "trainee" in title_lower
            or "/internship" in url_lower
        )

        if is_intern:
            job["employment_type"] = "Internship"
            if supports_job_type:
                job["job_type"] = "internship"
            else:
                job.pop("job_type", None)
        else:
            if not job.get("employment_type"):
                job["employment_type"] = "Full-time"
            if supports_job_type:
                job["job_type"] = "job"
            else:
                job.pop("job_type", None)
        
        clean = {k: v for k, v in job.items() if v is not None}
        if clean.get("apply_url"):
            clean_jobs.append(clean)

    # Upsert in batches of 50 to prevent DNS / payload overhead
    batch_size = 50
    upsert_failed_due_to_quota = False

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
                err_str = str(e)
                if "exceed_egress_quota" in err_str or "402" in err_str:
                    upsert_failed_due_to_quota = True
                    print(f"  ⚠️ Supabase 402 Egress Quota Exceeded. Upsert blocked by Supabase spend cap.")
                    break

                # If error is due to missing job_type column, strip it and retry immediately
                if "job_type" in err_str:
                    _has_job_type_col = False
                    for item in batch:
                        item.pop("job_type", None)
                    try:
                        result = supabase.table("jobs").upsert(
                            batch,
                            on_conflict="apply_url"
                        ).execute()
                        if result.data:
                            for item in result.data:
                                inserted_ids.append(item["id"])
                        break
                    except Exception as retry_e:
                        print(f"  ❌ Batch upsert retry failed: {retry_e}")
                        break
                if retry < 2:
                    import time
                    time.sleep(1)
                else:
                    print(f"  ❌ Batch upsert failed (size {len(batch)}): {e}")

        if upsert_failed_due_to_quota:
            break

    # If DB upsert failed or was restricted, always preserve crawled data locally
    if clean_jobs and not inserted_ids:
        backup_file = os.path.join(os.path.dirname(__file__), "scraped_jobs_backup.json")
        try:
            existing = []
            if os.path.exists(backup_file):
                with open(backup_file, "r", encoding="utf-8") as f:
                    existing = json.load(f)
            existing_urls = {j.get("apply_url") for j in existing}
            for j in clean_jobs:
                if j.get("apply_url") not in existing_urls:
                    existing.append(j)
                    existing_urls.add(j.get("apply_url"))
            with open(backup_file, "w", encoding="utf-8") as f:
                json.dump(existing, f, ensure_ascii=False, indent=2)
            print(f"  💾 Saved {len(clean_jobs)} filtered jobs locally to {backup_file}")
        except Exception as be:
            print(f"  ⚠️ Could not write local backup: {be}")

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
