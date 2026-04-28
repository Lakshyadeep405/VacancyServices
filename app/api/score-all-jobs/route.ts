import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { computeScore } from "@/lib/scoring";

export const maxDuration = 300; // 5 minutes

export async function POST(req: NextRequest) {
  // Service role for DB operations
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { candidateId } = await req.json();

    if (!candidateId) {
      return NextResponse.json({ error: "Missing candidateId" }, { status: 400 });
    }

    // 1. Fetch Candidate skills
    const { data: candidate } = await supabase
      .from("candidates")
      .select("resume_skills, experience_years")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const resumeSkills = candidate.resume_skills || [];
    const experienceYears = Number(candidate.experience_years) || 0;

    // 2. Fetch ALL Active Jobs
    // Note: If there are >10,000 jobs, we might need to batch this fetch
    const { data: jobs, error: jobsError } = await supabase
      .from("jobs")
      .select("id, title, skills_required, experience_required")
      .eq("is_active", true);

    if (jobsError) throw jobsError;
    if (!jobs || jobs.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    console.log(`Scoring ${jobs.length} jobs for candidate ${candidateId}...`);

    // 3. Compute scores in memory (fast)
    const newRecords = jobs.map(job => {
      const scoreResult = computeScore(
        resumeSkills,
        job.skills_required || [],
        experienceYears,
        job.experience_required || "",
        job.id
      );

      return {
        candidate_id: candidateId,
        job_id: job.id,
        score: scoreResult.score,
        matched_skills: scoreResult.matched_skills,
        missing_skills: scoreResult.missing_skills,
        one_line_reason: scoreResult.one_line_reason,
        computed_at: new Date().toISOString(),
      };
    });

    // 4. Batch Upsert to match_scores (Supabase handles up to ~1000 per call comfortably, we'll chunk it)
    const chunkSize = 1000;
    for (let i = 0; i < newRecords.length; i += chunkSize) {
      const chunk = newRecords.slice(i, i + chunkSize);
      const { error: upsertError } = await supabase
        .from("match_scores")
        .upsert(chunk, { onConflict: "candidate_id,job_id" });
      
      if (upsertError) {
        console.error(`Error upserting chunk ${i / chunkSize}:`, upsertError);
      }
    }

    return NextResponse.json({ 
      success: true, 
      count: newRecords.length,
      message: `Successfully scored ${newRecords.length} jobs.` 
    });

  } catch (err: any) {
    console.error("Score All Jobs API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
