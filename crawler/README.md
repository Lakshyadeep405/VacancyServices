# Crawler Setup

## Local Testing
cd crawler
pip install -r requirements.txt
playwright install chromium
cp .env.template .env
# Fill in your keys in .env
python main.py

## Railway Deployment
1. Connect GitHub repo to Railway
2. Set root directory: /crawler
3. Add environment variables:
   - SUPABASE_URL
   - SUPABASE_SERVICE_ROLE_KEY  
   - GEMINI_API_KEY
4. Start command: python main.py
5. Add cron: 0 */6 * * * (every 6 hours)
