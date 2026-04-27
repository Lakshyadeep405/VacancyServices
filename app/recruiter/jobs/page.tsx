"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@/lib/supabase";
import Link from "next/link";
import { Users, Plus, LayoutDashboard, Briefcase, MapPin, Calendar, Clock } from "@/components/Icons";

export default function MyJobsPage() {
  const supabase = createClientComponentClient();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);

  useEffect(() => {
    async function fetchJobs() {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: recruiter } = await supabase
        .from("recruiters")
        .select("id")
        .eq("user_id", user?.id)
        .single();
      
      if (recruiter) {
        const { data } = await supabase
          .from("jobs")
          .select("*")
          .eq("recruiter_id", recruiter.id)
          .order("created_at", { ascending: false });
        setJobs(data || []);
      }
      setLoading(false);
    }
    fetchJobs();
  }, [supabase]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">My Posted Jobs</h1>
          <p className="text-slate-500 font-medium">Manage your active listings and view applications.</p>
        </div>
        <Link 
          href="/recruiter/post-job"
          className="bg-electric text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg"
        >
          <Plus size={20} />
          Post New Job
        </Link>
      </div>

      {loading ? (
        <div className="p-20 text-center animate-pulse font-bold text-slate-400">FETCHING YOUR LISTINGS...</div>
      ) : jobs.length === 0 ? (
        <div className="bg-white p-20 rounded-[40px] border-2 border-dashed border-slate-100 text-center">
          <div className="w-20 h-20 bg-light rounded-3xl flex items-center justify-center mx-auto mb-6 text-slate-300">
             <Briefcase size={40} />
          </div>
          <h2 className="text-2xl font-bold text-navy mb-2">No jobs posted yet</h2>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">Create your first job listing to start receiving AI-matched applications from top talent.</p>
          <Link href="/recruiter/post-job" className="bg-navy text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all">Create Job Opening</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.map(job => (
            <div key={job.id} className="bg-white p-8 rounded-[32px] border border-slate-100 hover:shadow-xl transition-all group flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-6">
                  <span className={`px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-widest ${job.is_active ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400'}`}>
                    {job.is_active ? 'Active' : 'Closed'}
                  </span>
                  <div className="text-xs font-bold text-slate-400 flex items-center gap-1">
                    <Clock size={12} />
                    {new Date(job.created_at).toLocaleDateString()}
                  </div>
                </div>
                
                <h3 className="text-2xl font-extrabold text-navy group-hover:text-electric transition-colors mb-4">{job.title}</h3>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                   <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                     <MapPin size={16} className="text-slate-300" />
                     {job.city || "Remote"}
                   </div>
                   <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                     <Users size={16} className="text-slate-300" />
                     {job.applicant_count || 0} Applicants
                   </div>
                </div>
              </div>

              <div className="flex gap-3 mt-auto">
                <Link 
                  href={`/recruiter/jobs/${job.id}/applications`}
                  className="flex-1 bg-navy text-white text-center py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-navy/10"
                >
                  View Applications
                </Link>
                <button className="px-4 py-3 bg-light text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all">
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
