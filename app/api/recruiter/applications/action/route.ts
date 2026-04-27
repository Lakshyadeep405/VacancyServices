import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
          set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }); },
          remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: '', ...options }); },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: recruiter } = await supabase
      .from("recruiters")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!recruiter) {
      return NextResponse.json({ error: "Only recruiters can perform this action" }, { status: 403 });
    }

    const { applicationId, action } = await req.json();

    if (!applicationId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Verify exactly what they want to change
    const validStatuses = ["pending", "shortlisted", "rejected", "in_review"];
    if (!validStatuses.includes(action)) {
      return NextResponse.json({ error: "Invalid status action" }, { status: 400 });
    }

    // Verify recruiter owns the job this application is for - ADDED
    const { data: application } = await supabase
      .from("job_applications")
      .select("id, recruiter_id")
      .eq("id", applicationId)
      .single();

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (application.recruiter_id !== recruiter.id) {
      return NextResponse.json({ error: "Forbidden - you don't own this application" }, { status: 403 });
    }

    // Use correct table name: job_applications (FIXED from "applications")
    const serviceRoleSupabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
          set(name: string, value: string, options: CookieOptions) {},
          remove(name: string, options: CookieOptions) {},
        },
      }
    );

    // Update Application Status - FIXED table name
    const { error: updateError } = await serviceRoleSupabase
      .from("job_applications")
      .update({ status: action })
      .eq("id", applicationId);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, newStatus: action });

  } catch (error: any) {
    console.error("Application action error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
