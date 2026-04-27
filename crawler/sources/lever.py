import requests

INDIAN_STARTUPS_LEVER = [
    "mpl", "unacademy", "vedantu", "khatabook",
    "ofbusiness", "zetwerk", "loadshare", "locus",
    "darwinbox", "leadsquared", "zoho", "freshdesk",
    "chargebee", "wingify", "clevertap", "webengage"
]

def fetch_lever(company_slug: str) -> list[dict]:
    url = f"https://api.lever.co/v0/postings/{company_slug}?mode=json"
    try:
        r = requests.get(url, timeout=10)
        if r.status_code != 200:
            print(f"  Lever {company_slug}: {r.status_code}")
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
