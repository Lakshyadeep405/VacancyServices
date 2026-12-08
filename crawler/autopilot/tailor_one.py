"""Single-job JD fetch + fit score + tailored Resume PDF & Cover Letter PDF generator."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys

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

from autopilot.fit_scorer import score_job_fit
from autopilot.jd_fetcher import fetch_single_jd
from autopilot.resume_builder import build_tailored_resume_pdfs
from autopilot.store import get_jobs, get_profile, save_jobs, upsert_application


async def tailor_single_job(job_id: str) -> dict:
    profile = get_profile()
    jobs = get_jobs()
    idx = next((i for i, j in enumerate(jobs) if j.get("id") == job_id or j.get("legacy_id") == job_id), None)
    if idx is None:
        return {"error": f"Job not found: {job_id}"}

    job = await fetch_single_jd(jobs[idx])
    fit = score_job_fit(profile, job)
    job["fit_score"] = fit["overall_score"]
    job["fit_report"] = fit
    jobs[idx] = job
    save_jobs(jobs)

    tailored = await build_tailored_resume_pdfs(
        profile=profile,
        job=job,
        fit_report=fit,
        generate_cover_letter=True,
    )

    app_record = upsert_application({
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

    return {
        "success": True,
        "job": job,
        "fit": fit,
        "tailored": tailored,
        "application": app_record,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--job-id", required=True)
    args = parser.parse_args()
    out = asyncio.run(tailor_single_job(args.job_id))
    print(json.dumps(out, ensure_ascii=False))
