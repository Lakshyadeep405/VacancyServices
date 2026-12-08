"""Per-job tailored Resume & Cover Letter Builder + Playwright ATS-safe PDF compiler.

Combines ai-job-search's strict grounding & echo-trap prevention with instant Chromium HTML->PDF compilation.
"""

from __future__ import annotations

import asyncio
import html
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

from playwright.async_api import async_playwright

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from autopilot.store import RESUMES_DIR, ensure_dirs, now_iso, slugify
from llm_utils import llm_manager


def _esc(val: Any) -> str:
    return html.escape(str(val or ""), quote=True)


def render_resume_html(tailored: Dict[str, Any], profile: Dict[str, Any]) -> str:
    """Render an ultra-clean, single-column ATS-parseable HTML resume."""
    name = _esc(profile.get("name") or tailored.get("name") or "Candidate")
    headline = _esc(tailored.get("tailored_headline") or profile.get("headline") or "")
    contact_parts = [
        p
        for p in [
            profile.get("location"),
            profile.get("phone"),
            profile.get("email"),
            profile.get("linkedin_url"),
            profile.get("github_url"),
            profile.get("portfolio_url"),
        ]
        if p
    ]
    contact_line = "  |  ".join(_esc(c) for c in contact_parts)
    summary = _esc(tailored.get("tailored_summary") or profile.get("summary") or "")
    skills: List[str] = [str(s) for s in (tailored.get("tailored_skills") or profile.get("skills") or []) if s]

    exp_blocks = []
    for item in (tailored.get("tailored_experience") or profile.get("experience") or []):
        bullets = "".join(f"<li>{_esc(b)}</li>" for b in (item.get("bullets") or []) if b)
        dates = " – ".join(d for d in [item.get("start_date"), item.get("end_date")] if d)
        sub = " · ".join(x for x in [item.get("company"), item.get("location")] if x)
        exp_blocks.append(
            f"""
            <div class="entry">
              <div class="entry-head">
                <span class="entry-title">{_esc(item.get('role'))}</span>
                <span class="entry-date">{_esc(dates)}</span>
              </div>
              <div class="entry-sub">{_esc(sub)}</div>
              {f'<ul>{bullets}</ul>' if bullets else ''}
            </div>
            """
        )

    proj_blocks = []
    for proj in (tailored.get("tailored_projects") or profile.get("projects") or []):
        bullets = "".join(f"<li>{_esc(b)}</li>" for b in (proj.get("bullets") or []) if b)
        stack = ", ".join(proj.get("tech_stack") or [])
        proj_blocks.append(
            f"""
            <div class="entry">
              <div class="entry-head">
                <span class="entry-title">{_esc(proj.get('name'))}</span>
                {f'<span class="entry-date">{_esc(stack)}</span>' if stack else ''}
              </div>
              {f'<ul>{bullets}</ul>' if bullets else ''}
            </div>
            """
        )

    edu_blocks = []
    for ed in (profile.get("education") or []):
        meta = " · ".join(x for x in [ed.get("institution"), ed.get("score")] if x)
        edu_blocks.append(
            f"""
            <div class="entry">
              <div class="entry-head">
                <span class="entry-title">{_esc(ed.get('degree'))}</span>
                <span class="entry-date">{_esc(ed.get('year'))}</span>
              </div>
              <div class="entry-sub">{_esc(meta)}</div>
            </div>
            """
        )
    if not edu_blocks and profile.get("college"):
        edu_blocks.append(
            f"""
            <div class="entry">
              <div class="entry-head">
                <span class="entry-title">{_esc(profile.get('college'))}</span>
                <span class="entry-date">{_esc(f"CGPA: {profile.get('cgpa')}" if profile.get('cgpa') else '')}</span>
              </div>
            </div>
            """
        )

    certs = [str(c) for c in (profile.get("certifications") or []) if c]

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>{name} - Resume</title>
<style>
  @page {{
    size: A4;
    margin: 13mm 14mm 13mm 14mm;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    font-size: 9.8pt;
    line-height: 1.42;
    color: #0f172a;
    background: #ffffff;
  }}
  .header {{
    border-bottom: 1.8px solid #1e3a8a;
    padding-bottom: 8px;
    margin-bottom: 11px;
  }}
  h1 {{
    font-size: 20pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }}
  .headline {{
    font-size: 10.2pt;
    font-weight: 600;
    color: #1d4ed8;
    margin-top: 2px;
  }}
  .contact {{
    font-size: 8.6pt;
    color: #334155;
    margin-top: 5px;
    word-break: break-word;
  }}
  .section {{
    margin-bottom: 10px;
  }}
  .section-title {{
    font-size: 9.5pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #1e3a8a;
    border-bottom: 1px solid #cbd5e1;
    padding-bottom: 2px;
    margin-bottom: 6px;
  }}
  .summary {{
    font-size: 9.4pt;
    color: #1e293b;
  }}
  .skills-list {{
    font-size: 9.3pt;
    color: #1e293b;
    line-height: 1.45;
  }}
  .entry {{
    margin-bottom: 7px;
    page-break-inside: avoid;
  }}
  .entry-head {{
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }}
  .entry-title {{
    font-weight: 700;
    font-size: 9.8pt;
    color: #0f172a;
  }}
  .entry-date {{
    font-size: 8.6pt;
    color: #475569;
    font-weight: 600;
    white-space: nowrap;
  }}
  .entry-sub {{
    font-size: 9pt;
    color: #334155;
    font-style: italic;
    margin-bottom: 2px;
  }}
  ul {{
    padding-left: 15px;
    margin-top: 2px;
  }}
  li {{
    font-size: 9.2pt;
    color: #1e293b;
    margin-bottom: 2px;
  }}
