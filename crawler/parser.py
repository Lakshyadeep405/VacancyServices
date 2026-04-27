import json
import re
import os
import asyncio
from google import genai
from google.genai import types
from dotenv import load_dotenv
from bs4 import BeautifulSoup

load_dotenv()
client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

# Max 3 concurrent Gemini calls to avoid rate limits
_gemini_sem = asyncio.Semaphore(3)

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

    return text[:15000]

async def parse_jobs_from_html(html: str, company: str, career_url: str) -> list[dict]:
    async with _gemini_sem:
        try:
            cleaned = clean_html(html, career_url)

            prompt = f"""Extract all job listings from this careers page content.
Return ONLY a valid JSON array, no explanation, no markdown, no backticks.
Each job must have these exact fields:
- title (string)
- city (string or null)
- state (string or null)
- category (string: Software Engineering | Data Science | Product Management | Design | Marketing | Finance | Operations | Sales | Other)
- description (string, full job description — include all responsibilities, requirements, qualifications, and any other relevant details)
- skills_required (array of strings)
- experience_required (string or null)
- salary_range (string or null)
- apply_url (string, full URL — if relative path, prepend {career_url})

If no jobs found, return [].

CONTENT:
{cleaned}"""

            # Gemini is sync — run in thread pool
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=prompt
                )
            )

            text = response.text.strip()

            json_match = re.search(r'\[[\s\S]*\]', text)
            if not json_match:
                return []

            jobs = json.loads(json_match.group(0))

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
