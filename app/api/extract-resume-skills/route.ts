import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { extractCandidateSkills, scoreCandidateJobs } from "@/lib/candidate-processing";

export async function POST(req: NextRequest) {
  const cookieStore = cookies();
  
  // Auth check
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

  // Service role client to verify ownership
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

    // Verify candidate belongs to user
    const { data: candidateProfile } = await supabase
      .from("candidates")
      .select("id, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidateProfile || candidateProfile.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const skills = await extractCandidateSkills(candidateId);
    
    // In-process scoring
    try {
      await scoreCandidateJobs(candidateId);
    } catch (scoreErr) {
      console.error("In-process scoring failed:", scoreErr);
    }

    return NextResponse.json({ success: true, skills });
  } catch (err: any) {
    console.error("Skill extraction route error:", err);
    return NextResponse.json({ error: err.message || "An unexpected error occurred" }, { status: 500 });
  }
}
