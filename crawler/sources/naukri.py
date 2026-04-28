import asyncio
import time
from scrapling.fetchers import DynamicFetcher
from bs4 import BeautifulSoup
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from detail_fetcher import enrich_jobs_with_details

INDIAN_CITIES = [
    "bangalore", "mumbai", "delhi", "hyderabad", "pune",
    "chennai", "kolkata", "ahmedabad", "jaipur", "surat",
    "lucknow", "kanpur", "nagpur", "indore", "bhopal",
    "visakhapatnam", "noida", "gurgaon", "chandigarh", "coimbatore",
    "kochi", "bhubaneswar", "dehradun", "goa", "vadodara",
    "agra", "varanasi", "patna", "ranchi", "raipur",
    "mysore", "mangalore", "hubli", "vijayawada", "madurai",
    "trichy", "salem", "tirupati", "jodhpur", "udaipur",
    "amritsar", "ludhiana", "meerut", "faridabad", "ghaziabad",
    "nashik", "aurangabad", "kolhapur", "solapur", "thane",
]

INDIAN_STATES = [
    "maharashtra", "karnataka", "tamil-nadu", "telangana",
    "andhra-pradesh", "gujarat", "rajasthan", "uttar-pradesh",
    "madhya-pradesh", "west-bengal", "punjab", "haryana",
    "kerala", "odisha", "jharkhand", "assam", "bihar",
    "uttarakhand", "himachal-pradesh", "goa", "chhattisgarh",
    "jammu-and-kashmir", "delhi", "chandigarh",
]

def parse_naukri_page(html: str, seen_urls: set) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    jobs = []
    cards = soup.find_all("div", class_="srp-jobtuple-wrapper")
    for card in cards:
        try:
            title_el = card.find("a", class_="title")
            company_el = card.find("a", class_="comp-name")
            location_el = card.find("span", class_="locWdth") or card.find("li", class_="location")
            exp_el = card.find("li", class_="experience") or card.find("span", class_="expwdth")
            salary_el = card.find("li", class_="salary") or card.find("span", class_="sal")
            desc_el = card.find("ul", class_="tags-gt") or card.find("li", class_="job-description")

            if not title_el:
                continue
            apply_url = title_el.get("href", "")
            if not apply_url or apply_url in seen_urls:
                continue
            seen_urls.add(apply_url)
            jobs.append({
                "title": title_el.get_text(strip=True),
                "company": company_el.get_text(strip=True) if company_el else "Unknown",
                "city": location_el.get_text(strip=True) if location_el else "India",
                "experience_required": exp_el.get_text(strip=True) if exp_el else None,
                "salary_range": salary_el.get_text(strip=True) if salary_el else None,
                # Brief summary from listing — will be enriched with full details below
                "description": desc_el.get_text(strip=True) if desc_el else "",
                "apply_url": apply_url,
                "source_url": apply_url,
                "source": "naukri",
                "source_type": "crawled",
                "is_active": True
            })
        except:
            continue
    return jobs

def fetch_from_urls(urls: list, fetcher, seen_urls: set, label: str) -> list[dict]:
    all_jobs = []
    for location in urls:
        for page_num in range(1, 6):
            try:
                if page_num == 1:
                    url = f"https://www.naukri.com/jobs-in-{location}"
                else:
                    url = f"https://www.naukri.com/jobs-in-{location}-{page_num}"

                page = fetcher.fetch(url, headless=True, wait=5000)
                if page.status != 200:
                    break

                jobs = parse_naukri_page(page.html_content, seen_urls)
                all_jobs.extend(jobs)

                if jobs:
                    print(f"  {label} {location} p{page_num}: {len(jobs)} jobs | Total: {len(all_jobs)}")
                if not jobs:
                    break

                time.sleep(1)
            except Exception as e:
                print(f"  {location} error: {e}")
                break
    return all_jobs

def fetch_naukri_jobs(limit: int = 1500) -> list[dict]:
    all_jobs = []
    seen_urls = set()
    fetcher = DynamicFetcher()

    print("  Fetching city-based jobs...")
    city_jobs = fetch_from_urls(INDIAN_CITIES, fetcher, seen_urls, "city")
    all_jobs.extend(city_jobs)
    print(f"  Cities done: {len(city_jobs)} jobs")

    print("  Fetching state-based jobs...")
    state_jobs = fetch_from_urls(INDIAN_STATES, fetcher, seen_urls, "state")
    all_jobs.extend(state_jobs)
    print(f"  States done: {len(state_jobs)} jobs")

    print(f"  Naukri listing total: {len(all_jobs)} unique jobs")

    # NEW: Trim to target limit BEFORE slow enrichment
    if len(all_jobs) > limit:
        print(f"  Trimming to target limit: {limit} jobs")
        all_jobs = all_jobs[:limit]

    # ── Enrich with full details from individual job pages ──────
    # Uses stealth Playwright + Wayback Machine fallback + AI extraction
    print(f"  Enriching {len(all_jobs)} jobs with full detail pages...")
    all_jobs = asyncio.run(enrich_jobs_with_details(all_jobs, source="naukri"))
    print(f"  Enrichment done. Naukri total: {len(all_jobs)} jobs")

    return all_jobs
