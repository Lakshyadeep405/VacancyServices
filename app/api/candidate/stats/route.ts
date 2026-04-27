import { createServerComponentClient } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  // Get candidate info with user details using admin to bypass RLS
  const { data: candidate, error: candidateError } = await supabaseAdmin
    .from("candidates")
    .select(`
      id, 
      plan, 
      monthly_applies, 
      resume_text, 
      preferred_cities, 
      experience_years,
      users (
        email
      )
    `)
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (candidateError || !candidate) {
    console.error("Candidate fetch error:", candidateError, "for user:", session.user.id);
    return NextResponse.json({ error: "Candidate not found. Please complete onboarding first.", userId: session.user.id, supabaseError: candidateError }, { status: 404 });
  }

  const user = Array.isArray(candidate.users) ? candidate.users[0] : candidate.users;

  // Count apps this month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { count, error: countError } = await supabaseAdmin
    .from("job_applications")
    .select("*", { count: "exact", head: true })
    .eq("candidate_id", candidate.id)
    .gte("applied_at", startOfMonth.toISOString());

  return NextResponse.json({
    candidateId: candidate.id,
    fullName: session.user.user_metadata?.full_name || "New Candidate",
    email: user?.email || session.user.email,
    plan: candidate.plan || "free",
    usage: count || 0,
    limit: candidate.plan === "pro" ? 999999 : 100,
    candidateData: {
      name: session.user.user_metadata?.full_name || "New Candidate",
      email: user?.email || session.user.email,
      resume_text: candidate.resume_text,
      city: candidate.preferred_cities?.[0] || "",
      experience_years: candidate.experience_years?.toString() || "0",
    }
  });
}
