import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobsClient from "@/components/JobsClient";
import type { Job, MatchScore } from "@/lib/types";
import { RedirectType } from "next/navigation";
import { redirect } from "next/navigation";
import {
  getLocalJobs,
  getPersonalProfile,
  getSavedJobIdsLocal,
  isPersonalMode,
} from "@/lib/personal-store";

export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  if (isPersonalMode()) {
    const savedIds = new Set(getSavedJobIdsLocal());
    const jobs = getLocalJobs().filter((j) => savedIds.has(j.id));
    const profile = getPersonalProfile();
    const { computeScore } = await import("@/lib/scoring");
    const matchScores: Record<string, MatchScore> = {};
    jobs.forEach((j) => {
      matchScores[j.id] = computeScore(profile.skills || [], j.skills_required || [], Number(profile.years_of_experience) || 0, j.experience_required || "", j.id);
    });
    const cleanJobs = jobs.map(({ apply_url, ...rest }) => rest as Job);
    return (
      <div>
        <div className="bg-navy py-8 sm:py-12 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">Saved <span className="text-electric">Jobs</span></h1>
          </div>
        </div>
        <JobsClient jobs={cleanJobs} matchScores={matchScores} candidateId="personal-user" initialSearch="" totalCount={cleanJobs.length} currentPage={1} savedJobIds={Array.from(savedIds)} />
      </div>
    );
  }

  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Get Candidate ID
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    redirect("/onboarding");
  }

  // 2. Fetch Saved Jobs joined with match_scores
  const { data: savedJobsData, error } = await supabase
    .from("saved_jobs")
    .select(`
      job_id,
      jobs (
        *,
        match_scores!left(*)
      )
    `)
    .eq("candidate_id", candidate.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Saved jobs fetch error:", error);
  }

  // Format jobs
  const formattedJobs: Job[] = [];
  const matchScores: Record<string, MatchScore> = {};

  (savedJobsData || []).forEach((item: any) => {
    if (item.jobs) {
      // Apply candidate_id filtering on match_scores manually if Supabase returns multiple
      const relevantScores = item.jobs.match_scores?.filter(
        (score: any) => score.candidate_id === candidate.id
      );

      const jobData = { ...item.jobs };
      delete jobData.match_scores;
      
      formattedJobs.push(jobData);
      
      if (relevantScores && relevantScores.length > 0) {
        matchScores[jobData.id] = relevantScores[0];
      }
    }
  });

  return (
    <div>
      <div className="bg-navy py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
            Saved <span className="text-electric">Jobs</span>
          </h1>
          <p className="mt-2 sm:mt-4 text-slate-300 text-xs sm:text-sm font-medium">
            Review and apply to the opportunities you've bookmarked.
          </p>
        </div>
      </div>
      <JobsClient
        jobs={formattedJobs}
        matchScores={matchScores}
        candidateId={candidate.id}
        initialSearch=""
        totalCount={formattedJobs.length}
        currentPage={1}
      />
    </div>
  );
}
