import requests
import os

JSEARCH_API_KEY = os.environ.get("JSEARCH_API_KEY", "")

JOB_QUERIES = [
    "jobs in India",
    "fresher jobs India",
    "entry level jobs India", 
    "work from home jobs India",
    "remote jobs India",
    "part time jobs India",
    "software engineer jobs India",
    "marketing jobs India",
    "finance jobs India",
]

INTERNSHIP_QUERIES = [
    "internship India",
    "software engineering internship India",
    "web development internship India",
    "data science internship India",
    "marketing internship India",
    "remote internship India",
    "summer internship India",
]

QUERIES = JOB_QUERIES + INTERNSHIP_QUERIES

def fetch_jsearch(query: str, pages: int = 3, target_type: str = None) -> list[dict]:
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
                title = j.get("job_title") or ""
                emp_type = j.get("job_employment_type") or ""
                is_intern = (
                    target_type == "internships"
                    or "intern" in query.lower()
                    or "INTERN" in emp_type.upper()
                    or "intern" in title.lower()
                )

                all_jobs.append({
                    "title": title,
                    "company": j.get("employer_name"),
                    "city": j.get("job_city") or j.get("job_country") or "India",
                    "description": j.get("job_description", ""),
                    "apply_url": j.get("job_apply_link"),
                    "source": "jsearch",
                    "source_type": "crawled",
                    "job_type": "internship" if is_intern else "job",
                    "employment_type": "Internship" if is_intern else (emp_type or "Full-time"),
                    "is_active": True,
                    "salary_range": f"{j.get('job_min_salary','')} - {j.get('job_max_salary','')}" if j.get("job_min_salary") else None,
                    "experience_required": j.get("job_required_experience", {}).get("required_experience_in_months"),
                })
        except Exception as e:
            print(f"  JSearch error: {e}")
            break
            
    return all_jobs

def fetch_all_jsearch(job_type: str = "all") -> list[dict]:
    all_jobs = []
    if job_type == "internships":
        queries = INTERNSHIP_QUERIES
    elif job_type == "jobs":
        queries = JOB_QUERIES
    else:
        queries = QUERIES

    for query in queries:
        jobs = fetch_jsearch(query, pages=2, target_type=job_type)
        all_jobs.extend(jobs)
        print(f"  JSearch '{query}': {len(jobs)} jobs")
    return all_jobs
