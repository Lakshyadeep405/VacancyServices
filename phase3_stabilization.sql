-- Phase 3: Crawler & Data Stabilization

-- 1. Ensure duplicate prevention via UNIQUE constraint on apply_url
-- We use a hash or just the text if it's not too long. apply_url is TEXT.
-- First, clean up any existing duplicates (keep the latest one)
DELETE FROM jobs a USING jobs b
WHERE a.id < b.id 
AND a.apply_url = b.apply_url;

-- Now add the constraint
ALTER TABLE jobs ADD CONSTRAINT unique_apply_url UNIQUE (apply_url);

-- 2. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_jobs_is_active ON jobs(is_active);
CREATE INDEX IF NOT EXISTS idx_jobs_city ON jobs(city);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at);

-- 3. Auto-expiry Logic (mark 15+ day old jobs as inactive)
-- Create a function that can be called via CRON or periodically
CREATE OR REPLACE FUNCTION expire_old_jobs() 
RETURNS void AS $$
BEGIN
  UPDATE jobs 
  SET is_active = false 
  WHERE created_at < NOW() - INTERVAL '15 days' 
  AND is_active = true;
END;
$$ LANGUAGE plpgsql;

-- 4. Ensure is_active is true for new jobs
ALTER TABLE jobs ALTER COLUMN is_active SET DEFAULT true;

-- 5. Add recruiter_id to jobs if not already there (safety check)
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='recruiter_id') THEN
    ALTER TABLE jobs ADD COLUMN recruiter_id UUID REFERENCES recruiters(id);
  END IF;
END $$;
