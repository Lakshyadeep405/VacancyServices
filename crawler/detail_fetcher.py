"""
detail_fetcher.py
─────────────────────────────────────────────────────────────────
Shared async detail-page fetcher for Naukri, Internshala, and
any JS-rendered job page.

Best techniques incorporated:
  • Playwright stealth mode (Crawl4Agent-skill / chameleon)
      - Overrides navigator.webdriver, navigator.plugins, window.chrome
      - Randomizes viewport + user agent per-request
      - Blocks images/fonts to speed up page loads
  • Wayback Machine fallback (chameleon)
      - If live page is 403/blocked, fetch from archive.org
  • AI extraction fallback (parser.py pattern)
      - If CSS selectors fail, Gemini reads cleaned text and extracts fields
  • Human-like delays + exponential backoff (Selenium-based-web-crawler)
  • Concurrency control — 3 tabs max to avoid IP blocks
─────────────────────────────────────────────────────────────────
"""

import asyncio
import random
import re
import os
import requests as _requests

from bs4 import BeautifulSoup
from playwright.async_api import async_playwright, Page
from google import genai
from dotenv import load_dotenv

load_dotenv()

_gemini = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

# ─── User agent pool (real Chrome versions) ────────────────────
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.116 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
]

# ─── Viewport pool (real screen resolutions) ───────────────────
VIEWPORTS = [
    {"width": 1920, "height": 1080},
    {"width": 1440, "height": 900},
    {"width": 1366, "height": 768},
    {"width": 1536, "height": 864},
    {"width": 1280, "height": 800},
]

# ─── Stealth script (from Crawl4Agent-skill + chameleon) ───────
STEALTH_SCRIPT = """
    // Override webdriver detection
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });

    // Fake plugins list (headless has 0 plugins)
    Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
    });

    // Real languages
    Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en', 'hi'],
    });

    // Fake chrome runtime (headless doesn't have it)
    window.chrome = { runtime: {}, loadTimes: function(){}, csi: function(){} };

    // Fake notification permission
    const originalQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications'
            ? Promise.resolve({ state: Notification.permission })
            : originalQuery(parameters)
    );

    // Override hardware concurrency (headless often returns 2)
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });

    // Override device memory
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
"""


# ─── Wayback Machine fallback (from chameleon) ─────────────────
def _wayback_url(url: str) -> str | None:
    """Get most recent Wayback Machine snapshot URL for a given URL."""
    try:
        api = f"http://archive.org/wayback/available?url={url}"
        r = _requests.get(api, timeout=8)
        data = r.json()
        snapshot = data.get("archived_snapshots", {}).get("closest", {})
        if snapshot.get("available") and snapshot.get("url"):
            return snapshot["url"]
    except Exception:
        pass
    return None


async def _stealth_fetch(page: Page, url: str, wait_ms: int = 3000) -> str | None:
    """Navigate to URL with stealth settings. Returns HTML or None."""
    try:
        # Inject stealth overrides before any page script runs
        await page.add_init_script(STEALTH_SCRIPT)

        # Block heavy resources (speeds up load by ~60%)
        await page.route(
            "**/*.{png,jpg,jpeg,gif,svg,woff,woff2,ttf,mp4,webp,ico}",
            lambda route: route.abort()
        )
        await page.route(
            "**/{ads,analytics,tracking,doubleclick}**",
            lambda route: route.abort()
        )

        # Human-like extra headers
        await page.set_extra_http_headers({
            "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
            "Accept-Encoding": "gzip, deflate, br",
            "DNT": "1",
            "Upgrade-Insecure-Requests": "1",
        })

        resp = await page.goto(url, wait_until="domcontentloaded", timeout=25000)

        if not resp or resp.status in (403, 404, 410):
            return None

        # Human-like scroll to trigger lazy content
        await page.evaluate("window.scrollTo(0, document.body.scrollHeight / 2)")
        await asyncio.sleep(random.uniform(0.5, 1.2))

        await page.wait_for_timeout(wait_ms)
        return await page.content()

    except Exception as e:
        print(f"    [stealth_fetch] {url[:60]}: {e}")
        return None


