#!/usr/bin/env python3
"""
run_jobs.py
Runs the crawler suite specifically for regular / full-time jobs.
Tagged as job_type='job' in Supabase.
"""
import sys
import os
import argparse

sys.path.insert(0, os.path.dirname(__file__))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="VacancyServices - Jobs Crawler")
    parser.add_argument("--source", "-s", type=str, help="Specific source (e.g. LinkedIn, Naukri, Internshala, Unstop)")
    parser.add_argument("--location", "-l", type=str, help="Specific location (e.g. Bangalore, Mumbai, Remote)")
    args = parser.parse_args()

    from main import crawl_jobs
    crawl_jobs(location=args.location, source=args.source)
