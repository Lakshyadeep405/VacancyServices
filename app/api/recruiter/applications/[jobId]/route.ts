import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(req: Request, { params }: { params: { jobId: string } }) {
  const cookieStore = cookies();
  const supabase = createServerClient(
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

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const jobId = params.jobId;

    // 1. Resolve recruiter profile from authenticated user
    const { data: recruiter } = await supabase
      .from("recruiters")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!recruiter) {
      return NextResponse.json({ error: "Forbidden: Recruiter profile required" }, { status: 403 });
    }

    // 2. IDOR check: verify that this job belongs to the authenticated recruiter
    const { data: job } = await supabase
      .from("jobs")
      .select("id")
      .eq("id", jobId)
      .eq("recruiter_id", recruiter.id)
      .maybeSingle();

    if (!job) {
      return NextResponse.json({ error: "Job not found or access denied" }, { status: 404 });
    }

    // 3. Fetch applications using column allowlist
    const { data: applications, error } = await supabase
      .from("job_applications")
      .select(`
        id,
        status,
        applied_at,
        notes,
        candidate_id,
        candidate:candidates (
          id,
          phone,
          college,
          cgpa,
          skills,
          resume_skills,
          experience_years,
          city
        )
      `)
      .eq("job_id", jobId);

    if (error) throw error;

    // Fetch match scores for this job
    const candidateIds = (applications || []).map(a => a.candidate_id);
    const { data: scores } = await supabase
      .from("match_scores")
      .select("candidate_id, score, matched_skills, missing_skills, one_line_reason")
      .eq("job_id", jobId)
      .in("candidate_id", candidateIds);
    
    const formatted = (applications || []).map(app => {
      const score = scores?.find(s => s.candidate_id === app.candidate_id);
      return {
        ...app,
        match_score: score || null
      };
    });

    // Sort by score DESC
    formatted.sort((a, b) => (b.match_score?.score || 0) - (a.match_score?.score || 0));

    return NextResponse.json(formatted);

  } catch (err: any) {
    return NextResponse.json({ error: "Failed to fetch applications" }, { status: 500 });
  }
}
