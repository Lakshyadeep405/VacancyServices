/**
 * GET /api/applications?candidateId=...
 * POST /api/applications  (create/update tracker entry)
 * PATCH /api/applications (update stage)
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { ApplicationStage } from "@/lib/types";

const VALID_STAGES: ApplicationStage[] = [
  "saved",
  "evaluating",
  "cover_letter_ready",
  "applied",
  "interviewing",
  "offered",
  "rejected",
  "no_response",
];

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

async function getUser(cookieStore: ReturnType<typeof cookies>) {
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
  return supabaseAuth.auth.getUser();
}

// GET — list all tracker applications for this candidate
export async function GET(req: Request) {
  const cookieStore = cookies();
  const { data: { user } } = await getUser(cookieStore);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const candidateId = searchParams.get("candidateId");
  if (!candidateId) {
    return Response.json({ error: "candidateId required" }, { status: 400 });
  }

  const supabase = getSupabase();

  // Verify ownership
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("id", candidateId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!candidate) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: applications, error } = await supabase
    .from("job_applications")
    .select(`
      id, candidate_id, job_id, status, applied_at, notes,
      cover_letter_text, interview_notes, outcome, outcome_date, stage,
      jobs ( id, title, company, city, category, skills_required, salary_range, experience_required )
    `)
    .eq("candidate_id", candidateId)
    .order("applied_at", { ascending: false });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ success: true, applications: applications || [] });
}

// POST — save a job to tracker / create application entry
export async function POST(req: Request) {
  const cookieStore = cookies();
  const { data: { user } } = await getUser(cookieStore);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();

  try {
    const body = await req.json();

    // Handle bulk stale sweep action (MadsLorentzen/ai-job-search outcome stale feature)
    if (body.action === "sweep_stale") {
      const { candidateId, daysOld = 60 } = body;
      if (!candidateId) return Response.json({ error: "candidateId required" }, { status: 400 });

      const { data: candidate } = await supabase
        .from("candidates")
        .select("id")
        .eq("id", candidateId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!candidate) return Response.json({ error: "Forbidden" }, { status: 403 });

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const { data: updated, error } = await supabase
        .from("job_applications")
        .update({
          stage: "no_response",
          outcome: "stale_no_response",
          outcome_date: new Date().toISOString(),
        })
        .eq("candidate_id", candidateId)
        .in("stage", ["applied", "evaluating"])
        .lt("applied_at", cutoffDate.toISOString())
        .select();

      if (error) throw new Error(error.message);

      return Response.json({
        success: true,
        swept_count: updated?.length || 0,
        applications: updated || [],
      });
    }

    const { candidateId, jobId, stage = "saved", coverLetterText } = body;

    if (!candidateId || !jobId) {
      return Response.json({ error: "candidateId and jobId required" }, { status: 400 });
    }

    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("id", candidateId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!candidate) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("job_applications")
      .upsert(
        {
          candidate_id: candidateId,
          job_id: jobId,
          stage: stage,
          status: stage === "applied" ? "applied" : "in_review",
          cover_letter_text: coverLetterText || null,
          applied_at: new Date().toISOString(),
        },
        { onConflict: "candidate_id,job_id" }
      )
      .select()
      .single();

    if (error) throw new Error(error.message);

    return Response.json({ success: true, application: data });
  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// PATCH — update stage, notes, cover letter text, outcome
export async function PATCH(req: Request) {
  const cookieStore = cookies();
  const { data: { user } } = await getUser(cookieStore);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();

  try {
    const {
      applicationId,
      candidateId,
      stage,
      notes,
      coverLetterText,
      interviewNotes,
      outcome,
    } = await req.json();

    if (!applicationId || !candidateId) {
      return Response.json({ error: "applicationId and candidateId required" }, { status: 400 });
    }

    // Verify ownership
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("id", candidateId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!candidate) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (stage && !VALID_STAGES.includes(stage)) {
      return Response.json({ error: "Invalid stage" }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (stage !== undefined) {
      updatePayload.stage = stage;
      // Sync the legacy status field
      if (stage === "applied") updatePayload.status = "applied";
      if (stage === "interviewing") updatePayload.status = "shortlisted";
      if (stage === "offered") updatePayload.status = "hired";
      if (stage === "rejected") updatePayload.status = "rejected";
    }
    if (notes !== undefined) updatePayload.notes = notes;
    if (coverLetterText !== undefined) updatePayload.cover_letter_text = coverLetterText;
    if (interviewNotes !== undefined) updatePayload.interview_notes = interviewNotes;
    if (outcome !== undefined) {
      updatePayload.outcome = outcome;
      updatePayload.outcome_date = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("job_applications")
      .update(updatePayload)
      .eq("id", applicationId)
      .eq("candidate_id", candidateId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return Response.json({ success: true, application: data });
  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
