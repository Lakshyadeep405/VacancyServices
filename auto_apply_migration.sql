-- Add subscription plan and monthly apply tracking to candidates table
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free';
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS monthly_applies INT DEFAULT 0;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS last_reset_at TIMESTAMPTZ DEFAULT NOW();

-- Create a table for tracking individual auto-applications if not exists
CREATE TABLE IF NOT EXISTS auto_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id),
    job_id UUID REFERENCES jobs(id),
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'success'
);
