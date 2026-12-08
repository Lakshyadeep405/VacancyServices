import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import JobDetailsClient from "./JobDetailsClient";
import type { Job, MatchScore } from "@/lib/types";
import {
  findLocalJobById,
  getLocalApplications,
  getSavedJobIdsLocal,
  isPersonalMode,
} from "@/lib/personal-store";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params }: { params: { id: string } }) {
  if (isPersonalMode()) {
    const localJob = findLocalJobById(params.id);
    if (localJob) {
      const apps = getLocalApplications();
      const existingApp = apps.find((a) => a.job_id === localJob.id) || null;
      const savedIds = getSavedJobIdsLocal();
      const initialScore: MatchScore | null =
        typeof localJob.fit_score === "number" && localJob.fit_report
          ? {
              id: `local-${localJob.id}`,
              candidate_id: "personal-user",
              job_id: localJob.id,
              score: localJob.fit_score,
              matched_skills: localJob.fit_report.matched_skills || [],
              missing_skills: localJob.fit_report.missing_skills || [],
              one_line_reason: localJob.fit_report.one_line_summary || "",
              computed_at: localJob.jd_fetched_at || localJob.created_at,
            }
          : null;

      return (
        <div className="bg-slate-50 min-h-screen">
          <JobDetailsClient
            job={localJob}
            candidateId="personal-user"
            initialScore={initialScore}
            isInitiallySaved={savedIds.includes(localJob.id)}
            initialApplication={existingApp}
          />
        </div>
      );
    }
  }

  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  // 1. Fetch Job directly using the slug ID
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", params.id)
    .single();

  if (jobError || !job) {
    return (
      <div className="min-h-[80vh] bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 text-center max-w-md w-full">
          <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3">Job Not Found</h2>
          <p className="text-sm text-slate-500">The position you are looking for does not exist or has been removed from our systems.</p>
        </div>
      </div>
    );
  }

  // 2. Resolve Candidate Auth & Existing Match Score
  const { data: { user } } = await supabase.auth.getUser();
  
  let candidateId: string | null = null;
  let matchScore: MatchScore | null = null;
  let isSaved = false;

  if (user) {
    const { data: candidate } = await supabase
      .from("candidates")
      .select("id")
      .eq("user_id", user.id)
      .single();
    
    if (candidate) {
      candidateId = candidate.id;
      const { data: score } = await supabase
        .from("match_scores")
        .select("*")
        .eq("candidate_id", candidate.id)
        .eq("job_id", job.id)
        .single();
      
      if (score) {
        matchScore = score;
      }

      // Check if job is saved
      const { data: savedJob } = await supabase
        .from("saved_jobs")
        .select("id")
        .eq("candidate_id", candidate.id)
        .eq("job_id", job.id)
        .maybeSingle();
      
      if (savedJob) isSaved = true;
    }
  }

  // Pass all data securely via Server to the interactive Client UI
  return (
    <div className="bg-slate-50 min-h-screen">
      <JobDetailsClient 
        job={job} 
        candidateId={candidateId} 
        initialScore={matchScore} 
        isInitiallySaved={isSaved}
      />
    </div>
  );
}
