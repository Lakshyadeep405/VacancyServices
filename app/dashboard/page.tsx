import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import { redirect } from "next/navigation";
import Link from "next/link";
import JobCard from "@/components/JobCard";
import DashboardScorer from "@/components/DashboardScorer";
import type { Job, MatchScore } from "@/lib/types";
import {
  getLocalApplications,
  getLocalJobs,
  getPersonalProfile,
  isPersonalMode,
} from "@/lib/personal-store";

export const dynamic = "force-dynamic";

export default async function CandidateDashboard() {
  if (isPersonalMode()) {
    const profile = getPersonalProfile();
    const jobs = getLocalJobs();
    const apps = getLocalApplications();
    const appliedCount = apps.filter((a) => a.status === "applied").length;
    const pdfsCount = apps.filter((a) => Boolean(a.tailored_resume_pdf)).length;
    const { computeScore } = await import("@/lib/scoring");
    const topJobs = jobs
      .map((j) => ({
        job: j,
        score:
          typeof j.fit_score === "number"
            ? j.fit_score
            : computeScore(profile.skills || [], j.skills_required || [], Number(profile.years_of_experience) || 0, j.experience_required || "", j.id).score,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return (
      <div className="bg-light min-h-screen py-6 px-4 sm:px-6 pb-20">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="bg-navy rounded-3xl p-6 sm:p-10 text-white shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#00E599]">Personal Autopilot Mode</p>
                <h1 className="text-2xl sm:text-3xl font-black mt-1">
                  Welcome{profile.name ? `, ${profile.name}` : ""}
                </h1>
                <p className="text-slate-300 text-sm mt-1">
                  {profile.headline || profile.location || "Ready for automated JD tailoring & applying"}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/autopilot" className="bg-[#00E599] hover:bg-[#00cf89] text-slate-900 px-6 py-3 rounded-xl font-black text-sm">
                  ⚡ Open Autopilot
                </Link>
                <Link href="/jobs" className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-xl font-bold text-sm border border-white/15">
                  Browse {jobs.length} Jobs
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <p className="text-xs text-slate-400 font-bold uppercase">Master Resume</p>
                <p className="text-base font-extrabold mt-1 text-white">
                  {profile.resume_text ? "✓ Loaded" : "Missing"}
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <p className="text-xs text-slate-400 font-bold uppercase">Filtered Jobs</p>
                <p className="text-2xl font-black mt-1">{jobs.length}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <p className="text-xs text-slate-400 font-bold uppercase">Tailored PDFs</p>
                <p className="text-2xl font-black mt-1 text-[#00E599]">{pdfsCount}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <p className="text-xs text-slate-400 font-bold uppercase">Applied</p>
                <p className="text-2xl font-black mt-1 text-blue-300">{appliedCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-navy">Top Matching Jobs</h2>
              <Link href="/jobs" className="text-xs font-bold text-electric hover:underline">View all →</Link>
            </div>
            <div className="space-y-3">
              {topJobs.map(({ job, score }) => (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">{job.title}</div>
                    <div className="text-xs text-slate-500 font-semibold">{job.company} · {job.city}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-900 text-[#00E599] text-xs font-black">
                    {score}% Match
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  // Authenticate
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  // 1. Fetch Candidate Profile
  const { data: candidate } = await supabase
    .from("candidates")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    // If they slipped past the middleware or deleted their profile, send them to onboarding
    redirect("/onboarding");
  }

  // 2. Fetch Applications with joined Job data
  const { data: applications } = await supabase
    .from("job_applications")
    .select(`
      id, 
      status, 
      applied_at,
      jobs ( id, title, company )
    `)
    .eq("candidate_id", candidate.id)
    .order("applied_at", { ascending: false });

  // 3. Fetch Top Matches with joined Job data
  const { data: rawTopScores } = await supabase
    .from("match_scores")
    .select(`
      score, 
      one_line_reason,
      jobs ( * )
    `)
    .eq("candidate_id", candidate.id)
    .order("score", { ascending: false })
    .limit(3);

  // Status Badge Renderer
  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case "applied":
        return <span className="bg-electric/10 text-electric border border-electric/20 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider">Applied</span>;
      case "shortlisted":
        return <span className="bg-green-50 text-green-700 border border-green-200 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider">Shortlisted</span>;
      case "rejected":
        return <span className="bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider">Rejected</span>;
      case "hired":
        return <span className="bg-yellow-50 text-yellow-700 border border-yellow-300 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider shadow-sm">Hired!</span>;
      default:
        return <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-md text-xs font-bold uppercase">{status}</span>;
    }
  };

  return (
    <div className="bg-light min-h-screen py-4 sm:py-8 px-3.5 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Welcome Block */}
        <div className="bg-navy rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden relative">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
             <svg className="w-48 h-48 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <div className="p-5 sm:p-8 md:p-10 relative z-10">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-1 sm:mb-2">Welcome back,</h1>
            <p className="text-slate-300 text-sm sm:text-lg mb-6 sm:mb-8 font-medium break-all">{user.email}</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-w-2xl">
              <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 sm:p-5 border border-white/10 flex items-center gap-3 sm:gap-4 transition-all hover:bg-white/10">
                 <div>
                   <p className="text-[10px] sm:text-xs text-electric font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Resume Status</p>
                   {candidate.resume_url ? (
                     <p className="text-white font-semibold text-xs sm:text-base flex items-center gap-1.5 sm:gap-2">
                       <span className="text-green-400 text-lg leading-none">✓</span> Uploaded and Parsed
                     </p>
                   ) : (
                     <p className="text-yellow-300 font-semibold text-xs sm:text-sm">Missing Resume</p>
                   )}
                 </div>
              </div>
              
              <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 sm:p-5 border border-white/10 flex items-center gap-3 sm:gap-4 transition-all hover:bg-white/10">
                 <div>
                   <p className="text-[10px] sm:text-xs text-electric font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Total Applications</p>
                   <p className="text-white font-extrabold text-xl sm:text-2xl">{applications?.length || 0}</p>
                 </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
               <Link href="/jobs" className="bg-electric hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-xs text-center text-sm sm:text-base">
                 Browse Jobs
               </Link>
               <Link href="/onboarding" className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl font-bold transition-all border border-white/10 text-center text-sm sm:text-base">
                 Update Profile
               </Link>
            </div>
          </div>
        </div>

        {(!rawTopScores || rawTopScores.length === 0) && (
          <DashboardScorer candidateId={candidate.id} hasScores={false} />
        )}

        {/* Daily Job Pulse Notification */}
        <div className="bg-white border-l-4 border-electric p-4 lg:p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-electric/10 rounded-xl flex-shrink-0 flex items-center justify-center text-electric">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-navy font-black tracking-tight text-sm lg:text-base">Daily Job Pulse</h3>
              <p className="text-slate-500 text-xs lg:text-sm font-semibold">
                Our AI adds <span className="text-electric">5,000+ new jobs</span> every morning!
              </p>
            </div>
          </div>
          <Link href="/jobs" className="w-full sm:w-auto text-center text-xs font-black uppercase tracking-widest text-electric hover:text-blue-700 transition-colors bg-blue-50 sm:bg-transparent py-2 rounded-xl sm:py-0">
            See New Jobs →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
          
          {/* Applications list (Left) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="font-bold text-navy h-5 flex items-center">Your Applications</h2>
              </div>
              
              <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                {!applications || applications.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm font-medium">
                    You haven't applied to any jobs yet.
                  </div>
                ) : (
                  applications.map((app: any) => (
                    <Link 
                      key={app.id} 
                      href={`/jobs/${app.jobs.id}`}
                      className="block p-6 hover:bg-slate-50 transition-colors group"
                    >
                      <h3 className="font-bold text-navy line-clamp-1 mb-1 group-hover:text-electric transition-colors">{app.jobs.title}</h3>
                      <p className="text-sm font-medium text-slate-500 mb-4">{app.jobs.company}</p>
                      
                      <div className="flex items-center justify-between">
                        <StatusBadge status={app.status} />
                        <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                          {new Date(app.applied_at).toLocaleDateString(undefined, {month:'short', day:'numeric'})}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Top Matches (Right) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold text-navy">Top Match Suggestions</h2>
              <Link href="/jobs" className="text-sm font-bold text-electric hover:text-navy transition-colors">View All &rarr;</Link>
            </div>
            
            <div className="space-y-5">
              {!rawTopScores || rawTopScores.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
                  <div className="h-16 w-16 bg-electric/10 text-electric mx-auto rounded-full flex items-center justify-center mb-5">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                  </div>
                  <h3 className="text-xl font-bold text-navy mb-2">We're analyzing your profile</h3>
                  <p className="text-slate-500 max-w-sm mx-auto text-sm leading-relaxed font-medium">
                    Once you start viewing jobs, our AI will automatically score your resume and pin your highest matches here.
                  </p>
                  <Link href="/jobs" className="inline-block mt-8 px-8 py-3 bg-navy text-white rounded-lg font-bold shadow-sm hover:bg-slate-800 transition">
                    Browse Jobs Now
                  </Link>
                </div>
              ) : (
                rawTopScores.map((scoreObj: any) => {
                  const reconstructedScore: MatchScore = {
                    id: "", 
                    candidate_id: candidate.id,
                    job_id: scoreObj.jobs.id,
                    score: scoreObj.score,
                    matched_skills: null,
                    missing_skills: null,
                    one_line_reason: scoreObj.one_line_reason,
                    computed_at: ""
                  };

                  return (
                    <JobCard 
                      key={scoreObj.jobs.id} 
                      job={scoreObj.jobs} 
                      matchScore={reconstructedScore} 
                    />
                  );
                })
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
