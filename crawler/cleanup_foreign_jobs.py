import os
import sys
from dotenv import load_dotenv
from supabase import create_client

# Add crawler directory to path
sys.path.append(os.path.dirname(__file__))
from location_filter import is_indian_job

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not url or not key:
    print("❌ Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY environment variables.")
    sys.exit(1)

supabase = create_client(url, key)

def cleanup_database():
    print("=" * 60)
    print("  PURGING NON-INDIAN / FOREIGN JOBS FROM SUPABASE")
    print("=" * 60)

    # Fetch all jobs in batches
    page = 0
    page_size = 1000
    to_delete_ids = []
    total_scanned = 0

    while True:
        res = supabase.table("jobs").select("id, title, company, city, source").range(page * page_size, (page + 1) * page_size - 1).execute()
        jobs = res.data
        if not jobs:
            break

        total_scanned += len(jobs)
        print(f"  Scanned {total_scanned} jobs...")

        for j in jobs:
            if not is_indian_job(j):
                to_delete_ids.append(j)

        if len(jobs) < page_size:
            break
        page += 1

    print(f"\nScan complete! Total jobs scanned: {total_scanned}")
    print(f"Found {len(to_delete_ids)} foreign / non-Indian jobs to delete.")

    if not to_delete_ids:
        print("✅ No foreign jobs found. Database is clean!")
        return

    # Display sample jobs to be deleted
    print("\nSample foreign jobs identified for deletion:")
    for j in to_delete_ids[:15]:
        print(f"  ❌ [{j.get('source')}] {j.get('title')[:40]} | City: {j.get('city')}")

    print(f"\nDeleting {len(to_delete_ids)} foreign jobs in batches...")

    # Delete in batches of 100
    batch_size = 100
    deleted_count = 0
    ids = [j["id"] for j in to_delete_ids]

    for i in range(0, len(ids), batch_size):
        batch_ids = ids[i:i + batch_size]
        try:
            supabase.table("jobs").delete().in_("id", batch_ids).execute()
            deleted_count += len(batch_ids)
            print(f"  Deleted batch {i // batch_size + 1} ({deleted_count}/{len(ids)})")
        except Exception as e:
            print(f"  ❌ Failed to delete batch: {e}")

    print("=" * 60)
    print(f"✅ CLEANUP COMPLETE: Successfully purged {deleted_count} foreign jobs.")
    print("=" * 60)

if __name__ == "__main__":
    cleanup_database()
