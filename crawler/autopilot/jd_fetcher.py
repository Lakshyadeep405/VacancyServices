"""Full Job Description fetcher & cleaner for Autopilot."""

from __future__ import annotations

import asyncio
import os
import re
import sys
from typing import Any, Dict, List, Optional
from urllib.parse import urlsplit

import requests
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from autopilot.posting_guard import clean_posting_html, clean_posting_text
from autopilot.store import append_log, now_iso


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}


def infer_company_from_url(url: str) -> str:
    """Recover clean company name from Internshala / Greenhouse / Lever URL slugs when card parsing missed it."""
    if not url:
        return ""
    m = re.search(r"-at-([a-z0-9-]+?)(?:\d{6,})?(?:$|[/?#])", url, re.I)
    if m:
        raw = m.group(1).replace("-", " ").strip()
        # Title case while keeping common acronyms uppercase
        words = [w.upper() if w in {"llp", "opc", "pvt", "ltd", "ai", "it"} else w.capitalize() for w in raw.split()]
        return " ".join(words)
    host = (urlsplit(url).hostname or "").lower()
    if any(k in host for k in ("greenhouse.io", "lever.co", "ashbyhq.com")):
        parts = [p for p in urlsplit(url).path.split("/") if p]
        if parts:
            return parts[0].replace("-", " ").title()
    return ""


def _extract_internshala_from_html(raw_html: str) -> Dict[str, Any]:
    soup = BeautifulSoup(raw_html, "html.parser")
    company_el = soup.select_one(".company_name a, .company-name a, .company_name, .link_display_like_text")
    company = company_el.get_text(" ", strip=True) if company_el else ""

    skills = [
        el.get_text(" ", strip=True)
        for el in soup.select(".round_tabs_container .round_tabs, .skills_container span")
        if el.get_text(strip=True)
    ]

    salary_el = soup.select_one(".salary .desktop-text, .stipend, .salary_container")
    salary = salary_el.get_text(" ", strip=True) if salary_el else ""

    exp_el = soup.select_one(".experience .desktop-text, .other_detail_item:has(.ic-16-briefcase) .item_body")
    exp = exp_el.get_text(" ", strip=True) if exp_el else ""

    desc_container = (
        soup.select_one(".internship_details")
        or soup.select_one(".individual_internship_details")
        or soup.select_one(".detail_view")
        or soup.select_one("main")
    )
    if desc_container:
        guarded = clean_posting_html(str(desc_container))
    else:
        guarded = clean_posting_html(raw_html)

    return {
        "company": company,
        "description": guarded["cleaned_text"][:10000],
        "skills_required": list(dict.fromkeys(skills))[:20],
        "salary_range": salary[:120],
        "experience_required": exp[:120],
        "guard": guarded,
    }


def _extract_linkedin_from_html(raw_html: str) -> Dict[str, Any]:
    soup = BeautifulSoup(raw_html, "html.parser")
    company_el = soup.select_one(".topcard__org-name-link, .topcard__flavor--black-link, a.sub-nav-cta__optional-url")
    company = company_el.get_text(" ", strip=True) if company_el else ""
    desc_el = soup.select_one(".show-more-less-html__markup, .description__text, .decorated-job-posting__details")
    guarded = clean_posting_html(str(desc_el) if desc_el else raw_html)
    return {
        "company": company,
        "description": guarded["cleaned_text"][:10000],
        "skills_required": [],
        "guard": guarded,
    }


def _fast_http_fetch(url: str) -> Optional[Dict[str, Any]]:
    try:
        # Convert LinkedIn job view URL to guest API if applicable for clean unblocked HTML
        target_url = url
        m = re.search(r"linkedin\.com/jobs/view/(?:[^/?]*-)?(\d+)", url)
        if m:
            target_url = f"https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/{m.group(1)}"

        resp = requests.get(target_url, headers=HEADERS, timeout=15)
        if resp.status_code != 200 or len(resp.text) < 300:
            return None

        if "internshala.com" in url:
            data = _extract_internshala_from_html(resp.text)
        elif "linkedin.com" in url:
            data = _extract_linkedin_from_html(resp.text)
        else:
            guarded = clean_posting_html(resp.text)
            data = {
                "company": "",
                "description": guarded["cleaned_text"][:10000],
                "skills_required": [],
                "guard": guarded,
            }
        if len(data.get("description", "")) >= 120:
            return data
    except Exception:
        pass
    return None


