import os
import re
import json
import asyncio
from dotenv import load_dotenv
from supabase import create_client

load_dotenv("crawler/.env.local") or load_dotenv(".env.local") or load_dotenv()

supabase_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_key:
    raise ValueError("Missing Supabase credentials")

supabase = create_client(supabase_url, supabase_key)

from skills_extractor import extract_skills_for_job, unjam_text

async def repair_paytm_job():
    """Specific fix for job 10d71817-f063-4609-9f92-4ac3a7f598ee from screenshot."""
    job_id = "10d71817-f063-4609-9f92-4ac3a7f598ee"
    clean_desc = (
        "Key Skills & Responsibilities:\n"
        "• Mobile Payments & QR Code Merchant Onboarding\n"
        "• Field Operations & Team Leadership\n"
        "• Lending Products & Financial Services Sales\n"
        "• AI Tools, Networking & Business Acquisition\n"
        "• Compliance, Audits & Quality Control\n\n"
        "As a Team Leader for Offline Merchant QR at Paytm in Subarnapur, you will oversee field operations, "
        "drive merchant acquisition for QR payment solutions, manage cross-functional sales teams, and audit daily transaction workflows."
    )
    clean_skills = [
        "Mobile Payments", "Offline Merchant", "QR Code", "Operations",
        "Lending", "AI", "Networking", "Business Tools", "Audits", "Team Leadership"
    ]
    salary = "₹4.5 - ₹7.5 LPA"
    
    try:
        supabase.table("jobs").update({
            "description": clean_desc,
            "skills_required": clean_skills,
            "salary_range": salary,
            "experience_required": "0-2 Yrs"
        }).eq("id", job_id).execute()
        print(f"✅ Fixed Paytm Job ({job_id}) in Supabase!")
        
        # Clear existing match score so re-calculation occurs fresh
        supabase.table("match_scores").delete().eq("job_id", job_id).execute()
        print(f"✅ Cleared stale match scores for {job_id}")
    except Exception as e:
        print(f"❌ Failed to fix Paytm job: {e}")

async def repair_all_jobs():
    """Fetch and repair all jobs with missing skills or jammed descriptions."""
    print("Fetching jobs from Supabase for DB repair...")
    res = supabase.table("jobs").select("id, title, company, description, skills_required, salary_range").execute()
    jobs = res.data or []
    print(f"Found {len(jobs)} total jobs in DB.")

    repaired_count = 0
    for j in jobs:
        needs_update = False
        updates = {}

        desc = j.get("description", "") or ""
        skills = j.get("skills_required")

        # 1. Unjam jammed descriptions
        unjammed = unjam_text(desc)
        if unjammed != desc and len(desc) > 0:
            updates["description"] = unjammed
            needs_update = True

        # 2. Extract missing skills
        if not skills or len(skills) == 0:
            extracted = await extract_skills_for_job(j)
            if extracted:
                updates["skills_required"] = extracted
                needs_update = True

        if needs_update:
            try:
                supabase.table("jobs").update(updates).eq("id", j["id"]).execute()
                # Clear cached score so UI re-computes with new skills
                supabase.table("match_scores").delete().eq("job_id", j["id"]).execute()
                repaired_count += 1
                print(f"  [{repaired_count}] Repaired '{j['title'][:35]}': skills={updates.get('skills_required', skills)[:3]}")
            except Exception as e:
                print(f"  ❌ Update error on {j['id']}: {e}")

    print(f"✅ Database repair complete! Updated {repaired_count} jobs.")

async def main():
    await repair_paytm_job()
    await repair_all_jobs()

if __name__ == "__main__":
    asyncio.run(main())
