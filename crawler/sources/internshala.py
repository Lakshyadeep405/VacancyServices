import asyncio
import sys
import random
import os
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from detail_fetcher import enrich_jobs_with_details
from job_filter import is_bpo_or_calling_or_chat_job

INTERNSHALA_INTERNSHIP_URLS = [
    # Tech Internships
    "https://internshala.com/internships/software-development-internship",
    "https://internshala.com/internships/web-development-internship",
    "https://internshala.com/internships/data-science-internship",
    "https://internshala.com/internships/android-app-development-internship",
    "https://internshala.com/internships/machine-learning-internship",
    "https://internshala.com/internships/computer-science-internship",
    # Business
    "https://internshala.com/internships/marketing-internship",
    "https://internshala.com/internships/business-development-internship",
    "https://internshala.com/internships/sales-internship",
    "https://internshala.com/internships/operations-internship",
    "https://internshala.com/internships/management-internship",
    "https://internshala.com/internships/event-management-internship",
    # Finance
    "https://internshala.com/internships/finance-internship",
    "https://internshala.com/internships/accounting-internship",
    "https://internshala.com/internships/banking-internship",
    # HR
    "https://internshala.com/internships/human-resources-internship",
    "https://internshala.com/internships/recruitment-internship",
    # Design & Creative
    "https://internshala.com/internships/design-internship",
    "https://internshala.com/internships/graphic-design-internship",
    "https://internshala.com/internships/ui-ux-internship",
    "https://internshala.com/internships/video-editing-internship",
    "https://internshala.com/internships/photography-internship",
    # Content & Media
    "https://internshala.com/internships/content-writing-internship",
    "https://internshala.com/internships/social-media-marketing-internship",
    "https://internshala.com/internships/journalism-internship",
    "https://internshala.com/internships/public-relations-internship",
    # Engineering
    "https://internshala.com/internships/mechanical-engineering-internship",
    "https://internshala.com/internships/civil-engineering-internship",
    "https://internshala.com/internships/electrical-engineering-internship",
    "https://internshala.com/internships/chemical-engineering-internship",
    # Healthcare & Science
    "https://internshala.com/internships/healthcare-internship",
    "https://internshala.com/internships/biotechnology-internship",
    "https://internshala.com/internships/pharmacy-internship",
    "https://internshala.com/internships/psychology-internship",
    # Legal & Research
    "https://internshala.com/internships/legal-internship",
    "https://internshala.com/internships/research-internship",
    "https://internshala.com/internships/teaching-internship",
]

INTERNSHALA_JOB_URLS = [
    # Full time jobs
    "https://internshala.com/jobs/computer-science-jobs",
    "https://internshala.com/jobs/marketing-jobs",
    "https://internshala.com/jobs/finance-jobs",
    "https://internshala.com/jobs/human-resources-jobs",
    "https://internshala.com/jobs/sales-jobs",
    "https://internshala.com/jobs/operations-jobs",
    "https://internshala.com/jobs/design-jobs",
    "https://internshala.com/jobs/content-writing-jobs",
    "https://internshala.com/jobs/engineering-jobs",
    "https://internshala.com/jobs/teaching-jobs",
    "https://internshala.com/jobs/accounting-jobs",
    "https://internshala.com/jobs/legal-jobs",
    "https://internshala.com/jobs/healthcare-jobs",
    "https://internshala.com/jobs/banking-jobs",
    "https://internshala.com/jobs/logistics-jobs",
    "https://internshala.com/jobs/retail-jobs",
    "https://internshala.com/jobs/hospitality-jobs",
    "https://internshala.com/jobs/media-jobs",
    "https://internshala.com/jobs/research-jobs",
]

INTERNSHALA_URLS = INTERNSHALA_INTERNSHIP_URLS + INTERNSHALA_JOB_URLS

