import { createClient } from "@supabase/supabase-js";
import { safeGenerateContent } from "@/lib/gemini";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  }
);

export async function POST(request: Request) {
  try {
    const { candidateId, jobId, type } = await request.json();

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

    // 1. Fetch candidate resume
    const { data: candidate, error: candError } = await supabase
      .from("candidates")
      .select("resume_text")
      .eq("id", candidateId)
      .maybeSingle();

    if (candError || !candidate?.resume_text) {
      return Response.json(
        { error: "Candidate resume not found" },
        { status: 404 }
      );
    }

    // 2. Fetch job details
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("title, company, description, skills_required")
      .eq("id", jobId)
      .maybeSingle();

    if (jobError || !job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    // 3. Build prompt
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

    // 4. Call Gemini with fallback
    const text = await safeGenerateContent(prompt);

    if (text) {
      console.log("COPILOT RAW:", text);
      return Response.json({ success: true, text });
    }

    // Fallback when Gemini is unreachable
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
