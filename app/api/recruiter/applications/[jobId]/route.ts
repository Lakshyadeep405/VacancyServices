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

    // Fetch applications joined with candidates and match_scores
    // Note: match_scores join depends on candidate_id AND job_id matching
    const { data: applications, error } = await supabase
      .from("job_applications")
      .select(`
        *,
        candidate:candidates (
          *,
          user:users (email)
        )
      `)
      .eq("job_id", jobId);

    if (error) throw error;

    // Manually fetch match scores to ensure accuracy (Supabase join on non-FK is tricky)
    const candidateIds = applications.map(a => a.candidate_id);
    const { data: scores } = await supabase
      .from("match_scores")
      .select("*")
      .eq("job_id", jobId)
      .in("candidate_id", candidateIds);
    
    const formatted = applications.map(app => {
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
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
