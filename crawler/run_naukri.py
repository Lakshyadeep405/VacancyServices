from dotenv import load_dotenv
load_dotenv()
from sources.naukri import fetch_naukri_jobs
from pipeline import upsert_jobs
jobs = fetch_naukri_jobs()
saved = upsert_jobs(jobs)
print(f"Done: {len(saved)} saved")
