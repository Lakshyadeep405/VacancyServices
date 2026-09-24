-- ai_usage_migration.sql
-- Creates the ai_usage table for tracking per-user daily AI API calls.
-- Run this once in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS ai_usage (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT ai_usage_user_date_unique UNIQUE (user_id, date)
);

-- Index for fast per-user date lookups
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date ON ai_usage (user_id, date);

-- Auto-update updated_at on row changes
CREATE OR REPLACE FUNCTION update_ai_usage_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS ai_usage_updated_at_trigger ON ai_usage;
CREATE TRIGGER ai_usage_updated_at_trigger
  BEFORE UPDATE ON ai_usage
  FOR EACH ROW EXECUTE FUNCTION update_ai_usage_updated_at();

-- RLS: users can only read their own rows; server (service role) handles writes
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own AI usage"
  ON ai_usage FOR SELECT
  USING (auth.uid() = user_id);

-- Service role bypasses RLS for inserts/updates (used by the rate limiter)
-- No additional policy needed for INSERT/UPDATE — service role key is used server-side.

COMMENT ON TABLE ai_usage IS
  'Tracks daily AI API call counts per user. Resets are implicit (date changes). Used by lib/ai-rate-limit.ts.';
