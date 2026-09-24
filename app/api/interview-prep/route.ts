/**
 * POST /api/interview-prep
 * Generates tailored interview preparation for a job application.
 * Behavioral + technical questions, salary negotiation tips, company briefing.
 */
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { checkAndIncrementAIUsage } from "@/lib/ai-rate-limit";
import type { InterviewPrep, InterviewQuestion } from "@/lib/types";

function buildInterviewPrepPrompt(
  resumeText: string,
  jobTitle: string,
  company: string,
  jobDescription: string,
  skillsRequired: string[],
  fitSummary: string
): string {
  return `You are a senior interview coach. Generate comprehensive interview preparation for this candidate-job pair.

CANDIDATE RESUME (first 2500 chars): ${resumeText.substring(0, 2500)}
JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB DESCRIPTION (first 1500 chars): ${jobDescription.substring(0, 1500)}
REQUIRED SKILLS: ${skillsRequired.join(", ")}
FIT SUMMARY: ${fitSummary}

Return ONLY valid JSON (no markdown, no code fences):
{
  "behavioral_questions": [
    {
      "question": "<specific behavioral question>",
      "type": "behavioral",
      "framework": "Use STAR method (Situation, Task, Action, Result)",
      "answer_guidance": "<what to highlight from the candidate's background>"
    }
  ],
  "technical_questions": [
    {
      "question": "<specific technical question for this role>",
      "type": "technical",
      "framework": "<optional framework e.g. 'Think aloud, discuss trade-offs'>",
      "answer_guidance": "<key concepts to demonstrate>"
    }
  ],
  "your_best_angle": "<3-4 sentences: the unique value proposition this candidate has for this specific role>",
  "salary_negotiation_tips": "<2-3 sentences on negotiation strategy given this role and level>",
  "company_briefing": "<3-4 sentences: key things to know about this company for the interview>"
}

Requirements:
- 5 behavioral questions (STAR format, focused on real challenges in this type of role)
- 5 technical questions (specific to the required skills, progressively harder)
- Behavioral questions should reference likely challenges at ${company}
- Technical questions must match the stack: ${skillsRequired.slice(0, 5).join(", ")}`;
}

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
    const { candidateId, jobId, fitSummary = "" } = await req.json();

    if (!candidateId || !jobId) {
      return Response.json(
        { error: "candidateId and jobId required" },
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
      return Response.json({ error: "No resume found" }, { status: 400 });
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
      .select("title, company, description, skills_required")
      .eq("id", jobId)
      .maybeSingle();

    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const prompt = buildInterviewPrepPrompt(
      candidate.resume_text,
      job.title,
      job.company,
      job.description || "",
      job.skills_required || [],
      fitSummary
    );

    const aiText = await safeGenerateContent(prompt);
    let prep: InterviewPrep | null = null;

    if (aiText) {
      try {
        let cleaned = aiText.trim();
        if (cleaned.includes("```")) {
          const parts = cleaned.split("```");
          cleaned = parts[1] || parts[0];
          if (cleaned.startsWith("json")) cleaned = cleaned.slice(4);
        }
        const parsed = JSON.parse(cleaned.trim());
        prep = {
          application_id: `${candidateId}_${jobId}`,
          behavioral_questions: parsed.behavioral_questions || [],
          technical_questions: parsed.technical_questions || [],
          your_best_angle: parsed.your_best_angle || "",
          salary_negotiation_tips: parsed.salary_negotiation_tips || "",
          company_briefing: parsed.company_briefing || "",
        };
      } catch {
        // use fallback
      }
    }

    // Fallback
    if (!prep) {
      const fallbackBehavioral: InterviewQuestion[] = [
        {
          question: `Tell me about a time you had to learn a new technology quickly. How did you approach it?`,
          type: "behavioral",
          framework: "Use STAR method",
          answer_guidance: "Focus on adaptability and self-directed learning",
        },
        {
          question: `Describe a challenging project and how you overcame the main obstacle.`,
          type: "behavioral",
          framework: "Use STAR method",
          answer_guidance: "Highlight problem-solving and resilience",
        },
        {
          question: `How do you handle disagreement with a team member on a technical decision?`,
          type: "behavioral",
          framework: "Use STAR method",
          answer_guidance: "Show collaboration and data-driven decision making",
        },
        {
          question: `Tell me about a time you delivered work under a tight deadline.`,
          type: "behavioral",
          framework: "Use STAR method",
          answer_guidance: "Emphasize prioritization and time management",
        },
        {
          question: `Describe a situation where you identified and fixed a significant bug or issue.`,
          type: "behavioral",
          framework: "Use STAR method",
          answer_guidance: "Show analytical thinking and ownership",
        },
      ];

      const fallbackTechnical: InterviewQuestion[] = (
        job.skills_required || []
      )
        .slice(0, 5)
        .map((skill: string) => ({
          question: `Walk me through how you would implement a solution using ${skill}. What trade-offs would you consider?`,
          type: "technical" as const,
          framework: "Think aloud, discuss trade-offs",
          answer_guidance: `Demonstrate practical ${skill} experience with real examples from your resume`,
        }));

      prep = {
        application_id: `${candidateId}_${jobId}`,
        behavioral_questions: fallbackBehavioral,
        technical_questions: fallbackTechnical,
        your_best_angle: `Your background aligns with the ${job.title} role at ${job.company}. Lead with your most relevant experience.`,
        salary_negotiation_tips: `Research market rates for ${job.title} in this location. Aim to negotiate after receiving the offer.`,
        company_briefing: `Research ${job.company}'s recent news, products, and culture before the interview.`,
      };
    }

    return Response.json({ success: true, prep });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Interview prep generation failed" },
      { status: 500 }
    );
  }
}