async def scrape_internshala_page(page, url: str, seen_urls: set) -> list[dict]:
    jobs = []
    try:
        await page.goto(url, wait_until="networkidle", timeout=25000)

        # FIX: Updated selectors for Internshala's current HTML structure.
        # Old selector '.internship_meta' no longer exists → caused 0 results silently.
        # New selectors target the individual listing card containers.
        data = await page.evaluate("""() => {
            // Try multiple container selectors (Internshala updates their classes periodically)
            let cards = document.querySelectorAll(
                '.individual_internship, [id^="internship_"], [id^="job_"], .internship-item'
            );

            // Fallback: grab any card that has an internship/job link
            if (!cards.length) {
                cards = document.querySelectorAll(
                    'div[class*="internship"], div[class*="job-card"], div[class*="listing"]'
                );
            }

            return Array.from(cards).map(card => {
                // Title selectors — order from most specific to least
                const title =
                    card.querySelector('.job-internship-name a, .profile a, h3 a, .title a, h3, .profile') ||
                    card.querySelector('[class*="title"], [class*="profile"]');

                // Company
                const company =
                    card.querySelector('.company-name a, .company-name, .company_name a, .company_name, .company a, .heading_6 a');

                // Location
                const location =
                    card.querySelector('#location_names, .locations span, .location_link, [class*="location"] span');

                // Link — try the heading link first, then any internship/job detail link
                const link =
                    (title && title.tagName === 'A' ? title : null) ||
                    card.querySelector('a[href*="/internship/detail/"], a[href*="/job/detail/"], a.view_detail_button');

                return {
                    title: title ? title.textContent.replace(/\\s+/g, ' ').trim() : null,
                    company: company ? company.textContent.replace(/\\s+/g, ' ').trim() : null,
                    city: location ? location.textContent.replace(/\\s+/g, ' ').trim() : 'India',
                    href: link ? link.getAttribute('href') : null,
                };
            });
        }""")

        for item in data:
            if not item.get('title') or not item.get('href'):
                continue
            # Filter out BPO, Calling, and Chat Process roles early
            is_excluded, reason = is_bpo_or_calling_or_chat_job({"title": item.get('title')})
            if is_excluded:
                continue
            href = item['href']
            apply_url = f"https://internshala.com{href}" if href.startswith('/') else href
            if apply_url in seen_urls:
                continue
            seen_urls.add(apply_url)
            is_intern = "/internship" in url.lower() or "/internship" in href.lower() or "intern" in (item['title'] or "").lower()
            jobs.append({
                "title": item['title'],
                "company": item['company'] or 'Unknown',
                "city": item['city'] or 'India',
                "description": "",
                "apply_url": apply_url,
                "source": "internshala",
                "source_type": "crawled",
                "job_type": "internship" if is_intern else "job",
                "employment_type": "Internship" if is_intern else "Full-time",
                "is_active": True
            })
    except Exception as e:
        print(f"  Failed {url.split('/')[-1]}: {e}")
    return jobs

async def fetch_internshala_jobs(limit: int = 800, location: str = None, job_type: str = "all", enrich: bool = False) -> list[dict]:
    all_jobs = []
    seen_urls = set()

    if location:
        loc_slug = location.lower().replace(" ", "-")
        if job_type == "internships":
            target_urls = [f"https://internshala.com/internships/internship-in-{loc_slug}"]
        elif job_type == "jobs":
            target_urls = [f"https://internshala.com/jobs/jobs-in-{loc_slug}"]
        else:
            target_urls = [
                f"https://internshala.com/internships/internship-in-{loc_slug}",
                f"https://internshala.com/jobs/jobs-in-{loc_slug}",
            ]
    else:
        if job_type == "internships":
            target_urls = list(INTERNSHALA_INTERNSHIP_URLS)
        elif job_type == "jobs":
            target_urls = list(INTERNSHALA_JOB_URLS)
        else:
            target_urls = list(INTERNSHALA_URLS)
        random.shuffle(target_urls)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
        )
        await context.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2,mp4}", lambda route: route.abort())
        page = await context.new_page()

        for url in target_urls:
            if len(all_jobs) >= limit:
                break
                
            jobs = await scrape_internshala_page(page, url, seen_urls)
            if jobs:
                print(f"  {url.split('/')[-1]}: {len(jobs)} jobs | Total: {len(all_jobs) + len(jobs)}/{limit}")
            all_jobs.extend(jobs)

        await browser.close()

    print(f"  Internshala listings ({job_type}): {len(all_jobs)} unique listings")
    
    # Trim slight overflow
    if len(all_jobs) > limit:
        all_jobs = all_jobs[:limit]

    # Enrich with full details if explicitly requested
    if enrich and all_jobs:
        print(f"  Enriching {len(all_jobs)} jobs with detail pages...")
        all_jobs = await enrich_jobs_with_details(all_jobs, source="internshala")
    print(f"  Internshala total: {len(all_jobs)} jobs")
    return all_jobs
