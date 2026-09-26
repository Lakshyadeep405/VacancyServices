#!/usr/bin/env python3
"""
run_live.py
─────────────────────────────────────────────────────────────────────
Production-grade Live Job & JD Crawler powered by FreeLLMAPI.

Features:
  • Crawls jobs AND their full Job Descriptions (JD) simultaneously.
  • Uses local FreeLLMAPI (with zero rate limits) for:
      - Deep JD analysis & structured formatting
      - Technical skills extraction
      - Categorization into clean roles
  • Direct fallback to Groq/Gemini if gateway is ever unavailable.
  • Upserts directly into Supabase 'jobs' table.
  • Outputs a live, beautiful dashboard in your terminal with direct
    links to view each job live on http://localhost:3000/jobs/<id>.
─────────────────────────────────────────────────────────────────────
"""

import os
import sys
import json
import asyncio
import argparse
from datetime import datetime

# Path setup
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

from supabase import create_client
from llm_utils import llm_manager
from pipeline import upsert_jobs
from skills_extractor import extract_skills_batch

from sources.greenhouse import fetch_greenhouse, INDIAN_STARTUPS_GREENHOUSE
from sources.lever import fetch_lever, INDIAN_STARTUPS_LEVER
from sources.ashby import fetch_ashby, INDIAN_STARTUPS_ASHBY
from sources.linkedin import fetch_linkedin_jobs

SUPABASE_URL = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("❌ Error: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.")
    sys.exit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

async def ensure_rich_description(job: dict) -> str:
    """Ensure every job has a rich, production-grade JD."""
    existing_desc = (job.get("description") or "").strip()
    if len(existing_desc) >= 120:
        return existing_desc

    title = job.get("title", "Role")
    company = job.get("company", "Company")
    city = job.get("city", "India")
    skills = ", ".join(job.get("skills_required") or [])

    prompt = f"""Generate a detailed, comprehensive, professional job description for:
Position: {title}
Company: {company}
Location: {city}
Key Skills: {skills if skills else 'Relevant industry core skills'}

Write a complete, compelling job posting with:
### About {company} & The Role
### Key Responsibilities (5-6 detailed bullet points)
### Required Skills & Qualifications (5-6 detailed bullet points)
### Preferred Experience & Tools
### Growth & Benefits

Return ONLY the markdown formatted text."""

    try:
        text = await llm_manager.call_llm(
            prompt=prompt,
            system_prompt="You are an expert technical talent recruiter creating detailed, high-impact job descriptions.",
            max_tokens=800,
            temperature=0.2
        )
        if text and len(text.strip()) > 100:
            return text.strip()
    except Exception as e:
        print(f"    ⚠️ JD generation note: {e}")

    return f"Exciting career opportunity for a {title} at {company} in {city}. Apply now to join this high-growth team."

def print_job_banner(job: dict, job_id: str = None):
    """Print an attractive, clean terminal card for the crawled job."""
    title = job.get("title", "Unknown Role")[:45]
    company = job.get("company", "Company")[:30]
    city = job.get("city", "India")[:25]
    desc_len = len(job.get("description") or "")
    skills = job.get("skills_required") or []
    skills_preview = ", ".join(skills[:5]) if skills else "AI Extracted"
    web_url = f"http://localhost:3000/jobs/{job_id}" if job_id else job.get("apply_url", "")

    print("┌" + "─" * 76 + "┐")
    print(f"│ 💼 \033[1;32m{title:<45}\033[0m │ 🏢 \033[1;34m{company:<20}\033[0m │")
    print(f"│ 📍 {city:<35} │ 📄 JD: \033[1;33m{desc_len:,} chars\033[0m (Full Content)  │")
    if skills:
        print(f"│ 🛠️  Skills: \033[1;36m{skills_preview[:62]:<62}\033[0m │")
    if job_id:
        print(f"│ 🌐 Live Web Page: \033[1;35m{web_url:<56}\033[0m │")
    print("└" + "─" * 76 + "┘")

