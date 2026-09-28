#!/usr/bin/env python3
"""
run_internships.py
Runs the crawler suite specifically for internships & early-career roles.
Tagged as job_type='internship' in Supabase.
"""
import sys
import os
import argparse

sys.path.insert(0, os.path.dirname(__file__))
from main import crawl_internships

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="VacancyServices - Internships Crawler")
    parser.add_argument("--source", "-s", type=str, help="Specific source (e.g. Internshala, Unstop, LinkedIn, Naukri)")
    parser.add_argument("--location", "-l", type=str, help="Specific location (e.g. Bangalore, Mumbai, Remote)")
    args = parser.parse_args()

    crawl_internships(location=args.location, source=args.source)
