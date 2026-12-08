import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const CATEGORIES = [
  "Software Engineering", "Data Science", "Product Management",
  "Design", "Marketing", "Finance", "Operations", "Sales",
  "Human Resources", "Legal", "Healthcare", "Education",
  "Engineering", "Customer Service", "Content & Media",
  "Business Development", "Consulting", "Research", "Other"
];

import { RECRUITER_PLANS } from "@/lib/plans";

const RECRUITER_APPLICANT_LIMITS: Record<string, number> = {
  recruiter_free: 5,        // only 5 candidates can apply per job on free
  recruiter_pro:  999999,   // unlimited
};

export async function POST(req: Request) {
  const cookieStore = cookies();

  // Auth check via SSR client
  const supabaseAuth = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value; },
      },
    }
  );

  try {
    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Use service role to bypass RLS
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    // 1. Get Recruiter profile and plan
    const { data: recruiter } = await supabase
      .from("recruiters")
      .select("id, company_name, plan, plan_expires_at")
      .eq("user_id", user.id)
      .single();

    if (!recruiter) {
      return NextResponse.json(
        { error: "Recruiter profile not found. Complete onboarding first." },
        { status: 404 }
      );
    }

    // Determine effective plan (treat expired paid plans as free)
    let effectivePlan = recruiter.plan || "recruiter_free";
    if (
      effectivePlan !== "recruiter_free" &&
      recruiter.plan_expires_at &&
      new Date(recruiter.plan_expires_at) < new Date()
    ) {
      effectivePlan = "recruiter_free";
    }

    const postLimit = RECRUITER_PLANS[effectivePlan]?.maxJobs ?? 1;
    const applicantLimit = RECRUITER_APPLICANT_LIMITS[effectivePlan] ?? 5;

    // 2. Check how many active jobs recruiter already has
    const { count: activeJobCount } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .eq("recruiter_id", recruiter.id)
      .eq("is_active", true);

    if ((activeJobCount ?? 0) >= postLimit) {
      if (effectivePlan === "recruiter_free") {
        return NextResponse.json(
          {
            error:
              "You have used your 1 free job post. Upgrade to Business Pro (₹1,999/month) to post up to 50 jobs with unlimited applicants.",
            upgradeRequired: true,
          },
          { status: 403 }
        );
      } else {
        return NextResponse.json(
          {
            error: `You have reached the ${postLimit} active job post limit for your plan. Please deactivate an existing job to post a new one.`,
            upgradeRequired: false,
          },
          { status: 403 }
        );
      }
    }

    const jobData = await req.json();

    // Sanitize input - FIXED: Only allow whitelisted fields
    const allowedFields = ['title', 'description', 'skills_required', 'experience_required', 'employment_type', 'job_type', 'work_mode', 'city', 'salary_min', 'salary_max', 'application_deadline'];
    const sanitizedJobData: any = {};
    for (const key of allowedFields) {
      if (jobData[key] !== undefined) {
        sanitizedJobData[key] = jobData[key];
      }
    }

    // Auto-detect or default job_type
    if (!sanitizedJobData.job_type) {
      if (sanitizedJobData.employment_type === 'Internship' || sanitizedJobData.title?.toLowerCase().includes('intern')) {
        sanitizedJobData.job_type = 'internship';
        sanitizedJobData.employment_type = 'Internship';
      } else {
        sanitizedJobData.job_type = 'job';
      }
    }

    // Validate required fields
    if (!sanitizedJobData.title || sanitizedJobData.title.trim().length === 0) {
      return NextResponse.json({ error: "Job title is required" }, { status: 400 });
    }
    if (!sanitizedJobData.description || sanitizedJobData.description.trim().length === 0) {
      return NextResponse.json({ error: "Job description is required" }, { status: 400 });
    }
    
    // Validate numbers
    if (sanitizedJobData.salary_min && isNaN(Number(sanitizedJobData.salary_min))) {
      return NextResponse.json({ error: "salary_min must be a valid number" }, { status: 400 });
    }
    if (sanitizedJobData.salary_max && isNaN(Number(sanitizedJobData.salary_max))) {
      return NextResponse.json({ error: "salary_max must be a valid number" }, { status: 400 });
    }

    // 3. Insert Job with applicant limit baked in
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .insert({
        ...sanitizedJobData,
        company: recruiter.company_name,
        recruiter_id: recruiter.id,
        is_manual_post: true,
        source_type: "recruiter",
        is_active: true,
        max_applicants: applicantLimit, // enforced at application time
      })
      .select()
      .single();

    if (jobError) throw jobError;

    // 4. AI Categorization (best effort)
    let category = "Other";
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

      const prompt = `Categorize this job into one of these categories: ${CATEGORIES.join(", ")}.
      Title: ${job.title}
      Description: ${job.description?.substring(0, 500)}
      Return ONLY the category name.`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();

      if (CATEGORIES.includes(text)) {
        category = text;
        await supabase.from("jobs").update({ category }).eq("id", job.id);
      }
    } catch (aiErr) {
      console.error("AI Categorization failed:", aiErr);
    }

    return NextResponse.json({
      success: true,
      jobId: job.id,
      category,
      applicantLimit,
      plan: effectivePlan,
    });

  } catch (err: any) {
    console.error("Post job error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
