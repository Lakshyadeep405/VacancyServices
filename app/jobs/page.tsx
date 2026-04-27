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

  // 2. High-Performance Query with Server-side Search & Order
  // We use a LEFT JOIN to match_scores so we can sort by score directly in the DB
  let supabaseQuery = supabase
    .from("jobs")
    .select(`
      *,
      match_scores!left(*)
    `)
    .eq("is_active", true)
    .or("expires_at.is.null,expires_at.gt.now()");

  // Filter by matching candidate_id in the JOIN
  if (candidateId) {
    supabaseQuery = supabaseQuery.eq("match_scores.candidate_id", candidateId);
  }

  // Sanitize search params (prevent wildcard injection)
  const sanitizeParam = (param: string) => param.replace(/[%_]/g, '');
  const safeQuery = sanitizeParam(query);
  const safeCategory = sanitizeParam(category);
  const safeCity = sanitizeParam(searchParams.city || "");

  // Server-side Search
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

  // SORTING: Best Matches first, then Newest
  const { data: jobs, error, count } = await supabaseQuery
    .order("score", { foreignTable: "match_scores", ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.error("Jobs fetch error:", error);
  }

  // Format scores for the client
  const formattedJobs: Job[] = [];
  (jobs || []).forEach((j: any) => {
    // Strip apply_url so it doesn't leak to the client network tab/console
    const { match_scores, apply_url, ...jobData } = j;
    formattedJobs.push(jobData as Job);
    if (match_scores && match_scores.length > 0) {
      matchScores[j.id] = match_scores[0];
    }
  });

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