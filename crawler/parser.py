import json
import re
import os
import asyncio
from google import genai
from google.genai import types
from dotenv import load_dotenv
from bs4 import BeautifulSoup

load_dotenv()
from llm_utils import llm_manager

# Max 3 concurrent calls
_sem = asyncio.Semaphore(3)

def clean_html(html: str, career_url: str = "") -> str:
    """Strip boilerplate. Keep only job-relevant content."""
    soup = BeautifulSoup(html, "html.parser")

    # Remove noise tags
    for tag in soup(["script", "style", "nav", "footer", "header", "iframe", "noscript"]):
        tag.decompose()

    # Try to find job-specific section first
    job_section = (
        soup.find(id=re.compile(r"job|career|position|opening|hiring", re.I)) or
        soup.find(class_=re.compile(r"job|career|position|opening|hiring", re.I)) or
        soup.find("main") or
        soup.body
    )

    text = job_section.get_text(separator="\n", strip=True) if job_section else soup.get_text()

    # Collapse whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)

    return text[:10000] # Reduced from 15k to save tokens

async def parse_jobs_from_html(html: str, company: str, career_url: str) -> list[dict]:
    async with _sem:
        try:
            cleaned = clean_html(html, career_url)

            prompt = f"""Extract all job listings from this page. Return ONLY a JSON array.
Each job must have:
- title (string)
- city (string or null)
- state (string or null)
- category (Software Engineering | Data Science | Product Management | Design | Marketing | Finance | Operations | Sales | Other)
- description (string, full job description)
- skills_required (array of strings)
- experience_required (string or null)
- salary_range (string or null)
- apply_url (string, prepend {career_url} if relative)

CONTENT:
{cleaned}"""

            text = await llm_manager.call_groq(
                prompt=prompt,
                system_prompt="You extract job listings from career pages. Output ONLY a valid JSON array.",
                max_tokens=2000,
                json_mode=True
            )

            if not text:
                return []

            jobs = llm_manager.parse_json(text)

            if not isinstance(jobs, list):
                return []

            for i, job in enumerate(jobs):
                job["company"] = company
                job["source_url"] = f"{career_url}#{job.get('title','').replace(' ','-')}-{i}"
                job["source_type"] = "crawled"
                job["is_active"] = True

            return jobs

        except Exception as e:
            print(f"  Parse failed for {company}: {e}")
            return []
