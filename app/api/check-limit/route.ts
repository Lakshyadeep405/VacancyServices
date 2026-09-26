import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Daily limits per plan (free upgraded to unlimited for 10-day promotional period)
const DAILY_LIMITS: Record<string, number> = {
  free:    999999, // 100% Free during 10-day launch
  pro:     999999,
  premium: 999999,
  ultra:   999999,
};

export async function GET(req: Request) {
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

  const { searchParams } = new URL(req.url);
  const candidateId = searchParams.get("candidateId");

  if (!candidateId) {
    return NextResponse.json({ error: "Missing candidateId" }, { status: 400 });
  }

  // Validate UUID format - ADDED
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(candidateId)) {
    return NextResponse.json({ error: "Invalid candidateId format" }, { status: 400 });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  // Verify candidate belongs to user - ADDED
  const { data: candidateProfile } = await supabaseAdmin
    .from("candidates")
    .select("id, user_id")
    .eq("id", candidateId)
    .single();

  if (!candidateProfile || candidateProfile.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 1. Get candidate's plan
  const { data: candidate, error: candidateError } = await supabaseAdmin
    .from("candidates")
    .select("plan, plan_expires_at")
    .eq("id", candidateId)
    .single();

  if (candidateError || !candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }

  // Treat expired paid plans as free
  let effectivePlan = candidate.plan || "free";
  if (
    effectivePlan !== "free" &&
    candidate.plan_expires_at &&
    new Date(candidate.plan_expires_at) < new Date()
  ) {
    effectivePlan = "free";
  }

  const limit = DAILY_LIMITS[effectivePlan] ?? DAILY_LIMITS["free"];

  // 2. Count today's applications (reset at midnight IST)
  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      0, 0, 0, 0
    )
  );
  // IST is UTC+5:30, so subtract 5h30m to get IST midnight in UTC
  startOfToday.setUTCHours(startOfToday.getUTCHours() - 5);
  startOfToday.setUTCMinutes(startOfToday.getUTCMinutes() - 30);

  const { count, error: countError } = await supabaseAdmin
    .from("job_applications")
    .select("*", { count: "exact", head: true })
    .eq("candidate_id", candidateId)
    .gte("applied_at", startOfToday.toISOString());

  if (countError) {
    console.error("Count error:", countError);
  }

  const usage = count || 0;
  const remaining = Math.max(0, limit - usage);
  const allowed = remaining > 0;

  return NextResponse.json({
    allowed,
    usage,
    limit,
    remaining,
    plan: effectivePlan,
    resetInfo: "Limits reset every day at midnight IST",
  });
}
