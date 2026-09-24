# JobTrue 5k+ Jobs/Day Automated Crawler Setup

This crawler suite automatically ingests, deduplicates, and extracts AI skills for **5,000+ jobs daily** across 9 major job sources:
- **Greenhouse** (Top tech startups)
- **Lever** (Fast-growing tech companies)
- **Ashby** (Modern high-growth startups)
- **Cutshort** (India tech roles)
- **Unstop** (Internships & early career)
- **JSearch** (Aggregated web postings)
- **Internshala** (Entry-level & internships)
- **Naukri** (India enterprise & tech roles)
- **LinkedIn** (Global & remote positions)

---

## 1. Automated GitHub Actions Setup (100% Free - 5,000+ jobs/day)

The GitHub Actions workflow [`.github/workflows/daily-crawler.yml`](file:///Users/lakshyadeep/Desktop/jobtrue-github/.github/workflows/daily-crawler.yml) is configured to run **every 2 hours (12 runs per day)**.

### Secrets required in GitHub Repository (`Settings -> Secrets and variables -> Actions`):
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `GROQ_API_KEY` (optional fallback)
- `JSEARCH_API_KEY` (optional)

Once added, GitHub Actions will run automatically 12 times a day, populating your database with **5,000 to 6,000+ jobs every 24 hours**.

---

## 2. Local High-Volume Manual Execution

To trigger a high-volume batch run immediately on your local machine:

```bash
cd crawler
pip install -r requirements.txt
playwright install chromium

# Run all 9 source crawlers in sequence
python main.py
```

To run a specific source individually (e.g. Naukri or LinkedIn only):
```bash
python main.py --source Naukri
python main.py --source LinkedIn
```

---

## 3. Server Deployment (Railway / VPS)

If hosting on Railway, Render, or a VPS:
- **Command**: `python main.py`
- **Cron Schedule**: `0 */2 * * *` (Every 2 hours)
- **Environment Variables**: Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`.
