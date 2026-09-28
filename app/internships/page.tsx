import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobsClient from "@/components/JobsClient";
import type { Job, MatchScore } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Internships in India & Remote | VacancyServices",
  description: "Find high-stipend summer, tech, marketing, and fresher internships across Bangalore, Mumbai, Delhi NCR, and remote.",
};

interface PageProps {
  searchParams: { 
    q?: string; 
    page?: string;
    category?: string;
    city?: string;
    sort?: string;
  };
}

export default async function InternshipsIndexPage({ searchParams }: PageProps) {
  const cookieStore = cookies();
  const hasAuthCookie = cookieStore.getAll().some((c) => c.name.startsWith("sb-"));
  const supabase = createServerComponentClient(cookieStore);

  let user = null;
  if (hasAuthCookie) {
    try {
      const { data } = await supabase.auth.getUser();
      user = data?.user || null;
    } catch {
      user = null;
    }
  }

  const query = searchParams.q || "";
  const category = searchParams.category || "";
  const page = parseInt(searchParams.page || "1");
  const sortBy = searchParams.sort || (user ? "match" : "newest");
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let candidateId: string | null = null;
  let resumeSkills: string[] = [];
  let experienceYears = 0;
  let matchScores: Record<string, MatchScore> = {};
  let savedJobIds: string[] = [];
  let appliedJobIds: string[] = [];

  // 1. Get Candidate & Existing Scores
  if (user) {
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id, resume_skills, experience_years")
      .eq("user_id", user.id)
      .single();

    if (candidate) {
      candidateId = candidate.id;
      resumeSkills = candidate.resume_skills || [];
      experienceYears = Number(candidate.experience_years) || 0;
      
      // Fetch saved jobs
      const { data: savedJobs } = await supabase
        .from("saved_jobs")
        .select("job_id")
        .eq("candidate_id", candidateId);
      
      if (savedJobs) {
        savedJobIds = savedJobs.map(sj => sj.job_id);
      }

      // Fetch applied jobs (to hide them)
      const { data: appliedJobs } = await supabase
        .from("auto_applications")
        .select("job_id")
        .eq("candidate_id", candidateId);
      
      if (appliedJobs) {
        appliedJobIds = appliedJobs.map(aj => aj.job_id);
      }
    }
  }

  // Sanitize search params
  const sanitizeParam = (param: string) => param.replace(/[%_]/g, '');
  const safeQuery = sanitizeParam(query);
  const safeCategory = sanitizeParam(category);
  const safeCity = sanitizeParam(searchParams.city || "");

  // 2. Querying Logic
  const getCityQuery = (cityParam: string) => {
    const c = cityParam.toLowerCase();
    if (c === "remote") return "city.ilike.%remote%";
    if (c === "bangalore") return "city.ilike.%bangalore%,city.ilike.%bengaluru%";
    if (c === "delhi") return "city.ilike.%delhi%,city.ilike.%gurgaon%,city.ilike.%noida%,city.ilike.%ncr%";
    if (c === "mumbai") return "city.ilike.%mumbai%,city.ilike.%thane%,city.ilike.%navi mumbai%";
    return `city.ilike.%${sanitizeParam(cityParam)}%`;
  };

  const internshipFilter = "job_type.eq.internship,employment_type.ilike.%intern%,title.ilike.%intern%,title.ilike.%internship%,title.ilike.%trainee%";

  let jobs: any[] = [];
  let count = 0;

  if (candidateId && sortBy === "match") {
    // ══════ GLOBAL MATCH SORT FOR INTERNSHIPS (Server-side) ══════
    let allJobsQuery = supabase
      .from("jobs")
      .select("id, title, skills_required, experience_required, company, city, category, created_at, job_type, employment_type")
      .eq("is_active", true)
      .or("expires_at.is.null,expires_at.gt.now()")
      .or(internshipFilter);

    if (appliedJobIds.length > 0) {
      allJobsQuery = allJobsQuery.not("id", "in", `(${appliedJobIds.join(",")})`);
    }

    if (safeCategory) allJobsQuery = allJobsQuery.ilike("category", `%${safeCategory}%`);
    if (safeCity) {
      allJobsQuery = allJobsQuery.or(getCityQuery(safeCity));
    }
    if (safeQuery) {
       allJobsQuery = allJobsQuery.or(`title.ilike.%${safeQuery}%,company.ilike.%${safeQuery}%,city.ilike.%${safeQuery}%`);
    }

    const { data: allJobs } = await allJobsQuery;
    
    if (allJobs) {
      const { computeScore } = await import("@/lib/scoring");
      
      // Compute scores for all matches
      const scoredJobs = allJobs.map(j => {
        const scoreResult = computeScore(
          resumeSkills,
          j.skills_required || [],
          experienceYears,
          j.experience_required || "",
          j.id
        );
        matchScores[j.id] = scoreResult;
        return { ...j, score: scoreResult.score };
      });

      // Sort by score
      scoredJobs.sort((a, b) => b.score - a.score || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // Paginate
      count = scoredJobs.length;
      jobs = scoredJobs.slice(from, to + 1);
    }
  } else {
    // ══════ STANDARD SQL SORT (Newest/Oldest) ══════
    let supabaseQuery = supabase
      .from("jobs")
      .select("*", { count: "exact" })
      .eq("is_active", true)
      .or("expires_at.is.null,expires_at.gt.now()")
      .or(internshipFilter);

    if (appliedJobIds.length > 0) {
      supabaseQuery = supabaseQuery.not("id", "in", `(${appliedJobIds.join(",")})`);
    }

    if (safeQuery) supabaseQuery = supabaseQuery.or(`title.ilike.%${safeQuery}%,company.ilike.%${safeQuery}%,city.ilike.%${safeQuery}%`);
    if (safeCategory) supabaseQuery = supabaseQuery.ilike("category", `%${safeCategory}%`);
    if (safeCity) {
      supabaseQuery = supabaseQuery.or(getCityQuery(safeCity));
    }

    const orderAsc = sortBy === "oldest";
    const { data: fetchedJobs, error, count: fetchedCount } = await supabaseQuery
      .order("created_at", { ascending: orderAsc })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) console.error("Internships fetch error:", error);
    jobs = fetchedJobs || [];
    count = fetchedCount || 0;

    // Fetch scores for these specific jobs if not already computed
    if (candidateId && jobs.length > 0) {
      const jobIds = jobs.map(j => j.id);
      const { data: scores } = await supabase
        .from("match_scores")
        .select("*")
        .eq("candidate_id", candidateId)
        .in("job_id", jobIds);

      if (scores) {
        scores.forEach(s => {
          matchScores[s.job_id] = s;
        });
      }
      
      // Compute missing scores on the fly for the current page
      const { computeScore } = await import("@/lib/scoring");
      jobs.forEach(j => {
        if (!matchScores[j.id]) {
          matchScores[j.id] = computeScore(
            resumeSkills,
            j.skills_required || [],
            experienceYears,
            j.experience_required || "",
            j.id
          );
        }
      });
    }
  }

  // Format jobs (strip sensitive info)
  const formattedJobs = jobs.map(j => {
    const { apply_url, ...jobData } = j;
    return jobData as Job;
  });

  return (
    <JobsClient
      jobs={formattedJobs}
      matchScores={matchScores}
      candidateId={candidateId}
      initialSearch={query}
      totalCount={count}
      currentPage={page}
      savedJobIds={savedJobIds}
      appliedJobIds={appliedJobIds}
      pageType="internships"
    />
  );
}
