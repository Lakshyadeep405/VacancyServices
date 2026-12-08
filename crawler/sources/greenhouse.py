try:
    from curl_cffi import requests
except ImportError:
    import requests
from bs4 import BeautifulSoup

INDIAN_STARTUPS_GREENHOUSE = [
    # Fintech
    "razorpay", "cred", "groww", "slice", "niyo", "juspay",
    "setu", "signzy", "hyperface", "m2p", "open-financial",
    "axio", "jupiter-money", "smallcase", "fi-money",
    "kreditbee", "freo", "fampay", "refyne", "indmoney",
    # SaaS
    "postman", "browserstack", "freshworks", "chargebee",
    "clevertap", "webengage", "darwinbox", "moengage",
    "leadsquared", "zoho", "wingify", "freshdesk",
    "hasura", "appsmith", "rudderstack", "mixpanel",
    "zendesk-india",
    # Ecommerce/D2C
    "meesho", "nykaa", "mamaearth", "boat-lifestyle",
    "myntra", "dealshare", "elastic-run", "loadshare",
    # Edtech
    "unacademy", "vedantu", "scaler", "masai-school",
    "kraftshala", "almabetter", "newton-school",
    # Healthtech
    "practo", "pharmeasy", "1mg", "mfine", "healthifyme",
    "cure-fit", "nightingales", "portea",
    # Logistics
    "delhivery", "shadowfax", "shiprocket", "locus",
    "zetwerk", "ofbusiness", "moglix",
    # Others
    "dunzo", "urban-company", "oyo", "zostel",
    "cult-fit", "curefit", "byju", "toppr",
    "mpl", "dream11", "games24x7",
    "nazara", "gameskraft", "winzo",
    "zeta", "khatabook", "okcredit", "vyapar",
    "cashfree", "instamojo", "paytm", "phonepe",
]

def fetch_greenhouse(company_slug: str) -> list[dict]:
    url = f"https://boards-api.greenhouse.io/v1/boards/{company_slug}/jobs?content=true"
    try:
        r = requests.get(url, timeout=10)
        if r.status_code != 200:
            return []
        jobs = r.json().get("jobs", [])
        return [{
            "title": j["title"],
            "company": company_slug,
            "city": j.get("location", {}).get("name"),
            "description": BeautifulSoup(j.get("content", ""), "html.parser").get_text(separator="\n", strip=True),
            "apply_url": j["absolute_url"],
            "source": "greenhouse",
            "source_type": "crawled",
            "is_active": True
        } for j in jobs]
    except Exception:
        return []
