import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { PLAN_LIMITS, type PlanType } from "@/lib/plans";

export async function POST(req: Request) {
  const cookieStore = cookies();

  // Anon client — only used to verify the user's session safely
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

  // Admin client — bypasses RLS for all DB writes
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { jobId } = await req.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!jobId || typeof jobId !== 'string' || !uuidRegex.test(jobId)) {
      return NextResponse.json({ error: "Invalid Job ID format" }, { status: 400 });
    }

    // 1. Get Candidate ID and Plan
    const { data: candidate } = await supabaseAdmin
      .from("candidates")
      .select("id, plan")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate profile not found. Please complete your profile first." }, { status: 404 });
    }

    // 2. Check Daily Limit
    const now = new Date();
    // Calculate start of day in IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istTime = new Date(now.getTime() + istOffset);
    istTime.setUTCHours(0, 0, 0, 0);
    const startOfDayIST = new Date(istTime.getTime() - istOffset);

    const { count, error: countError } = await supabaseAdmin
      .from("job_applications")
      .select("*", { count: 'exact', head: true })
      .eq("candidate_id", candidate.id)
      .gte("applied_at", startOfDayIST.toISOString());

    if (countError) throw countError;

    const userPlan = (candidate.plan || "free") as PlanType;
    const limit = PLAN_LIMITS[userPlan] || 5;

    if (count !== null && count >= limit) {
      return NextResponse.json({ 
        error: `Daily application limit reached (${limit}/day). Upgrade to Pro or Premium to apply to more jobs today!`,
        limitReached: true,
        limit
      }, { status: 403 });
    }

    // 2. Get Job to find Recruiter ID, Applicant Limits, and Apply URL
    const { data: job } = await supabaseAdmin
      .from("jobs")
      .select("recruiter_id, applicant_count, max_applicants, apply_url")
      .eq("id", jobId)
      .single();

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.max_applicants !== null && job.applicant_count >= job.max_applicants) {
      return NextResponse.json(
        { error: "This job has reached its maximum number of applicants." }, 
        { status: 403 }
      );
    }

    // 3. Insert Application (admin client bypasses RLS)
    const { error: appError } = await supabaseAdmin
      .from("job_applications")
      .insert({
        candidate_id: candidate.id,
        job_id: jobId,
        recruiter_id: job.recruiter_id,
        status: "applied",
      });

    if (appError) {
      if (appError.code === "23505") {
        return NextResponse.json({ error: "Already applied to this job" }, { status: 400 });
      }
      throw appError;
    }

    // 4. Increment Applicant Count
    await supabaseAdmin.rpc("increment_applicant_count", { job_id: jobId });

    // 5. Return the secure apply URL only on success
    return NextResponse.json({ success: true, apply_url: job.apply_url });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
