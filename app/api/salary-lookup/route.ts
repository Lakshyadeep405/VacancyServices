/**
 * POST /api/salary-lookup
 * AI-powered salary range estimation for a role + location combo.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { safeGenerateContent } from "@/lib/gemini";
import type { SalaryData } from "@/lib/types";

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
    const {
      role,
      location,
      experience_level = "mid",
    }: { role: string; location: string; experience_level?: string } =
      await req.json();

    if (!role || !location) {
      return Response.json(
        { error: "role and location are required" },
        { status: 400 }
      );
    }

    const prompt = `You are a salary data analyst. Provide salary range estimates for this role.

Role: ${role}
Location: ${location}
Experience Level: ${experience_level} (entry/mid/senior/lead)

Return ONLY valid JSON (no markdown):
{
  "role": "${role}",
  "location": "${location}",
  "experience_level": "${experience_level}",
  "min_salary": <annual salary in local currency, integer>,
  "max_salary": <annual salary in local currency, integer>,
  "median_salary": <annual salary in local currency, integer>,
  "currency": "<currency code e.g. INR, USD, EUR>",
  "source_note": "<disclaimer e.g. 'AI-estimated based on market data as of 2024. Verify with Glassdoor, LinkedIn Salary, or AmbitionBox.'>"
}

Base your estimate on:
- India: Use INR. Entry 4-8 LPA, Mid 8-20 LPA, Senior 20-40 LPA, Lead 35-70 LPA (varies by city and company tier)
- USA: Use USD. Adjust for FAANG vs startup vs mid-market
- UK: Use GBP
- Remote: Use the location's typical range`;

    const aiText = await safeGenerateContent(prompt);
    let salary: SalaryData | null = null;

    if (aiText) {
      try {
        let cleaned = aiText.trim();
        if (cleaned.includes("```")) {
          const parts = cleaned.split("```");
          cleaned = parts[1] || parts[0];
          if (cleaned.startsWith("json")) cleaned = cleaned.slice(4);
        }
        salary = JSON.parse(cleaned.trim());
      } catch {
        // fallback
      }
    }

    if (!salary) {
      salary = {
        role,
        location,
        experience_level,
        min_salary: 0,
        max_salary: 0,
        median_salary: 0,
        currency: "INR",
        source_note:
          "Could not estimate salary. Please check Glassdoor, LinkedIn Salary, or AmbitionBox for accurate data.",
      };
    }

    return Response.json({ success: true, salary });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Salary lookup failed" },
      { status: 500 }
    );
  }
}
