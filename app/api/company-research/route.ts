/**
 * POST /api/company-research
 * AI-powered company research summary.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import type { CompanyResearch } from "@/lib/types";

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

  try {
    const { companyName, jobTitle = "" } = await req.json();

    if (!companyName) {
      return Response.json(
        { error: "companyName is required" },
        { status: 400 }
      );
    }

    const prompt = `You are a company research analyst. Based on your knowledge, provide a structured briefing about "${companyName}" for a job seeker applying for a ${jobTitle || "position"}.

Return ONLY valid JSON (no markdown, no code fences):
{
  "company_name": "${companyName}",
  "overview": "<3-4 sentences: what the company does, size, key products/services, market position>",
  "culture_signals": ["<culture signal>", "<culture signal>", "<culture signal>"],
  "tech_stack": ["<technology>", ...],
  "interview_process": "<2-3 sentences: typical interview process and what they look for>",
  "recent_news": "<1-2 sentences about recent company news or direction>",
  "glassdoor_rating": <number 1.0-5.0 or null if unknown>,
  "size_estimate": "<e.g. '1,000-5,000 employees' or 'startup' or null>"
}

Culture signals should be specific behavioral traits or values (e.g. "Fast-paced, ship-first culture", "Strong emphasis on data-driven decisions").
Tech stack should reflect what this company is known to use.
Be accurate based on what you know. If you're uncertain, indicate that.`;

    const aiText = await safeGenerateContent(prompt);
    let research: CompanyResearch | null = null;

    if (aiText) {
      try {
        let cleaned = aiText.trim();
        if (cleaned.includes("```")) {
          const parts = cleaned.split("```");
          cleaned = parts[1] || parts[0];
          if (cleaned.startsWith("json")) cleaned = cleaned.slice(4);
        }
        research = JSON.parse(cleaned.trim());
      } catch {
        // fallback
      }
    }

    if (!research) {
      research = {
        company_name: companyName,
        overview: `${companyName} is a company in the technology sector. Research their website and LinkedIn for the most up-to-date information.`,
        culture_signals: [
          "Research on Glassdoor for culture insights",
          "Check their LinkedIn for recent posts",
          "Look for employee testimonials",
        ],
        tech_stack: [],
        interview_process:
          "Typically includes screening call, technical assessment, and panel interview. Check Glassdoor for recent interview experiences.",
        recent_news:
          "Check Google News and their press page for recent developments.",
        glassdoor_rating: null,
        size_estimate: null,
        created_at: new Date().toISOString(),
      };
    }

    return Response.json({ success: true, research });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Company research failed" },
      { status: 500 }
    );
  }
}
