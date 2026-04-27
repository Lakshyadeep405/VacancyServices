import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";

export async function POST(req: Request) {
  const cookieStore = cookies();
  
  // Auth check - ADDED
  const supabaseAuth = createServerClient(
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

  const { data: { user } } = await supabaseAuth.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Now use service role for DB operations - CHANGED from direct service role
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { candidateId, jobId } = await req.json();

    // Input validation - ADDED
    if (!candidateId || !jobId) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Verify candidate belongs to user - ADDED
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_text, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate?.resume_text || !candidate) {
      return Response.json({ error: "Candidate not found" }, { status: 404 });
    }

    // Verify ownership - ADDED
    if (candidate.user_id !== user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const [{ data: job }] = await Promise.all([
      supabase.from("jobs").select("*").eq("id", jobId).maybeSingle(),
    ]);

    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const prompt = `You are a job matching AI. Analyze this resume against this job.
Resume: ${candidate.resume_text.substring(0, 2000)}
Job Title: ${job.title}
Job Description: ${(job.description || "").substring(0, 300)}
Required Skills: ${(job.skills_required || []).join(", ")}
Return ONLY valid JSON with no markdown or code fences:
{"score":integer 0-100,"matched_skills":["skill1"],"missing_skills":["skill1"],"one_line_reason":"max 100 chars"}`;

    let result;
    let isFallback = false;

    const aiText = await safeGenerateContent(prompt);

    if (aiText) {
      try {
        let cleaned = aiText.trim();
        if (cleaned.includes("```")) {
          cleaned = cleaned.split("```")[1] || cleaned;
          if (cleaned.startsWith("json")) cleaned = cleaned.slice(4);
        }
        result = JSON.parse(cleaned.trim());
      } catch (parseErr: any) {
        console.error("JSON parse error:", parseErr.message, "Raw:", aiText);
        isFallback = true;
      }
    } else {
      isFallback = true;
    }

    if (isFallback) {
      const resumeLower = candidate.resume_text.toLowerCase();
      const skills = job.skills_required || [];
      const matched = skills.filter((s: string) => resumeLower.includes(s.toLowerCase()));
      const missing = skills.filter((s: string) => !resumeLower.includes(s.toLowerCase()));
      result = {
        score: skills.length > 0 ? Math.round((matched.length / skills.length) * 100) : 50,
        matched_skills: matched,
        missing_skills: missing,
        one_line_reason: `Matched ${matched.length}/${skills.length} required skills`,
      };
    }

    let record = null;
    if (!isFallback) {
      const { data: inserted } = await supabase
        .from("match_scores")
        .upsert({
          candidate_id: candidateId,
          job_id: jobId,
          score: result.score,
          matched_skills: result.matched_skills,
          missing_skills: result.missing_skills,
          one_line_reason: result.one_line_reason,
          computed_at: new Date().toISOString(),
        }, { onConflict: "candidate_id,job_id" })
        .select()
        .single();
      record = inserted;
    }

    return Response.json({ success: true, data: record || result });

  } catch (err: any) {
    return Response.json({ error: err.message || "Unknown error" }, { status: 500 });
  }
}