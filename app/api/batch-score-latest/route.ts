import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  const cookieStore = cookies();
  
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

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { candidateId } = await req.json();
    if (!candidateId) return NextResponse.json({ error: "Missing candidateId" }, { status: 400 });

    // 1. Get latest 30 active jobs
    const { data: jobs } = await supabase
      .from("jobs")
      .select("id")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!jobs || jobs.length === 0) return NextResponse.json({ success: true, message: "No jobs to score" });

    // 2. Call the existing compute-score API (internal fetch)
    const baseUrl = req.nextUrl.origin;
    const res = await fetch(`${baseUrl}/api/compute-score`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": cookieStore.toString() // Forward auth cookies
      },
      body: JSON.stringify({
        candidateId,
        jobIds: jobs.map(j => j.id)
      })
    });

    const result = await res.json();
    return NextResponse.json(result);

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
