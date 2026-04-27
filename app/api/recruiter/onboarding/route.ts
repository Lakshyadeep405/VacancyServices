import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const cookieStore = cookies();

    // Auth check via SSR client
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

    const body = await req.json();

    // Input validation - ADDED
    if (!body.company_name || typeof body.company_name !== 'string' || body.company_name.trim().length === 0) {
      return NextResponse.json({ error: "Company name is required" }, { status: 400 });
    }
    if (body.company_name.length > 200) {
      return NextResponse.json({ error: "Company name too long (max 200 characters)" }, { status: 400 });
    }
    if (body.company_website && body.company_website.length > 500) {
      return NextResponse.json({ error: "Company website URL too long" }, { status: 400 });
    }

    // Use service role to bypass RLS for the recruiters table
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    // Check if recruiter already exists
    const { data: existing } = await supabaseAdmin
      .from("recruiters")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let recruiterId: string;

    if (existing) {
      // Update existing
      const { error: updateError } = await supabaseAdmin
        .from("recruiters")
        .update({
          company_name: body.company_name || "",
          company_website: body.company_website || "",
          industry: body.industry || "",
          company_size: body.company_size || "",
          description: body.description || "",
        })
        .eq("id", existing.id);

      if (updateError) throw updateError;
      recruiterId = existing.id;
    } else {
      // Insert new
      const { data: newRec, error: insertError } = await supabaseAdmin
        .from("recruiters")
        .insert({
          user_id: user.id,
          company_name: body.company_name || "",
          company_website: body.company_website || "",
          industry: body.industry || "",
          company_size: body.company_size || "",
          description: body.description || "",
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      recruiterId = newRec.id;
    }

    return NextResponse.json({ success: true, recruiterId });
  } catch (err: any) {
    console.error("Onboarding API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