async def fetch_single_jd(job: Dict[str, Any], playwright_browser=None) -> Dict[str, Any]:
    """Fetch full JD + fix missing company name cleanly for one job."""
    url = (job.get("apply_url") or "").strip()
    updated = dict(job)

    # Fix duplicated title-in-company bug from card scraper
    if not updated.get("company") or updated.get("company") == updated.get("title"):
        inferred = infer_company_from_url(url)
        if inferred:
            updated["company"] = inferred

    if updated.get("description") and len(updated["description"]) >= 160:
        return updated

    if not url:
        return updated

    # 1. Try fast HTTP first
    extracted = await asyncio.to_thread(_fast_http_fetch, url)

    # 2. Playwright stealth fallback if HTTP blocked or JS-rendered
    if not extracted or len(extracted.get("description", "")) < 120:
        close_after = False
        browser = playwright_browser
        pw = None
        try:
            if browser is None:
                pw = await async_playwright().start()
                browser = await pw.chromium.launch(headless=True)
                close_after = True

            context = await browser.new_context(user_agent=HEADERS["User-Agent"], viewport={"width": 1366, "height": 768})
            page = await context.new_page()
            await page.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2,mp4,webp}", lambda route: route.abort())
            await page.goto(url, wait_until="domcontentloaded", timeout=20000)
            await asyncio.sleep(1.5)
            raw_html = await page.content()
            await context.close()

            if "internshala.com" in url:
                extracted = _extract_internshala_from_html(raw_html)
            elif "linkedin.com" in url:
                extracted = _extract_linkedin_from_html(raw_html)
            else:
                guarded = clean_posting_html(raw_html)
                extracted = {
                    "company": "",
                    "description": guarded["cleaned_text"][:10000],
                    "skills_required": [],
                    "guard": guarded,
                }
        except Exception as e:
            append_log(f"JD fetch warning for {url[:60]}: {e}")
        finally:
            if close_after and browser:
                await browser.close()
            if pw:
                await pw.stop()

    if extracted:
        if extracted.get("description"):
            updated["description"] = extracted["description"]
        if extracted.get("company") and (not updated.get("company") or updated["company"] == updated.get("title")):
            updated["company"] = extracted["company"]
        if extracted.get("skills_required") and not updated.get("skills_required"):
            updated["skills_required"] = extracted["skills_required"]
        if extracted.get("salary_range") and not updated.get("salary_range"):
            updated["salary_range"] = extracted["salary_range"]
        if extracted.get("experience_required") and not updated.get("experience_required"):
            updated["experience_required"] = extracted["experience_required"]
        updated["jd_fetched_at"] = now_iso()

    # Fallback description if site totally blocked automated reading
    if not updated.get("description"):
        updated["description"] = clean_posting_text(
            f"Role: {updated.get('title', '')} at {updated.get('company', '')}. "
            f"Location: {updated.get('city', 'Bhopal')}. Employment Type: {updated.get('employment_type', 'Full-time')}."
        )["cleaned_text"]

    return updated


async def enrich_missing_jds(jobs: List[Dict[str, Any]], max_count: int = 20) -> List[Dict[str, Any]]:
    """Enrich up to `max_count` jobs missing full descriptions using a shared Chromium browser."""
    targets = [i for i, j in enumerate(jobs) if not j.get("description") or len(j.get("description", "")) < 160][:max_count]
    if not targets:
        return jobs

    pw = await async_playwright().start()
    browser = await pw.chromium.launch(headless=True)
    try:
        for idx in targets:
            jobs[idx] = await fetch_single_jd(jobs[idx], playwright_browser=browser)
    finally:
        await browser.close()
        await pw.stop()
    return jobs
