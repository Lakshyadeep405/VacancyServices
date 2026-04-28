import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import Groq from "groq-sdk";

export async function POST(req: NextRequest) {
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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Initialize Groq client - MOVED inside function
  const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  // Service role for DB operations
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  try {
    const { candidateId } = await req.json();

    if (!candidateId) {
      return NextResponse.json({ error: "Missing candidateId" }, { status: 400 });
    }

    // Verify candidate belongs to user - ADDED
    const { data: candidateProfile } = await supabase
      .from("candidates")
      .select("id, user_id")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidateProfile || candidateProfile.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check if skills already exist
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_text, resume_skills")
      .eq("id", candidateId)
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    // Only extract if resume_skills is completely empty
    if (candidate.resume_skills && candidate.resume_skills.length > 0) {
      return NextResponse.json({ success: true, skills: candidate.resume_skills });
    }

    if (!candidate.resume_text) {
      return NextResponse.json({ error: "No resume text found" }, { status: 400 });
    }

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `Extract all skills from this resume. Return ONLY a JSON array.
Resume: ${candidate.resume_text.substring(0, 3000)}
Return: ["skill1", "skill2", ...] max 30 skills`,
        },
      ],
      max_tokens: 300,
    });

    let skillsArray: string[] = [];
    const aiText = response.choices[0]?.message?.content || "[]";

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

    // Save to DB (even if empty, to mark as extracted or fallback, but we should only save valid arrays)
    if (skillsArray.length > 0) {
      const { error } = await supabase
        .from("candidates")
        .update({ resume_skills: skillsArray })
        .eq("id", candidateId);

      if (error) {
        console.error("Error updating resume_skills:", error);
      }

      // Automatically trigger scoring for all jobs now that we have skills
      try {
        const baseUrl = req.headers.get("origin") || req.headers.get("referer") || "http://localhost:3000";
        const actualUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
        await fetch(`${actualUrl}/api/score-all-jobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId }),
        });
      } catch (scoreErr) {
        console.error("Preemptive scoring failed:", scoreErr);
      }
    }

    return NextResponse.json({ success: true, skills: skillsArray });
  } catch (err: any) {
    console.error("Skill extraction route error:", err);
    return NextResponse.json({ error: err.message || "An unexpected error occurred" }, { status: 500 });
  }
}
