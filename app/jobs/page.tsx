import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobsClient from "@/components/JobsClient";
import type { Job, MatchScore } from "@/lib/types";
import {
  getLocalApplications,
  getLocalJobs,
  getPersonalProfile,
  getSavedJobIdsLocal,
  isPersonalMode,
} from "@/lib/personal-store";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { 
    q?: string; 
    page?: string;
    category?: string;
    city?: string;
    sort?: string;
  };
}

export default async function JobsIndexPage({ searchParams }: PageProps) {
  const query = searchParams.q || "";
  const category = searchParams.category || "";
  const page = parseInt(searchParams.page || "1");
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (isPersonalMode()) {
    const profile = getPersonalProfile();
    const localApps = getLocalApplications();
    const savedJobIds = getSavedJobIdsLocal();
    const appliedJobIds = localApps.filter((a) => a.status === "applied").map((a) => a.job_id);
    const sortBy = searchParams.sort || (profile.skills.length > 0 ? "match" : "newest");

    let filtered = getLocalJobs().filter((j) => j.is_active !== false);
    const qLower = query.trim().toLowerCase();
    const catLower = category.trim().toLowerCase();
    const cityLower = (searchParams.city || "").trim().toLowerCase();

    if (qLower) {
      filtered = filtered.filter(
        (j) =>
          (j.title || "").toLowerCase().includes(qLower) ||
          (j.company || "").toLowerCase().includes(qLower) ||
          (j.city || "").toLowerCase().includes(qLower)
      );
    }
    if (catLower) {
      filtered = filtered.filter((j) => (j.category || "").toLowerCase().includes(catLower));
    }
    if (cityLower) {
      filtered = filtered.filter((j) => (j.city || "").toLowerCase().includes(cityLower));
    }

    const { computeScore } = await import("@/lib/scoring");
    const matchScores: Record<string, MatchScore> = {};
    filtered.forEach((j) => {
      if (typeof j.fit_score === "number" && j.fit_report) {
        matchScores[j.id] = {
          id: `local-${j.id}`,
          candidate_id: "personal-user",
          job_id: j.id,
          score: j.fit_score,
          matched_skills: j.fit_report.matched_skills || [],
          missing_skills: j.fit_report.missing_skills || [],
          one_line_reason: j.fit_report.one_line_summary || "",
          computed_at: j.jd_fetched_at || j.created_at,
        };
      } else {
        matchScores[j.id] = computeScore(
          profile.skills || [],
          j.skills_required || [],
          Number(profile.years_of_experience) || 0,
          j.experience_required || "",
          j.id
        );
      }
    });

    if (sortBy === "match") {
      filtered.sort((a, b) => (matchScores[b.id]?.score || 0) - (matchScores[a.id]?.score || 0));
    } else if (sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());
    }

    const paged = filtered.slice(from, to + 1).map(({ apply_url, ...rest }) => rest as Job);

    return (
      <JobsClient
        jobs={paged}
        matchScores={matchScores}
        candidateId="personal-user"
        initialSearch={query}
        totalCount={filtered.length}
        currentPage={page}
        savedJobIds={savedJobIds}
        appliedJobIds={appliedJobIds}
        pageType="jobs"
      />
    );
  }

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

  const sortBy = searchParams.sort || (user ? "match" : "newest");

  let candidateId: string | null = null;
  let resumeSkills: string[] = [];
  let experienceYears = 0;
  let matchScores: Record<string, MatchScore> = {};
  let savedJobIds: string[] = [];
  let appliedJobIds: string[] = [];

  // 1. Get Candidate & Existings Scores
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

  let jobs: any[] = [];
  let count = 0;

  if (candidateId && sortBy === "match") {
    // ══════ GLOBAL MATCH SORT (Server-side) ══════
    // 1. Fetch ALL active jobs with minimal columns to compute scores
    let allJobsQuery = supabase
      .from("jobs")
      .select("id, title, skills_required, experience_required, company, city, category, created_at, job_type, employment_type")
      .eq("is_active", true)
      .or("expires_at.is.null,expires_at.gt.now()")
      .neq("job_type", "internship")
      .not("employment_type", "ilike", "%intern%")
      .not("title", "ilike", "%intern%")
      .not("title", "ilike", "%internship%");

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

    let { data: allJobs } = await allJobsQuery;
    if (!allJobs || allJobs.length === 0) {
      try {
        const fs = await import("fs");
        const path = await import("path");
        const localFile = path.join(process.cwd(), "crawler", "bhopal_jobs.json");
        if (fs.existsSync(localFile)) {
          const raw = fs.readFileSync(localFile, "utf-8");
          allJobs = JSON.parse(raw).map((j: any, idx: number) => ({
            id: j.id || `bhopal-${idx}`,
            created_at: j.created_at || new Date().toISOString(),
            is_active: true,
            job_type: "job",
            employment_type: j.employment_type || "Full-time",
            ...j,
          }));
        }
      } catch (e) {
        console.error("Local jobs fallback error:", e);
      }
    }

    if (allJobs) {
      const { computeScore } = await import("@/lib/scoring");
      
      // 2. Compute scores for all matches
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

      // 3. Sort by score
      scoredJobs.sort((a, b) => b.score - a.score || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // 4. Paginate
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
      .neq("job_type", "internship")
      .not("employment_type", "ilike", "%intern%")
      .not("title", "ilike", "%intern%")
      .not("title", "ilike", "%internship%");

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

    if (error || !fetchedJobs || fetchedJobs.length === 0) {
      if (error) console.error("Jobs fetch error:", error);
      // Fallback: If Supabase table is empty or API is restricted, load clean local Bhopal jobs
      try {
        const fs = await import("fs");
        const path = await import("path");
        const localFile = path.join(process.cwd(), "crawler", "bhopal_jobs.json");
        if (fs.existsSync(localFile)) {
          const raw = fs.readFileSync(localFile, "utf-8");
          const localJobs = JSON.parse(raw);
          const mapped = localJobs.map((j: any, idx: number) => ({
            id: j.id || `bhopal-${idx}`,
            created_at: j.created_at || new Date().toISOString(),
            is_active: true,
            job_type: "job",
            employment_type: j.employment_type || "Full-time",
            ...j,
          }));
          count = mapped.length;
          jobs = mapped.slice(from, to + 1);
        }
      } catch (e) {
        console.error("Local jobs fallback error:", e);
      }
    } else {
      jobs = fetchedJobs || [];
      count = fetchedCount || 0;
    }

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
      pageType="jobs"
    />
  );
}