/**
 * POST /api/evaluate-fit
 * Full 5-dimension fit evaluation for a resume vs job.
 * Uses the structured rubric from MadsLorentzen/ai-job-search.
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { checkAndIncrementAIUsage } from "@/lib/ai-rate-limit";
import {
  buildFitEvaluationPrompt,
  parseFitReportResponse,
  buildKeywordFallbackReport,
} from "@/lib/fit-evaluation";
import {
  findLocalJobById,
  getPersonalProfile,
  isPersonalMode,
  updateLocalJob,
} from "@/lib/personal-store";
import type { FitReport } from "@/lib/types";

export async function POST(req: Request) {
  if (isPersonalMode()) {
    try {
      const { jobId, jobDescriptionOverride } = await req.json();
      const profile = getPersonalProfile();
      if (!profile.resume_text && !profile.summary) {
        return Response.json({ error: "Please upload your resume or fill your profile first." }, { status: 400 });
      }
      const job = findLocalJobById(jobId);
      if (!job) {
        return Response.json({ error: "Job not found" }, { status: 404 });
      }
      const resumeCtx = profile.resume_text || `${profile.headline}\n${profile.summary}\nSkills: ${profile.skills.join(", ")}`;
      const desc = jobDescriptionOverride || job.description || `${job.title} at ${job.company} (${job.city})`;
      const prompt = buildFitEvaluationPrompt(
        resumeCtx,
        job.title,
        desc,
        job.skills_required || [],
        job.experience_required || ""
      );
      const aiText = await safeGenerateContent(prompt);
      let report: FitReport | null = aiText ? parseFitReportResponse(aiText) : null;
      if (!report) {
        report = buildKeywordFallbackReport(resumeCtx, job.skills_required || [], job.experience_required || "");
      }
      updateLocalJob(job.id, { fit_score: report.overall_score, fit_report: report });
      return Response.json({ success: true, report });
    } catch (err: any) {
      return Response.json({ error: err.message || "Evaluation failed" }, { status: 500 });
    }
  }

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
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { candidateId, jobId, jobDescriptionOverride } = await req.json();

    if (!candidateId || !jobId) {
      return Response.json(
        { error: "candidateId and jobId are required" },
        { status: 400 }
      );
    }

    // Fetch candidate (need plan for rate limiting)
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_text, user_id, plan, plan_expires_at")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate || candidate.user_id !== user.id) {
      return Response.json({ error: "Candidate not found or forbidden" }, { status: 403 });
    }

    if (!candidate.resume_text) {
      return Response.json({ error: "No resume text found. Please upload your resume first." }, { status: 400 });
    }

    // Determine effective plan (treat expired paid plans as free)
    let effectivePlan = (candidate as any).plan || "free";
    if (
      effectivePlan !== "free" &&
      (candidate as any).plan_expires_at &&
      new Date((candidate as any).plan_expires_at) < new Date()
    ) {
      effectivePlan = "free";
    }

    // AI rate limit check
    const rateLimit = await checkAndIncrementAIUsage(user.id, effectivePlan);
    if (!rateLimit.allowed) {
      return Response.json(
        {
          error: `Daily AI limit reached (${rateLimit.used}/${rateLimit.limit}). ${rateLimit.resetInfo}`,
          rateLimitExceeded: true,
          used: rateLimit.used,
          limit: rateLimit.limit,
        },
        { status: 429 }
      );
    }

    // Fetch job
    const { data: job } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", jobId)
      .maybeSingle();

    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const jobDescription = jobDescriptionOverride || job.description || "";

    // Build and call AI
    const prompt = buildFitEvaluationPrompt(
      candidate.resume_text,
      job.title,
      jobDescription,
      job.skills_required || [],
      job.experience_required || ""
    );

    const aiText = await safeGenerateContent(prompt);
    let report: FitReport | null = null;

    if (aiText) {
      report = parseFitReportResponse(aiText);
    }

    // Fallback to keyword-based
    if (!report) {
      report = buildKeywordFallbackReport(
        candidate.resume_text,
        job.skills_required || [],
        job.experience_required || ""
      );
    }

    // Upsert in match_scores for compatibility
    await supabase.from("match_scores").upsert(
      {
        candidate_id: candidateId,
        job_id: jobId,
        score: report.overall_score,
        matched_skills: Object.values(report.dimensions)
          .filter((d) => d.score > d.max_score * 0.5)
          .map((d) => d.name),
        missing_skills: report.red_flags,
        one_line_reason: report.one_line_summary,
        computed_at: new Date().toISOString(),
      },
      { onConflict: "candidate_id,job_id" }
    );

    return Response.json({ success: true, report });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Evaluation failed" },
      { status: 500 }
    );
  }
}
