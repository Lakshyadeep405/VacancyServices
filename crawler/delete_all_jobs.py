#!/usr/bin/env python3
"""
delete_all_jobs.py
Deletes all jobs from the Supabase jobs table via the service role API.
"""
import socket

# Force IPv4 resolution to eliminate macOS IPv6 DNS connection timeouts
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_first_getaddrinfo(*args, **kwargs):
    responses = _orig_getaddrinfo(*args, **kwargs)
    ipv4 = [r for r in responses if r[0] == socket.AF_INET]
    return ipv4 if ipv4 else responses
socket.getaddrinfo = _ipv4_first_getaddrinfo

import os
import sys
from dotenv import load_dotenv

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

supabase_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_key:
    print("❌ Error: Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
    sys.exit(1)

def delete_all_jobs():
    print(f"Connecting to Supabase: {supabase_url}")
    try:
        from supabase import create_client
        supabase = create_client(supabase_url, supabase_key)
        
        # Check current count
        res = supabase.table("jobs").select("id", count="exact").limit(1).execute()
        count = res.count if hasattr(res, "count") else "unknown"
        print(f"Current total jobs in DB: {count}")
        
        if count == 0:
            print("Table is already empty.")
            return

        print("Deleting all jobs from 'jobs' table...")
        # PostgREST requires a filter for DELETE, neq('id', '00000000-0000-0000-0000-000000000000') matches all valid UUIDs
        del_res = supabase.table("jobs").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
        print("✅ Successfully deleted all jobs from database.")
        
    except Exception as e:
        err_msg = str(e)
        if "exceed_egress_quota" in err_msg or "402" in err_msg:
            print("\n⚠️  SUPABASE REST API RESTRICTION:")
            print("Your Supabase project has exceeded its monthly free egress quota (HTTP 402).")
            print("Supabase blocks PostgREST REST calls when egress limit is exceeded.")
            print("\n👉 ACTION REQUIRED:")
            print("1. Go to your Supabase Dashboard: https://supabase.com/dashboard/project/akshqdrldetmikrhgrww")
            print("2. Open the SQL Editor.")
            print("3. Run the following command:")
            print("   TRUNCATE TABLE public.jobs CASCADE;")
            print("   (This runs directly on the database engine and bypasses the REST API quota).")
            print("4. Or in 'Project Settings' -> 'Billing', upgrade or adjust the spend cap.")
        else:
            print(f"❌ Error deleting jobs: {e}")

if __name__ == "__main__":
    delete_all_jobs()

