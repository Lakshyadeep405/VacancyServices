"""Local-first atomic JSON persistence layer for Personal AI Job Autopilot."""

from __future__ import annotations

import hashlib
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT_DIR / "data"
RESUMES_DIR = DATA_DIR / "resumes"
SCREENSHOTS_DIR = DATA_DIR / "screenshots"
COMPANY_RESEARCH_DIR = DATA_DIR / "company_research"
BROWSER_PROFILE_DIR = DATA_DIR / "browser_profile"

PROFILE_FILE = DATA_DIR / "profile.json"
SETTINGS_FILE = DATA_DIR / "settings.json"
JOBS_FILE = DATA_DIR / "jobs.json"
APPLICATIONS_FILE = DATA_DIR / "applications.json"
SAVED_JOBS_FILE = DATA_DIR / "saved_jobs.json"
STATE_FILE = DATA_DIR / "autopilot_state.json"
LOG_FILE = DATA_DIR / "autopilot.log"

SEED_BHOPAL_FILE = ROOT_DIR / "crawler" / "bhopal_jobs.json"


def ensure_dirs() -> None:
    for d in (DATA_DIR, RESUMES_DIR, SCREENSHOTS_DIR, COMPANY_RESEARCH_DIR, BROWSER_PROFILE_DIR):
        d.mkdir(parents=True, exist_ok=True)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def slugify(text: str, max_len: int = 48) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", (text or "").strip().lower()).strip("_")
    return (cleaned[:max_len] or "item")


def make_job_id(apply_url: str, title: str = "", company: str = "") -> str:
    key = (apply_url or f"{title}::{company}").strip().lower()
    return "job-" + hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]


def _read_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _write_json(path: Path, data: Any) -> None:
    ensure_dirs()
    tmp = path.with_suffix(path.suffix + f".tmp.{os.getpid()}")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


DEFAULT_PROFILE: Dict[str, Any] = {
    "id": "personal-user",
    "name": "",
    "email": "",
    "phone": "",
    "location": "Bhopal, Madhya Pradesh, India",
    "linkedin_url": "",
    "github_url": "",
    "portfolio_url": "",
    "headline": "",
    "summary": "",
    "years_of_experience": 0,
    "college": "",
    "cgpa": "",
    "skills": [],
    "experience": [],
    "projects": [],
    "education": [],
    "certifications": [],
    "languages": ["English", "Hindi"],
    "preferred_cities": ["Bhopal", "Remote"],
    "preferred_categories": [],
    "resume_text": "",
    "resume_pdf_path": "",
    "answers_bank": {
        "current_ctc": "0",
        "expected_ctc": "Negotiable",
        "notice_period": "Immediate",
        "willing_to_relocate": "Yes",
        "work_authorization": "Authorized to work in India without sponsorship",
        "gender": "Prefer not to say",
        "availability": "Immediately available",
        "custom_qa": {},
    },
    "updated_at": "",
}

DEFAULT_SETTINGS: Dict[str, Any] = {
    "target_location": "Bhopal",
    "include_remote": True,
    "target_roles": [],
    "exclude_bpo_calling_chat": True,
    "min_match_score": 55,
    "max_applications_per_run": 5,
    "auto_submit": False,
    "headless_browser": False,
    "crawl_fresh_before_apply": False,
    "sources": ["internshala", "linkedin"],
    "generate_cover_letter": True,
}

DEFAULT_STATE: Dict[str, Any] = {
    "running": False,
    "pid": None,
    "phase": "idle",
    "started_at": None,
    "finished_at": None,
    "current_job": "",
    "progress": {
        "total_jobs": 0,
        "jd_fetched": 0,
        "scored": 0,
        "qualified": 0,
        "resumes_built": 0,
        "applied": 0,
        "ready_to_submit": 0,
        "blocked": 0,
        "failed": 0,
    },
    "last_error": "",
}


def get_profile() -> Dict[str, Any]:
    ensure_dirs()
    data = _read_json(PROFILE_FILE, {})
    merged = {**DEFAULT_PROFILE, **(data if isinstance(data, dict) else {})}
    merged["answers_bank"] = {
        **DEFAULT_PROFILE["answers_bank"],
        **(merged.get("answers_bank") or {}),
    }
    return merged


def save_profile(profile: Dict[str, Any]) -> Dict[str, Any]:
    merged = {**get_profile(), **profile, "id": "personal-user", "updated_at": now_iso()}
    _write_json(PROFILE_FILE, merged)
    return merged


def get_settings() -> Dict[str, Any]:
    ensure_dirs()
    data = _read_json(SETTINGS_FILE, {})
    return {**DEFAULT_SETTINGS, **(data if isinstance(data, dict) else {})}


def save_settings(settings: Dict[str, Any]) -> Dict[str, Any]:
    merged = {**get_settings(), **settings, "exclude_bpo_calling_chat": True}
    _write_json(SETTINGS_FILE, merged)
    return merged


