#!/usr/bin/env python3
"""
sync_bhopal_to_db.py
Syncs the filtered Bhopal jobs from bhopal_jobs.json directly into Supabase.
Run this once the Supabase quota / spend cap is unblocked.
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
import json
from dotenv import load_dotenv

sys.path.insert(0, os.path.dirname(__file__))
from pipeline import upsert_jobs

def main():
    json_path = os.path.join(os.path.dirname(__file__), "bhopal_jobs.json")
    if not os.path.exists(json_path):
        print(f"❌ File not found: {json_path}")
        return

    with open(json_path, "r", encoding="utf-8") as f:
        jobs = json.load(f)

    print(f"Loaded {len(jobs)} clean Bhopal jobs from {json_path}.")
    print("Upserting to Supabase database...")
    
    saved_ids = upsert_jobs(jobs)
    print(f"\n✅ Upsert complete! Successfully saved {len(saved_ids)}/{len(jobs)} jobs to Supabase.")

if __name__ == "__main__":
    main()

