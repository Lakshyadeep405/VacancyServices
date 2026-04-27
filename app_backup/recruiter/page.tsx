"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import ScoreCircle from "@/components/ScoreCircle";
import Link from "next/link";

export default function RecruiterDashboard() {
  const router = useRouter();
  const supabase = createClientComponentClient();
  
  const [loading, setLoading] = useState(true);
  const [recruiterId, setRecruiterId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  
  // Detailed view state
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [applicantsLoading, setApplicantsLoading] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: rec } = await supabase
        .from("recruiters")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!rec) {
        router.push("/");
        return;
      }
      
      setRecruiterId(rec.id);

      // Fetch recuiter's jobs
      const { data: jobsData, error } = await supabase
        .from("jobs")
        .select("id, title, created_at")
        .eq("recruiter_id", rec.id)
        .order("created_at", { ascending: false });

      if (jobsData && jobsData.length > 0) {
        const jobIds = jobsData.map((j) => j.id);
        
        // Fetch raw applications to count them
        const { data: appsData } = await supabase
          .from("applications")
          .select("id, job_id, status, candidate_id")
          .in("job_id", jobIds);

        const summarizedJobs = jobsData.map((job) => {
          const appsForJob = appsData ? appsData.filter((a) => a.job_id === job.id) : [];
          return {
            ...job,
            applicationsCount: appsForJob.length,
            rawApplications: appsForJob,
          };
        });
        
        setJobs(summarizedJobs);
      }
      setLoading(false);
    }
    init();
  }, [supabase, router]);

  const viewApplicants = async (job: any) => {
    setSelectedJob(job);
    setApplicantsLoading(true);

    const candidateIds = job.rawApplications.map((a: any) => a.candidate_id);
    
    if (candidateIds.length === 0) {
      setSelectedJob({ ...job, enrichedApps: [] });
      setApplicantsLoading(false);
      return;
    }

    // 1. Fetch Candidate profiles + joined Users for email
    const { data: candidates } = await supabase
      .from("candidates")
      .select("id, user_id, users ( email )")
      .in("id", candidateIds);

    // 2. Fetch Match Scores specifically for this Job
    const { data: scores } = await supabase
      .from("match_scores")
      .select("candidate_id, score, matched_skills")
      .eq("job_id", job.id)
      .in("candidate_id", candidateIds);

    // 3. Map everything into the Application object
    const enriched = job.rawApplications.map((app: any) => {
      // Find candidate
      const cand = candidates?.find((c: any) => c.id === app.candidate_id);
      // Supabase join syntax parsing (users is returned as an object or array)
      const userRef = Array.isArray(cand?.users) ? cand?.users[0] : cand?.users;
      
      // Find score
      const sc = scores?.find((s: any) => s.candidate_id === app.candidate_id);

      return {
        ...app,
        email: userRef?.email || "Unknown Candidate",
        score: sc?.score || 0,
        skills: sc?.matched_skills || [],
      };
    });

    // 4. Sort by highest match score
    enriched.sort((a: any, b: any) => b.score - a.score);

    setSelectedJob({ ...job, enrichedApps: enriched });
    setApplicantsLoading(false);
  };

  const updateApplicationStatus = async (appId: string, newStatus: string) => {
    try {
      await supabase
        .from("applications")
        .update({ status: newStatus })
        .eq("id", appId);

      // Optimistic UI Update
      setSelectedJob((prev: any) => {
        if (!prev) return prev;
        const updatedApps = prev.enrichedApps.map((app: any) => 
          app.id === appId ? { ...app, status: newStatus } : app
        );
        return { ...prev, enrichedApps: updatedApps };
      });
      
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex justify-center pt-20">
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-8 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">Recruiter Dashboard</h1>
            <p className="text-slate-500 mt-1">Manage your active job postings and highest-scoring candidates.</p>
          </div>
          <Link href="/recruiter/post" className="bg-[#185FA5] hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-sm whitespace-nowrap">
            + Post New Job
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Jobs List (Left Col) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-1">
            <div className="bg-[#0F172A] p-4">
              <h2 className="font-bold text-white">Your Job Postings</h2>
            </div>
            
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {jobs.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <p>You haven't posted any jobs yet.</p>
                </div>
              ) : (
                jobs.map((job) => (
                  <button
                    key={job.id}
                    onClick={() => viewApplicants(job)}
                    className={`w-full text-left p-5 transition-colors hover:bg-blue-50 ${
                      selectedJob?.id === job.id ? "bg-blue-50 border-l-4 border-[#185FA5]" : "border-l-4 border-transparent"
                    }`}
                  >
                    <h3 className="font-bold text-slate-800 line-clamp-1">{job.title}</h3>
                    <div className="flex items-center justify-between mt-2 text-sm">
                      <span className="text-slate-500">
                        {new Date(job.created_at).toLocaleDateString()}
                      </span>
                      <span className="bg-slate-100 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full text-xs">
                        {job.applicationsCount} Applicants
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Applicants Viewer (Right Col) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 lg:col-span-2 min-h-[400px]">
             {!selectedJob ? (
               <div className="h-full flex flex-col items-center justify-center p-12 text-slate-400">
                 <svg className="w-16 h-16 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                 </svg>
                 <p className="text-lg font-medium">Select a job to view its applicants.</p>
               </div>
             ) : (
               <div>
                 <div className="p-6 border-b border-slate-100 bg-slate-50">
                   <h2 className="text-xl font-bold text-slate-800">
                     Applicants for <span className="text-[#185FA5]">{selectedJob.title}</span>
                   </h2>
                 </div>
                 
                 {applicantsLoading ? (
                   <div className="flex justify-center p-12">
                     <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
                   </div>
                 ) : selectedJob.enrichedApps.length === 0 ? (
                   <div className="p-12 text-center text-slate-500">No one has applied to this job yet.</div>
                 ) : (
                   <div className="divide-y divide-slate-100">
                     {selectedJob.enrichedApps.map((app: any) => (
                       <div key={app.id} className="p-6 flex flex-col md:flex-row items-center gap-6 hover:bg-slate-50 transition-colors">
                         
                         {/* Circle */}
                         <div className="flex-shrink-0">
                           <ScoreCircle score={app.score} size="md" />
                         </div>

                         {/* Details */}
                         <div className="flex-1 text-center md:text-left space-y-2">
                           <h3 className="font-bold text-slate-800 text-lg">{app.email}</h3>
                           <div className="flex flex-wrap items-center justify-center md:justify-start gap-1">
                             {app.skills && app.skills.length > 0 ? (
                               app.skills.map((sk: string, idx: number) => (
                                 <span key={idx} className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-xs border border-green-200">
                                   ✓ {sk}
                                 </span>
                               ))
                             ) : (
                               <span className="text-slate-400 text-xs italic">No explicitly matched skills</span>
                             )}
                           </div>
                         </div>
                         
                         {/* Status Dropdown */}
                         <div className="flex-shrink-0 w-full md:w-auto">
                           <select
                             value={app.status}
                             onChange={(e) => updateApplicationStatus(app.id, e.target.value)}
                             className={`w-full md:w-36 px-3 py-2 border rounded-md text-sm font-semibold capitalize appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer ${
                               app.status === 'hired' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                               app.status === 'shortlisted' ? 'bg-green-50 text-green-700 border-green-300' :
                               app.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-300' :
                               'bg-white text-slate-700 border-slate-300'
                             }`}
                           >
                             <option value="applied">Applied</option>
                             <option value="shortlisted">Shortlisted</option>
                             <option value="rejected">Rejected</option>
                             <option value="hired">Hired</option>
                           </select>
                         </div>
                         
                       </div>
                     ))}
                   </div>
                 )}
               </div>
             )}
          </div>
        </div>

      </div>
    </div>
  );
}
