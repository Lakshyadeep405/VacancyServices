-- RPC to fetch jobs with match scores for a specific candidate
CREATE OR REPLACE FUNCTION get_jobs_with_scores(p_candidate_id UUID, p_limit INT, p_offset INT, p_query TEXT DEFAULT '', p_category TEXT DEFAULT '', p_city TEXT DEFAULT '')
RETURNS TABLE (
    id UUID,
    title TEXT,
    company TEXT,
    city TEXT,
    category TEXT,
    description TEXT,
    skills_required TEXT[],
    experience_required TEXT,
    salary_range TEXT,
    created_at TIMESTAMPTZ,
    is_active BOOLEAN,
    expires_at TIMESTAMPTZ,
    match_score_value INT,
    match_reason TEXT,
    match_skills_matched TEXT[],
    match_skills_missing TEXT[],
    match_candidate_id UUID,
    total_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    WITH filtered_jobs AS (
        SELECT 
            j.*,
            ms.score as match_score_value,
            ms.one_line_reason as match_reason,
            ms.matched_skills as match_skills_matched,
            ms.missing_skills as match_skills_missing,
            ms.candidate_id as match_candidate_id
        FROM jobs j
        LEFT JOIN match_scores ms ON j.id = ms.job_id AND ms.candidate_id = p_candidate_id
        WHERE j.is_active = true 
          AND (j.expires_at IS NULL OR j.expires_at > NOW())
          AND (p_query = '' OR (j.title ILIKE '%' || p_query || '%' OR j.company ILIKE '%' || p_query || '%' OR j.city ILIKE '%' || p_query || '%'))
          AND (p_category = '' OR j.category ILIKE '%' || p_category || '%')
          AND (p_city = '' OR (
              CASE 
                WHEN LOWER(p_city) = 'remote' THEN j.city ILIKE '%remote%'
                ELSE j.city ILIKE '%' || p_city || '%'
              END
          ))
    )
    SELECT 
        fj.id, fj.title, fj.company, fj.city, fj.category, fj.description, 
        fj.skills_required, fj.experience_required, fj.salary_range, 
        fj.created_at, fj.is_active, fj.expires_at,
        fj.match_score_value, fj.match_reason, fj.match_skills_matched, 
        fj.match_skills_missing, fj.match_candidate_id,
        COUNT(*) OVER() as total_count
    FROM filtered_jobs fj
    ORDER BY fj.match_score_value DESC NULLS LAST, fj.created_at DESC, fj.id DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
