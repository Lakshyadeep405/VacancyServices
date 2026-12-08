try:
    from curl_cffi import requests
except ImportError:
    import requests

def fetch_unstop(pages: int = 25, job_type: str = "all") -> list[dict]:
    all_jobs = []
    seen_ids = set()
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
    }
    
    # Determine opportunity types to fetch
    if job_type == "internships":
        opp_types = ["internships"]
    elif job_type == "jobs":
        opp_types = ["jobs"]
    else:
        opp_types = ["jobs", "internships"]

    # Fetch requested types
    for opportunity_type in opp_types:
        is_intern = opportunity_type == "internships"
        for page in range(1, pages + 1):
            url = "https://unstop.com/api/public/opportunity/search"
            params = {
                "opportunity": opportunity_type,
                "page": page,
                "per_page": 50,
                "location": "India",
            }
            try:
                r = requests.get(url, params=params, headers=headers, timeout=15)
                if r.status_code != 200:
                    print(f"  Unstop {opportunity_type} page {page}: {r.status_code}")
                    break
                data = r.json().get("data", {}).get("data", [])
                if not data:
                    break
                for j in data:
                    job_id = j.get("id")
                    if job_id in seen_ids:
                        continue
                    seen_ids.add(job_id)
                    all_jobs.append({
                        "title": j.get("title"),
                        "company": j.get("organisation", {}).get("name"),
                        "city": j.get("city") or "India",
                        "description": j.get("short_description", ""),
                        "apply_url": f"https://unstop.com/{opportunity_type}/{job_id}",
                        "source_url": f"https://unstop.com/{opportunity_type}/{job_id}",
                        "source": "unstop",
                        "source_type": "crawled",
                        "job_type": "internship" if is_intern else "job",
                        "employment_type": "Internship" if is_intern else "Full-time",
                        "is_active": True
                    })
            except Exception as e:
                print(f"  Unstop {opportunity_type} page {page} failed: {e}")
                break
    
    print(f"  Unstop total: {len(all_jobs)} jobs+internships")
    return all_jobs
