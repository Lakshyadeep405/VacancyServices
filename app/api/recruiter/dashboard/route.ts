import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = cookies();

    // Auth check
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
        },
      }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Service role for DB operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    // Get Recruiter
    const { data: recruiter } = await supabase
      .from("recruiters")
      .select("id, company_name")
      .eq("user_id", user.id)
      .single();

    if (!recruiter) {
      return NextResponse.json({ error: "not_onboarded" }, { status: 404 });
    }

    // Fetch stats & jobs
    const [jobsRes, appsRes] = await Promise.all([
      supabase.from("jobs").select("*", { count: "exact" }).eq("recruiter_id", recruiter.id).eq("is_active", true).order("created_at", { ascending: false }).limit(5),
      supabase.from("job_applications").select("*", { count: "exact" }).eq("recruiter_id", recruiter.id),
    ]);

    const jobs = jobsRes.data || [];
    const apps = appsRes.data || [];

    return NextResponse.json({
      recruiter,
      stats: {
        totalJobs: jobsRes.count || 0,
        totalApps: appsRes.count || 0,
        shortlisted: apps.filter((a: any) => a.status === "shortlisted").length,
        avgMatch: 0,
      },
      activeJobs: jobs,
    });
  } catch (err: any) {
    console.error("Dashboard API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
