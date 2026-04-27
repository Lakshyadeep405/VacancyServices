import { createClient } from "@supabase/supabase-js";
import Groq from "groq-sdk";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: Request) {
  try {
    const { candidateId, jobId } = await req.json();

    const [{ data: candidate }, { data: job }] = await Promise.all([
      supabase.from("candidates").select("resume_text").eq("id", candidateId).maybeSingle(),
      supabase.from("jobs").select("*").eq("id", jobId).maybeSingle(),
    ]);

    if (!candidate?.resume_text || !job) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const prompt = `You are a job matching AI. Analyze this resume against this job.
Resume: ${candidate.resume_text.substring(0, 2000)}
Job Title: ${job.title}
Job Description: ${(job.description || "").substring(0, 300)}
Required Skills: ${(job.skills_required || []).join(", ")}
Return ONLY valid JSON:
{"score":integer 0-100,"matched_skills":["skill1"],"missing_skills":["skill1"],"one_line_reason":"max 100 chars"}`;

    let result;
    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 200,
      });
      let text = response.choices[0].message.content?.trim() || "";
      if (text.includes("```")) {
        text = text.split("```")[1];
        if (text.startsWith("json")) text = text.slice(4);
      }
      result = JSON.parse(text.trim());
    } catch {
      // Fallback skill match
      const resumeLower = candidate.resume_text.toLowerCase();
      const skills = job.skills_required || [];
      const matched = skills.filter((s: string) => resumeLower.includes(s.toLowerCase()));
      const missing = skills.filter((s: string) => !resumeLower.includes(s.toLowerCase()));
      result = {
        score: skills.length > 0 ? Math.round((matched.length / skills.length) * 100) : 50,
        matched_skills: matched,
        missing_skills: missing,
        one_line_reason: `Matched ${matched.length}/${skills.length} skills for ${job.title}`,
      };
    }

    const { data: record } = await supabase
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

    return Response.json({ success: true, data: record || result });
  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}