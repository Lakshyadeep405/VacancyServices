import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import Link from "next/link";
import { ArrowLeft, Users, Briefcase, Zap, CheckCircle2 } from "@/components/Icons";
import ApplicationListClient from "./ApplicationListClient";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage({ params }: { params: { id: string } }) {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  // 1. Authenticate Recruiter
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: recruiter } = await supabase
    .from("recruiters")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!recruiter) redirect("/recruiter/onboarding");

  // 2. Fetch Job to ensure they own it
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", params.id)
    .eq("recruiter_id", recruiter.id)
    .single();

  if (jobError || !job) {
    return (
      <div className="p-8 text-center mt-20">
        <h2 className="text-2xl font-bold">Job Not Found or Unauthorized</h2>
        <Link href="/recruiter/jobs" className="text-blue-500 mt-4 inline-block">Back to Jobs</Link>
      </div>
    );
  }

  // 3. Fetch Applications joined with candidate, user info, and match_score
  const { data: applications, error: appError } = await supabase
    .from("job_applications")
    .select(`
      *,
      candidates (
        id,
        resume_url,
        experience_years,
        resume_skills,
        users (
          full_name,
          email
        )
      ),
      match_scores (*)
    `)
    .eq("job_id", job.id);

  if (appError) {
    console.error("Applications fetch error:", appError);
  }

  // Process data for the UI
  // We need to filter match_scores because Supabase might return multiple arrays depending on foreign keys.
  // Actually, match_scores is uniquely (candidate_id, job_id), so we can just match it tightly.

  const formattedApps = (applications || []).map((app: any) => {
    // Extract the exact score object for this candidate/job pair
    const relevantScore = app.match_scores?.find?.((s: any) => s.candidate_id === app.candidate_id && s.job_id === job.id) 
                          || app.match_scores?.[0] 
                          || null;

    return {
      id: app.id,
      status: app.status,
      applied_at: app.applied_at,
      candidate: {
        id: app.candidates?.id,
        full_name: app.candidates?.users?.full_name || "Unknown Candidate",
        email: app.candidates?.users?.email || "",
        resume_url: app.candidates?.resume_url,
        experience_years: app.candidates?.experience_years || 0,
        skills: app.candidates?.resume_skills || [],
      },
      matchScore: relevantScore,
    };
  });

  // Sort by AI Match Score highest to lowest
  formattedApps.sort((a, b) => {
    const scoreA = a.matchScore?.score || 0;
    const scoreB = b.matchScore?.score || 0;
    return scoreB - scoreA;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <Link href="/recruiter/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800 mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to My Jobs
      </Link>
      
      <div className="bg-navy p-8 rounded-[32px] text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 shadow-xl">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">{job.title}</h1>
          <div className="flex items-center gap-4 text-sm font-medium text-slate-300">
            <span className="flex items-center gap-1.5"><Briefcase size={16}/> {job.category || "General"}</span>
            <span className="flex items-center gap-1.5"><Users size={16}/> {formattedApps.length} Total Applicants</span>
            <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-black tracking-widest bg-emerald-500/20 text-emerald-400">
              {job.is_active ? 'Active' : 'Closed'}
            </span>
          </div>
        </div>
      </div>

      <ApplicationListClient applications={formattedApps} jobId={job.id} />
    </div>
  );
}
