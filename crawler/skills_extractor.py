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
supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])

# Groq has high limits
SEM = asyncio.Semaphore(10)
MAX_RETRIES = 3
REQUEST_DELAY = 0.5 # Reduced as llm_manager handles it better

async def extract_skills_for_job(job: dict) -> list[str]:
    """Extract skills for a single job with retry + logging."""
    async with SEM:
        prompt = f"""Extract technical skills from this job. Return ONLY a JSON object.
Title: {job.get("title", "")}
Description: {(job.get("description", "") or "")[:1200]}

Format: {{"skills": ["skill1", "skill2"]}} (max 12)"""

        for attempt in range(1, MAX_RETRIES + 1):
            try:
                text = await llm_manager.call_llm(
                    prompt=prompt,
                    system_prompt="You extract skills from job postings. Output ONLY a valid JSON object with a 'skills' key.",
                    max_tokens=800,
                    json_mode=True
                )
                
                if not text:
                    continue

                data = llm_manager.parse_json(text)
                if isinstance(data, dict) and "skills" in data:
                    return data["skills"]
                elif isinstance(data, list):
                    return data
                
                print(f"  ⚠️  [{job['title'][:35]}] invalid JSON response, retrying...")
                await asyncio.sleep(1)
            except Exception as e:
                if attempt < MAX_RETRIES:
                    print(f"  ⚠️  [{job['title'][:35]}] attempt {attempt} failed: {e}")
                    await asyncio.sleep(2)
                else:
                    print(f"  ❌ [{job['title'][:35]}] all {MAX_RETRIES} attempts failed.")
                    return []
        return []


async def extract_skills_batch(jobs: list[dict]) -> list[str]:
    """
    Process a batch of jobs concurrently.
    Returns list of job IDs that failed.
    """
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
    batch_size = 50        # smaller batches = more frequent progress updates
    total_processed = 0
    all_failed_ids = []

    while True:
        result = (
            supabase.table("jobs")
            .select("id,title,description")
            .is_("skills_required", "null")
            .range(offset, offset + batch_size - 1)
            .execute()
        )

        jobs = result.data
        if not jobs:
            break

        batch_num = offset // batch_size + 1
        print(f"\nBatch {batch_num}: {len(jobs)} jobs...")
        t0 = time.time()

        failed = await extract_skills_batch(jobs)
        all_failed_ids.extend(failed)

        elapsed = time.time() - t0
        total_processed += len(jobs)
        success = len(jobs) - len(failed)
        print(f"  Batch done in {elapsed:.1f}s | ✅ {success} saved | ❌ {len(failed)} failed | Total: {total_processed}")

        offset += batch_size
        if len(jobs) < batch_size:
            break

    # Final retry pass for all failed jobs
    if all_failed_ids:
        print(f"\n🔁 Final retry for {len(all_failed_ids)} failed jobs...")
        retry_result = (
            supabase.table("jobs")
            .select("id,title,description")
            .in_("id", all_failed_ids)
            .execute()
        )
        if retry_result.data:
            await extract_skills_batch(retry_result.data)

    print(f"\n✅ Done! Processed {total_processed} jobs total.")


def extract_resume_skills(resume_text: str) -> list[str]:
    """Extract skills from resume text synchronously."""
    try:
        prompt = f"""Extract all skills from this resume. Return ONLY a JSON array of skills.
Resume: {resume_text[:3000]}

Return format: ["skill1", "skill2", "skill3"]
Include: programming languages, frameworks, tools, soft skills, domain knowledge."""

        text = llm_manager.call_groq_sync(
            prompt=prompt,
            system_prompt="You are a skill extraction expert. Output ONLY a valid JSON array of skills.",
            max_tokens=1000
        )
        data = llm_manager.parse_json(text)
        if isinstance(data, list):
            return data
        return []
    except Exception as e:
        print(f"Resume skill extraction failed: {e}")
        return []


def compute_match_score(resume_skills: list[str], job_skills: list[str]) -> dict:
    """Fast keyword matching — no AI needed."""
    if not job_skills:
        return {
            "score": 50,
            "matched_skills": [],
            "missing_skills": [],
            "one_line_reason": "No skills specified for this job"
        }

    resume_lower = [s.lower() for s in resume_skills]
    matched = []
    missing = []

    for skill in job_skills:
        skill_lower = skill.lower()
        if any(skill_lower in r or r in skill_lower for r in resume_lower):
            matched.append(skill)
        else:
            missing.append(skill)

    score = round((len(matched) / len(job_skills)) * 100) if job_skills else 50

    return {
        "score": score,
        "matched_skills": matched,
        "missing_skills": missing,
        "one_line_reason": f"Matched {len(matched)}/{len(job_skills)} required skills"
    }


if __name__ == "__main__":
    asyncio.run(extract_all_missing_skills())
