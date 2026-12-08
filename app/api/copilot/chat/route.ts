import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import { checkAndIncrementAIUsage } from "@/lib/ai-rate-limit";
import { sanitizeForPrompt } from "@/lib/sanitize";

export const maxDuration = 45;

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

  if (!user) {
    return Response.json({ error: "Please log in to use TruePilot AI Copilot." }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data: profile } = await supabase
    .from("candidates")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  const plan = profile?.plan || "free";

  const usage = await checkAndIncrementAIUsage(user.id, plan);
  if (!usage.allowed) {
    return Response.json(
      {
        error: `Daily AI chat limit reached (${usage.used}/${usage.limit}). Resets at midnight IST. Please contact support for more guidance or submit your thoughts directly on our feedback form: https://forms.gle/qzrufNtQcvTjcQqh7`,
        limitReached: true,
        limit: usage.limit,
        used: usage.used,
        feedbackUrl: "https://forms.gle/qzrufNtQcvTjcQqh7",
        supportEmail: "lakshyadeep192@gmail.com",
        resetInfo: usage.resetInfo,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { messages = [], job, resumeSkills, action } = body;

    const latestMessage = messages[messages.length - 1]?.content || "";
    if (!latestMessage && !action) {
      return Response.json({ error: "Message or action is required" }, { status: 400 });
    }

    // Build context-aware prompt
    let jobContext = "No specific job selected yet.";
    if (job) {
      jobContext = `
TARGET JOB DETAILS:
- Role: ${job.title || "N/A"}
- Company: ${job.company || "N/A"}
- Location: ${job.location || job.city || "India"}
- Experience / Salary: ${job.salary || "Competitive"}
- Required Skills: ${Array.isArray(job.skills_required) ? job.skills_required.join(", ") : (job.skills_required || "Not specified")}
- Summary / Job Description: ${job.description ? job.description.slice(0, 2000) : "N/A"}
`;
    }

    let candidateContext = "Candidate has not uploaded a resume yet.";
    if (resumeSkills && resumeSkills.length > 0) {
      candidateContext = `CANDIDATE SKILLS & BACKGROUND:
${resumeSkills.join(", ")}`;
    }

    // Specialized instructions based on user intent
    let actionInstruction = "";
    if (action === "cold_message") {
      actionInstruction = `
TASK: Draft a high-converting, professional, yet warm cold outreach message (for LinkedIn or email) targeting the recruiter or hiring manager at ${job?.company || "the company"}.
Include:
1. Compelling subject line (if email).
2. Hook mentioning why their engineering/business challenges resonate.
3. 2-3 bullet points connecting candidate skills to role requirements.
4. Clear, low-friction call to action (e.g. 10-min intro chat).
`;
    } else if (action === "evaluate_fit") {
      actionInstruction = `
TASK: Provide an honest, insightful evaluation of how well the candidate matches this role.
Give:
1. Match Score Estimate (e.g. 85%).
2. Top 3 Strengths (where skills align).
3. Critical Gaps & What to brush up on.
4. "Insider Tip" on how to stand out during initial screening.
`;
    } else if (action === "interview_prep") {
      actionInstruction = `
TASK: Provide an interview prep cheatsheet specifically for this role at ${job?.company || "this company"}.
Include:
1. Top 3 Technical/Domain Questions likely to be asked + bulleted ideal answer framework (STAR method).
2. 1 Behavioral question specific to their company culture.
3. 2 Smart, insightful questions the candidate should ask the interviewer at the end.
`;
    } else if (action === "salary_negotiation") {
      actionInstruction = `
TASK: Provide realistic Indian tech/corporate compensation guidance and negotiation strategy for this role.
Include:
1. Market range estimate for ${job?.title || "this role"} in ${job?.location || "India"}.
2. Exact word-for-word counter-offer script when receiving the initial offer.
3. Levers to negotiate beyond base salary (joining bonus, ESOPs, remote flexibility, appraisal cycle).
`;
    } else if (action === "resume_tips") {
      actionInstruction = `
TASK: Analyze this job description and tell the candidate the top 5 exact keywords and impact phrases they MUST add to their resume to pass ATS screeners for this role.
`;
    }

    // Build dialogue history
    const conversationHistory = messages.slice(-5).map((m: any) => `${m.role === "user" ? "USER" : "TRUEPILOT"}: ${m.content}`).join("\n\n");

    const systemPrompt = `You are TruePilot, an elite AI Career Copilot for tech and business professionals in India (similar to Orion at Jobright.ai).
You give sharp, actionable, candid, and high-impact career advice. You never give fluff or generic corporate clichés.
You understand the Indian hiring ecosystem (startups, MNCs, service-to-product transitions, CTC breakdowns, notice periods, and ATS screeners).
Use clean Markdown formatting with bolding, lists, and clear headers where helpful.

${jobContext}

${candidateContext}

${actionInstruction}

Conversation History:
${conversationHistory}

Respond to the user's latest request now:`;

    const sanitizedPrompt = sanitizeForPrompt(systemPrompt, 10000);
    const aiResponse = await safeGenerateContent(sanitizedPrompt);

    if (!aiResponse) {
      return Response.json({
        reply: "I couldn't process this right now. Please try again in a moment.",
      });
    }

    return Response.json({
      reply: aiResponse,
      role: "assistant",
    });
  } catch (err: any) {
    console.error("[TruePilot API Error]:", err);
    return Response.json({ error: "Failed to process Copilot request" }, { status: 500 });
  }
}
