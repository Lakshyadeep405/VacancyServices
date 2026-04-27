import json
import os
import asyncio
from groq import Groq
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()

groq_client = Groq(api_key=os.environ["GROQ_API_KEY"])
supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_ROLE_KEY"]
)

GROQ_SEM = asyncio.Semaphore(3)  # 10 concurrent calls

async def compute_score_async(candidate: dict, job: dict) -> dict | None:
    async with GROQ_SEM:
        try:
            resume_text = candidate.get("resume_text", "")[:3000]
            prompt = f"""You are a job matching AI. Analyze this resume against this job.
Resume: {resume_text}
Job Title: {job.get("title")}
Job Description: {job.get("description", "")}
Required Skills: {job.get("skills_required", [])}
Return ONLY valid JSON, no explanation, no markdown:
{{
  "score": integer 0-100,
  "matched_skills": ["skill1", "skill2"],
  "missing_skills": ["skill1", "skill2"],
  "one_line_reason": "max 100 chars explanation"
}}"""

            loop = asyncio.get_running_loop()
            for attempt in range(3):
                try:
                    response = await loop.run_in_executor(
                        None,
                        lambda: groq_client.chat.completions.create(
                            model="llama-3.1-8b-instant",
                            messages=[{"role": "user", "content": prompt}],
                            temperature=0.1,
                            max_tokens=300,
                        )
                    )
                    break
                except Exception as re:
                    if "429" in str(re) and attempt < 2:
                        await asyncio.sleep(3)
                        continue
                    raise re
            text = response.choices[0].message.content.strip()
            if "```" in text:
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
            return json.loads(text.strip())
        except Exception as e:
            print(f"  Score error: {e}")
            return None

async def score_jobs_async(job_ids: list[str]):
    candidates_result = supabase.table("candidates").select("*").execute()
    candidates = [c for c in (candidates_result.data or []) if c.get("resume_text")]

    if not candidates:
        print("  No candidates with resumes found")
        return

    print(f"  Scoring {len(job_ids)} jobs against {len(candidates)} candidates...")

    jobs_result = supabase.table("jobs").select("*").in_("id", job_ids[:100]).execute()
    jobs = jobs_result.data or []

    tasks = []
    for job in jobs:
        for candidate in candidates:
            tasks.append((candidate, job))

    print(f"  Total scoring tasks: {len(tasks)}")

    async def score_and_save(candidate, job):
        score_data = await compute_score_async(candidate, job)
        if score_data:
            try:
                supabase.table("match_scores").upsert({
                    "candidate_id": candidate["id"],
                    "job_id": job["id"],
                    "score": score_data["score"],
                    "matched_skills": score_data["matched_skills"],
                    "missing_skills": score_data["missing_skills"],
                    "one_line_reason": score_data["one_line_reason"]
                }, on_conflict="candidate_id,job_id").execute()
                print(f"  ✅ {job['title'][:30]} = {score_data['score']}%")
            except Exception as e:
                print(f"  DB error: {e}")

    await asyncio.gather(*[score_and_save(c, j) for c, j in tasks])
    print(f"  ✅ Scoring complete!")

def score_new_jobs(job_ids: list[str]):
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(score_jobs_async(job_ids))
        else:
            loop.run_until_complete(score_jobs_async(job_ids))
    except RuntimeError:
        asyncio.run(score_jobs_async(job_ids))

def compute_score(candidate: dict, job: dict) -> dict | None:
    try:
        resume_text = candidate.get("resume_text", "")[:3000]
        prompt = f"""You are a job matching AI. Analyze this resume against this job.
Resume: {resume_text}
Job Title: {job.get("title")}
Job Description: {job.get("description", "")}
Required Skills: {job.get("skills_required", [])}
Return ONLY valid JSON, no explanation, no markdown:
{{
  "score": integer 0-100,
  "matched_skills": ["skill1", "skill2"],
  "missing_skills": ["skill1", "skill2"],
  "one_line_reason": "max 100 chars explanation"
}}"""
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
            max_tokens=500,
        )
        text = response.choices[0].message.content.strip()
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception as e:
        print(f"Score error: {e}")
        return None
