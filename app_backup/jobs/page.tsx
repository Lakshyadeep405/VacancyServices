import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobsClient from "@/components/JobsClient";
import type { Job, MatchScore } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function JobsIndexPage() {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  let candidateId: string | null = null;
  let matchScores: Record<string, MatchScore> = {};

  if (user) {
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (candidate) {
      candidateId = candidate.id;
      const { data: scores } = await supabase
        .from("match_scores")
        .select("*")
        .eq("candidate_id", candidate.id);
      if (scores) {
        scores.forEach((score) => { matchScores[score.job_id] = score; });
      }
    }
  }

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("is_active", true)
    .or("expires_at.is.null,expires_at.gt.now()")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-4xl mx-auto bg-red-50 text-red-600 border border-red-100 p-6 rounded-lg">
          <h2 className="text-lg font-bold mb-2">Error Loading Jobs</h2>
          <p>{error.message}</p>
        </div>
      </div>
    );
  }

  const scoredJobs = (jobs || [])
    .filter(j => matchScores[j.id])
    .sort((a, b) => (matchScores[b.id]?.score || 0) - (matchScores[a.id]?.score || 0));
  const unscoredJobs = (jobs || []).filter(j => !matchScores[j.id]);
  const sortedJobs = [...scoredJobs, ...unscoredJobs];

  return (
    <JobsClient
      jobs={sortedJobs}
      matchScores={matchScores}
      candidateId={candidateId}
    />
  );
}