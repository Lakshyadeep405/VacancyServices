-- ============================================================
-- SQL to Remove All Jobs from Database
-- Run this in the Supabase Dashboard -> SQL Editor
-- This bypasses REST API egress quota restrictions.
-- ============================================================

-- Cascade will safely remove related entries in saved_jobs and applications
TRUNCATE TABLE public.jobs CASCADE;

-- Confirm table is empty
SELECT COUNT(*) AS remaining_jobs FROM public.jobs;

