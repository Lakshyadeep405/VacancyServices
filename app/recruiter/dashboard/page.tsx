"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Briefcase, Users, Star, BarChart, Plus } from "@/components/Icons";

export default function RecruiterDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    totalApps: 0,
    shortlisted: 0,
    avgMatch: 0
  });
  const [activeJobs, setActiveJobs] = useState<any[]>([]);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const res = await fetch("/api/recruiter/dashboard");
        const data = await res.json();

        if (res.status === 404 && data.error === "not_onboarded") {
          router.push("/recruiter/onboarding");
          return;
        }

        if (!res.ok) throw new Error(data.error);

        setStats(data.stats);
        setActiveJobs(data.activeJobs);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [router]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="animate-pulse text-slate-400 font-bold tracking-widest text-sm">LOADING TERMINAL...</div>
    </div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold text-navy">Recruiter Console</h1>
          <p className="text-slate-500 mt-2 font-medium">Manage your hiring pipeline and AI match scores.</p>
        </div>
        <Link 
          href="/recruiter/post-job"
          className="bg-electric text-white px-8 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-blue-700 transition-all shadow-xl shadow-electric/20 active:scale-[0.98]"
        >
          <Plus size={20} />
          Post New Job
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Jobs", val: stats.totalJobs, icon: <Briefcase size={24} />, color: "bg-blue-50 text-blue-600" },
          { label: "Applications", val: stats.totalApps, icon: <Users size={24} />, color: "bg-teal-50 text-teal-600" },
          { label: "Shortlisted", val: stats.shortlisted, icon: <Star size={24} />, color: "bg-amber-50 text-amber-600" },
          { label: "Avg. Match", val: `${stats.avgMatch}%`, icon: <BarChart size={24} />, color: "bg-purple-50 text-purple-600" },
        ].map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${s.color}`}>
              {s.icon}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{s.label}</p>
              <p className="text-3xl font-extrabold text-navy mt-1">{s.val}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Jobs List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-navy">Active Jobs</h2>
            <Link href="/recruiter/jobs" className="text-sm font-bold text-electric hover:underline">View all</Link>
          </div>

          {activeJobs.length === 0 ? (
            <div className="bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center">
              <p className="text-slate-500 font-medium">You haven't posted any jobs yet.</p>
              <Link href="/recruiter/post-job" className="text-electric font-bold mt-2 inline-block">Post your first job now →</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {activeJobs.map(job => (
                <div key={job.id} className="bg-white p-6 rounded-3xl border border-slate-100 hover:shadow-md transition-all flex items-center justify-between group">
                  <div>
                    <h3 className="text-xl font-bold text-navy group-hover:text-electric transition-colors">{job.title}</h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5"><Users size={14} /> {job.applicant_count || 0} Applicants</span>
                      <span className="flex items-center gap-1.5"><Briefcase size={14} /> {job.work_mode}</span>
                    </div>
                  </div>
                  <Link 
                    href={`/recruiter/jobs/${job.id}/applications`}
                    className="p-3 bg-light rounded-xl text-slate-400 group-hover:bg-electric/10 group-hover:text-electric transition-all"
                  >
                    <Users size={20} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Tips / Sidebar */}
        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-navy">AI Insights</h2>
          <div className="bg-navy text-white p-8 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-electric/20 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <p className="text-electric font-bold text-sm tracking-widest uppercase mb-4">Pro Tip</p>
            <h3 className="text-xl font-bold mb-4 leading-relaxed">AI Matching is 4.2x accurate when skills are precise.</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              When posting, list at least 5 core skills to help the Gemini engine rank candidates with 98% precision.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