def get_jobs(seed_if_empty: bool = True) -> List[Dict[str, Any]]:
    ensure_dirs()
    jobs = _read_json(JOBS_FILE, None)
    if jobs is None and seed_if_empty and SEED_BHOPAL_FILE.exists():
        raw = _read_json(SEED_BHOPAL_FILE, [])
        seeded: List[Dict[str, Any]] = []
        seen_ids = set()
        for idx, item in enumerate(raw):
            jid = item.get("id") or make_job_id(
                item.get("apply_url", ""),
                item.get("title", ""),
                item.get("company", ""),
            )
            if jid in seen_ids:
                continue
            seen_ids.add(jid)
            seeded.append({
                "id": jid,
                "legacy_id": f"bhopal-{idx}",
                "title": item.get("title", ""),
                "company": item.get("company", ""),
                "city": item.get("city", "Bhopal"),
                "description": item.get("description", ""),
                "skills_required": item.get("skills_required") or [],
                "experience_required": item.get("experience_required") or "",
                "salary_range": item.get("salary_range") or "",
                "apply_url": item.get("apply_url", ""),
                "source": item.get("source", "crawled"),
                "source_type": item.get("source_type", "crawled"),
                "job_type": item.get("job_type", "job"),
                "employment_type": item.get("employment_type", "Full-time"),
                "category": item.get("category", "Other"),
                "is_active": item.get("is_active", True),
                "created_at": item.get("created_at") or now_iso(),
            })
        _write_json(JOBS_FILE, seeded)
        return seeded
    return jobs if isinstance(jobs, list) else []


def save_jobs(jobs: List[Dict[str, Any]]) -> None:
    _write_json(JOBS_FILE, jobs)


def upsert_jobs_local(new_jobs: List[Dict[str, Any]]) -> int:
    existing = get_jobs()
    by_url = {j.get("apply_url", "").strip(): i for i, j in enumerate(existing) if j.get("apply_url")}
    added = 0
    for j in new_jobs:
        url = (j.get("apply_url") or "").strip()
        if not url:
            continue
        jid = j.get("id") or make_job_id(url, j.get("title", ""), j.get("company", ""))
        record = {
            "id": jid,
            "title": j.get("title", ""),
            "company": j.get("company", ""),
            "city": j.get("city", ""),
            "description": j.get("description", ""),
            "skills_required": j.get("skills_required") or [],
            "experience_required": j.get("experience_required") or "",
            "salary_range": j.get("salary_range") or "",
            "apply_url": url,
            "source": j.get("source", "crawled"),
            "source_type": j.get("source_type", "crawled"),
            "job_type": j.get("job_type", "job"),
            "employment_type": j.get("employment_type", "Full-time"),
            "category": j.get("category", "Other"),
            "is_active": True,
            "created_at": j.get("created_at") or now_iso(),
        }
        if url in by_url:
            idx = by_url[url]
            # Preserve fetched description & fit score if already present
            if existing[idx].get("description") and not record["description"]:
                record["description"] = existing[idx]["description"]
            if existing[idx].get("fit_report"):
                record["fit_report"] = existing[idx]["fit_report"]
                record["fit_score"] = existing[idx].get("fit_score")
            existing[idx] = {**existing[idx], **record}
        else:
            existing.insert(0, record)
            by_url[url] = 0
            added += 1
    save_jobs(existing)
    return added


def get_applications() -> List[Dict[str, Any]]:
    ensure_dirs()
    apps = _read_json(APPLICATIONS_FILE, [])
    return apps if isinstance(apps, list) else []


def save_applications(apps: List[Dict[str, Any]]) -> None:
    _write_json(APPLICATIONS_FILE, apps)


def upsert_application(record: Dict[str, Any]) -> Dict[str, Any]:
    apps = get_applications()
    job_id = record.get("job_id")
    apply_url = (record.get("apply_url") or "").strip()
    now = now_iso()

    idx = None
    for i, a in enumerate(apps):
        if (job_id and a.get("job_id") == job_id) or (apply_url and a.get("apply_url") == apply_url):
            idx = i
            break

    if idx is not None:
        merged = {**apps[idx], **record, "updated_at": now}
        apps[idx] = merged
    else:
        merged = {
            "id": record.get("id") or f"app-{hashlib.sha1((job_id or apply_url or now).encode()).hexdigest()[:10]}",
            "applied_at": record.get("applied_at") or now,
            "updated_at": now,
            **record,
        }
        apps.insert(0, merged)

    save_applications(apps)
    return merged


def get_state() -> Dict[str, Any]:
    ensure_dirs()
    data = _read_json(STATE_FILE, {})
    merged = {**DEFAULT_STATE, **(data if isinstance(data, dict) else {})}
    merged["progress"] = {**DEFAULT_STATE["progress"], **(merged.get("progress") or {})}
    return merged


def save_state(state: Dict[str, Any]) -> Dict[str, Any]:
    merged = {**get_state(), **state}
    _write_json(STATE_FILE, merged)
    return merged


def append_log(message: str) -> None:
    ensure_dirs()
    ts = datetime.now().strftime("%H:%M:%S")
    line = f"[{ts}] {message}\n"
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(line)
    print(line, end="", flush=True)


def clear_log() -> None:
    ensure_dirs()
    LOG_FILE.write_text("", encoding="utf-8")
