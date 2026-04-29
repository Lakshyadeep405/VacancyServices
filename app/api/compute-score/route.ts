import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { computeScore } from "@/lib/scoring";

export async function POST(req: NextRequest) {
  const cookieStore = cookies();
  
  // Auth check - ADDED
  const supabaseAuth = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value; },
        set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }); },
        remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: "", ...options }); },
      },
    }
  );

  const { data: { user } } = await supabaseAuth.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Service role for DB operations
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const body = await req.json();
    const { candidateId, jobId, jobIds } = body;

    if (!candidateId) {
      return NextResponse.json({ error: "Missing candidateId" }, { status: 400 });
    }

    const idsToScore = jobIds && Array.isArray(jobIds) ? jobIds : (jobId ? [jobId] : []);
    
    if (idsToScore.length === 0) {
      return NextResponse.json({ error: "No jobs provided" }, { status: 400 });
    }

    // Validate UUID format - ADDED
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(candidateId)) {
      return NextResponse.json({ error: "Invalid candidateId format" }, { status: 400 });
    }

    // Fetch Candidate with ownership verification - ADDED
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_skills, experience_years, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    // Verify ownership - ADDED
    if (candidate.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const resumeSkills = candidate.resume_skills || [];
    const experienceYears = Number(candidate.experience_years) || 0;

    // 1. Fetch existing scores to avoid redundant calculation
    const { data: existingScores } = await supabase
      .from("match_scores")
      .select("job_id, score, matched_skills, missing_skills, one_line_reason")
      .eq("candidate_id", candidateId)
      .in("job_id", idsToScore);

    const results: Record<string, any> = {};
    const existingJobIds = new Set();

    if (existingScores) {
      existingScores.forEach(s => {
        results[s.job_id] = s;
        existingJobIds.add(s.job_id);
      });
    }

    // 2. Identify which jobs still need scoring
    const missingJobIds = idsToScore.filter(id => !existingJobIds.has(id));

    if (missingJobIds.length > 0) {
      // Fetch Jobs only for those missing scores
      const { data: jobsToScore } = await supabase
        .from("jobs")
        .select("id, title, skills_required, experience_required")
        .in("id", missingJobIds);

      if (jobsToScore && jobsToScore.length > 0) {
        const newRecords = [];

        for (const job of jobsToScore) {
          const scoreResult = computeScore(
            resumeSkills,
            job.skills_required || [],
            experienceYears,
            job.experience_required || "",
            job.id
          );

          results[job.id] = scoreResult;

          newRecords.push({
            candidate_id: candidateId,
            job_id: job.id,
            score: scoreResult.score,
            matched_skills: scoreResult.matched_skills,
            missing_skills: scoreResult.missing_skills,
            one_line_reason: scoreResult.one_line_reason,
            computed_at: new Date().toISOString(),
          });
        }

        // Batch Upsert new scores
        if (newRecords.length > 0) {
          const { error: upsertError } = await supabase
            .from("match_scores")
            .upsert(newRecords, { onConflict: "candidate_id,job_id" });
          
          if (upsertError) {
            console.error("Error upserting match_scores:", upsertError);
          }
        }
      }
    }

    // Support single requested jobId for backward compatibility
    if (jobId && !jobIds) {
       return NextResponse.json({ success: true, data: results[jobId] });
    }

    return NextResponse.json({ success: true, data: results });

  } catch (err: any) {
    console.error("Compute Score API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}