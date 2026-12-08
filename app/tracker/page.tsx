import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import { redirect } from "next/navigation";
import TrackerClient from "./TrackerClient";
import { findLocalJobById, getLocalApplications, isPersonalMode } from "@/lib/personal-store";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  if (isPersonalMode()) {
    const mapStage = (s: string) => {
      if (s === "resume_ready" || s === "ready_to_submit") return "cover_letter_ready";
      if (s === "needs_user_action") return "evaluating";
      return s || "saved";
    };
    const apps = getLocalApplications().map((a) => {
      const jobObj = findLocalJobById(a.job_id) || {
        id: a.job_id,
        title: a.job_title,
        company: a.company,
        city: a.city,
        category: "Other",
        skills_required: [],
        salary_range: "",
        experience_required: "",
      };
      return {
        ...a,
        candidate_id: "personal-user",
        stage: mapStage(a.stage || (a.status === "applied" ? "applied" : "saved")),
        fit_score: a.fit_score ?? jobObj?.fit_score ?? null,
        job: jobObj,
        jobs: jobObj,
      };
    });
    return <TrackerClient applications={apps} candidateId="personal-user" />;
  }

  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!candidate) redirect("/onboarding");

  // Fetch all tracker applications with job data
  const { data: applications } = await supabase
    .from("job_applications")
    .select(
      `
      id, candidate_id, job_id, status, applied_at, notes,
      cover_letter_text, interview_notes, outcome, outcome_date, stage,
      jobs ( id, title, company, city, category, skills_required, salary_range, experience_required )
    `
    )
    .eq("candidate_id", candidate.id)
    .order("applied_at", { ascending: false });

  // Fetch match scores for all these jobs
  const jobIds = (applications || []).map((a: any) => a.job_id).filter(Boolean);
  let matchScores: Record<string, number> = {};

  if (jobIds.length > 0) {
    const { data: scores } = await supabase
      .from("match_scores")
      .select("job_id, score")
      .eq("candidate_id", candidate.id)
      .in("job_id", jobIds);

    if (scores) {
      matchScores = Object.fromEntries(scores.map((s: any) => [s.job_id, s.score]));
    }
  }

  // Enrich applications with fit_score
  const enriched = (applications || []).map((a: any) => ({
    ...a,
    stage: a.stage || (a.status === "applied" ? "applied" : "saved"),
    fit_score: matchScores[a.job_id] ?? null,
  }));

  return (
    <TrackerClient
      applications={enriched}
      candidateId={candidate.id}
    />
  );
}
