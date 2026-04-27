import requests

# Apify free tier - 5$/month free credits
# NOTE: apna.co's REST API requires authentication; this uses Playwright-friendly
# public search endpoints instead. If those also fail, we gracefully return [].
APNA_LOCATIONS = [
    "bangalore", "mumbai", "delhi", "hyderabad",
    "pune", "chennai", "kolkata", "noida", "gurgaon"
]

APNA_CATEGORIES = [
    "software developer", "web developer", "data analyst",
    "digital marketing", "sales executive", "customer service",
    "accountant", "hr executive", "content writer",
    "graphic designer", "civil engineer", "mechanical engineer",
    "electrical engineer", "telecaller", "back office",
    "receptionist", "store manager", "business development",
    "teacher", "nurse", "doctor", "lawyer", "chef",
    "security guard", "delivery boy", "driver",
]

# FIX: Apna's private REST API (/api/v2/jobs/search) always requires auth and
# returns empty / 401. We instead try the public Apify-style open endpoint.
# If that also fails, jobs are simply skipped (no crash).
_APNA_ENDPOINTS = [
    # Attempt 1: semi-public search used by their mobile app
    "https://apna.co/api/v3/jobs/search",
    # Attempt 2: older v2 endpoint (may still work without auth on some queries)
    "https://apna.co/api/v2/jobs/search",
]

def fetch_apna_jobs() -> list[dict]:
    all_jobs = []
    seen_urls = set()
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        "Accept": "application/json",
        "x-platform": "web",
    }

    for category in APNA_CATEGORIES:
        for location in APNA_LOCATIONS[:3]:  # Top 3 cities per category
            fetched = False
            for endpoint in _APNA_ENDPOINTS:
                if fetched:
                    break
                try:
                    params = {
                        "q": category,
                        "location": location,
                        "page": 1,
                        "limit": 20
                    }
                    r = requests.get(endpoint, headers=headers, params=params, timeout=10)

                    if r.status_code in (401, 403):
                        # Auth required — this endpoint won't work, skip to next
                        break

                    if r.status_code == 200:
                        data = r.json()
                        jobs_list = data.get("data", {}).get("jobs", data.get("jobs", []))

                        for j in jobs_list:
                            job_id = j.get("id") or j.get("job_id", "")
                            apply_url = j.get("job_url") or f"https://apna.co/job/{job_id}"

                            if apply_url in seen_urls:
                                continue
                            seen_urls.add(apply_url)

                            all_jobs.append({
                                "title": j.get("title") or j.get("job_title", ""),
                                "company": j.get("company_name") or j.get("company", ""),
                                "city": j.get("city") or j.get("location") or location.title(),
                                "description": j.get("short_description", ""),
                                "apply_url": apply_url,
                                "source": "apna",
                                "source_type": "crawled",
                                "is_active": True
                            })

                        fetched = True  # succeeded, don't try next endpoint

                except Exception:
                    continue  # network error, try next endpoint or next city

    if not all_jobs:
        print("  Apna: No jobs — API likely requires authentication. Skipping.")
    else:
        print(f"  Apna total: {len(all_jobs)} jobs")

    return all_jobs
