import { createClient } from "@supabase/supabase-js";
import Groq from "groq-sdk";
import { computeScore } from "@/lib/scoring";

function getServiceSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

export async function extractCandidateSkills(candidateId: string): Promise<string[]> {
  const supabase = getServiceSupabase();

  const { data: candidate, error: candError } = await supabase
    .from("candidates")
    .select("id, resume_text, resume_skills")
    .eq("id", candidateId)
    .maybeSingle();

  if (candError || !candidate) {
    throw new Error("Candidate not found for skill extraction");
  }

  // Only extract if resume_skills is empty
  if (Array.isArray(candidate.resume_skills) && candidate.resume_skills.length > 0) {
    return candidate.resume_skills;
  }

  if (!candidate.resume_text || candidate.resume_text.trim().length === 0) {
    return [];
  }

  if (!process.env.GROQ_API_KEY) {
    console.warn("GROQ_API_KEY missing, skipping AI skill extraction");
    return [];
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  
  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `Extract all technical and professional skills from this resume. Return ONLY a valid JSON array of strings.
Resume: ${candidate.resume_text.substring(0, 3000)}
Return: ["skill1", "skill2", ...] (maximum 30 skills)`,
        },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });

    const aiText = response.choices[0]?.message?.content || "[]";
    let skillsArray: string[] = [];

    try {
      let cleaned = aiText.trim();
      if (cleaned.includes("```")) {
        cleaned = cleaned.split("```")[1] || cleaned;
        if (cleaned.startsWith("json")) cleaned = cleaned.slice(4);
      }
      skillsArray = JSON.parse(cleaned.trim());
      if (!Array.isArray(skillsArray)) skillsArray = [];
    } catch (parseErr: any) {
      console.error("Failed to parse skills from AI output:", parseErr.message, "Raw:", aiText);
      skillsArray = [];
    }

    // Sanitize skills: strings only, trim, max 40 chars each, max 30 items
    skillsArray = skillsArray
      .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      .map(s => s.trim().slice(0, 40))
      .slice(0, 30);

    if (skillsArray.length > 0) {
      await supabase
        .from("candidates")
        .update({ resume_skills: skillsArray })
        .eq("id", candidateId);
    }

    return skillsArray;
  } catch (err: any) {
    console.error("Error calling Groq for skills extraction:", err);
    return [];
  }
}

export async function scoreCandidateJobs(candidateId: string, maxJobs: number = 200): Promise<number> {
  const supabase = getServiceSupabase();

  // 1. Fetch Candidate skills and experience
  const { data: candidate, error: candError } = await supabase
    .from("candidates")
    .select("resume_skills, experience_years")
    .eq("id", candidateId)
    .maybeSingle();

  if (candError || !candidate) {
    throw new Error("Candidate not found for job scoring");
  }

  const resumeSkills = candidate.resume_skills || [];
  const experienceYears = Number(candidate.experience_years) || 0;

  // 2. Fetch Active Jobs with a safe upper limit (prevents unbounded memory/timeout)
  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("id, title, skills_required, experience_required")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(maxJobs);

  if (jobsError) throw jobsError;
  if (!jobs || jobs.length === 0) {
    return 0;
  }

  // 3. Compute scores
  const newRecords = jobs.map((job) => {
    const scoreResult = computeScore(
      resumeSkills,
      job.skills_required || [],
      experienceYears,
      job.experience_required || "",
      job.id
    );

    return {
      candidate_id: candidateId,
      job_id: job.id,
      score: scoreResult.score,
      matched_skills: scoreResult.matched_skills,
      missing_skills: scoreResult.missing_skills,
      one_line_reason: scoreResult.one_line_reason,
      computed_at: new Date().toISOString(),
    };
  });

  // 4. Batch Upsert to match_scores in chunks of 500
  const chunkSize = 500;
  for (let i = 0; i < newRecords.length; i += chunkSize) {
    const chunk = newRecords.slice(i, i + chunkSize);
    const { error: upsertError } = await supabase
      .from("match_scores")
      .upsert(chunk, { onConflict: "candidate_id,job_id" });

    if (upsertError) {
      console.error(`Error upserting match_scores chunk ${i / chunkSize}:`, upsertError);
    }
  }

  return newRecords.length;
}
