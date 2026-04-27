-- -----------------------------------------------------
-- Saved Jobs / Applications Data Store
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(candidate_id, job_id)
);

CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending', -- pending, shortlisted, rejected, hired
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(candidate_id, job_id)
);

-- Enable RLS
ALTER TABLE saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Allow users to see their own saved jobs
CREATE POLICY "saved_jobs_select" ON saved_jobs 
  FOR SELECT TO authenticated 
  USING (candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid()));

CREATE POLICY "saved_jobs_insert" ON saved_jobs 
  FOR INSERT TO authenticated 
  WITH CHECK (candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid()));

CREATE POLICY "saved_jobs_delete" ON saved_jobs 
  FOR DELETE TO authenticated 
  USING (candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid()));

-- Allow service role full access
CREATE POLICY "service_role_full_access" ON saved_jobs FOR ALL TO service_role USING (true);
CREATE POLICY "service_role_full_access" ON applications FOR ALL TO service_role USING (true);
