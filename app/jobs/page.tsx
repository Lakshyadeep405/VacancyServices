import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobsClient from "@/components/JobsClient";
import type { Job, MatchScore } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { 
    q?: string; 
    page?: string;
    category?: string;
    city?: string;
  };
}

export default async function JobsIndexPage({ searchParams }: PageProps) {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  const query = searchParams.q || "";
  const category = searchParams.category || "";
  const page = parseInt(searchParams.page || "1");
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let candidateId: string | null = null;
  let matchScores: Record<string, MatchScore> = {};
  let savedJobIds: string[] = [];

  // 1. Get Candidate & Existings Scores
  if (user) {
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (candidate) {
      candidateId = candidate.id;
      // We only fetch scores for the jobs we might actually show (recent/relevant)
      // On the server, we will use a JOIN instead for better performance

      const { data: savedJobs } = await supabase
        .from("saved_jobs")
        .select("job_id")
        .eq("candidate_id", candidateId);
      
      if (savedJobs) {
        savedJobIds = savedJobs.map(sj => sj.job_id);
      }
    }
  }

  // 2. High-Performance Query with Server-side Search
  // Step 1: Fetch the Jobs
  let supabaseQuery = supabase
    .from("jobs")
    .select("*", { count: "exact" })
    .eq("is_active", true)
    .or("expires_at.is.null,expires_at.gt.now()");

  // Sanitize search params
  const sanitizeParam = (param: string) => param.replace(/[%_]/g, '');
  const safeQuery = sanitizeParam(query);
  const safeCategory = sanitizeParam(category);
  const safeCity = sanitizeParam(searchParams.city || "");

  if (safeQuery) {
    supabaseQuery = supabaseQuery.or(`title.ilike.%${safeQuery}%,company.ilike.%${safeQuery}%,city.ilike.%${safeQuery}%`);
  }
  
  if (safeCategory) {
    supabaseQuery = supabaseQuery.ilike("category", `%${safeCategory}%`);
  }

  if (safeCity) {
    if (safeCity.toLowerCase() === "remote") {
      supabaseQuery = supabaseQuery.ilike("city", "%remote%");
    } else {
      supabaseQuery = supabaseQuery.ilike("city", `%${safeCity}%`);
    }
  }

  // Fetch jobs for the current page
  const { data: jobs, error, count } = await supabaseQuery
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) console.error("Jobs fetch error:", error);

  // Step 2: Fetch Match Scores for these specific jobs (if user is logged in)
  if (candidateId && jobs && jobs.length > 0) {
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
  }

  // Format jobs (strip sensitive info)
  const formattedJobs = (jobs || []).map(j => {
    const { apply_url, ...jobData } = j;
    return jobData as Job;
  });

  // Optional: Sort by score in memory if they were all fetched
  // But since we are paginating, we'll keep the date-based sort for now
  // unless the user specifically asks for "Top Matches" page.

  return (
    <JobsClient
      jobs={formattedJobs}
      matchScores={matchScores}
      candidateId={candidateId}
      initialSearch={query}
      totalCount={count || 0}
      currentPage={page}
      savedJobIds={savedJobIds}
    />
  );
}