"""
test_crawlers.py
────────────────
Tests every crawler source with a small sample.
Run: python3 test_crawlers.py
"""

import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

PASS = "✅"
FAIL = "❌"
WARN = "⚠️ "

results = []

def report(name, passed, detail=""):
    icon = PASS if passed else FAIL
    msg = f"  {icon} {name}"
    if detail:
        msg += f" — {detail}"
    print(msg)
    results.append((name, passed))


# ─────────────────────────────────────────────────────────────
# 1. GREENHOUSE
# ─────────────────────────────────────────────────────────────
def test_greenhouse():
    print("\n[1] Greenhouse API")
    try:
        from sources.greenhouse import fetch_greenhouse
        jobs = fetch_greenhouse("postman")   # Postman is on Greenhouse
        if not jobs:
            report("Greenhouse fetch", False, "No jobs returned")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        has_title = bool(j.get("title"))
        has_url   = bool(j.get("apply_url"))
        report("Returns jobs", True, f"{len(jobs)} jobs found")
        report("Has title",   has_title, j.get("title","")[:50])
        report("Has apply_url", has_url, j.get("apply_url","")[:60])
        report("Full description", desc_len > 200, f"{desc_len} chars")
        if desc_len <= 200:
            print(f"    Description preview: {j.get('description','')[:100]}")
    except Exception as e:
        report("Greenhouse", False, str(e))


# ─────────────────────────────────────────────────────────────
# 2. LEVER
# ─────────────────────────────────────────────────────────────
def test_lever():
    print("\n[2] Lever API")
    try:
        from sources.lever import fetch_lever
        jobs = fetch_lever("darwinbox")
        if not jobs:
            report("Lever fetch (darwinbox)", False, "No jobs — trying another company")
            jobs = fetch_lever("clevertap")
        if not jobs:
            report("Lever fetch", False, "No jobs returned from any company")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        report("Returns jobs", True, f"{len(jobs)} jobs found")
        report("Has title",   bool(j.get("title")), j.get("title","")[:50])
        report("Full description", desc_len > 200, f"{desc_len} chars")
    except Exception as e:
        report("Lever", False, str(e))


# ─────────────────────────────────────────────────────────────
# 3. ASHBY
# ─────────────────────────────────────────────────────────────
def test_ashby():
    print("\n[3] Ashby API")
    try:
        from sources.ashby import fetch_ashby
        jobs = fetch_ashby("setu")
        if not jobs:
            report("Ashby fetch (setu)", False, "No jobs — trying another")
            jobs = fetch_ashby("jupiter")
        if not jobs:
            report("Ashby fetch", False, "No jobs returned")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        report("Returns jobs", True, f"{len(jobs)} jobs found")
        report("Has title",   bool(j.get("title")), j.get("title","")[:50])
        report("Has city field", "city" in j, str(j.get("city")))
        report("Full description", desc_len > 100, f"{desc_len} chars")
    except Exception as e:
        report("Ashby", False, str(e))


# ─────────────────────────────────────────────────────────────
# 4. CUTSHORT
# ─────────────────────────────────────────────────────────────
def test_cutshort():
    print("\n[4] Cutshort API")
    try:
        from sources.cutshort import fetch_cutshort
        jobs = fetch_cutshort(limit=5)
        if not jobs:
            report("Cutshort fetch", False, "No jobs returned")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        skills   = j.get("skills_required", [])
        report("Returns jobs",    True,       f"{len(jobs)} jobs")
        report("Has title",       bool(j.get("title")), j.get("title","")[:50])
        report("Has skills_required", bool(skills), str(skills[:3]))
        report("Full description", desc_len > 200, f"{desc_len} chars")
        report("Has city field",  "city" in j, str(j.get("city")))
    except Exception as e:
        report("Cutshort", False, str(e))


# ─────────────────────────────────────────────────────────────
# 5. UNSTOP
# ─────────────────────────────────────────────────────────────
def test_unstop():
    print("\n[5] Unstop API")
    try:
        from sources.unstop import fetch_unstop
        jobs = fetch_unstop(pages=1)   # just 1 page for testing
        if not jobs:
            report("Unstop fetch", False, "No jobs returned")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        report("Returns jobs",    True,       f"{len(jobs)} jobs")
        report("Has title",       bool(j.get("title")), j.get("title","")[:50])
        report("Full description", desc_len > 0, f"{desc_len} chars")
    except Exception as e:
        report("Unstop", False, str(e))


