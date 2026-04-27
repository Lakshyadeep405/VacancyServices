-- Payment and Subscriptions Migration
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES recruiters(id) ON DELETE CASCADE, -- Allow for recruiter subscriptions
  plan TEXT DEFAULT 'free',
  plan_started_at TIMESTAMPTZ DEFAULT NOW(),
  plan_expires_at TIMESTAMPTZ,
  payu_txn_id TEXT UNIQUE,
  payu_payment_id TEXT,
  amount NUMERIC,
  status TEXT DEFAULT 'pending',
  product_info TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- Ensure it's either a candidate OR a recruiter subscription, not both
  CONSTRAINT chk_sub_owner CHECK (
    (candidate_id IS NOT NULL AND recruiter_id IS NULL) OR 
    (candidate_id IS NULL AND recruiter_id IS NOT NULL)
  )
);

-- Add plan info to candidates table
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free';
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ;

-- Add plan info to recruiters table
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'recruiter_free';
ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ;

-- Add max_applicants to jobs table
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS max_applicants INTEGER DEFAULT NULL;

-- Enable RLS on subscriptions
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Candidates can view their own subscriptions
DROP POLICY IF EXISTS "candidates_view_own_subscriptions" ON subscriptions;
CREATE POLICY "candidates_view_own_subscriptions" ON subscriptions
  FOR SELECT TO authenticated
  USING (candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid()));

-- Recruiters can view their own subscriptions
DROP POLICY IF EXISTS "recruiters_view_own_subscriptions" ON subscriptions;
CREATE POLICY "recruiters_view_own_subscriptions" ON subscriptions
  FOR SELECT TO authenticated
  USING (recruiter_id IN (SELECT id FROM recruiters WHERE user_id = auth.uid()));

-- Service role has full access
DROP POLICY IF EXISTS "service_role_all_subscriptions" ON subscriptions;
CREATE POLICY "service_role_all_subscriptions" ON subscriptions
  FOR ALL TO service_role
  USING (true);
