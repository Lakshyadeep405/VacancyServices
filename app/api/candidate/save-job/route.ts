import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isPersonalMode, toggleSavedJobLocal } from "@/lib/personal-store";

const saveRateLimit = new Map<string, number>();

export async function POST(req: Request) {
  try {
    if (isPersonalMode()) {
      const { jobId, action } = await req.json();
      if (!jobId || !action) {
        return NextResponse.json({ error: "Job ID and action are required" }, { status: 400 });
      }
      toggleSavedJobLocal(jobId, action === "unsave" ? "unsave" : "save");
      return NextResponse.json({ success: true, action });
    }

    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId, action } = await req.json();

    if (!jobId || !action) {
      return NextResponse.json({ error: "Job ID and action are required" }, { status: 400 });
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(jobId)) {
      return NextResponse.json({ error: "Invalid Job ID format" }, { status: 400 });
    }

    // Rate limiter
    const lastAction = saveRateLimit.get(user.id);
    if (lastAction && Date.now() - lastAction < 1000) {
      return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
    }
    saveRateLimit.set(user.id, Date.now());

    // Get candidate ID
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate profile not found." }, { status: 404 });
    }

    if (action === "save") {
      const { error } = await supabase
        .from("saved_jobs")
        .insert({
          candidate_id: candidate.id,
          job_id: jobId,
        });
      
      if (error && error.code !== '23505') { // Ignore unique constraint violation
        throw error;
      }
    } else if (action === "unsave") {
      const { error } = await supabase
        .from("saved_jobs")
        .delete()
        .match({
          candidate_id: candidate.id,
          job_id: jobId,
        });

      if (error) throw error;
    }

    return NextResponse.json({ success: true, action });
  } catch (error: any) {
    console.error("Save job error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
