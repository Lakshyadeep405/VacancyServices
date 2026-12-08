#!/usr/bin/env python3
"""
linkedin_crawler.py
Crawls ALL jobs from LinkedIn India — every role, every industry.
No filtering. Your Gemini API categorizes later.
Saves directly to Supabase via pipeline.py.
"""

import json
import re
import time
import random
import argparse
from datetime import datetime

from curl_cffi import requests
from bs4 import BeautifulSoup
from pipeline import upsert_jobs
from scorer import score_new_jobs
from location_filter import is_indian_job
from job_filter import is_bpo_or_calling_or_chat_job


class LinkedInIndiaCrawler:
    BASE_URL = "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search"
    DETAIL_URL = "https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/{job_id}"
    PAGE_SIZE = 10

    # All Indian cities, state capitals, and job hubs
    LOCATIONS = [
        # ── Nationwide catch-all ──
        {"name": "India", "geo_id": "102713980"},

        # ── Tier 1 — Metro cities (highest job volume) ──
        {"name": "Bangalore", "geo_id": "105214831"},
        {"name": "Mumbai", "geo_id": "104187005"},
        {"name": "Delhi NCR", "geo_id": "116138650"},
        {"name": "New Delhi", "geo_id": "106164952"},
        {"name": "Hyderabad", "geo_id": "105556991"},
        {"name": "Pune", "geo_id": "114806696"},
        {"name": "Chennai", "geo_id": "106693508"},
        {"name": "Gurgaon", "geo_id": "110636713"},
        {"name": "Noida", "geo_id": "105765876"},
        {"name": "Kolkata", "geo_id": "107283601"},

        # ── Tier 2 — Major job markets ──
        {"name": "Ahmedabad", "geo_id": "106177432"},
        {"name": "Jaipur", "geo_id": "108060025"},
        {"name": "Chandigarh", "geo_id": "104738516"},
        {"name": "Lucknow", "geo_id": "108867538"},
        {"name": "Indore", "geo_id": "105765009"},
        {"name": "Coimbatore", "geo_id": "105765023"},
        {"name": "Kochi", "geo_id": "106408167"},
        {"name": "Thiruvananthapuram", "geo_id": "105765054"},
        {"name": "Nagpur", "geo_id": "107453008"},
        {"name": "Visakhapatnam", "geo_id": "105765070"},
        {"name": "Bhopal", "geo_id": "105765018"},
        {"name": "Vadodara", "geo_id": "106351294"},
        {"name": "Surat"},
        {"name": "Rajkot"},
        {"name": "Kanpur"},
        {"name": "Agra"},
        {"name": "Varanasi"},
        {"name": "Allahabad"},  # Prayagraj
        {"name": "Nashik"},
        {"name": "Aurangabad, Maharashtra"},
        {"name": "Thane"},
        {"name": "Navi Mumbai"},

        # ── Tier 3 — Emerging IT / industrial hubs ──
        {"name": "Mysore", "geo_id": "105765038"},
        {"name": "Mangalore", "geo_id": "105765033"},
        {"name": "Dehradun", "geo_id": "105765027"},
        {"name": "Bhubaneswar", "geo_id": "108166081"},
        {"name": "Goa", "geo_id": "108309939"},
        {"name": "Guwahati", "geo_id": "107283636"},
        {"name": "Ranchi", "geo_id": "107283641"},
        {"name": "Patna", "geo_id": "107283631"},
        {"name": "Raipur", "geo_id": "107283646"},
        {"name": "Hubli"},
        {"name": "Belgaum"},  # Belagavi
        {"name": "Vijayawada"},
        {"name": "Guntur"},
        {"name": "Warangal"},
        {"name": "Tiruchirappalli"},  # Trichy
        {"name": "Madurai"},
        {"name": "Salem, Tamil Nadu"},
        {"name": "Tiruppur"},
        {"name": "Kozhikode"},  # Calicut
        {"name": "Thrissur"},

        # ── State capitals & Union Territories ──
        {"name": "Gangtok"},       # Sikkim
        {"name": "Shimla"},        # Himachal Pradesh
        {"name": "Srinagar"},      # J&K
        {"name": "Jammu"},         # J&K
        {"name": "Amritsar"},      # Punjab
        {"name": "Ludhiana"},      # Punjab
        {"name": "Jalandhar"},     # Punjab
        {"name": "Panaji"},        # Goa
        {"name": "Imphal"},        # Manipur
        {"name": "Shillong"},      # Meghalaya
        {"name": "Aizawl"},        # Mizoram
        {"name": "Kohima"},        # Nagaland
        {"name": "Itanagar"},      # Arunachal Pradesh
        {"name": "Agartala"},      # Tripura
        {"name": "Dispur"},        # Assam
        {"name": "Puducherry"},    # Puducherry UT
        {"name": "Port Blair"},    # Andaman & Nicobar UT
        {"name": "Silvassa"},      # Dadra & Nagar Haveli UT
        {"name": "Daman"},         # Daman & Diu UT
        {"name": "Leh"},           # Ladakh UT
        {"name": "Kavaratti"},     # Lakshadweep UT

        # ── Other significant cities ──
        {"name": "Faridabad"},
        {"name": "Ghaziabad"},
        {"name": "Greater Noida"},
        {"name": "Meerut"},
        {"name": "Jodhpur"},
        {"name": "Udaipur"},
        {"name": "Kota, Rajasthan"},
        {"name": "Jabalpur"},
        {"name": "Gwalior"},
        {"name": "Bareilly"},
        {"name": "Moradabad"},
        {"name": "Aligarh"},
        {"name": "Gorakhpur"},
        {"name": "Jamshedpur"},
        {"name": "Dhanbad"},
        {"name": "Bokaro"},
        {"name": "Cuttack"},
        {"name": "Rourkela"},
        {"name": "Siliguri"},
        {"name": "Durgapur"},
        {"name": "Asansol"},
        {"name": "Howrah"},
        {"name": "Kolhapur"},
        {"name": "Solapur"},
        {"name": "Sangli"},
        {"name": "Nanded"},
        {"name": "Amravati, Maharashtra"},
        {"name": "Tirupati"},
        {"name": "Kakinada"},
        {"name": "Rajahmundry"},
        {"name": "Nellore"},
        {"name": "Anantapur"},
        {"name": "Davangere"},
        {"name": "Bellary"},
        {"name": "Gulbarga"},  # Kalaburagi
        {"name": "Shimoga"},
        {"name": "Tumkur"},
        {"name": "Erode"},
        {"name": "Vellore"},
        {"name": "Thoothukudi"},
        {"name": "Dindigul"},
        {"name": "Thanjavur"},
        {"name": "Nagercoil"},
        {"name": "Kannur"},
        {"name": "Palakkad"},
        {"name": "Alappuzha"},
        {"name": "Kollam"},
    ]

    def __init__(self, delay_range=(1.5, 3.5), max_retries=3, save_to_db=True):
        self.delay_range = delay_range
        self.max_retries = max_retries
        self.save_to_db = save_to_db
        self.session = requests.Session(impersonate="chrome131")
        self.session.headers.update({
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
            "Accept-Encoding": "gzip, deflate, br",
            "Referer": "https://www.linkedin.com/jobs/search/",
            "DNT": "1",
            "Connection": "keep-alive",
        })
        self.stats = {
            "pages_crawled": 0,
            "jobs_found": 0,
            "jobs_saved_to_db": 0,
            "duplicates_skipped": 0,
            "errors": 0,
            "start_time": None,
        }
        self.seen_ids = set()

    def _request_with_retry(self, url, params=None):
        for attempt in range(self.max_retries):
            try:
                time.sleep(random.uniform(*self.delay_range))
                resp = self.session.get(url, params=params, timeout=30)

                if resp.status_code == 200:
                    return resp
                elif resp.status_code == 429:
                    wait = (attempt + 1) * 30
                    print(f"    [RATE LIMITED] Waiting {wait}s...")
                    time.sleep(wait)
                elif resp.status_code in (400, 404, 410):
                    # Expired, removed, or invalid job posting — skip immediately without retries
                    return None
                else:
                    print(f"    [WARN] Status {resp.status_code}, retry {attempt + 1}")
                    time.sleep((attempt + 1) * 5)

            except Exception as e:
                print(f"    [ERROR] {e}, retry {attempt + 1}")
                time.sleep((attempt + 1) * 5)

        self.stats["errors"] += 1
        return None

    def _parse_job_card(self, card):
        job = {}

        # Title
        title_el = card.select_one("h3.base-search-card__title")
        job["title"] = title_el.get_text(strip=True) if title_el else None

        # Company
        company_el = card.select_one("h4.base-search-card__subtitle a")
        if not company_el:
            company_el = card.select_one("h4.base-search-card__subtitle")
        job["company"] = company_el.get_text(strip=True) if company_el else None

        # Company URL
        if company_el and company_el.name == "a":
            job["company_url"] = company_el.get("href", "").split("?")[0]
        else:
            job["company_url"] = None

        # Location
        location_el = card.select_one("span.job-search-card__location")
        job["location"] = location_el.get_text(strip=True) if location_el else None

        # Job URL and ID
        link_el = card.select_one("a.base-card__full-link")
        if not link_el:
            link_el = card.select_one("a[href*='/jobs/view/']")
        if link_el:
            href = link_el.get("href", "")
            job["url"] = href.split("?")[0]
            parts = job["url"].rstrip("/").split("/")
            id_match = re.search(r"(\d{7,})", job["url"])
            job["job_id"] = id_match.group(1) if id_match else (parts[-1] if parts[-1].isdigit() else None)
        else:
            job["url"] = None
            job["job_id"] = None

        # Date posted
        date_el = card.select_one("time")
        if date_el:
            job["date_posted"] = date_el.get("datetime", "")
            job["date_text"] = date_el.get_text(strip=True)
        else:
            job["date_posted"] = None
            job["date_text"] = None

        # Salary
        salary_el = card.select_one("span.job-search-card__salary-info")
        job["salary"] = salary_el.get_text(strip=True) if salary_el else None

        # Metadata
        meta_el = card.select_one("div.base-search-card__metadata")
        job["metadata"] = meta_el.get_text(strip=True) if meta_el else None

        # Listing type
        listing_el = card.select_one("span.result-benefits__text")
        job["listing_type"] = listing_el.get_text(strip=True) if listing_el else None

        return job

    def _parse_page(self, html):
        soup = BeautifulSoup(html, "html.parser")
        cards = soup.select("li")
        jobs = []
        for card in cards:
            if not card.select_one("h3"):
                continue
            job = self._parse_job_card(card)
            if job.get("title"):
                jobs.append(job)
        return jobs

    def get_job_details(self, job_id):
        """Fetch full job description."""
        url = self.DETAIL_URL.format(job_id=job_id)
        resp = self._request_with_retry(url)
        if not resp:
            return None

        soup = BeautifulSoup(resp.text, "html.parser")
        details = {}

        desc_el = soup.select_one("div.description__text")
        if not desc_el:
            desc_el = soup.select_one("div.show-more-less-html__markup")
        details["description"] = desc_el.get_text(strip=True) if desc_el else None
        details["description_html"] = str(desc_el) if desc_el else None

        criteria = soup.select("li.description__job-criteria-item")
        for item in criteria:
            header = item.select_one("h3")
            value = item.select_one("span")
            if header and value:
                key = header.get_text(strip=True).lower().replace(" ", "_")
                details[key] = value.get_text(strip=True)

        applicants_el = soup.select_one("span.num-applicants__caption")
        details["applicants"] = (
            applicants_el.get_text(strip=True) if applicants_el else None
        )

        return details

    @staticmethod
    def _to_db_format(job: dict) -> dict:
        """Map LinkedIn scraped fields → Supabase jobs table schema."""
        source_url = job.get("url") or ""
        emp_type = job.get("employment_type") or ""
        title = job.get("title") or ""
        is_intern = (
            job.get("job_type") == "internship"
            or "intern" in emp_type.lower()
            or "intern" in title.lower()
            or "trainee" in title.lower()
        )
        return {
            "title": title,
            "company": job.get("company"),
            "city": job.get("location") or job.get("crawl_source_location"),
            "description": job.get("description", ""),
            "apply_url": source_url,
            "source_url": source_url,
            "source": "linkedin",
            "source_type": "crawled",
            "job_type": "internship" if is_intern else "job",
            "employment_type": "Internship" if is_intern else (emp_type or "Full-time"),
            "is_active": True,
            "salary_range": job.get("salary"),
            "experience_required": job.get("seniority_level"),
        }

    def _save_batch_to_db(self, jobs: list[dict]) -> int:
        """Convert a batch of LinkedIn jobs to DB format and upsert."""
        db_jobs = [self._to_db_format(j) for j in jobs if j.get("url")]
        if not db_jobs:
            return 0
        saved_ids = upsert_jobs(db_jobs)
        count = len(saved_ids)
        self.stats["jobs_saved_to_db"] += count
        if saved_ids:
            score_new_jobs(saved_ids)
        return count

    def _crawl_location(self, location, geo_id=None, max_jobs=None, fetch_details=False, job_type="all"):
        """Crawl all jobs for a single location."""
        jobs = []
        start = 0
        consecutive_empty = 0

        search_location = f"{location}, India" if location and location.lower() != "india" and "india" not in location.lower() else (location or "India")
        params = {
            "sortBy": "DD",  # most recent first
            "location": search_location
        }
        if location and location.lower() != "india":
            params["keywords"] = location

        if job_type == "internships":
            params["f_JT"] = "I"
            params["keywords"] = f"{location} internship" if location and location.lower() != "india" else "internship"
        elif job_type == "jobs":
            params["f_JT"] = "F"

        # Only pass geo_id if nationwide or not searching with city keyword
        if geo_id and (not location or location.lower() == "india"):
            params["geoId"] = geo_id

        while True:
            params["start"] = start
            print(f"  [{location}] Fetching {start}-{start + self.PAGE_SIZE}...", end=" ")

            resp = self._request_with_retry(self.BASE_URL, params=params)

            if not resp:
                consecutive_empty += 1
                if consecutive_empty >= 3:
                    print(f"\n  [{location}] Done (no more results)")
                    break
                start += self.PAGE_SIZE
                continue

            page_jobs = self._parse_page(resp.text)
            print(f"{len(page_jobs)} jobs", end="")

            if not page_jobs:
                consecutive_empty += 1
                if consecutive_empty >= 3:
                    print(f"\n  [{location}] Done")
                    break
                start += self.PAGE_SIZE
                continue

            consecutive_empty = 0

            # Deduplicate & Filter Indian Jobs & Filter BPO/Calling/Chat
            new_jobs = []
            for job in page_jobs:
                jid = job.get("job_id") or job.get("url") or f"{job['title']}_{job['company']}"
                if jid not in self.seen_ids:
                    self.seen_ids.add(jid)
                    job["crawl_source_location"] = location
                    if not is_indian_job(job):
                        continue
                    is_excluded, reason = is_bpo_or_calling_or_chat_job(job)
                    if is_excluded:
                        continue
                    new_jobs.append(job)
                else:
                    self.stats["duplicates_skipped"] += 1

            print(f" ({len(new_jobs)} new)")

            # Fetch details if requested
            if fetch_details:
                for i, job in enumerate(new_jobs):
                    if job.get("job_id"):
                        print(f"    Detail {i + 1}/{len(new_jobs)}: {job['title'][:50]}...")
                        details = self.get_job_details(job["job_id"])
                        if details:
                            job.update(details)

            jobs.extend(new_jobs)
            self.stats["pages_crawled"] += 1
            self.stats["jobs_found"] = len(self.seen_ids)

            # Check limit
            if max_jobs and len(jobs) >= max_jobs:
                jobs = jobs[:max_jobs]
                break

            # LinkedIn guest API caps around 1000
            if start >= 975:
                print(f"  [{location}] Reached LinkedIn limit (~1000)")
                break

            start += self.PAGE_SIZE

        return jobs

    def crawl_india(
        self,
        max_jobs_per_location=None,
        fetch_details=False,
        locations=None,
        job_type="all",
    ):
        """
        Crawl ALL jobs across ALL Indian locations.

        Args:
            max_jobs_per_location: Cap per city (None = unlimited, ~1000 max from LinkedIn)
            fetch_details: Also fetch full descriptions (slower)
            locations: Custom location list (default: all Indian cities)
            job_type: "jobs", "internships", or "all"
        """
        self.stats["start_time"] = datetime.now().isoformat()
        all_jobs = []
        locs = locations or self.LOCATIONS

        print("=" * 70)
        print(f"  LINKEDIN INDIA CRAWLER ({job_type}) — {len(locs)} locations")
        print(f"  Max per location: {max_jobs_per_location or '~1000 (LinkedIn cap)'}")
        print(f"  Fetch details: {fetch_details}")
        print("=" * 70)

        for i, loc in enumerate(locs):
            name = loc["name"]
            geo_id = loc.get("geo_id")

            print(f"\n[{i + 1}/{len(locs)}] ─── {name} ───")

            jobs = self._crawl_location(
                location=name,
                geo_id=geo_id,
                max_jobs=max_jobs_per_location,
                fetch_details=fetch_details,
                job_type=job_type,
            )

            all_jobs.extend(jobs)

            # Save to DB after each location (batch save)
            if self.save_to_db and jobs:
                saved = self._save_batch_to_db(jobs)
                print(f"  [{name}] {len(jobs)} new jobs → {saved} saved to DB | Total: {len(all_jobs)}")
            else:
                print(f"  [{name}] {len(jobs)} new jobs | Total: {len(all_jobs)}")

            # Longer pause between locations to avoid rate limit
            if i < len(locs) - 1:
                pause = random.uniform(3, 7)
                print(f"  Pausing {pause:.1f}s before next location...")
                time.sleep(pause)

        print(f"\n{'=' * 70}")
        print(f"  CRAWL COMPLETE")
        print(f"  Total unique jobs: {len(all_jobs)}")
        print(f"  Pages crawled: {self.stats['pages_crawled']}")
        print(f"  Duplicates skipped: {self.stats['duplicates_skipped']}")
        print(f"  Jobs saved to DB: {self.stats['jobs_saved_to_db']}")
        print(f"  Errors: {self.stats['errors']}")
        print(f"{'=' * 70}")

        return all_jobs

    def save_json(self, jobs, filepath):
        """Optional: save raw crawl data to JSON for backup/debugging."""
        output = {
            "crawl_metadata": {
                "timestamp": datetime.now().isoformat(),
                "total_jobs": len(jobs),
                "country": "India",
                "locations_crawled": len(self.LOCATIONS),
                "stats": self.stats,
            },
            "jobs": jobs,
        }
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(output, f, ensure_ascii=False, indent=2)
        print(f"\n📁 JSON backup: {len(jobs)} jobs → {filepath}")


