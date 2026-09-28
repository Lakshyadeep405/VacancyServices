-- ==============================================================================
-- VACANCYSERVICES P0 SECURITY REMEDIATION MIGRATION
-- Run in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

BEGIN;

-- ==============================================================================
-- 1. P0-3: ROW LEVEL SECURITY ON auto_applications & AUDITED TABLES
-- ==============================================================================

-- 1.1 auto_applications
CREATE TABLE IF NOT EXISTS public.auto_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'success'
);

ALTER TABLE public.auto_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auto_applications_candidate_select" ON public.auto_applications;
CREATE POLICY "auto_applications_candidate_select" ON public.auto_applications
    FOR SELECT TO authenticated
    USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "auto_applications_candidate_insert" ON public.auto_applications;
CREATE POLICY "auto_applications_candidate_insert" ON public.auto_applications
    FOR INSERT TO authenticated
    WITH CHECK (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "auto_applications_service_role" ON public.auto_applications;
CREATE POLICY "auto_applications_service_role" ON public.auto_applications
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

REVOKE ALL ON public.auto_applications FROM anon;
GRANT SELECT, INSERT ON public.auto_applications TO authenticated;
GRANT ALL ON public.auto_applications TO service_role;

-- 1.2 Audit: Ensure saved_jobs has RLS & policies
CREATE TABLE IF NOT EXISTS public.saved_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(candidate_id, job_id)
);

ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_jobs_select" ON public.saved_jobs;
CREATE POLICY "saved_jobs_select" ON public.saved_jobs
    FOR SELECT TO authenticated
    USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "saved_jobs_insert" ON public.saved_jobs;
CREATE POLICY "saved_jobs_insert" ON public.saved_jobs
    FOR INSERT TO authenticated
    WITH CHECK (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "saved_jobs_delete" ON public.saved_jobs;
CREATE POLICY "saved_jobs_delete" ON public.saved_jobs
    FOR DELETE TO authenticated
    USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "service_role_saved_jobs" ON public.saved_jobs;
CREATE POLICY "service_role_saved_jobs" ON public.saved_jobs
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

REVOKE ALL ON public.saved_jobs FROM anon;
GRANT SELECT, INSERT, DELETE ON public.saved_jobs TO authenticated;
GRANT ALL ON public.saved_jobs TO service_role;

-- 1.3 Audit: Ensure job_applications has RLS & policies
ALTER TABLE IF EXISTS public.job_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "applications_candidate_read" ON public.job_applications;
CREATE POLICY "applications_candidate_read" ON public.job_applications
    FOR SELECT TO authenticated
    USING (candidate_id IN (SELECT id FROM public.candidates WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "applications_recruiter_read" ON public.job_applications;
CREATE POLICY "applications_recruiter_read" ON public.job_applications
    FOR SELECT TO authenticated
    USING (recruiter_id IN (SELECT id FROM public.recruiters WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "service_role_applications" ON public.job_applications;
CREATE POLICY "service_role_applications" ON public.job_applications
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

REVOKE ALL ON public.job_applications FROM anon;
GRANT SELECT ON public.job_applications TO authenticated;
GRANT ALL ON public.job_applications TO service_role;


-- ==============================================================================
-- 2. P0-4: CLOSE PAYMENT PAYWALL BYPASS & PRIVILEGE ESCALATION
-- ==============================================================================

-- 2.1 Trigger-based column tamper protection for candidates
-- Prevents authenticated users from directly altering plan, plan_expires_at, monthly_applies
CREATE OR REPLACE FUNCTION public.prevent_candidate_subscription_tampering()
RETURNS TRIGGER AS $$
BEGIN
    -- Allow service_role to update any field
    IF (auth.jwt() ->> 'role' = 'service_role') THEN
        RETURN NEW;
    END IF;

    -- Block modifications to sensitive columns by regular users
    IF (NEW.plan IS DISTINCT FROM OLD.plan) OR
       (NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at) OR
       (NEW.monthly_applies IS DISTINCT FROM OLD.monthly_applies) THEN
        RAISE EXCEPTION 'Unauthorized: Subscription plan and quotas cannot be modified directly.'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_candidate_plan ON public.candidates;
CREATE TRIGGER trg_protect_candidate_plan
    BEFORE UPDATE ON public.candidates
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_candidate_subscription_tampering();

-- 2.2 Trigger-based column tamper protection for recruiters
-- Prevents authenticated users from directly altering plan, plan_expires_at, verified
CREATE OR REPLACE FUNCTION public.prevent_recruiter_subscription_tampering()
RETURNS TRIGGER AS $$
BEGIN
    -- Allow service_role to update any field
    IF (auth.jwt() ->> 'role' = 'service_role') THEN
        RETURN NEW;
    END IF;

    -- Block modifications to sensitive columns by regular users
    IF (NEW.plan IS DISTINCT FROM OLD.plan) OR
       (NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at) OR
       (NEW.verified IS DISTINCT FROM OLD.verified) THEN
        RAISE EXCEPTION 'Unauthorized: Recruiter subscription plan and verified status cannot be modified directly.'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_recruiter_plan ON public.recruiters;
CREATE TRIGGER trg_protect_recruiter_plan
    BEFORE UPDATE ON public.recruiters
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_recruiter_subscription_tampering();

-- 2.3 Restrict SECURITY DEFINER RPC Functions
-- Remove default EXECUTE permissions from PUBLIC, anon, authenticated
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE n.nspname = 'public' AND p.proname = 'increment_ai_usage'
    ) THEN
        REVOKE EXECUTE ON FUNCTION public.increment_ai_usage(UUID, DATE) FROM PUBLIC, anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.increment_ai_usage(UUID, DATE) TO service_role;
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE n.nspname = 'public' AND p.proname = 'apply_and_increment_applicant'
    ) THEN
        REVOKE EXECUTE ON FUNCTION public.apply_and_increment_applicant(UUID, UUID, UUID) FROM PUBLIC, anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.apply_and_increment_applicant(UUID, UUID, UUID) TO service_role;
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE n.nspname = 'public' AND p.proname = 'increment_applicant_count'
    ) THEN
        REVOKE EXECUTE ON FUNCTION public.increment_applicant_count(UUID) FROM PUBLIC, anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.increment_applicant_count(UUID) TO service_role;
    END IF;
END $$;


-- ==============================================================================
-- 3. SCHEMA DRIFT CONSOLIDATION (Finding 10)
-- Add all columns read/written across the application
-- ==============================================================================

-- 3.1 Users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS full_name TEXT;

-- 3.2 Candidates table
ALTER TABLE public.candidates ADD COLUMN IF NOT EXISTS preferred_cities TEXT[] DEFAULT '{}';
ALTER TABLE public.candidates ADD COLUMN IF NOT EXISTS preferred_categories TEXT[] DEFAULT '{}';

-- 3.3 Jobs table
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS crawled_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS employment_type TEXT;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS work_mode TEXT;

-- 3.4 Job Applications table
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT 'applied';
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS cover_letter_text TEXT;
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS interview_notes TEXT;
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS outcome TEXT;
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS outcome_date TIMESTAMPTZ;

COMMIT;
