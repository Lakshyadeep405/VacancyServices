"""Start-Once Personal AI Job Autopilot Orchestrator.

Workflow:
1. Optional fresh crawl (respecting target city & strict BPO/calling/chat exclusion filter)
2. Fetch full JDs for jobs missing descriptions
3. Score every candidate job against Master Profile (`fit_scorer`)
4. Filter qualified jobs >= `min_match_score` (skipping already applied/blocked/BPO jobs)
5. For each qualified job (up to `max_applications_per_run`):
   - Build a JD-tailored Resume PDF + Cover Letter (`resume_builder`)
   - Auto-fill (and optionally submit) application form in Playwright (`browser_applier`)
   - Record tailored PDF, cover letter, score, screenshot proof, and status in `data/applications.json`
"""

from __future__ import annotations

import argparse
import asyncio
import os
import signal
import sys
from typing import Any, Dict, List

# Force IPv4 resolution to prevent macOS IPv6 hang
import socket
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_first_getaddrinfo(*args, **kwargs):
    responses = _orig_getaddrinfo(*args, **kwargs)
    ipv4 = [r for r in responses if r[0] == socket.AF_INET]
    return ipv4 if ipv4 else responses
socket.getaddrinfo = _ipv4_first_getaddrinfo

CRAWLER_DIR = os.path.dirname(os.path.dirname(__file__))
if CRAWLER_DIR not in sys.path:
    sys.path.insert(0, CRAWLER_DIR)

from autopilot.browser_applier import apply_to_jobs_batch
from autopilot.fit_scorer import score_job_fit
from autopilot.jd_fetcher import fetch_single_jd
from autopilot.resume_builder import build_tailored_resume_pdfs
from autopilot.store import (
    append_log,
    clear_log,
    get_applications,
    get_jobs,
    get_profile,
    get_settings,
    get_state,
    now_iso,
    save_jobs,
    save_state,
    upsert_application,
    upsert_jobs_local,
)
from job_filter import is_bpo_or_calling_or_chat_job
from playwright.async_api import async_playwright

STOP_REQUESTED = False


def _handle_sigterm(signum, frame):
    global STOP_REQUESTED
    STOP_REQUESTED = True
    append_log("Stop signal received — wrapping up cleanly...")


signal.signal(signal.SIGTERM, _handle_sigterm)
signal.signal(signal.SIGINT, _handle_sigterm)


def _matches_target_filters(job: Dict[str, Any], settings: Dict[str, Any]) -> bool:
    is_excluded, _ = is_bpo_or_calling_or_chat_job(job)
    if is_excluded:
        return False

    target_loc = (settings.get("target_location") or "").strip().lower()
    include_remote = bool(settings.get("include_remote", True))
    city = (job.get("city") or "").lower()
    if target_loc:
        loc_ok = target_loc in city or (include_remote and "remote" in city)
        if not loc_ok:
            return False

    target_roles = [r.strip().lower() for r in (settings.get("target_roles") or []) if r.strip()]
    if target_roles:
        title_desc = f"{job.get('title', '')} {job.get('category', '')}".lower()
        if not any(r in title_desc for r in target_roles):
            return False

    return True


async def _run_fresh_crawl(settings: Dict[str, Any]) -> int:
    target_loc = settings.get("target_location") or "Bhopal"
    sources = settings.get("sources") or ["internshala", "linkedin"]
    collected: List[Dict[str, Any]] = []

    if "internshala" in sources:
        try:
            append_log(f"Crawling Internshala jobs for '{target_loc}' (BPO/calling/chat excluded)...")
            from sources.internshala import fetch_internshala_jobs
            jobs = await fetch_internshala_jobs(
                limit=40,
                location=target_loc,
                job_type="jobs",
                enrich=False,
            )
            collected.extend(jobs)
            append_log(f"  Internshala returned {len(jobs)} clean jobs.")
        except Exception as e:
            append_log(f"  Internshala crawl error: {e}")

    if "linkedin" in sources:
        try:
            append_log(f"Crawling LinkedIn jobs for '{target_loc}' (BPO/calling/chat excluded)...")
            from sources.linkedin import fetch_linkedin_jobs
            jobs = await asyncio.to_thread(
                fetch_linkedin_jobs,
                40,
                False,
                "all",
                False,
                [{"name": target_loc}],
                "jobs",
            )
            collected.extend(jobs)
            append_log(f"  LinkedIn returned {len(jobs)} clean jobs.")
        except Exception as e:
            append_log(f"  LinkedIn crawl error: {e}")

    if "greenhouse" in sources:
        try:
            from sources.greenhouse import fetch_greenhouse, INDIAN_STARTUPS_GREENHOUSE
            append_log("Crawling Greenhouse startup boards...")
            for slug in INDIAN_STARTUPS_GREENHOUSE[:8]:
                collected.extend(await asyncio.to_thread(fetch_greenhouse, slug))
        except Exception as e:
            append_log(f"  Greenhouse crawl error: {e}")

    filtered = [
        j for j in collected
        if not is_bpo_or_calling_or_chat_job(j)[0]
    ]
    added = upsert_jobs_local(filtered)
    append_log(f"Crawl complete: {len(filtered)} clean jobs scraped ({added} new added).")
    return len(filtered)


