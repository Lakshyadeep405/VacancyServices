try:
    from curl_cffi import requests
except ImportError:
    import requests
from bs4 import BeautifulSoup

INDIAN_STARTUPS_ASHBY = [
    "ramp", "linear", "fampay", "smallcase", "setu", "decentro", 
    "hyperface", "zwitch", "refyne", "kreditbee", "freo",
    "fi-money", "jupiter", "niyo-global", "salt", "stablemoney", "wint-wealth"
]

def fetch_ashby(company_slug: str) -> list[dict]:
    url = f"https://api.ashbyhq.com/posting-api/job-board/{company_slug}"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    }
    try:
        r = requests.get(url, headers=headers, timeout=10)
        if r.status_code != 200:
            return []
        data = r.json()
        postings = data.get("jobs", [])
        if not postings:
            return []
        return [{
            "title": j.get("title"),
            "company": company_slug,
            "city": j.get("location"),
            "description": BeautifulSoup(j.get("descriptionHtml", "") or j.get("descriptionPlain", ""), "html.parser").get_text(separator="\n", strip=True),
            "apply_url": j.get("jobUrl") or j.get("applyUrl"),
            "source": "ashby",
            "source_type": "crawled",
            "is_active": True
        } for j in postings if j.get("title") and (j.get("jobUrl") or j.get("applyUrl"))]
    except Exception as e:
        print(f"  Ashby {company_slug} failed: {e}")
        return []
