import json
import os
import asyncio
from groq import Groq
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

supabase_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
supabase = create_client(supabase_url, supabase_key) if (supabase_url and supabase_key) else None

GROQ_SEM = asyncio.Semaphore(3)  # 10 concurrent calls

from llm_utils import llm_manager

async def compute_score_async(candidate: dict, job: dict) -> dict | None:
    async with GROQ_SEM:
        try:
            resume_text = candidate.get("resume_text", "")[:2500]
            job_desc = job.get("description", "")[:1200]
            
            prompt = f"""Match this resume to this job. Return ONLY JSON.
Resume: {resume_text}
Job Title: {job.get("title")}
Job Description: {job_desc}
Required Skills: {job.get("skills_required", [])}

Output:
{{
  "score": integer 0-100,
  "matched_skills": ["skill1"],
  "missing_skills": ["skill2"],
  "one_line_reason": "max 100 chars"
}}"""

            text = await llm_manager.call_llm(
                prompt=prompt,
                system_prompt="You are a job matching AI. Output ONLY valid JSON.",
                max_tokens=400,
                json_mode=True
            )
            
            if not text:
                return None
                
            return llm_manager.parse_json(text)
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
                    "score": score_data.get("score", 0),
                    "matched_skills": score_data.get("matched_skills", []),
                    "missing_skills": score_data.get("missing_skills", []),
                    "one_line_reason": score_data.get("one_line_reason", "No reason provided")
                }, on_conflict="candidate_id,job_id").execute()
                print(f"  ✅ {job['title'][:30]} = {score_data.get('score', 0)}%")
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
    # Synchronous version using same logic
    resume_text = candidate.get("resume_text", "")[:2500]
    job_desc = job.get("description", "")[:1200]
    
    prompt = f"""Match this resume to this job. Return ONLY JSON.
Resume: {resume_text}
Job Title: {job.get("title")}
Job Description: {job_desc}
Required Skills: {job.get("skills_required", [])}

Output format: {{"score": 0-100, "matched_skills": [], "missing_skills": [], "one_line_reason": ""}}"""

    # We use a trick to run the async call synchronously since llm_manager is async-first
    # But wait, llm_manager has a thread pool executor.
    try:
        # For simplicity in this sync function, we'll use a simplified version or the singleton
        # But since this is a crawler, we mostly use the async version.
        # Let's just make a blocking call to the groq client directly if needed, or use the loop.
        import asyncio
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                # This is tricky in a running loop. 
                # Let's use the groq_client directly with basic retry if we are in a sync context.
                from groq import Groq
                client = Groq(api_key=os.environ.get("GROQ_API_KEY"))
                resp = client.chat.completions.create(
                    model="llama-3.1-8b-instant",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.1,
                    max_tokens=400,
                )
                text = resp.choices[0].message.content.strip()
                return llm_manager.parse_json(text)
            else:
                return loop.run_until_complete(llm_manager.call_llm(prompt, json_mode=True))
        except:
            return None
    except Exception as e:
        print(f"Score error: {e}")
        return None