</style>
</head>
<body>
  <div class="header">
    <h1>{name}</h1>
    {f'<div class="headline">{headline}</div>' if headline else ''}
    {f'<div class="contact">{contact_line}</div>' if contact_line else ''}
  </div>

  {f'<div class="section"><div class="section-title">Professional Summary</div><p class="summary">{summary}</p></div>' if summary else ''}

  {f'<div class="section"><div class="section-title">Core Skills</div><p class="skills-list">{" · ".join(_esc(s) for s in skills)}</p></div>' if skills else ''}

  {f'<div class="section"><div class="section-title">Experience</div>{"".join(exp_blocks)}</div>' if exp_blocks else ''}

  {f'<div class="section"><div class="section-title">Projects</div>{"".join(proj_blocks)}</div>' if proj_blocks else ''}

  {f'<div class="section"><div class="section-title">Education</div>{"".join(edu_blocks)}</div>' if edu_blocks else ''}

  {f'<div class="section"><div class="section-title">Certifications</div><p class="skills-list">{" · ".join(_esc(c) for c in certs)}</p></div>' if certs else ''}
</body>
</html>"""


def render_cover_letter_html(cover_text: str, job: Dict[str, Any], profile: Dict[str, Any]) -> str:
    name = _esc(profile.get("name") or "Candidate")
    contact = "  |  ".join(_esc(x) for x in [profile.get("email"), profile.get("phone"), profile.get("location")] if x)
    paragraphs = "".join(f"<p>{_esc(p.strip())}</p>" for p in cover_text.split("\n\n") if p.strip())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Cover Letter - {_esc(job.get('company'))}</title>
<style>
  @page {{ size: A4; margin: 20mm 20mm; }}
  body {{ font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 10.5pt; line-height: 1.6; color: #0f172a; }}
  .top {{ border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 20px; }}
  h1 {{ font-size: 18pt; font-weight: 800; margin: 0 0 4px 0; }}
  .contact {{ font-size: 9pt; color: #475569; }}
  .meta {{ margin-bottom: 18px; color: #334155; font-size: 10pt; }}
  p {{ margin-bottom: 13px; }}
  .sign {{ margin-top: 24px; font-weight: 700; }}
</style>
</head>
<body>
  <div class="top">
    <h1>{name}</h1>
    <div class="contact">{contact}</div>
  </div>
  <div class="meta">
    <strong>Application:</strong> {_esc(job.get('title'))} — {_esc(job.get('company'))}
  </div>
  <p>Dear Hiring Team,</p>
  {paragraphs}
  <div class="sign">Sincerely,<br />{name}</div>
</body>
</html>"""


