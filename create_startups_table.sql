-- Migration: Create Startups Table for Bengaluru Startups & VCs directory
CREATE TABLE IF NOT EXISTS public.startups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    kind TEXT DEFAULT 'startup', -- 'startup' or 'vc'
    tagline TEXT,
    description TEXT,
    stage TEXT,                  -- 'Seed', 'Series A', 'Series B', 'Bootstrapped', 'Public', etc.
    sector TEXT,                 -- 'SaaS', 'AI', 'Fintech', 'Deeptech', 'Healthtech', etc.
    tags TEXT[],
    city TEXT DEFAULT 'Bengaluru',
    area TEXT,                   -- 'HSR Layout', 'Koramangala', 'Indiranagar', etc.
    hsr_location TEXT,
    lat NUMERIC,
    lng NUMERIC,
    logo TEXT,
    website TEXT,
    founders TEXT,
    founder_links JSONB DEFAULT '[]'::jsonb,
    founded_year INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast filtering
CREATE INDEX IF NOT EXISTS idx_startups_slug ON public.startups(slug);
CREATE INDEX IF NOT EXISTS idx_startups_area ON public.startups(area);
CREATE INDEX IF NOT EXISTS idx_startups_sector ON public.startups(sector);
CREATE INDEX IF NOT EXISTS idx_startups_stage ON public.startups(stage);
CREATE INDEX IF NOT EXISTS idx_startups_kind ON public.startups(kind);

-- Enable Row Level Security (RLS)
ALTER TABLE public.startups ENABLE ROW LEVEL SECURITY;

-- Allow public read access (like jobs)
CREATE POLICY "Allow public read access to startups"
ON public.startups FOR SELECT
USING (true);

-- Allow service role full access
CREATE POLICY "Allow service role all on startups"
ON public.startups FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
