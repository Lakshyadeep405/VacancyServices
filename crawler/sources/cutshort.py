try:
    from curl_cffi import requests
except ImportError:
    import requests

def fetch_cutshort(limit: int = 300) -> list[dict]:
    url = "https://cutshort.io/api/public/jobs"
    params = {
        "limit": limit,
        "locations[]": "India",
        "experienceMin": 0,
        "experienceMax": 2
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
    }
    try:
        r = requests.get(url, params=params, headers=headers, timeout=15)
        if r.status_code != 200:
            print(f"  Cutshort: {r.status_code}")
            return []
        jobs = r.json().get("data", [])
        return [{
            "title": j["title"],
            "company": j.get("company", {}).get("name"),
            "city": j.get("locations", ["India"])[0],
            "description": j.get("description", ""),
            "skills_required": j.get("skills", []),
            "apply_url": f"https://cutshort.io/job/{j['id']}",
            "source": "cutshort",
            "source_type": "crawled",
            "is_active": True
        } for j in jobs]
    except Exception as e:
        print(f"  Cutshort failed: {e}")
        return []