async def _compile_html_to_pdf(html_content: str, output_pdf: Path) -> None:
    pw = await async_playwright().start()
    browser = await pw.chromium.launch(headless=True)
    try:
        page = await browser.new_page()
        await page.set_content(html_content, wait_until="load")
        await page.pdf(path=str(output_pdf), format="A4", print_background=True)
    finally:
        await browser.close()
        await pw.stop()


def build_tailored_content(
    profile: Dict[str, Any],
    job: Dict[str, Any],
    fit_report: Optional[Dict[str, Any]] = None,
    generate_cover_letter: bool = True,
) -> Dict[str, Any]:
    """Use FreeLLMAPI to adapt the candidate's real Master Profile specifically to this JD."""
    master_json = {
        "name": profile.get("name"),
        "headline": profile.get("headline"),
        "summary": profile.get("summary"),
        "skills": profile.get("skills") or [],
        "experience": profile.get("experience") or [],
        "projects": profile.get("projects") or [],
        "education": profile.get("education") or [],
        "certifications": profile.get("certifications") or [],
    }
    raw_resume_text = (profile.get("resume_text") or "")[:3200]
    jd_text = (job.get("description") or "")[:3500]
    hints = (fit_report or {}).get("tailoring_hints") or []

    system_prompt = (
        "You are an expert ATS resume strategist. Tailor the candidate's resume to the target job description.\n"
        "STRICT FACTUAL GROUNDING RULE: NEVER invent companies, roles, dates, degrees, certifications, or metrics. "
        "Only reframe, prioritize, reorder, and highlight real experience and real skills from the candidate's Master Profile or Master Resume text. "
        "Echo hard technical/domain keywords only if the candidate genuinely has them.\n"
        "Return ONLY valid JSON."
    )

    prompt = f"""Build a job-tailored resume JSON (and optional cover letter) for this specific job.

MASTER PROFILE JSON:
{json.dumps(master_json, ensure_ascii=False)}

RAW MASTER RESUME TEXT (additional verified source of facts):
{raw_resume_text}

TARGET JOB:
Title: {job.get('title', '')}
Company: {job.get('company', '')}
City: {job.get('city', '')}
Required Skills: {', '.join(job.get('skills_required') or [])}
Tailoring Hints: {'; '.join(hints)}
Job Description:
{jd_text}

Return ONLY a valid JSON object:
{{
  "tailored_headline": "<concise role-aligned headline for this JD>",
  "tailored_summary": "<3-4 sentence tailored elevator pitch linking candidate's real background to this role>",
  "tailored_skills": ["<10-16 genuine skills ordered with JD-matching skills first>"],
  "tailored_experience": [
    {{
      "role": "<exact real role>",
      "company": "<exact real company>",
      "location": "<location>",
      "start_date": "<start>",
      "end_date": "<end>",
      "bullets": ["<reframed impact bullet aligned to JD keywords using real facts>"]
    }}
  ],
  "tailored_projects": [
    {{
      "name": "<real project name>",
      "tech_stack": ["<tech>"],
      "bullets": ["<JD-aligned real bullet>"]
    }}
  ],
  "tailoring_summary": {{
    "target_role_angle": "<how resume was positioned for this JD>",
    "skills_emphasized": ["<top skills pushed forward>"],
    "keywords_integrated": ["<ATS keywords from JD truthfully reflected>"],
    "bullet_changes": ["<summary of 2-3 key adjustments made>"]
  }},
  "cover_letter_body": "{ '3 crisp paragraphs (200-280 words total, no Dear/Sincerely headers) tailored to company & JD using real examples' if generate_cover_letter else '' }"
}}"""

    parsed = llm_manager.chat_json(prompt=prompt, system_prompt=system_prompt, max_tokens=2600, prefer_smart=True)

    if not isinstance(parsed, dict) or not parsed.get("tailored_summary"):
        # Clean deterministic fallback using Master Profile + JD keywords
        jd_lower = jd_text.lower()
        base_skills = list(profile.get("skills") or [])
        prioritized = sorted(base_skills, key=lambda s: (0 if s.lower() in jd_lower else 1, s.lower()))
        parsed = {
            "tailored_headline": f"{job.get('title', '')} Candidate | {profile.get('headline') or 'Verified Profile'}",
            "tailored_summary": profile.get("summary")
            or f"Motivated professional with hands-on experience in {', '.join(prioritized[:5]) or 'relevant tools'}, targeting the {job.get('title', '')} role at {job.get('company', '')}.",
            "tailored_skills": prioritized[:16],
            "tailored_experience": profile.get("experience") or [],
            "tailored_projects": profile.get("projects") or [],
            "tailoring_summary": {
                "target_role_angle": f"Prioritized skills matching {job.get('title', 'target role')}",
                "skills_emphasized": prioritized[:5],
                "keywords_integrated": [s for s in prioritized if s.lower() in jd_lower][:6],
                "bullet_changes": ["Reordered core skills to surface JD matches first"],
            },
            "cover_letter_body": (
                f"I am writing to apply for the {job.get('title', '')} position at {job.get('company', '')}.\n\n"
                f"With practical background across {', '.join(prioritized[:4]) or 'my core domain'}, I bring a strong foundation ready to contribute immediately to your team's goals.\n\n"
                f"I would welcome the opportunity to discuss how my skills align with your requirements for this role."
            ) if generate_cover_letter else "",
        }

    return parsed


