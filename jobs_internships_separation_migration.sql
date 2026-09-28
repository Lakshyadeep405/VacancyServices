-- Migration: Separate Jobs and Internships
-- Adds job_type column, index, and backfills existing rows.

ALTER TABLE public.jobs 
ADD COLUMN IF NOT EXISTS job_type TEXT DEFAULT 'job';

-- Create index for fast filtering between jobs and internships
CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON public.jobs(job_type);

-- Backfill existing internships based on employment_type, title, or apply_url
UPDATE public.jobs
SET 
  job_type = 'internship',
  employment_type = 'Internship'
WHERE 
  job_type IS NULL 
  OR job_type != 'internship'
  AND (
    employment_type ILIKE '%intern%'
    OR title ILIKE '%intern%'
    OR title ILIKE '%trainee%'
    OR apply_url ILIKE '%/internship%'
    OR apply_url ILIKE '%internshala.com/internship%'
    OR apply_url ILIKE '%unstop.com/internships%'
  );

-- Ensure all other jobs are explicitly set to 'job'
UPDATE public.jobs
SET job_type = 'job'
WHERE job_type IS NULL OR (job_type != 'internship' AND job_type != 'job');
