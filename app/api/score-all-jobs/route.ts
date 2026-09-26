import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { scoreCandidateJobs } from "@/lib/candidate-processing";

export const maxDuration = 60; // Safe timeout for serverless

export async function POST(req: NextRequest) {
  const cookieStore = cookies();

  // 1. Authenticate caller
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

  // Service role for DB verification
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

    // 2. Verify candidate belongs to authenticated user
    const { data: candidateProfile } = await supabase
      .from("candidates")
      .select("id, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidateProfile || candidateProfile.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden: You can only score jobs for your own profile" }, { status: 403 });
    }

    // 3. Score active jobs (capped at 200 to prevent unbounded serverless timeouts)
    const count = await scoreCandidateJobs(candidateId, 200);

    return NextResponse.json({
      success: true,
      count,
      message: `Successfully scored ${count} jobs.`,
    });
  } catch (err: any) {
    console.error("Score All Jobs API error:", err);
    return NextResponse.json({ error: err.message || "An unexpected error occurred" }, { status: 500 });
  }
}
