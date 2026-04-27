"use client";

import { useState } from "react";
import Link from "next/link";
import ScoreCircle from "@/components/ScoreCircle";
import { CheckCircle2, XCircle, Clock, Sparkles, ExternalLink, Search } from "@/components/Icons";

interface Application {
  id: string;
  status: string;
  applied_at: string;
  candidate: {
    id: string;
    full_name: string;
    email: string;
    resume_url: string;
    experience_years: number;
    skills: string[];
  };
  matchScore: {
    score: number;
    one_line_reason: string;
    matched_skills: string[];
    missing_skills: string[];
  } | null;
}

interface Props {
  applications: Application[];
  jobId: string;
}

export default function ApplicationListClient({ applications: initialApps, jobId }: Props) {
  const [apps, setApps] = useState(initialApps);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const handleAction = async (appId: string, action: string) => {
    setLoadingAction(appId);
    try {
      const res = await fetch("/api/recruiter/applications/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId, action }),
      });
      
      if (res.ok) {
        setApps(prev => prev.map(a => a.id === appId ? { ...a, status: action } : a));
      }
    } catch (e) {
      console.error("Action failed", e);
    } finally {
      setLoadingAction(null);
    }
  };

  const filteredApps = apps.filter(app => 
    app.candidate.full_name.toLowerCase().includes(search.toLowerCase()) ||
    app.candidate.email.toLowerCase().includes(search.toLowerCase()) ||
    app.candidate.skills.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'shortlisted': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'rejected': return 'bg-rose-50 text-rose-600 border-rose-100';
      case 'in_review': return 'bg-blue-50 text-blue-600 border-blue-100';
      default: return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters & Search */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search candidates by name, email or skills..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-light border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-electric transition-all text-sm font-medium"
          />
        </div>
        <div className="flex gap-2">
           <button 
             onClick={() => {
                const highMatchApps = apps.filter(a => (a.matchScore?.score || 0) >= 80 && a.status === 'pending');
                highMatchApps.forEach(a => handleAction(a.id, 'shortlisted'));
             }}
             className="bg-electric/10 text-electric px-4 py-2 rounded-xl text-xs font-bold hover:bg-electric/20 transition-all flex items-center gap-2"
           >
             <Sparkles size={14} /> Auto-Shortlist (80%+)
           </button>
        </div>
      </div>

      {filteredApps.length === 0 ? (
        <div className="bg-white p-20 rounded-[32px] border-2 border-dashed border-slate-100 text-center">
            <p className="text-slate-400 font-bold">No applications found matching your criteria.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredApps.map((app) => (
            <div key={app.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden hover:shadow-md transition-all flex flex-col md:flex-row">
              {/* LEFT: Candidate Info */}
              <div className="flex-1 p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-light rounded-2xl flex items-center justify-center font-black text-electric text-xl">
                      {app.candidate.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-navy">{app.candidate.full_name}</h3>
                      <p className="text-sm text-slate-500 font-medium">{app.candidate.email} • {app.candidate.experience_years}y Exp</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-widest border ${getStatusColor(app.status)}`}>
                    {app.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {app.candidate.skills.slice(0, 8).map((skill, idx) => (
                    <span key={idx} className="bg-slate-50 text-slate-600 px-2.5 py-1 rounded-md text-[11px] font-bold border border-slate-100">
                      {skill}
                    </span>
                  ))}
                  {app.candidate.skills.length > 8 && <span className="text-slate-400 text-[11px] font-bold">+{app.candidate.skills.length - 8} more</span>}
                </div>

                {app.matchScore && (
                  <div className="bg-light/50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                      <Sparkles size={12} className="text-[#00E599]" fill="#00E599" /> AI Reasoning
                    </p>
                    <p className="text-sm text-slate-600 font-medium leading-relaxed italic">
                      "{app.matchScore.one_line_reason}"
                    </p>
                  </div>
                )}
              </div>

              {/* RIGHT: Score & Actions */}
              <div className="w-full md:w-[240px] bg-navy p-6 flex flex-col items-center justify-between border-l border-slate-800">
                <div className="flex flex-col items-center gap-2">
                  <ScoreCircle score={app.matchScore?.score || 0} size="sm" />
                  <span className="text-[10px] text-slate-400 tracking-widest font-bold">MATCH SCORE</span>
                </div>

                <div className="w-full space-y-2 mt-6">
                  {app.status === 'pending' || app.status === 'in_review' ? (
                     <div className="flex gap-2">
                        <button 
                          onClick={() => handleAction(app.id, 'shortlisted')}
                          disabled={!!loadingAction}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
                        >
                          Shortlist
                        </button>
                        <button 
                          onClick={() => handleAction(app.id, 'rejected')}
                          disabled={!!loadingAction}
                          className="flex-1 bg-rose-500 hover:bg-rose-600 text-white py-2 rounded-lg text-xs font-bold transition-all shadow-lg shadow-rose-500/20"
                        >
                          Reject
                        </button>
                     </div>
                  ) : (
                    <button 
                      onClick={() => handleAction(app.id, 'pending')}
                      disabled={!!loadingAction}
                      className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg text-xs font-bold transition-all"
                    >
                      Reset Status
                    </button>
                  )}
                  <Link 
                    href={`/recruiter/candidates/${app.candidate.id}`}
                    className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-white transition-colors text-xs font-bold pt-2"
                  >
                    View Full Profile <ExternalLink size={12} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
