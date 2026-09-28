/**
 * POST /api/scrape-jobs/save
 * Persists a live scraped job into the jobs table and adds it to the tracker.
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { LiveJob } from "@/lib/types";

export async function POST(req: Request) {
  const cookieStore = cookies();
  const supabaseAuth = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { job, candidateId }: { job: LiveJob; candidateId: string } =
      await req.json();

    if (!job || !candidateId) {
      return Response.json({ error: "job and candidateId required" }, { status: 400 });
    }

    // Verify candidate ownership
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("id", candidateId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!candidate) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const isIntern = 
      job.job_type === "internship" ||
      job.employment_type?.toLowerCase().includes("intern") ||
      job.title?.toLowerCase().includes("intern") ||
      job.title?.toLowerCase().includes("trainee");

    // Upsert into jobs table (match by source_url / apply_url)
    const { data: upsertedJob, error: jobError } = await supabase
      .from("jobs")
      .upsert(
        {
          title: job.title,
          company: job.company,
          city: job.location,
          description: job.description || null,
          apply_url: job.apply_url,
          source_url: job.apply_url,
          source_type: "live_search",
          is_active: true,
          crawled_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          job_type: isIntern ? "internship" : (job.job_type || "job"),
          employment_type: isIntern ? "Internship" : (job.employment_type || null),
          work_mode: job.work_mode || null,
        },
        { onConflict: "source_url", ignoreDuplicates: false }
      )
      .select("id")
      .single();

    if (jobError) throw new Error(jobError.message);

    // Add to tracker
    await supabase.from("job_applications").upsert(
      {
        candidate_id: candidateId,
        job_id: upsertedJob.id,
        stage: "saved",
        status: "in_review",
        applied_at: new Date().toISOString(),
      },
      { onConflict: "candidate_id,job_id" }
    );

    // Also save as saved_job
    await supabase
      .from("saved_jobs")
      .upsert({ candidate_id: candidateId, job_id: upsertedJob.id }, { onConflict: "candidate_id,job_id" });

    return Response.json({ success: true, jobId: upsertedJob.id });
  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
