-- Resume skills migration (from previous session)
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS resume_skills TEXT[] DEFAULT '{}';
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS experience_years NUMERIC DEFAULT 0;

-- Recruiters table schema fixes
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS company_name TEXT DEFAULT '';
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS company_website TEXT DEFAULT '';
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT '';
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS company_size TEXT DEFAULT '';
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';

-- Jobs table: add recruiter-specific columns if missing
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS recruiter_id UUID REFERENCES recruiters(id);
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_manual_post BOOLEAN DEFAULT false;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'crawler';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_min TEXT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_max TEXT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS application_deadline TEXT;

-- RLS Policies for recruiters table
ALTER TABLE recruiters ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any (safe to re-run)
DROP POLICY IF EXISTS "recruiters_insert" ON recruiters;
DROP POLICY IF EXISTS "recruiters_select" ON recruiters;
DROP POLICY IF EXISTS "recruiters_update" ON recruiters;

-- Allow authenticated users to manage their own recruiter profile
CREATE POLICY "recruiters_insert" ON recruiters 
  FOR INSERT TO authenticated 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "recruiters_select" ON recruiters 
  FOR SELECT TO authenticated 
  USING (user_id = auth.uid());

CREATE POLICY "recruiters_update" ON recruiters 
  FOR UPDATE TO authenticated 
  USING (user_id = auth.uid());

-- Allow service role full access (for API routes)
DROP POLICY IF EXISTS "service_role_full_access" ON recruiters;
CREATE POLICY "service_role_full_access" ON recruiters
  FOR ALL TO service_role
  USING (true);