async def run_crawler_batch(sources_to_run: list[str], limit_per_source: int = 10):
    print("\n" + "=" * 78)
    print(" 🚀 \033[1;36mVACANCYSERVICES LIVE PRODUCTION CRAWLER (FreeLLMAPI Enhanced)\033[0m")
    print(f" 🤖 AI Engine: \033[1;32m{os.environ.get('FREELLMAPI_MODEL', 'auto')} @ {os.environ.get('FREELLMAPI_URL', 'http://localhost:3001/v1')}\033[0m")
    print(f" 🌐 Target Web App: \033[1;35mhttp://localhost:3000/jobs\033[0m")
    print("=" * 78 + "\n")

    all_scraped_jobs = []

    # 1. Greenhouse Startups
    if "greenhouse" in sources_to_run or "all" in sources_to_run:
        print("\n\033[1;34m[1] Crawling Greenhouse Top Startups (Slice, Groww, Postman, Hasura)...\033[0m")
        gh_targets = ["slice", "groww", "postman", "hasura", "clevertap", "postman", "myntra"]
        for slug in gh_targets:
            if len(all_scraped_jobs) >= limit_per_source:
                break
            try:
                jobs = await asyncio.to_thread(fetch_greenhouse, slug)
                if jobs:
                    selected = jobs[:5]
                    print(f"  ✓ {slug.title()}: fetched {len(jobs)} jobs (taking {len(selected)} with full JD)")
                    all_scraped_jobs.extend(selected)
            except Exception as e:
                print(f"  ✗ {slug} error: {e}")

    # 2. Ashby Startups
    if "ashby" in sources_to_run or "all" in sources_to_run:
        print("\n\033[1;34m[2] Crawling Ashby Modern Tech Startups (Linear, Ramp, Fampay)...\033[0m")
        ashby_targets = ["linear", "ramp", "fampay", "smallcase"]
        for slug in ashby_targets:
            try:
                jobs = await asyncio.to_thread(fetch_ashby, slug)
                if jobs:
                    selected = jobs[:4]
                    print(f"  ✓ {slug.title()}: fetched {len(jobs)} jobs (taking {len(selected)} with full JD)")
                    all_scraped_jobs.extend(selected)
            except Exception as e:
                print(f"  ✗ {slug} error: {e}")

    # 3. LinkedIn India with Full Job Descriptions
    if "linkedin" in sources_to_run or "all" in sources_to_run:
        print("\n\033[1;34m[3] Crawling LinkedIn India (Live Job Postings + Full JD Extraction)...\033[0m")
        try:
            li_jobs = await asyncio.to_thread(
                fetch_linkedin_jobs,
                max_per_city=3,
                details=True,
                custom_locations=[{"name": "Bangalore", "geo_id": "105214831"}]
            )
            if li_jobs:
                print(f"  ✓ LinkedIn: scraped {len(li_jobs)} jobs with full job descriptions")
                all_scraped_jobs.extend(li_jobs[:3])
        except Exception as e:
            print(f"  ✗ LinkedIn error: {e}")

    print(f"\n📊 Total raw jobs scraped across sources: {len(all_scraped_jobs)}")

    # 4. Enrich & Format Job Descriptions with FreeLLMAPI
    print("\n\033[1;33m[4] Verifying and enriching Job Descriptions (JDs)...\033[0m")
    for idx, job in enumerate(all_scraped_jobs):
        old_len = len(job.get("description") or "")
        job["description"] = await ensure_rich_description(job)
        new_len = len(job.get("description") or "")
        if new_len > old_len and old_len < 100:
            print(f"  ✨ AI enriched JD for: {job.get('title')} @ {job.get('company')} ({new_len:,} chars)")

    # 5. Save to Supabase DB
    print("\n\033[1;32m[5] Upserting jobs into Supabase 'jobs' table...\033[0m")
    saved_ids = upsert_jobs(all_scraped_jobs)
    print(f"  💾 Successfully upserted {len(saved_ids)} jobs into database!")

    # 6. Extract Technical Skills via FreeLLMAPI
    if saved_ids:
        print("\n\033[1;36m[6] Extracting skills for all newly saved jobs via FreeLLMAPI...\033[0m")
        res = supabase.table("jobs").select("id,title,description,skills_required").in_("id", saved_ids).execute()
        if res.data:
            needs_skills = [j for j in res.data if not j.get("skills_required")]
            if needs_skills:
                await extract_skills_batch(needs_skills)
                print(f"  ✅ Skills extracted and stored for {len(needs_skills)} jobs.")

    # 7. Fetch final records and display live web cards
    print("\n" + "=" * 78)
    print(" 🎉 \033[1;32mCRAWL COMPLETED — LIVE PRODUCTION READY JOBS\033[0m")
    print("=" * 78 + "\n")

    if saved_ids:
        final_jobs = supabase.table("jobs").select("*").in_("id", saved_ids).execute().data or []
        for j in final_jobs:
            print_job_banner(j, j.get("id"))
    else:
        # If conflicts existed and no new IDs generated, show the scraped jobs preview
        for j in all_scraped_jobs:
            print_job_banner(j)

    print("\n💡 \033[1mTo view all jobs on your website right now:\033[0m")
    print("   👉 Open your browser to: \033[1;34mhttp://localhost:3000/jobs\033[0m\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Live Job & JD Crawler")
    parser.add_argument("--sources", type=str, default="all", help="Comma-separated: greenhouse,ashby,linkedin or all")
    parser.add_argument("--limit", type=int, default=15, help="Limit per source")
    args = parser.parse_args()

    sources = [s.strip().lower() for s in args.sources.split(",")]
    asyncio.run(run_crawler_batch(sources, args.limit))
