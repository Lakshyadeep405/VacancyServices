try:
    from curl_cffi import requests
except ImportError:
    import requests

INDIAN_STARTUPS_LEVER = [
    "spotify", "meesho", "cred", "postman", "groww", "razorpay", 
    "slice", "dream11", "coursera", "roblox", "netflix",
    "mpl", "unacademy", "vedantu", "khatabook",
    "ofbusiness", "zetwerk", "loadshare", "locus",
    "darwinbox", "leadsquared", "zoho", "freshdesk",
    "chargebee", "wingify", "clevertap", "webengage"
]

def fetch_lever(company_slug: str) -> list[dict]:
    url = f"https://api.lever.co/v0/postings/{company_slug}?mode=json"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    }
    try:
        r = requests.get(url, headers=headers, timeout=10)
        if r.status_code != 200:
            return []
        jobs = r.json()
        if not isinstance(jobs, list):
            return []
        return [{
            "title": j["text"],
            "company": company_slug,
            "city": j.get("categories", {}).get("location"),
            "description": j.get("descriptionPlain", ""),
            "apply_url": j["hostedUrl"],
            "source": "lever",
            "source_type": "crawled",
            "is_active": True
        } for j in jobs]
    except Exception as e:
        print(f"  Lever {company_slug} failed: {e}")
        return []
