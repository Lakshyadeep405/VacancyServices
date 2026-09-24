import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const cookieStore = cookies();
  const hasAuthCookie = cookieStore.getAll().some((c) => c.name.startsWith("sb-"));

  if (!hasAuthCookie) {
    return NextResponse.json({ plan: "free" });
  }

  try {
    const { createServerClient } = await import("@supabase/ssr");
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

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: candidate, error } = await supabase
      .from("candidates")
      .select("plan, plan_expires_at")
      .eq("user_id", user.id)
      .single();

    if (error || !candidate) {
      return NextResponse.json({ plan: "free" });
    }

    // Check if plan has expired
    const isExpired = candidate.plan_expires_at && new Date(candidate.plan_expires_at) < new Date();
    
    return NextResponse.json({
      plan: isExpired ? "free" : (candidate.plan || "free"),
      expiresAt: candidate.plan_expires_at,
      isExpired
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
