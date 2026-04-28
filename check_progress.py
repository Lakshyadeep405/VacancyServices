import os
from supabase import create_client
from dotenv import load_dotenv
from datetime import datetime

load_dotenv("crawler/.env")

supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])

def check():
    today = datetime.now().strftime("%Y-%m-%d")
    
    # Total jobs today
    res = supabase.table("jobs").select("id", count="exact").gte("created_at", today).execute()
    print(f"Total jobs added today: {res.count}")
    
    # Categorized jobs today
    res_cat = supabase.table("jobs").select("id", count="exact") \
        .gte("created_at", today) \
        .not_.is_("category", "null") \
        .neq("category", "Other") \
        .execute()
    print(f"Categorized jobs (not 'Other'): {res_cat.count}")
    
    # Sample jobs with skills
    res_skills = supabase.table("jobs").select("id", "title", "category", "skills_required") \
        .gte("created_at", today) \
        .not_.is_("skills_required", "null") \
        .limit(5) \
        .execute()
    
    print("\nRecent jobs with skills:")
    for j in res_skills.data:
        print(f"- {j['title']} | Category: {j['category']} | Skills: {j['skills_required'][:3]}")

if __name__ == "__main__":
    check()
