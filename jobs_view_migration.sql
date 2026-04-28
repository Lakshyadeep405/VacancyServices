-- Create a view that combines jobs and match scores in a way that's easy to query
-- without accidentally filtering out jobs that don't have a score yet.
CREATE OR REPLACE VIEW jobs_with_scores AS
SELECT 
    j.*,
    ms.candidate_id as match_candidate_id,
    ms.score as match_score_value,
    ms.one_line_reason as match_reason,
    ms.matched_skills as match_skills_matched,
    ms.missing_skills as match_skills_missing
FROM jobs j
LEFT JOIN match_scores ms ON j.id = ms.job_id;

-- Allow authenticated users to view this view
GRANT SELECT ON jobs_with_scores TO authenticated;
GRANT SELECT ON jobs_with_scores TO anon;
