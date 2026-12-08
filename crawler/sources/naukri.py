import asyncio
import random
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from detail_fetcher import enrich_jobs_with_details
from job_filter import is_bpo_or_calling_or_chat_job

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

def parse_naukri_page(html: str, seen_urls: set, is_internship: bool = False) -> list[dict]:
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

            # Extract tags as clean skills list if available
            extracted_skills = []
            if card.find("ul", class_="tags-gt"):
                tag_items = card.find("ul", class_="tags-gt").find_all(["li", "span"])
                extracted_skills = [t.get_text(strip=True) for t in tag_items if t.get_text(strip=True)]

            # Construct clean description string with proper spaces
            clean_desc = ""
            if extracted_skills:
                clean_desc = f"Key skills & requirements: {', '.join(extracted_skills)}. Role: {title_el.get_text(strip=True)} at {company_el.get_text(strip=True) if company_el else 'Direct Employer'}."
            elif desc_el:
                clean_desc = desc_el.get_text(separator=" ", strip=True)

            if not title_el:
                continue
            apply_url = title_el.get("href", "")
            if not apply_url or apply_url in seen_urls:
                continue
            seen_urls.add(apply_url)
            
            title_text = title_el.get_text(strip=True)
            # Filter out BPO, Calling, and Chat Process roles early
            is_excluded, reason = is_bpo_or_calling_or_chat_job({"title": title_text})
            if is_excluded:
                continue

            detected_intern = is_internship or "intern" in title_text.lower() or "trainee" in title_text.lower()

            jobs.append({
                "title": title_text,
                "company": company_el.get_text(strip=True) if company_el else "Unknown",
                "city": location_el.get_text(strip=True) if location_el else "India",
                "experience_required": exp_el.get_text(strip=True) if exp_el else ("0 Yrs" if detected_intern else None),
                "salary_range": salary_el.get_text(strip=True) if salary_el else None,
                "description": clean_desc,
                "skills_required": extracted_skills if extracted_skills else None,
                "apply_url": apply_url,
                "source_url": apply_url,
                "source": "naukri",
                "source_type": "crawled",
                "job_type": "internship" if detected_intern else "job",
                "employment_type": "Internship" if detected_intern else "Full-time",
                "is_active": True
            })
        except:
            continue
    return jobs

async def fetch_naukri_jobs(limit: int = 500, locations: list[str] = None, job_type: str = "all", enrich: bool = False) -> list[dict]:
    seen_urls = set()
    all_jobs = []
    combined_locations = locations if locations else INDIAN_CITIES + INDIAN_STATES
    if not locations:
        random.shuffle(combined_locations)

    print(f"  Fetching diverse Naukri listings ({job_type}) for {locations or 'India'} up to {limit} limit...")

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            )
            page = await context.new_page()

            for location in combined_locations:
                if len(all_jobs) >= limit:
                    break
                try:
                    is_intern = job_type == "internships"
                    if is_intern:
                        url = f"https://www.naukri.com/internship-jobs-in-{location}"
                    else:
                        url = f"https://www.naukri.com/jobs-in-{location}"

                    res = await page.goto(url, wait_until="domcontentloaded", timeout=20000)
                    if not res or res.status != 200:
                        continue
                    await page.wait_for_timeout(1500)
                    html = await page.content()
                    jobs = parse_naukri_page(html, seen_urls, is_internship=is_intern)
                    all_jobs.extend(jobs)
                    if jobs:
                        print(f"  Location {location} ({'internships' if is_intern else 'jobs'}): {len(jobs)} jobs | Total: {len(all_jobs)}/{limit}")
                except Exception as e:
                    print(f"  {location} error: {e}")
                    continue

            await browser.close()
    except Exception as e:
        print(f"  Naukri Playwright error: {e}")

    print(f"  Naukri listing total: {len(all_jobs)} unique jobs")

    if len(all_jobs) > limit:
        all_jobs = all_jobs[:limit]

    if enrich and all_jobs:
        print(f"  Enriching {len(all_jobs)} jobs with full detail pages...")
        all_jobs = await enrich_jobs_with_details(all_jobs, source="naukri")
        print(f"  Enrichment done. Naukri total: {len(all_jobs)} jobs")

    return all_jobs
