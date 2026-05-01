import asyncio
import time
import random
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

def fetch_from_urls(urls: list, fetcher, seen_urls: set, label: str, target_limit: int) -> list[dict]:
    all_jobs = []
    shuffled_urls = list(urls)
    random.shuffle(shuffled_urls)

    for location in shuffled_urls:
        if len(all_jobs) >= target_limit:
            break
            
        try:
            url = f"https://www.naukri.com/jobs-in-{location}"
            page = fetcher.fetch(url, headless=True, wait=4000)
            if page.status != 200:
                continue

            jobs = parse_naukri_page(page.html_content, seen_urls)
            all_jobs.extend(jobs)

            if jobs:
                print(f"  {label} {location}: {len(jobs)} jobs | Total: {len(all_jobs)}/{target_limit}")

            time.sleep(0.5)
        except Exception as e:
            print(f"  {location} error: {e}")
            continue
            
    return all_jobs

def fetch_naukri_jobs(limit: int = 500) -> list[dict]:
    seen_urls = set()
    fetcher = DynamicFetcher()

    print(f"  Fetching diverse jobs across India up to {limit} limit...")
    combined_locations = INDIAN_CITIES + INDIAN_STATES
    all_jobs = fetch_from_urls(combined_locations, fetcher, seen_urls, "Location", limit)

    print(f"  Naukri listing total: {len(all_jobs)} unique jobs")

    # Trim slight overflow
    if len(all_jobs) > limit:
        all_jobs = all_jobs[:limit]

    # ── Enrich with full details from individual job pages ──────
    # Uses stealth Playwright + Wayback Machine fallback + AI extraction
    print(f"  Enriching {len(all_jobs)} jobs with full detail pages...")
    all_jobs = asyncio.run(enrich_jobs_with_details(all_jobs, source="naukri"))
    print(f"  Enrichment done. Naukri total: {len(all_jobs)} jobs")

    return all_jobs
