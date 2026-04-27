import requests
from bs4 import BeautifulSoup

INDIAN_STARTUPS_ASHBY = [
    "setu", "decentro", "hyperface", "zwitch",
    "refyne", "kreditbee", "freo", "fampay",
    "fi-money", "jupiter", "niyo-global", "salt",
    "smallcase", "stablemoney", "wint-wealth"
]

def fetch_ashby(company_slug: str) -> list[dict]:
    url = "https://jobs.ashbyhq.com/api/non-user-graphql"
    payload = {
        "operationName": "ApiJobBoardWithTeams",
        "variables": {"organizationHostedJobsPageName": company_slug},
        "query": """query ApiJobBoardWithTeams($organizationHostedJobsPageName: String!) {
            jobBoard: jobBoardWithTeams(organizationHostedJobsPageName: $organizationHostedJobsPageName) {
                jobPostings {
                    id
                    title
                    locationName
                    applyUrl
                    descriptionHtml
                }
            }
        }"""
    }
    try:
        r = requests.post(url, json=payload, timeout=10)
        data = r.json()
        postings = data.get("data", {}).get("jobBoard", {}).get("jobPostings", [])
        if not postings:
            return []
        return [{
            "title": j["title"],
            "company": company_slug,
            "city": j.get("locationName"),
            "description": BeautifulSoup(j.get("descriptionHtml", ""), "html.parser").get_text(separator="\n", strip=True),
            "apply_url": j["applyUrl"],
            "source": "ashby",
            "source_type": "crawled",
            "is_active": True
        } for j in postings]
    except Exception as e:
        print(f"  Ashby {company_slug} failed: {e}")
        return []
