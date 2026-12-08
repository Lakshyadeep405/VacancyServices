import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { findLocalJobById, getPersonalProfile, isPersonalMode } from "@/lib/personal-store";

export async function POST(request: Request) {
  if (isPersonalMode()) {
    try {
      const { jobId, type } = await request.json();
      const profile = getPersonalProfile();
      const job = findLocalJobById(jobId);
      if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
      const resumeCtx = (profile.resume_text || `${profile.headline}\n${profile.summary}\nSkills: ${profile.skills.join(", ")}`).substring(0, 4000);
      const prompt = type === "cover_letter"
        ? `Write a concise tailored cover letter (<300 words) for ${profile.name || "Candidate"} applying to ${job.title} at ${job.company}.\nResume:\n${resumeCtx}\nDescription:\n${job.description || ""}`
        : `Analyze fit for ${job.title} at ${job.company}.\nResume:\n${resumeCtx}\nRequired skills: ${(job.skills_required || []).join(", ")}\nGive 3 strengths, 3 gaps, and 1 clear apply recommendation.`;
      const text = await safeGenerateContent(prompt);
      return Response.json({ success: true, text: text || `Fit summary for ${job.title} at ${job.company}` });
    } catch (err: any) {
      return Response.json({ error: err.message || "Copilot failed" }, { status: 500 });
    }
  }

  const cookieStore = cookies();
  
  // Auth check - ADDED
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
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Service role for DB operations
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );

  try {
    const { candidateId, jobId, type } = await request.json();

    // Input validation - ADDED
    if (!candidateId || !jobId || !type) {
      return Response.json(
        { error: "Missing required fields (candidateId, jobId, type)" },
        { status: 400 }
      );
    }

    if (type !== "cover_letter" && type !== "analysis") {
      return Response.json(
        { error: "Invalid copilot type" },
        { status: 400 }
      );
    }

    // Verify candidate belongs to user - ADDED
    const { data: candidate, error: candError } = await supabaseAdmin
      .from("candidates")
      .select("id, resume_text, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (candError || !candidate?.resume_text) {
      return Response.json(
        { error: "Candidate resume not found" },
        { status: 404 }
      );
    }

    // Verify ownership - ADDED
    if (candidate.user_id !== user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch job details
    const { data: job, error: jobError } = await supabaseAdmin
      .from("jobs")
      .select("title, company, description, skills_required")
      .eq("id", jobId)
      .maybeSingle();

    if (jobError || !job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const safeResume = candidate.resume_text.substring(0, 4000);
    let prompt = "";

    if (type === "cover_letter") {
      prompt = `Write a professional cover letter for this candidate applying to this job. 
Resume: ${safeResume}
Job: ${job.title} at ${job.company}. 
Description: ${job.description}
Keep it under 300 words, use a professional corporate tone.`;
    } else {
      const safeSkills = job.skills_required
        ? job.skills_required.join(", ")
        : "None specified";
      prompt = `Analyze this candidate's fit for this job. 
Resume: ${safeResume}
Job Title: ${job.title} at ${job.company}. 
Required skills: ${safeSkills}.
Give: 3 strengths, 3 gaps, and 1 honest recommendation on whether they should apply. Be direct, clear, and professional.`;
    }

    const text = await safeGenerateContent(prompt);

    if (text) {
      console.log("COPILOT RAW:", text);
      return Response.json({ success: true, text });
    }

    const fallbackText =
      type === "cover_letter"
        ? `Dear Hiring Manager,\n\nI am writing to express my interest in the ${job.title} position at ${job.company}.\n\nBased on my background, I believe I can contribute meaningfully to your team. My experience aligns well with the requirements outlined in the job description.\n\nI would welcome the opportunity to discuss how my skills and experience match your needs.\n\nSincerely,\nCandidate\n\n[Note: AI-generated cover letter unavailable — connect to internet for personalized results]`
        : `Fit Analysis for ${job.title} at ${job.company}\n\nRequired Skills: ${job.skills_required?.join(", ") || "Not specified"}\n\n⚠️ Full AI analysis unavailable (network offline).\nPlease reconnect to the internet for a detailed Gemini-powered analysis of your strengths, gaps, and recommendations.\n\nTip: Your match score on this page uses local skill-matching as a baseline.`;

    return Response.json({ success: true, text: fallbackText });
  } catch (err: any) {
    console.error("COPILOT API ERROR:", err);
    return Response.json(
      { error: err.message || "Unknown error" },
      { status: 500 }
    );
  }
}