# ─────────────────────────────────────────────────────────────
# 6. APNA
# ─────────────────────────────────────────────────────────────
def test_apna():
    print("\n[6] Apna API")
    try:
        from sources.apna import fetch_apna_jobs
        jobs = fetch_apna_jobs()
        if not jobs:
            report("Apna fetch", False, "No jobs — API may require auth")
            return
        j = jobs[0]
        desc_len = len(j.get("description", ""))
        report("Returns jobs",    True,       f"{len(jobs)} jobs")
        report("Has title",       bool(j.get("title")), j.get("title","")[:50])
        report("Full description", desc_len > 0, f"{desc_len} chars")
    except Exception as e:
        report("Apna", False, str(e))


# ─────────────────────────────────────────────────────────────
# 7. DETAIL FETCHER (stealth + Wayback + AI)
# ─────────────────────────────────────────────────────────────
async def test_detail_fetcher():
    print("\n[7] Detail Fetcher (Stealth + Wayback + AI)")
    try:
        from detail_fetcher import fetch_job_details, enrich_jobs_with_details
        from playwright.async_api import async_playwright

        # Test with a real Naukri job URL
        test_url = "https://www.naukri.com/job-listings-python-developer-bangalore-1-3-years-120250101500001"

        print(f"  Testing stealth fetch on Naukri...")
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(headless=True, args=[
                "--no-sandbox",
                "--disable-blink-features=AutomationControlled",
            ])
            detail = await fetch_job_details(test_url, source="naukri", browser=browser)
            await browser.close()

        if detail:
            desc_len = len(detail.get("description", ""))
            report("Stealth fetch returns data", True, f"Fields: {list(detail.keys())}")
            report("Has description", desc_len > 0, f"{desc_len} chars")
        else:
            # Wayback Machine test
            print(f"  Live page blocked — testing Wayback Machine fallback...")
            from detail_fetcher import _wayback_url
            wb = _wayback_url("https://www.naukri.com/job-listings-python-developer-bangalore")
            report("Wayback Machine fallback", wb is not None, str(wb)[:80] if wb else "No snapshot")

    except Exception as e:
        report("Detail Fetcher", False, str(e))


# ─────────────────────────────────────────────────────────────
# 8. LINKEDIN (test mode — 1 city, 5 jobs, NO details for speed)
# ─────────────────────────────────────────────────────────────
def test_linkedin():
    print("\n[8] LinkedIn Crawler (test: Bangalore, 5 jobs, no detail fetch)")
    try:
        from linkedin_crawler import fetch_linkedin_jobs
        jobs = fetch_linkedin_jobs(max_per_city=5, details=False, test=True)
        if not jobs:
            report("LinkedIn fetch", False, "No jobs returned")
            return
        j = jobs[0]
        report("Returns jobs",    True,       f"{len(jobs)} jobs")
        report("Has title",       bool(j.get("title")), j.get("title","")[:50])
        report("Has apply_url",   bool(j.get("apply_url")), j.get("apply_url","")[:60])
        report("Has city",         bool(j.get("city")),  str(j.get("city")))
        desc_len = len(j.get("description", ""))
        report("Has description",  desc_len > 0, f"{desc_len} chars (no detail fetch in test)")
    except Exception as e:
        report("LinkedIn", False, str(e))


# ─────────────────────────────────────────────────────────────
# 9. SKILLS EXTRACTOR (test with 2 fake jobs)
# ─────────────────────────────────────────────────────────────
async def test_skills_extractor():
    print("\n[9] Skills Extractor (Gemini)")
    try:
        from skills_extractor import extract_skills_for_job

        fake_job = {
            "id": "test-001",
            "title": "Senior Python Developer",
            "description": "We are looking for a Senior Python Developer with 3+ years of experience in Django, FastAPI, PostgreSQL, and AWS. Must have experience with Docker, CI/CD pipelines, and REST API design."
        }

        skills = await extract_skills_for_job(fake_job)
        report("Skills extractor works",  bool(skills), str(skills[:5]))
        report("Returns list",            isinstance(skills, list), str(type(skills)))
        report("Has expected skills",     any("python" in s.lower() for s in skills), str(skills))
    except Exception as e:
        report("Skills Extractor", False, str(e))


# ─────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────
async def main():
    print("=" * 60)
    print("  VACANCYSERVICES CRAWLER — FULL TEST SUITE")
    print("=" * 60)

    # Sync tests
    test_greenhouse()
    test_lever()
    test_ashby()
    test_cutshort()
    test_unstop()
    test_apna()
    test_linkedin()

    # Async tests
    await test_detail_fetcher()
    await test_skills_extractor()

    # Summary
    print("\n" + "=" * 60)
    passed = sum(1 for _, p in results if p)
    failed = sum(1 for _, p in results if not p)
    print(f"  RESULTS: {passed} passed  |  {failed} failed  |  {len(results)} total")
    print("=" * 60)

    if failed > 0:
        print("\n  Failed tests:")
        for name, p in results:
            if not p:
                print(f"    ❌ {name}")


if __name__ == "__main__":
    asyncio.run(main())
