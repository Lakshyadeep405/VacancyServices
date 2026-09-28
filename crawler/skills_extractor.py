import json
import os
import re
import asyncio
import time
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
from supabase import create_client
from llm_utils import llm_manager

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

supabase_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
supabase = create_client(supabase_url, supabase_key) if (supabase_url and supabase_key) else None

SEM = asyncio.Semaphore(5)

COMMON_SKILLS = [
    # Tech & Code
    "Python", "Java", "JavaScript", "TypeScript", "React", "Node.js", "Express", "Next.js",
    "Vue.js", "Angular", "HTML", "CSS", "Tailwind", "SQL", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "GraphQL", "REST API", "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Git",
    "Linux", "CI/CD", "Machine Learning", "Deep Learning", "Data Analysis", "Pandas", "NumPy",
    "Scikit-Learn", "TensorFlow", "PyTorch", "Tableau", "Power BI", "Excel", "Figma", "UI/UX",
    # Domain & Business
    "Mobile Payments", "Offline Merchant", "QR Code", "Merchant Acquisition", "Payments", "Lending",
    "Banking", "Fintech", "Sales", "B2B Sales", "Lead Generation", "Marketing", "SEO", "Content Writing",
    "Copywriting", "Social Media", "CRM", "Salesforce", "Customer Support", "Customer Service",
    "Accounting", "Tally", "GST", "Audits", "Financial Analysis", "Project Management", "Agile",
    "Scrum", "Jira", "HR", "Recruitment", "Operations", "Supply Chain", "Communication",
    "Problem Solving", "Networking", "Business Tools", "Team Leadership", "Account Management"
]

def unjam_text(text: str) -> str:
    """Split jammed tag strings like mobile paymentsoperationslending into spaced words."""
    if not text:
        return ""
    # Place space before common known words if concatenated
    words_to_split = [
        "payments", "operations", "lending", "networking", "business", "tools",
        "acquisitions", "audits", "merchant", "sales", "marketing", "management",
        "development", "support", "customer", "finance", "accounting", "recruitment"
    ]
    cleaned = text
    for word in words_to_split:
        cleaned = re.sub(rf"([a-z])({word})", r"\1 \2", cleaned, flags=re.IGNORECASE)
    return cleaned

def fallback_keyword_extractor(job: dict) -> list[str]:
    raw_desc = job.get('description', '') or ''
    raw_title = job.get('title', '') or ''
    combined_raw = f"{raw_title} {raw_desc}"
    
    # Try unjamming if raw_desc contains long unspaced concatenation
    unjammed = unjam_text(combined_raw)
    combined = unjammed.lower()

    matched = []
    for skill in COMMON_SKILLS:
        pattern = r"\b" + re.escape(skill.lower()) + r"\b"
        if re.search(pattern, combined):
            matched.append(skill)
            if len(matched) >= 10:
                break

    # If title mentions specific roles, infer domain skills
    title_lower = raw_title.lower()
    if "merchant" in title_lower or "qr" in title_lower:
        for sk in ["Offline Merchant", "Mobile Payments", "Operations", "Sales"]:
            if sk not in matched:
                matched.append(sk)
    if "leader" in title_lower or "manager" in title_lower:
        if "Team Leadership" not in matched:
            matched.append("Team Leadership")

    return matched[:8] if matched else ["Communication", "Problem Solving", "Operations"]

async def extract_skills_for_job(job: dict) -> list[str]:
    """Extract skills for a single job with instant fallback if LLM is rate-limited."""
    async with SEM:
        prompt = f"""Extract technical skills from this job. Return ONLY a JSON object.
Title: {job.get("title", "")}
Description: {(job.get("description", "") or "")[:1000]}

Format: {{"skills": ["skill1", "skill2"]}} (max 8)"""

        try:
            text = await llm_manager.call_llm(
                prompt=prompt,
                system_prompt="You extract skills from job postings. Output ONLY a valid JSON object with a 'skills' key.",
                max_tokens=300,
                json_mode=True
            )
            
            if text:
                data = llm_manager.parse_json(text)
                if isinstance(data, dict) and "skills" in data and data["skills"]:
                    return data["skills"]
                elif isinstance(data, list) and data:
                    return data
        except Exception:
            pass

        # Instant fallback to keyword extractor if LLM is rate-limited or unavailable
        return fallback_keyword_extractor(job)


async def extract_skills_batch(jobs: list[dict]) -> list[str]:
    """Process a batch of jobs concurrently."""
    failed_ids = []

    async def process_job(job):
        skills = await extract_skills_for_job(job)
        if skills:
            try:
                supabase.table("jobs").update(
                    {"skills_required": skills}
                ).eq("id", job["id"]).execute()
                print(f"  ✅ {job['title'][:40]}: {skills[:3]}...")
            except Exception as e:
                print(f"  ❌ DB update failed [{job['title'][:35]}]: {e}")
                failed_ids.append(job["id"])
        else:
            failed_ids.append(job["id"])

    await asyncio.gather(*[process_job(j) for j in jobs])
    return failed_ids


async def extract_all_missing_skills():
    """Extract skills for all jobs with null skills_required."""
    print("Fetching jobs with missing skills...")

    offset = 0
    batch_size = 50
    total_processed = 0

    while True:
        result = (
            supabase.table("jobs")
            .select("id,title,description")
            .is_("skills_required", "null")
            .range(offset, offset + batch_size - 1)
            .execute()
        )

        jobs = result.data or []
        if not jobs:
            break

        print(f"Processing batch of {len(jobs)} jobs...")
        await extract_skills_batch(jobs)
        total_processed += len(jobs)
        print(f"Total processed: {total_processed}")

    print(f"Skill extraction complete. Processed {total_processed} jobs.")