def fetch_linkedin_jobs(max_per_city=None, details=True, tier="all", test=False, custom_locations=None, job_type="all") -> list[dict]:
    """
    Entry point for main.py pipeline integration.
    Returns list of DB-formatted jobs.
    """
    crawler = LinkedInIndiaCrawler(save_to_db=False)  # pipeline handles saving

    # Filter locations by tier or custom_locations
    if custom_locations:
        locs = custom_locations
    elif tier == "1":
        locs = crawler.LOCATIONS[:10]
    elif tier == "2":
        locs = crawler.LOCATIONS[:23]
    elif tier == "3":
        locs = crawler.LOCATIONS
    else:
        locs = crawler.LOCATIONS

    if test:
        locs = [{"name": "Bangalore", "geo_id": "105214831"}]
        max_per_city = 50

    raw_jobs = crawler.crawl_india(
        max_jobs_per_location=max_per_city,
        fetch_details=details,
        locations=locs,
        job_type=job_type,
    )

    # Return DB-formatted jobs for pipeline to upsert
    return [crawler._to_db_format(j) for j in raw_jobs if j.get("url")]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Crawl ALL LinkedIn India jobs — every role, every city. Saves to Supabase DB."
    )
    parser.add_argument(
        "--max-per-city", type=int, default=None,
        help="Max jobs per city (default: all available, ~1000 cap)"
    )
    parser.add_argument(
        "--details", action="store_true",
        help="Also fetch full job descriptions (MUCH slower)"
    )
    parser.add_argument(
        "--json", dest="json_output", default=None,
        help="Also save raw JSON backup to this file (e.g. --json backup.json)"
    )
    parser.add_argument(
        "--tier", choices=["1", "2", "3", "all"], default="all",
        help="Which city tiers to crawl (1=metros, 2=mid, 3=emerging, all=everything)"
    )
    parser.add_argument(
        "--test", action="store_true",
        help="Test mode: 1 location, 50 jobs"
    )
    args = parser.parse_args()

    # save_to_db=True → saves to Supabase after each location
    crawler = LinkedInIndiaCrawler(save_to_db=True)

    # Filter locations by tier
    if args.tier == "1":
        locs = crawler.LOCATIONS[:10]
    elif args.tier == "2":
        locs = crawler.LOCATIONS[:23]
    elif args.tier == "3":
        locs = crawler.LOCATIONS
    else:
        locs = crawler.LOCATIONS

    if args.test:
        print("[TEST MODE] 1 location, 50 jobs max\n")
        locs = [{"name": "Bangalore", "geo_id": "105214831"}]
        jobs = crawler.crawl_india(
            max_jobs_per_location=50,
            fetch_details=False,
            locations=locs,
        )
    else:
        jobs = crawler.crawl_india(
            max_jobs_per_location=args.max_per_city,
            fetch_details=args.details,
            locations=locs,
        )

    # Optional JSON backup
    if args.json_output:
        crawler.save_json(jobs, args.json_output)

    print(f"\n✅ {crawler.stats['jobs_saved_to_db']} jobs saved to Supabase database")
