import asyncio
import os
from pipeline import upsert_jobs, log_failed_crawl
from skills_extractor import extract_skills_batch
from dotenv import load_dotenv

from sources.greenhouse import fetch_greenhouse, INDIAN_STARTUPS_GREENHOUSE
from sources.lever import fetch_lever, INDIAN_STARTUPS_LEVER
from sources.ashby import fetch_ashby, INDIAN_STARTUPS_ASHBY
from sources.cutshort import fetch_cutshort
from sources.unstop import fetch_unstop
from sources.jsearch import fetch_all_jsearch
from sources.naukri import fetch_naukri_jobs
from sources.internshala import fetch_internshala_jobs
from sources.linkedin import fetch_linkedin_jobs

load_dotenv()

DAILY_LIMIT = 5000

# Target allocation per source
SOURCE_TARGETS = {
    "greenhouse": 400,
    "lever":      200,
    "ashby":      150,
    "cutshort":   200,
    "unstop":     200,
    "jsearch":    300,
    "internshala": 800,
    "naukri":     1500,
    "linkedin":   1250,
}
# Total = 5000

async def fetch_all_sources() -> dict:
    """Fetch from all sources, return dict with source name and jobs."""
    results = {}

    # Greenhouse
    print("\n[1/9] Greenhouse...")
    gh_results = await asyncio.gather(*[
        asyncio.to_thread(fetch_greenhouse, slug)
        for slug in INDIAN_STARTUPS_GREENHOUSE
    ])
    results["greenhouse"] = [j for jobs in gh_results for j in jobs]
    print(f"  Fetched: {len(results['greenhouse'])} (target: {SOURCE_TARGETS['greenhouse']})")

    # Lever
    print("\n[2/9] Lever...")
    lv_results = await asyncio.gather(*[
        asyncio.to_thread(fetch_lever, slug)
        for slug in INDIAN_STARTUPS_LEVER
    ])
    results["lever"] = [j for jobs in lv_results for j in jobs]
    print(f"  Fetched: {len(results['lever'])} (target: {SOURCE_TARGETS['lever']})")

    # Ashby
    print("\n[3/9] Ashby...")
    ash_results = await asyncio.gather(*[
        asyncio.to_thread(fetch_ashby, slug)
        for slug in INDIAN_STARTUPS_ASHBY
    ])
    results["ashby"] = [j for jobs in ash_results for j in jobs]
    print(f"  Fetched: {len(results['ashby'])} (target: {SOURCE_TARGETS['ashby']})")

    # Cutshort
    print("\n[4/9] Cutshort...")
    results["cutshort"] = await asyncio.to_thread(fetch_cutshort, 100)
    print(f"  Fetched: {len(results['cutshort'])} (target: {SOURCE_TARGETS['cutshort']})")

    # Unstop
    print("\n[5/9] Unstop...")
    results["unstop"] = await asyncio.to_thread(fetch_unstop, 10)
    print(f"  Fetched: {len(results['unstop'])} (target: {SOURCE_TARGETS['unstop']})")

    # JSearch
    print("\n[6/9] JSearch...")
    results["jsearch"] = await asyncio.to_thread(fetch_all_jsearch)
    print(f"  Fetched: {len(results['jsearch'])} (target: {SOURCE_TARGETS['jsearch']})")

    # Internshala
    print("\n[7/9] Internshala...")
    results["internshala"] = await fetch_internshala_jobs()
    print(f"  Fetched: {len(results['internshala'])} (target: {SOURCE_TARGETS['internshala']})")

    # Naukri
    print("\n[8/9] Naukri...")
    results["naukri"] = await asyncio.to_thread(fetch_naukri_jobs)
    print(f"  Fetched: {len(results['naukri'])} (target: {SOURCE_TARGETS['naukri']})")

    # LinkedIn
    print("\n[9/9] LinkedIn...")
    results["linkedin"] = await asyncio.to_thread(fetch_linkedin_jobs, None, False, "1")
    print(f"  Fetched: {len(results['linkedin'])} (target: {SOURCE_TARGETS['linkedin']})")

    return results

def smart_select(results: dict) -> list:
    """
    Select jobs intelligently:
    1. Take up to target from each source
    2. Calculate leftover quota from underperforming sources
    3. Redistribute leftover to overperforming sources
    """
    selected = []
    leftover_quota = 0
    overflow = {}  # sources that have more than target

    # Step 1: Take up to target from each source
    for source, jobs in results.items():
        target = SOURCE_TARGETS.get(source, 0)
        taken = jobs[:target]
        selected.extend(taken)

        if len(jobs) < target:
            # Underperformed — add unused quota to leftover
            leftover_quota += (target - len(jobs))
            print(f"  {source}: {len(jobs)}/{target} — {target - len(jobs)} quota unused")
        else:
            # Overperformed — save extras for redistribution
            overflow[source] = jobs[target:]
            print(f"  {source}: {len(jobs)}/{target} — {len(jobs) - target} extra available")

    print(f"\nLeftover quota: {leftover_quota}")

    # Step 2: Redistribute leftover quota to overflow sources
    if leftover_quota > 0 and overflow:
        print(f"Redistributing {leftover_quota} slots to overflow sources...")
        per_source = leftover_quota // len(overflow)
        remainder = leftover_quota % len(overflow)

        for i, (source, extra_jobs) in enumerate(overflow.items()):
            extra_quota = per_source + (1 if i < remainder else 0)
            bonus = extra_jobs[:extra_quota]
            selected.extend(bonus)
            print(f"  +{len(bonus)} from {source}")

    print(f"\nFinal selection: {len(selected)} jobs")
    return selected[:DAILY_LIMIT]

async def crawl_all():
    print("="*50)
    print(f"Jobtrue Crawler — Target: {DAILY_LIMIT} jobs/day")
    print("="*50)

    # Fetch from all sources
    results = await fetch_all_sources()

    # Smart selection with redistribution
    print("\n" + "="*50)
    print("Smart Selection + Redistribution")
    print("="*50)
    final_jobs = smart_select(results)

    # Save to DB
    print(f"\nSaving {len(final_jobs)} jobs to DB...")
    saved_ids = upsert_jobs(final_jobs)
    print(f"Saved: {len(saved_ids)} unique jobs")

    # Extract skills
    if saved_ids:
        print("\nExtracting skills for new jobs...")
        from supabase import create_client
        supabase = create_client(
            os.environ["SUPABASE_URL"],
            os.environ["SUPABASE_SERVICE_ROLE_KEY"]
        )
        new_jobs_result = supabase.table("jobs")            .select("id,title,description")            .in_("id", saved_ids[:200])            .is_("skills_required", "null")            .execute()
        if new_jobs_result.data:
            await extract_skills_batch(new_jobs_result.data)
            print(f"  Skills extracted: {len(new_jobs_result.data)} jobs")

    # Summary
    print("\n" + "="*50)
    print("CRAWL SUMMARY")
    print("="*50)
    for source, jobs in results.items():
        target = SOURCE_TARGETS.get(source, 0)
        status = "✅" if len(jobs) >= target else "⚠️"
        print(f"  {status} {source}: {len(jobs)} fetched (target: {target})")
    print(f"\n  Total saved: {len(saved_ids)}")
    print("="*50)

if __name__ == "__main__":
    asyncio.run(crawl_all())