def _clean_html(html: str) -> str:
    """Strip boilerplate, return clean text (max 8000 chars for AI)."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "iframe",
                      "noscript", "meta", "link"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    return text[:8000]


def _ai_extract_job(text: str, url: str = "") -> dict:
    """Use Groq to extract full job details from page text."""
    prompt = f"""Extract job details from this page. Return ONLY a valid JSON object.

Fields to extract:
- title (string)
- company (string or null)
- description (string, full job description — all responsibilities & requirements)  
- skills_required (array of strings, max 15)
- experience_required (string or null, e.g. "2-5 years")
- salary_range (string or null)
- city (string or null)
- employment_type (string or null, e.g. "Full-time", "Internship")

PAGE CONTENT:
{text}

If a field is not found, use null. Return JSON only, no explanation."""

    try:
        response = _groq.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
            max_tokens=1500,
        )
        raw = response.choices[0].message.content.strip()
        # Strip markdown fences
        if "```" in raw:
            raw = re.sub(r"```(?:json)?", "", raw).strip()
        match = re.search(r'\{[\s\S]*\}', raw)
        if match:
            import json
            return json.loads(match.group(0))
    except Exception as e:
        print(f"    [ai_extract] failed: {e}")
    return {}


# ─── Naukri detail page selectors ─────────────────────────────
def _parse_naukri_detail(html: str) -> dict:
    """Extract structured data from a Naukri individual job page."""
    soup = BeautifulSoup(html, "html.parser")
    data = {}

    # Description — multiple possible class names (Naukri changes them frequently)
    desc_selectors = [
        ".styles_JDC__dang-inner-html__h0K4t",
        ".job-desc",
        "section.styles_job-desc-container__txpYf",
        "div[class*='dang-inner-html']",
        "div[class*='jd-desc']",
    ]
    for sel in desc_selectors:
        el = soup.select_one(sel)
        if el:
            data["description"] = el.get_text(separator="\n", strip=True)
            break

    # Skills
    skill_els = soup.select("a.chip, span.chip, div.key-skill a, li.tag-li")
    if skill_els:
        data["skills_required"] = [s.get_text(strip=True) for s in skill_els if s.get_text(strip=True)]

    # Salary
    salary_els = soup.select("span.salary, div.salary, [class*='salary']")
    if salary_els:
        data["salary_range"] = salary_els[0].get_text(strip=True)

    # Experience
    exp_els = soup.select("div.exp-txt, span[class*='exp'], [class*='experience']")
    if exp_els:
        data["experience_required"] = exp_els[0].get_text(strip=True)

    return data


# ─── Internshala detail page selectors ──────────────────────────
def _parse_internshala_detail(html: str) -> dict:
    """Extract structured data from an Internshala individual job/internship page."""
    soup = BeautifulSoup(html, "html.parser")
    data = {}

    # Description
    desc_el = (
        soup.select_one("div.internship_details") or
        soup.select_one("div#about_company_container") or
        soup.select_one("div.details-container")
    )
    if desc_el:
        data["description"] = desc_el.get_text(separator="\n", strip=True)

    # Skills
    skill_els = soup.select("span.round_tabs, div.skills span, .skill-tag")
    if skill_els:
        data["skills_required"] = [s.get_text(strip=True) for s in skill_els if s.get_text(strip=True)]

    # Stipend / Salary
    stipend_el = (
        soup.select_one(".stipend") or
        soup.select_one("[class*='stipend']") or
        soup.select_one("[class*='salary']")
    )
    if stipend_el:
        data["salary_range"] = stipend_el.get_text(strip=True)

    # Duration / Experience
    dur_el = soup.select_one(".duration, [class*='duration']")
    if dur_el:
        data["experience_required"] = dur_el.get_text(strip=True)

    return data


# ─── Main fetch function ────────────────────────────────────────
async def fetch_job_details(
    url: str,
    source: str = "naukri",
    browser=None,
    sem: asyncio.Semaphore | None = None,
) -> dict:
    """
    Fetch full details from a job detail page.
    Strategy:
      1. Playwright stealth fetch
      2. Source-specific HTML parser (fast, no AI cost)
      3. If parser finds nothing → AI extraction
      4. If all fails → Wayback Machine fallback → repeat steps 2-3

    Returns dict with job detail fields (merges with existing job data).

    Args:
        sem: asyncio.Semaphore from the calling event loop (required for concurrency).
             If None, a semaphore with limit=3 is created (legacy mode).
    """
    # FIX: Accept semaphore from caller so it's always from the correct event loop.
    _sem = sem if sem is not None else asyncio.Semaphore(3)

    async with _sem:
        # ── Human-like delay ─────────────────────────────────────
        await asyncio.sleep(random.uniform(1.0, 2.5))

        # ── Choose parser ────────────────────────────────────────
        parser = _parse_naukri_detail if source == "naukri" else _parse_internshala_detail

        # ── Try live page ────────────────────────────────────────
        page = await browser.new_page(
            user_agent=random.choice(USER_AGENTS),
            viewport=random.choice(VIEWPORTS),
        )

        try:
            html = await _stealth_fetch(page, url)

            if html:
                result = parser(html)
                if result.get("description"):
                    return result
                # Parser found nothing — try AI
                text = _clean_html(html)
                ai_result = _ai_extract_job(text, url)
                if ai_result.get("description"):
                    return ai_result

            # ── Wayback Machine fallback (from chameleon) ────────
            wb_url = _wayback_url(url)
            if wb_url:
                print(f"    [wayback] {url[:50]}...")
                html = await _stealth_fetch(page, wb_url, wait_ms=2000)
                if html:
                    result = parser(html)
                    if result.get("description"):
                        return result
                    # AI on Wayback content
                    text = _clean_html(html)
                    ai_result = _ai_extract_job(text, url)
                    if ai_result.get("description"):
                        return ai_result

        finally:
            await page.close()

        return {}


# ─── Batch processor ───────────────────────────────────────────
async def enrich_jobs_with_details(
    jobs: list[dict],
    source: str = "naukri",
    url_field: str = "apply_url",
) -> list[dict]:
    """
    Given a list of jobs (already scraped from listing page),
    visit each individual job URL and enrich with full details.

    Updates each job dict in-place. Returns the enriched list.
    """
    # FIX: Create the semaphore here (inside the running event loop) so it always
    # belongs to the correct loop — avoids "future belongs to a different loop" error
    # when called via asyncio.run() from inside asyncio.to_thread().
    sem = asyncio.Semaphore(3)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(
            headless=True,
            args=[
                "--no-sandbox",
                "--disable-blink-features=AutomationControlled",
                "--disable-dev-shm-usage",
                "--disable-extensions",
            ]
        )

        tasks = []
        for job in jobs:
            url = job.get(url_field, "")
            if url:
                tasks.append((job, fetch_job_details(url, source=source, browser=browser, sem=sem)))

        # Run with concurrency controlled by sem, but in chunks to show progress
        total = len(tasks)
        print(f"    [Enrichment] Processing {total} jobs...")
        
        results = []
        for i in range(0, total, 10):
            chunk = tasks[i:i+10]
            chunk_results = await asyncio.gather(*[t for _, t in chunk], return_exceptions=True)
            results.extend(chunk_results)
            print(f"    [Progress] {min(i+10, total)}/{total} enriched...")

        for (job, _), detail in zip(tasks, results):
            if isinstance(detail, dict) and detail:
                # Merge detail fields — only fill in missing/empty fields
                for key, val in detail.items():
                    if val and not job.get(key):
                        job[key] = val

        await browser.close()

    return jobs
