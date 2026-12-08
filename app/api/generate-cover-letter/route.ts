/**
 * POST /api/generate-cover-letter
 * 3-phase drafter → reviewer → reviser pipeline.
 * Ported from MadsLorentzen/ai-job-search /apply workflow.
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { checkAndIncrementAIUsage } from "@/lib/ai-rate-limit";
import {
  buildDrafterPrompt,
  buildReviewerPrompt,
  buildReviserPrompt,
  parseReviewerResponse,
} from "@/lib/cover-letter";
import { findLocalJobById, getPersonalProfile, isPersonalMode } from "@/lib/personal-store";

export async function POST(req: Request) {
  if (isPersonalMode()) {
    try {
      const { jobId, tailoringHints = [], redFlags = [] } = await req.json();
      const profile = getPersonalProfile();
      const job = findLocalJobById(jobId);
      if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
      const resumeCtx = profile.resume_text || `${profile.headline}\n${profile.summary}\nSkills: ${profile.skills.join(", ")}`;
      const candidateName = profile.name || "Candidate";
      const drafterPrompt = buildDrafterPrompt(
        candidateName,
        resumeCtx,
        job.title,
        job.company,
        job.description || "",
        tailoringHints.length ? tailoringHints : [`Highlight alignment with ${job.title}`]
      );
      const draftText = await safeGenerateContent(drafterPrompt);
      if (!draftText) return Response.json({ error: "AI generation failed" }, { status: 500 });
      const reviewRaw = await safeGenerateContent(buildReviewerPrompt(draftText, job.title, job.company, redFlags));
      const review = reviewRaw ? parseReviewerResponse(reviewRaw) : null;
      let finalText = draftText;
      if (review?.revisions?.length) {
        const revised = await safeGenerateContent(buildReviserPrompt(draftText, review.overall_feedback || "", review.revisions));
        if (revised) finalText = revised;
      }
      return Response.json({
        success: true,
        data: {
          draft_text: draftText,
          reviewer_feedback: review?.overall_feedback || "Reviewed cleanly.",
          reviewer_score: review?.score || null,
          revisions: review?.revisions || [],
          final_text: finalText,
          candidate_name: candidateName,
          job_title: job.title,
          company: job.company,
        },
      });
    } catch (err: any) {
      return Response.json({ error: err.message || "Cover letter failed" }, { status: 500 });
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
    const { candidateId, jobId, tailoringHints = [], redFlags = [] } =
      await req.json();

    if (!candidateId || !jobId) {
      return Response.json(
        { error: "candidateId and jobId are required" },
        { status: 400 }
      );
    }

    // Fetch candidate
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_text, user_id, plan, plan_expires_at")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate || candidate.user_id !== user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!candidate.resume_text) {
      return Response.json(
        { error: "Please upload your resume before generating a cover letter." },
        { status: 400 }
      );
    }

    // Determine effective plan
    let effectivePlan = (candidate as any).plan || "free";
    if (
      effectivePlan !== "free" &&
      (candidate as any).plan_expires_at &&
      new Date((candidate as any).plan_expires_at) < new Date()
    ) {
      effectivePlan = "free";
    }

    // AI rate limit check (cover letter uses 3 AI calls — counts as 3)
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

    // Extract candidate name from resume (first line heuristic)
    const firstLine = candidate.resume_text.split("\n")[0]?.trim() || "Candidate";
    const candidateName = firstLine.length < 60 ? firstLine : "Candidate";

    // ── PHASE 1: DRAFTER ──────────────────────────────────────────────────────
    const drafterPrompt = buildDrafterPrompt(
      candidateName,
      candidate.resume_text,
      job.title,
      job.company,
      job.description || "",
      tailoringHints.length > 0
        ? tailoringHints
        : [
            `Highlight alignment with ${(job.skills_required || []).slice(0, 3).join(", ")}`,
            "Connect your past projects to the company's likely challenges",
            "Show enthusiasm for the domain — mention a specific aspect of the role",
          ]
    );

    const draftText = await safeGenerateContent(drafterPrompt);
    if (!draftText) {
      return Response.json(
        { error: "AI generation failed at draft stage. Please try again." },
        { status: 500 }
      );
    }

    // ── PHASE 2: REVIEWER ─────────────────────────────────────────────────────
    const reviewerPrompt = buildReviewerPrompt(
      draftText,
      job.title,
      job.company,
      redFlags
    );

    const reviewRaw = await safeGenerateContent(reviewerPrompt);
    const review = reviewRaw ? parseReviewerResponse(reviewRaw) : null;

    const reviewerFeedback = review?.overall_feedback || "No feedback available.";
    const revisions = review?.revisions || [];

    // ── PHASE 3: REVISER ──────────────────────────────────────────────────────
    let finalText = draftText;

    if (revisions.length > 0) {
      const reviserPrompt = buildReviserPrompt(draftText, reviewerFeedback, revisions);
      const revised = await safeGenerateContent(reviserPrompt);
      if (revised) finalText = revised;
    }

    // Return all three phases to the client
    return Response.json({
      success: true,
      data: {
        draft_text: draftText,
        reviewer_feedback: reviewerFeedback,
        reviewer_score: review?.score || null,
        revisions,
        final_text: finalText,
        candidate_name: candidateName,
        job_title: job.title,
        company: job.company,
      },
    });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Cover letter generation failed" },
      { status: 500 }
    );
  }
}
