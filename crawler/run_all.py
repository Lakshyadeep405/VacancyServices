#!/usr/bin/env python3
"""
run_all.py
Runs the complete crawler suite for both Jobs and Internships.
"""
import socket

# Force IPv4 resolution to eliminate macOS IPv6 DNS connection timeouts
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_first_getaddrinfo(*args, **kwargs):
    responses = _orig_getaddrinfo(*args, **kwargs)
    ipv4 = [r for r in responses if r[0] == socket.AF_INET]
    return ipv4 if ipv4 else responses
socket.getaddrinfo = _ipv4_first_getaddrinfo

import sys
import os
import argparse

sys.path.insert(0, os.path.dirname(__file__))
from main import crawl_jobs, crawl_internships

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="VacancyServices - Jobs & Internships Crawler")
    parser.add_argument("--source", "-s", type=str, help="Specific source (e.g. Internshala, Unstop, LinkedIn, Naukri)")
    parser.add_argument("--location", "-l", type=str, help="Specific location (e.g. Bangalore, Mumbai, Remote)")
    args = parser.parse_args()

    print("══════════════════════════════════════════════════")
    print(" 🚀 PHASE 1: CRAWLING FULL-TIME & REGULAR JOBS")
    print("══════════════════════════════════════════════════")
    crawl_jobs(location=args.location, source=args.source)

    print("\n══════════════════════════════════════════════════")
    print(" 🎓 PHASE 2: CRAWLING INTERNSHIPS & STUDENT ROLES")
    print("══════════════════════════════════════════════════")
    crawl_internships(location=args.location, source=args.source)
    print("\n✅ All jobs and internships crawlers finished!")