async def build_tailored_resume_pdfs(
    profile: Dict[str, Any],
    job: Dict[str, Any],
    fit_report: Optional[Dict[str, Any]] = None,
    generate_cover_letter: bool = True,
) -> Dict[str, Any]:
    """Generate JD-tailored resume JSON + HTML + compiled PDF (+ cover letter PDF)."""
    ensure_dirs()
    job_slug = f"{slugify(job.get('company') or 'company', 24)}_{slugify(job.get('title') or 'role', 28)}_{slugify(job.get('id') or '', 12)}"

    tailored = await asyncio.to_thread(
        build_tailored_content,
        profile,
        job,
        fit_report,
        generate_cover_letter,
    )

    resume_html = render_resume_html(tailored, profile)
    resume_pdf_path = RESUMES_DIR / f"{job_slug}_resume.pdf"
    resume_json_path = RESUMES_DIR / f"{job_slug}_resume.json"

    await _compile_html_to_pdf(resume_html, resume_pdf_path)

    metadata = {
        "job_id": job.get("id"),
        "title": job.get("title"),
        "company": job.get("company"),
        "built_at": now_iso(),
        "tailored": tailored,
    }
    resume_json_path.write_text(json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8")

    cover_pdf_rel = ""
    cover_text = (tailored.get("cover_letter_body") or "").strip()
    if generate_cover_letter and cover_text:
        cover_html = render_cover_letter_html(cover_text, job, profile)
        cover_pdf_path = RESUMES_DIR / f"{job_slug}_cover_letter.pdf"
        await _compile_html_to_pdf(cover_html, cover_pdf_path)
        cover_pdf_rel = f"resumes/{cover_pdf_path.name}"

    return {
        "resume_pdf_abs": str(resume_pdf_path),
        "resume_pdf_rel": f"resumes/{resume_pdf_path.name}",
        "resume_json_rel": f"resumes/{resume_json_path.name}",
        "cover_letter_pdf_rel": cover_pdf_rel,
        "cover_letter_text": cover_text,
        "tailoring_summary": tailored.get("tailoring_summary") or {},
        "tailored_headline": tailored.get("tailored_headline") or "",
        "tailored_summary": tailored.get("tailored_summary") or "",
        "tailored_skills": tailored.get("tailored_skills") or [],
    }
