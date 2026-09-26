-- ==============================================================================
-- VACANCYSERVICES MASTER SECURITY & DATA MODEL MIGRATION
-- Run this once in the Supabase SQL Editor
-- ==============================================================================

-- 1. Ensure required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Core Users Table
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'candidate' CHECK (role IN ('candidate', 'recruiter', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Core Candidates Table
CREATE TABLE IF NOT EXISTS public.candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    phone TEXT,
    resume_url TEXT,
    resume_text TEXT,
    skills TEXT[] DEFAULT '{}',
    resume_skills TEXT[] DEFAULT '{}',
    experience_years NUMERIC DEFAULT 0,
    college TEXT,
    cgpa NUMERIC,
    city TEXT,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'premium', 'ultra')),
    plan_expires_at TIMESTAMPTZ,
    monthly_applies INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Core Recruiters Table
CREATE TABLE IF NOT EXISTS public.recruiters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    company_name TEXT NOT NULL,
    company_website TEXT,
    industry TEXT,
    company_size TEXT,
    description TEXT,
    plan TEXT NOT NULL DEFAULT 'recruiter_free' CHECK (plan IN ('recruiter_free', 'recruiter_pro')),
    plan_expires_at TIMESTAMPTZ,
    verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Core Jobs Table & Constraints
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recruiter_id UUID REFERENCES public.recruiters(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    city TEXT,
    state TEXT,
    category TEXT DEFAULT 'Other',
    description TEXT,
    skills_required TEXT[] DEFAULT '{}',
    experience_required TEXT,
    salary_range TEXT,
    apply_url TEXT NOT NULL,
    source_url TEXT,
    source_type TEXT DEFAULT 'crawler',
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_manual_post BOOLEAN NOT NULL DEFAULT false,
    applicant_count INT NOT NULL DEFAULT 0,
    max_applicants INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days')
);

-- Ensure Unique Constraints on Job URLs
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_apply_url') THEN
        ALTER TABLE public.jobs ADD CONSTRAINT unique_apply_url UNIQUE (apply_url);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_source_url') THEN
        CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_source_url_unique ON public.jobs (source_url) WHERE source_url IS NOT NULL;
    END IF;
END $$;

-- 6. Core Job Applications Table
CREATE TABLE IF NOT EXISTS public.job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    recruiter_id UUID REFERENCES public.recruiters(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'shortlisted', 'rejected', 'in_review', 'hired')),
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT,
    CONSTRAINT unique_candidate_job_application UNIQUE (candidate_id, job_id)
);

-- 7. Core Match Scores Table
CREATE TABLE IF NOT EXISTS public.match_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    score INT NOT NULL CHECK (score >= 0 AND score <= 100),
    matched_skills TEXT[] DEFAULT '{}',
    missing_skills TEXT[] DEFAULT '{}',
    one_line_reason TEXT,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_candidate_job_match UNIQUE (candidate_id, job_id)
);

-- 8. Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
    recruiter_id UUID REFERENCES public.recruiters(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    plan_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    plan_expires_at TIMESTAMPTZ,
    payu_txn_id TEXT NOT NULL UNIQUE,
    payu_payment_id TEXT,
    amount NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    product_info TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sub_owner CHECK (
        (candidate_id IS NOT NULL AND recruiter_id IS NULL) OR 
        (candidate_id IS NULL AND recruiter_id IS NOT NULL)
    )
);

-- 9. AI Usage Table
CREATE TABLE IF NOT EXISTS public.ai_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ai_usage_user_date_unique UNIQUE (user_id, date)
);

-- ==============================================================================
-- ATOMIC STORED PROCEDURES (RPCs)
-- ==============================================================================

-- Atomic AI Usage Increment (Replaces racy read-then-write)
CREATE OR REPLACE FUNCTION public.increment_ai_usage(p_user_id UUID, p_date DATE)
RETURNS INT AS $$
DECLARE
    v_count INT;
BEGIN
    INSERT INTO public.ai_usage (user_id, date, count, updated_at)
    VALUES (p_user_id, p_date, 1, NOW())
    ON CONFLICT (user_id, date) 
    DO UPDATE SET count = public.ai_usage.count + 1, updated_at = NOW()
    RETURNING count INTO v_count;
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic Applicant Counter Increment with Max Cap Check
CREATE OR REPLACE FUNCTION public.apply_and_increment_applicant(
    p_candidate_id UUID,
    p_job_id UUID,
    p_recruiter_id UUID
)
RETURNS JSON AS $$
DECLARE
    v_job RECORD;
    v_new_app_id UUID;
BEGIN
    -- Lock job row for update
    SELECT id, applicant_count, max_applicants, apply_url 
    INTO v_job 
    FROM public.jobs 
    WHERE id = p_job_id AND is_active = true 
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Job not found or inactive');
    END IF;

    IF v_job.max_applicants IS NOT NULL AND v_job.applicant_count >= v_job.max_applicants THEN
        RETURN json_build_object('success', false, 'error', 'Applicant limit reached for this position');
    END IF;

    -- Insert Application
    INSERT INTO public.job_applications (candidate_id, job_id, recruiter_id, status)
    VALUES (p_candidate_id, p_job_id, p_recruiter_id, 'applied')
    RETURNING id INTO v_new_app_id;

    -- Increment Count
    UPDATE public.jobs 
    SET applicant_count = applicant_count + 1 
    WHERE id = p_job_id;

    RETURN json_build_object('success', true, 'apply_url', v_job.apply_url);
