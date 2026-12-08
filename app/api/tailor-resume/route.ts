/**
 * POST /api/tailor-resume
 * AI-powered resume tailoring suggestions for a specific job.
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { checkAndIncrementAIUsage } from "@/lib/ai-rate-limit";
import {
  buildResumeTailoringPrompt,
  parseResumeTailoringResponse,
} from "@/lib/cover-letter";
import { findLocalJobById, getPersonalProfile, isPersonalMode } from "@/lib/personal-store";
import type { ResumeTailoring } from "@/lib/types";

export async function POST(req: Request) {
  if (isPersonalMode()) {
    try {
      const { jobId } = await req.json();
      const profile = getPersonalProfile();
      const job = findLocalJobById(jobId);
      if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
      const resumeCtx = profile.resume_text || `${profile.headline}\n${profile.summary}\nSkills: ${profile.skills.join(", ")}`;
      const prompt = buildResumeTailoringPrompt(
        resumeCtx,
        job.title,
        job.description || `${job.title} at ${job.company}`,
        job.skills_required || []
      );
      const aiText = await safeGenerateContent(prompt);
      let tailoring: ResumeTailoring | null = aiText ? parseResumeTailoringResponse(aiText) : null;
      if (!tailoring) {
        const lower = resumeCtx.toLowerCase();
        const reqs = job.skills_required || [];
        tailoring = {
          skills_to_emphasize: reqs.filter((s: string) => lower.includes(s.toLowerCase())).slice(0, 4),
          skills_to_add: reqs.filter((s: string) => !lower.includes(s.toLowerCase())).slice(0, 3),
          sections_to_reorder: ["Place matched skills and relevant project bullets at top"],
          bullet_suggestions: ["Tailor experience bullets to reflect core JD keywords"],
          keywords_to_include: reqs.slice(0, 5),
        };
      }
      return Response.json({ success: true, tailoring });
    } catch (err: any) {
      return Response.json({ error: err.message || "Tailoring failed" }, { status: 500 });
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
    const { candidateId, jobId } = await req.json();

    if (!candidateId || !jobId) {
      return Response.json(
        { error: "candidateId and jobId are required" },
        { status: 400 }
      );
    }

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
        { error: "Please upload your resume first." },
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

    const { data: job } = await supabase
      .from("jobs")
      .select("title, description, skills_required")
      .eq("id", jobId)
      .maybeSingle();

    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const prompt = buildResumeTailoringPrompt(
      candidate.resume_text,
      job.title,
      job.description || "",
      job.skills_required || []
    );

    const aiText = await safeGenerateContent(prompt);
    let tailoring: ResumeTailoring | null = null;

    if (aiText) {
      tailoring = parseResumeTailoringResponse(aiText);
    }

    // Fallback
    if (!tailoring) {
      const resumeLower = candidate.resume_text.toLowerCase();
      const matched = (job.skills_required || []).filter((s: string) =>
        resumeLower.includes(s.toLowerCase())
      );
      const missing = (job.skills_required || []).filter(
        (s: string) => !resumeLower.includes(s.toLowerCase())
      );

      tailoring = {
        skills_to_emphasize: matched.slice(0, 4),
        skills_to_add: missing.slice(0, 3),
        sections_to_reorder: ["Move most relevant projects to top"],
        bullet_suggestions: [
          "Quantify your impact — add metrics to your bullet points",
          "Start each bullet with a strong action verb (Built, Led, Reduced, Improved)",
        ],
        keywords_to_include: missing.slice(0, 5),
      };
    }

    return Response.json({ success: true, tailoring });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Tailoring failed" },
      { status: 500 }
    );
  }
}