async def run_autopilot(single_job_id: str = "", dry_run: bool = False) -> None:
    clear_log()
    settings = get_settings()
    if dry_run:
        settings["auto_submit"] = False

    profile = get_profile()
    if not profile.get("name") and not profile.get("resume_text"):
        save_state({
            "running": False,
            "pid": None,
            "phase": "error",
            "finished_at": now_iso(),
            "last_error": "Master Profile is empty. Upload your resume or save profile details on /autopilot first.",
        })
        append_log("ERROR: Master Profile is empty. Please upload your resume or save profile info first.")
        return

    progress = {
        "total_jobs": 0,
        "jd_fetched": 0,
        "scored": 0,
        "qualified": 0,
        "resumes_built": 0,
        "applied": 0,
        "ready_to_submit": 0,
        "blocked": 0,
        "failed": 0,
    }
    save_state({
        "running": True,
        "pid": os.getpid(),
        "phase": "starting",
        "started_at": now_iso(),
        "finished_at": None,
        "current_job": "",
        "progress": progress,
        "last_error": "",
    })

    append_log("=== Personal AI Job Autopilot Started ===")
    append_log(f"Mode: {'AUTO-SUBMIT (Live)' if settings.get('auto_submit') else 'FILL & REVIEW (Safe Mode)'} | Target: {settings.get('target_location')} | Min Score: {settings.get('min_match_score')}%")

    try:
        # 1. Optional crawl
        if not single_job_id and settings.get("crawl_fresh_before_apply"):
            save_state({"phase": "crawling"})
            await _run_fresh_crawl(settings)
            if STOP_REQUESTED:
                raise InterruptedError("Stopped by user")

        # 2. Load candidate jobs
        all_jobs = get_jobs()
        existing_apps = {a.get("job_id"): a for a in get_applications() if a.get("job_id")}
        existing_urls = {a.get("apply_url"): a for a in get_applications() if a.get("apply_url")}

        if single_job_id:
            candidates = [j for j in all_jobs if j.get("id") == single_job_id or j.get("legacy_id") == single_job_id]
        else:
            candidates = []
            for j in all_jobs:
                if not _matches_target_filters(j, settings):
                    continue
                prev = existing_apps.get(j.get("id")) or existing_urls.get(j.get("apply_url"))
                if prev and prev.get("status") == "applied":
                    continue
                candidates.append(j)

        max_jobs = 1 if single_job_id else max(1, int(settings.get("max_applications_per_run") or 5))
        # Inspect up to max_jobs * 3 candidates so enough pass min_match_score
        inspect_pool = candidates[: max_jobs * 3]
        progress["total_jobs"] = len(inspect_pool)
        save_state({"progress": progress})
        append_log(f"Evaluating {len(inspect_pool)} matching non-BPO jobs (target apply cap: {max_jobs})...")

        # 3. Fetch full JDs + Score
        save_state({"phase": "fetching_jds"})
        pw = await async_playwright().start()
        browser = await pw.chromium.launch(headless=True)
        qualified_items: List[Dict[str, Any]] = []
        jobs_by_id = {j.get("id"): idx for idx, j in enumerate(all_jobs)}

        try:
            for job in inspect_pool:
                if STOP_REQUESTED or len(qualified_items) >= max_jobs:
                    break

                save_state({"current_job": f"{job.get('title')} @ {job.get('company')}"})
                if not job.get("description") or len(job.get("description", "")) < 160:
                    append_log(f"Fetching JD: {job.get('title')} ({job.get('city')})...")
                    job = await fetch_single_jd(job, playwright_browser=browser)
                    progress["jd_fetched"] += 1
                    if job.get("id") in jobs_by_id:
                        all_jobs[jobs_by_id[job["id"]]] = job
                        save_jobs(all_jobs)

                # Score against Master Profile
                save_state({"phase": "scoring"})
                fit = score_job_fit(profile, job)
                job["fit_score"] = fit["overall_score"]
                job["fit_report"] = fit
                if job.get("id") in jobs_by_id:
                    all_jobs[jobs_by_id[job["id"]]] = job
                    save_jobs(all_jobs)

                progress["scored"] += 1
                save_state({"progress": progress})
                append_log(f"  Score {fit['overall_score']}% ({fit['recommendation']}) — {job.get('title')} @ {job.get('company')}")

                min_score = 0 if single_job_id else int(settings.get("min_match_score") or 55)
                if fit["overall_score"] >= min_score and fit["recommendation"] != "skip":
                    qualified_items.append({"job": job, "fit": fit})
                    progress["qualified"] += 1
                    save_state({"progress": progress})
        finally:
            await browser.close()
            await pw.stop()

        if STOP_REQUESTED:
            raise InterruptedError("Stopped by user")

        if not qualified_items:
            append_log("No jobs met the minimum match score threshold in this batch.")
            save_state({
                "running": False,
                "pid": None,
                "phase": "done",
                "current_job": "",
                "finished_at": now_iso(),
                "progress": progress,
            })
            return

        # 4. Build JD-Tailored Resume PDF + Cover Letter for every qualified job
        save_state({"phase": "building_resumes"})
        prepared_for_apply: List[Dict[str, Any]] = []

        for item in qualified_items:
            if STOP_REQUESTED:
                break
            job = item["job"]
            fit = item["fit"]
            save_state({"current_job": f"Tailoring resume for {job.get('title')} @ {job.get('company')}"})
            append_log(f"Building tailored PDF resume for: {job.get('title')} @ {job.get('company')}...")

            tailored = await build_tailored_resume_pdfs(
                profile=profile,
                job=job,
                fit_report=fit,
                generate_cover_letter=bool(settings.get("generate_cover_letter", True)),
            )
            progress["resumes_built"] += 1
            save_state({"progress": progress})
            append_log(f"  Saved PDF: {tailored['resume_pdf_rel']} | Angle: {tailored['tailoring_summary'].get('target_role_angle', '')[:80]}")

            upsert_application({
                "job_id": job.get("id"),
                "job_title": job.get("title"),
                "company": job.get("company"),
                "city": job.get("city"),
                "apply_url": job.get("apply_url"),
                "source": job.get("source"),
                "stage": "resume_ready",
                "status": "resume_ready",
                "fit_score": fit["overall_score"],
                "fit_summary": fit["one_line_summary"],
                "tailored_resume_pdf": tailored["resume_pdf_rel"],
                "tailored_resume_json": tailored["resume_json_rel"],
                "tailoring_summary": tailored["tailoring_summary"],
                "cover_letter_text": tailored["cover_letter_text"],
                "cover_letter_pdf": tailored["cover_letter_pdf_rel"],
            })
            prepared_for_apply.append({"job": job, "fit": fit, "tailored": tailored})

        if STOP_REQUESTED:
            raise InterruptedError("Stopped by user")

        # 5. Playwright Auto-Apply with tailored PDF attachment
        save_state({"phase": "applying"})
        append_log(f"Starting Playwright auto-applier for {len(prepared_for_apply)} jobs...")

        def _on_apply_result(job: Dict[str, Any], outcome: Dict[str, Any]):
            st = outcome.get("status", "failed")
            if st == "applied":
                progress["applied"] += 1
            elif st == "ready_to_submit":
                progress["ready_to_submit"] += 1
            elif st == "blocked":
                progress["blocked"] += 1
            else:
                progress["failed"] += 1

            upsert_application({
                "job_id": job.get("id"),
                "job_title": job.get("title"),
                "company": job.get("company"),
                "city": job.get("city"),
                "apply_url": job.get("apply_url"),
                "source": job.get("source"),
                "stage": outcome.get("stage", "needs_user_action"),
                "status": st,
                "blocked_by": outcome.get("blocked_by", ""),
                "screenshot_path": outcome.get("screenshot_path", ""),
                "form_summary": outcome.get("summary", ""),
            })
            save_state({
                "current_job": f"{job.get('title')} -> {st}",
                "progress": progress,
            })
            append_log(f"  Result [{st.upper()}]: {job.get('title')} — {outcome.get('summary', '')}")

        await apply_to_jobs_batch(
            items=prepared_for_apply,
            profile=profile,
            auto_submit=bool(settings.get("auto_submit", False)),
            headless=bool(settings.get("headless_browser", False)),
            on_result=_on_apply_result,
        )

        save_state({
            "running": False,
            "pid": None,
            "phase": "done",
            "current_job": "",
            "finished_at": now_iso(),
            "progress": progress,
        })
        append_log("=== Autopilot Run Finished ===")

    except InterruptedError:
        save_state({
            "running": False,
            "pid": None,
            "phase": "stopped",
            "current_job": "",
            "finished_at": now_iso(),
            "progress": progress,
        })
        append_log("=== Autopilot Stopped ===")
    except Exception as exc:
        save_state({
            "running": False,
            "pid": None,
            "phase": "error",
            "current_job": "",
            "finished_at": now_iso(),
            "progress": progress,
            "last_error": str(exc),
        })
        append_log(f"FATAL ERROR: {exc}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Start-Once Personal AI Job Autopilot")
    parser.add_argument("--job-id", default="", help="Run autopilot for a single job ID")
    parser.add_argument("--dry-run", action="store_true", help="Fill forms and build PDFs without final submit")
    args = parser.parse_args()
    asyncio.run(run_autopilot(single_job_id=args.job_id, dry_run=args.dry_run))
