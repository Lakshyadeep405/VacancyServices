import socket

# Force IPv4 resolution to eliminate macOS IPv6 DNS connection timeouts
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_first_getaddrinfo(*args, **kwargs):
    responses = _orig_getaddrinfo(*args, **kwargs)
    ipv4 = [r for r in responses if r[0] == socket.AF_INET]
    return ipv4 if ipv4 else responses
socket.getaddrinfo = _ipv4_first_getaddrinfo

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
from sources.jsearch import fetch_all_jsearch, fetch_jsearch
from sources.naukri import fetch_naukri_jobs
from sources.internshala import fetch_internshala_jobs
from sources.linkedin import fetch_linkedin_jobs

load_dotenv()

DAILY_LIMIT = 10000
 
# Target allocation per source (Optimized for high volume)
SOURCE_TARGETS = {
    "greenhouse": 800,
    "lever":      500,
    "ashby":      300,
    "cutshort":   500,
    "unstop":     1500,
    "jsearch":    500,
    "internshala": 2000,
    "naukri":     1500,
    "linkedin":   1500,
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
    results["naukri"] = await fetch_naukri_jobs()
    print(f"  Fetched: {len(results['naukri'])} (target: {SOURCE_TARGETS['naukri']})")

    # LinkedIn
    print("\n[9/9] LinkedIn...")
    results["linkedin"] = await asyncio.to_thread(fetch_linkedin_jobs, None, True, "1")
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

import argparse

async def crawl_all(target_source: str = None, target_location: str = None, target_type: str = "all"):
    print("="*50)
    print(f"VacancyServices Crawler — Mode: {target_type.upper()} {'(Source: ' + target_source + ')' if target_source else 'All Sources'} {'(Location: ' + target_location + ')' if target_location else '(All India)'}")
    print("="*50)

    # Define sources based on whether target_type is jobs, internships, or all
    if target_location:
        loc_lower = target_location.lower()
        from sources.linkedin import LinkedInIndiaCrawler
        geo_id = None
        for item in LinkedInIndiaCrawler.LOCATIONS:
            if item.get("name", "").lower() == loc_lower:
                geo_id = item.get("geo_id")
                break
        linkedin_loc = [{"name": target_location.title()}]
        if geo_id:
            linkedin_loc[0]["geo_id"] = geo_id

        sources = [
            ("Naukri",     lambda: fetch_naukri_jobs(limit=100, locations=[loc_lower], job_type=target_type)),
            ("LinkedIn",   lambda: asyncio.to_thread(fetch_linkedin_jobs, 100, False, "all", False, linkedin_loc, target_type)),
            ("Internshala",lambda: fetch_internshala_jobs(limit=100, location=target_location, job_type=target_type)),
            ("JSearch",    lambda: asyncio.to_thread(fetch_all_jsearch, target_type) if not target_location else asyncio.to_thread(fetch_jsearch, f"{'internships' if target_type == 'internships' else 'jobs'} in {target_location} India", 5, target_type)),
        ]
    else:
        if target_type == "internships":
            sources = [
                ("Internshala",lambda: fetch_internshala_jobs(limit=600, job_type="internships")),
                ("Unstop",     lambda: asyncio.to_thread(fetch_unstop, 25, "internships")),
                ("LinkedIn",   lambda: asyncio.to_thread(fetch_linkedin_jobs, 30, True, "1", False, None, "internships")),
                ("Naukri",     lambda: fetch_naukri_jobs(limit=400, job_type="internships")),
                ("JSearch",    lambda: asyncio.to_thread(fetch_all_jsearch, "internships")),
            ]
        elif target_type == "jobs":
            sources = [
                ("Greenhouse", lambda: asyncio.gather(*[asyncio.to_thread(fetch_greenhouse, slug) for slug in INDIAN_STARTUPS_GREENHOUSE])),
                ("Ashby",      lambda: asyncio.gather(*[asyncio.to_thread(fetch_ashby, slug) for slug in INDIAN_STARTUPS_ASHBY])),
                ("Lever",      lambda: asyncio.gather(*[asyncio.to_thread(fetch_lever, slug) for slug in INDIAN_STARTUPS_LEVER])),
                ("LinkedIn",   lambda: asyncio.to_thread(fetch_linkedin_jobs, 30, True, "1", False, None, "jobs")),
                ("Cutshort",   lambda: asyncio.to_thread(fetch_cutshort, 300)),
                ("Unstop",     lambda: asyncio.to_thread(fetch_unstop, 25, "jobs")),
                ("Internshala",lambda: fetch_internshala_jobs(limit=500, job_type="jobs")),
                ("Naukri",     lambda: fetch_naukri_jobs(limit=400, job_type="jobs")),
                ("JSearch",    lambda: asyncio.to_thread(fetch_all_jsearch, "jobs")),
            ]
        else: # "all"
            sources = [
                ("Greenhouse", lambda: asyncio.gather(*[asyncio.to_thread(fetch_greenhouse, slug) for slug in INDIAN_STARTUPS_GREENHOUSE])),
                ("Ashby",      lambda: asyncio.gather(*[asyncio.to_thread(fetch_ashby, slug) for slug in INDIAN_STARTUPS_ASHBY])),
                ("Lever",      lambda: asyncio.gather(*[asyncio.to_thread(fetch_lever, slug) for slug in INDIAN_STARTUPS_LEVER])),
                ("LinkedIn",   lambda: asyncio.to_thread(fetch_linkedin_jobs, 30, True, "1")),
                ("Cutshort",   lambda: asyncio.to_thread(fetch_cutshort, 300)),
                ("Unstop",     lambda: asyncio.to_thread(fetch_unstop, 25, "all")),
                ("JSearch",    lambda: asyncio.to_thread(fetch_all_jsearch, "all")),
                ("Internshala",lambda: fetch_internshala_jobs(limit=600, job_type="all")),
                ("Naukri",     lambda: fetch_naukri_jobs(limit=500, job_type="all")),
            ]

    # Handle cloud cleanup job (Enricher)
    async def run_enricher():
        print("\n[Cloud Cleanup] Starting Backlog Enrichment...")
        from pipeline import supabase
        result = supabase.table("jobs").select("id,title,description").is_("skills_required", "null").limit(1500).execute()
        if result.data:
            print(f"  Fixing {len(result.data)} old jobs...")
            await extract_skills_batch(result.data)
            print("  ✅ Cleanup complete.")
        else:
            print("  No backlog found.")

    if target_source == "Backlog-Enricher":
        await run_enricher()
        return

    # Filter sources if a target is provided (e.g. for parallel GitHub jobs)
    if target_source:
        sources = [s for s in sources if s[0].lower() == target_source.lower()]
        if not sources:
            print(f"  ❌ Source '{target_source}' not found!")
            return

    total_saved = 0

    for name, fetch_fn in sources:
        print(f"\n[{name}] Starting crawl ({target_type})...")
        try:
            # 1. Fetch
            jobs = await fetch_fn()
            
            # Handle list of lists from Greenhouse/Lever/Ashby
            if isinstance(jobs, (list, tuple)) and jobs and isinstance(jobs[0], list):
                jobs = [j for sublist in jobs for j in sublist]

            if not jobs:
                print(f"  No listings found for {name}")
                continue

            print(f"  Fetched {len(jobs)} unique listings from {name}")

            # 2. Save immediately
            print(f"  Saving {name} listings to DB...")
            saved_ids = upsert_jobs(jobs)
            total_saved += len(saved_ids)
            print(f"  ✅ Saved {len(saved_ids)} new listings from {name}")

            # Save to location-specific file if target_location is set
            if target_location:
                loc_clean_name = target_location.lower().replace(" ", "_")
                loc_file = os.path.join(os.path.dirname(__file__), f"{loc_clean_name}_jobs.json")
                try:
                    existing_loc = []
                    if os.path.exists(loc_file):
                        with open(loc_file, "r", encoding="utf-8") as f:
                            existing_loc = json.load(f)
                    seen_urls = {j.get("apply_url") for j in existing_loc}
                    for j in jobs:
                        if j.get("apply_url") and j.get("apply_url") not in seen_urls:
                            existing_loc.append(j)
                            seen_urls.add(j.get("apply_url"))
                    with open(loc_file, "w", encoding="utf-8") as f:
                        json.dump(existing_loc, f, ensure_ascii=False, indent=2)
                    print(f"  📁 Location catalog updated: {len(existing_loc)} listings in {loc_file}")
                except Exception as le:
                    pass

            # 3. Extract skills for all new jobs in chunks
            if saved_ids:
                print(f"  Extracting skills for all {len(saved_ids)} new listings...")
                from supabase import create_client
                supabase = create_client(
                    os.environ["SUPABASE_URL"],
                    os.environ["SUPABASE_SERVICE_ROLE_KEY"]
                )
                
                chunk_size = 100
                total_extracted = 0
                for i in range(0, len(saved_ids), chunk_size):
                    chunk_ids = saved_ids[i:i+chunk_size]
                    new_jobs_result = supabase.table("jobs") \
                        .select("id,title,description") \
                        .in_("id", chunk_ids) \
                        .is_("skills_required", "null") \
                        .execute()
                    
                    if new_jobs_result.data:
                        await extract_skills_batch(new_jobs_result.data)
                        total_extracted += len(new_jobs_result.data)
                
                if total_extracted > 0:
                    print(f"    Skills extracted for {total_extracted} listings")

        except Exception as e:
            print(f"  ❌ Error in {name}: {e}")
            import traceback
            traceback.print_exc()

    print("\n" + "="*50)
    print(f"CRAWL SUMMARY — {target_type.upper()} {'(Location: ' + target_location + ')' if target_location else ''}")
    print("="*50)
    print(f"  Total unique listings saved: {total_saved}")
    
    # Run enricher at the end of a full crawl
    if not target_source and not target_location:
        await run_enricher()

    print("="*50)

def crawl_jobs(location: str = None, source: str = None):
    """Convenience runner for jobs only."""
    asyncio.run(crawl_all(target_source=source, target_location=location, target_type="jobs"))

def crawl_internships(location: str = None, source: str = None):
    """Convenience runner for internships only."""
    asyncio.run(crawl_all(target_source=source, target_location=location, target_type="internships"))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="VacancyServices Crawler")
    parser.add_argument("--type", "-t", choices=["jobs", "internships", "all"], default="all",
                        help="Opportunity type: 'jobs' for full-time jobs, 'internships' for internships, or 'all'")
    parser.add_argument("--source", "-s", type=str, help="Specific source to crawl (e.g. Internshala, Unstop, LinkedIn, Naukri)")
    parser.add_argument("--location", "-l", type=str, help="Specific location to crawl (e.g. Bhopal, Pune, Bangalore)")
    args = parser.parse_args()

    asyncio.run(crawl_all(target_source=args.source, target_location=args.location, target_type=args.type))