EXCEPTION
    WHEN unique_violation THEN
        RETURN json_build_object('success', false, 'error', 'Already applied to this job');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS across all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruiters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

-- users: Users can only view their own record; no client writes (handled via auth triggers)
DROP POLICY IF EXISTS "users_self_read" ON public.users;
CREATE POLICY "users_self_read" ON public.users FOR SELECT TO authenticated
USING (id = auth.uid());

-- candidates: Candidate can read/update their own profile
DROP POLICY IF EXISTS "candidates_self_manage" ON public.candidates;
CREATE POLICY "candidates_self_manage" ON public.candidates FOR ALL TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- recruiters: Recruiter can read/update their own profile
DROP POLICY IF EXISTS "recruiters_self_manage" ON public.recruiters;
CREATE POLICY "recruiters_self_manage" ON public.recruiters FOR ALL TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- jobs: Anyone can read active jobs; Recruiters can manage only their own jobs
DROP POLICY IF EXISTS "jobs_public_read" ON public.jobs;
CREATE POLICY "jobs_public_read" ON public.jobs FOR SELECT TO anon, authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "jobs_recruiter_write" ON public.jobs;
CREATE POLICY "jobs_recruiter_write" ON public.jobs FOR ALL TO authenticated
USING (recruiter_id IN (SELECT id FROM public.recruiters WHERE user_id = auth.uid()))
WITH CHECK (recruiter_id IN (SELECT id FROM public.recruiters WHERE user_id = auth.uid()));

-- job_applications: Candidates see their own applications; Recruiters see applications to their jobs
DROP POLICY IF EXISTS "applications_candidate_read" ON public.job_applications;
CREATE POLICY "applications_candidate_read" ON public.job_applications FOR SELECT TO authenticated
USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "applications_recruiter_read" ON public.job_applications;
CREATE POLICY "applications_recruiter_read" ON public.job_applications FOR SELECT TO authenticated
USING (recruiter_id IN (SELECT id FROM public.recruiters WHERE user_id = auth.uid()));

-- match_scores: Candidates see only their own match scores
DROP POLICY IF EXISTS "match_scores_self" ON public.match_scores;
CREATE POLICY "match_scores_self" ON public.match_scores FOR SELECT TO authenticated
USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

-- subscriptions: Owners see their subscriptions
DROP POLICY IF EXISTS "subscriptions_candidate_read" ON public.subscriptions;
CREATE POLICY "subscriptions_candidate_read" ON public.subscriptions FOR SELECT TO authenticated
USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "subscriptions_recruiter_read" ON public.subscriptions;
CREATE POLICY "subscriptions_recruiter_read" ON public.subscriptions FOR SELECT TO authenticated
USING (recruiter_id IN (SELECT id FROM public.recruiters WHERE user_id = auth.uid()));

-- ai_usage: Users read their own AI quota usage
DROP POLICY IF EXISTS "ai_usage_self" ON public.ai_usage;
CREATE POLICY "ai_usage_self" ON public.ai_usage FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Service role bypass for backend APIs
DROP POLICY IF EXISTS "service_role_users" ON public.users;
CREATE POLICY "service_role_users" ON public.users FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_candidates" ON public.candidates;
CREATE POLICY "service_role_candidates" ON public.candidates FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_recruiters" ON public.recruiters;
CREATE POLICY "service_role_recruiters" ON public.recruiters FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_jobs" ON public.jobs;
CREATE POLICY "service_role_jobs" ON public.jobs FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_applications" ON public.job_applications;
CREATE POLICY "service_role_applications" ON public.job_applications FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_match_scores" ON public.match_scores;
CREATE POLICY "service_role_match_scores" ON public.match_scores FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_subscriptions" ON public.subscriptions;
CREATE POLICY "service_role_subscriptions" ON public.subscriptions FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_ai_usage" ON public.ai_usage;
CREATE POLICY "service_role_ai_usage" ON public.ai_usage FOR ALL TO service_role USING (true);

-- Revoke anon on jobs_with_scores view
REVOKE ALL ON public.jobs_with_scores FROM anon;
GRANT SELECT ON public.jobs_with_scores TO authenticated;

-- ==============================================================================
-- PERFORMANCE & TRIGRAM SEARCH INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_jobs_active_created ON public.jobs (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_city_trgm ON public.jobs USING gin (city gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_title_trgm ON public.jobs USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_company_trgm ON public.jobs USING gin (company gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_skills_gin ON public.jobs USING gin (skills_required);
CREATE INDEX IF NOT EXISTS idx_match_scores_lookup ON public.match_scores (candidate_id, job_id);
