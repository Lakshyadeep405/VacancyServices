import requests
import os

JSEARCH_API_KEY = os.environ.get("JSEARCH_API_KEY", "")

QUERIES = [
    # Broad India queries - Naukri/LinkedIn handle city-wise
    "jobs in India",
    "fresher jobs India",
    "entry level jobs India", 
    "internship India",
    "work from home jobs India",
    "remote jobs India",
    "part time jobs India",
    "government jobs India",
    "bank jobs India",
    "teaching jobs India",
]

def fetch_jsearch(query: str, pages: int = 3) -> list[dict]:
    if not JSEARCH_API_KEY:
        print("  JSearch: No API key found, skipping")
        return []
    
    all_jobs = []
    headers = {
        "X-RapidAPI-Key": JSEARCH_API_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
    }
    
    for page in range(1, pages + 1):
        try:
            r = requests.get(
                "https://jsearch.p.rapidapi.com/search",
                headers=headers,
                params={
                    "query": query,
                    "page": str(page),
                    "num_pages": "1",
                    "date_posted": "week"
                },
                timeout=15
            )
            if r.status_code != 200:
                break
                
            jobs = r.json().get("data", [])
            if not jobs:
                break
                
            for j in jobs:
                all_jobs.append({
                    "title": j.get("job_title"),
                    "company": j.get("employer_name"),
                    "city": j.get("job_city") or j.get("job_country"),
                    "description": j.get("job_description", ""),
                    "apply_url": j.get("job_apply_link"),
                    "source": "jsearch",
                    "source_type": "crawled",
                    "is_active": True,
                    "salary_range": f"{j.get('job_min_salary','')} - {j.get('job_max_salary','')}" if j.get("job_min_salary") else None,
                    "experience_required": j.get("job_required_experience", {}).get("required_experience_in_months"),
                    "employment_type": j.get("job_employment_type"),
                })
        except Exception as e:
            print(f"  JSearch error: {e}")
            break
            
    return all_jobs

def fetch_all_jsearch() -> list[dict]:
    all_jobs = []
    for query in QUERIES:
        jobs = fetch_jsearch(query, pages=2)
        all_jobs.extend(jobs)
        print(f"  JSearch '{query}': {len(jobs)} jobs")
    return all_jobs
