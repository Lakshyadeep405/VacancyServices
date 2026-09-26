"use client";

import { useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClientComponentClient } from "@/lib/supabase";
import ScoreCircle from "@/components/ScoreCircle";
import SalaryLookupCard from "@/components/SalaryLookupCard";
import InsiderConnections from "@/components/InsiderConnections";
import JobTrustBadge from "@/components/JobTrustBadge";
import { ArrowLeft, Building, MapPin, Zap, Briefcase, Calendar, CheckCircle2, XCircle, Sparkles, Heart } from "@/components/Icons";
import type { Job, MatchScore } from "@/lib/types";
import { sanitizeApplyUrl } from "@/lib/sanitize";

interface Props {
  job: Job;
  candidateId: string | null;
  initialScore: MatchScore | null;
  isInitiallySaved?: boolean;
}

export default function JobDetailsClient({
  job,
  candidateId,
  initialScore,
  isInitiallySaved = false,
}: Props) {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [score, setScore] = useState<MatchScore | null>(initialScore);
  const [scoring, setScoring] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [isSaved, setIsSaved] = useState(isInitiallySaved);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Basic score fetching as before...
    const runScoring = async () => {
      if (!candidateId || score) return;
      try {
        setScoring(true);
        
        // 1. Ensure skills are extracted (instant if already done)
        await fetch("/api/extract-resume-skills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId }),
        });

        // 2. Compute score instantly
        const res = await fetch("/api/compute-score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId, jobId: job.id }),
        });
        const data = await res.json();
        if (res.ok && data.data) {
          setScore(data.data);
        }
      } catch (err) {
        console.error("Scoring error:", err);
      } finally {
        setScoring(false);
      }
    };

    runScoring();

    if (candidateId) {
      supabase
        .from("job_applications")
        .select("id")
        .eq("candidate_id", candidateId)
        .eq("job_id", job.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setApplied(true);
        });
    }
  }, [candidateId, job.id, score, supabase]);

  const handleApply = async () => {
    if (!candidateId) return alert("Please login to apply.");
    setApplying(true);
    try {
      const res = await fetch("/api/apply-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Apply failed");
      
      setApplied(true);
      // Secure: apply_url returned only after passing quota checks
      const safeUrl = sanitizeApplyUrl(data.apply_url);
      if (safeUrl) {
        window.open(safeUrl, "_blank");
      }
    } catch (e: any) {
      alert(e.message || "Apply failed");
    } finally {
      setApplying(false);
    }
  };

  const handleSave = async () => {
    if (!candidateId) return alert("Please login to save a job.");
    if (saving) return;
    
    setSaving(true);
    const action = isSaved ? "unsave" : "save";
    
    try {
      const res = await fetch("/api/candidate/save-job", {
        method: "POST",
        body: JSON.stringify({ jobId: job.id, action }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      
      setIsSaved(!isSaved);
    } catch (e: any) {
      alert("Save failed: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const matchedSkills = score?.matched_skills || [];
  const missingSkills = score?.missing_skills || [];

  return (
    <div className="bg-[#F8FAFC] min-h-screen pt-4 pb-20 px-6 lg:px-12">
      <Link href="/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800 mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to jobs
      </Link>

      <div className="flex flex-col lg:flex-row items-start gap-8 max-w-7xl mx-auto">
        
        {/* LEFT COLUMN (65%) */}
        <div className="flex-1 w-full space-y-6">
          
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-4">{job.title}</h1>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center">
                <Building className="text-slate-400" size={24} />
              </div>
              <div>
                <div className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <span>{job.company}</span>
                  <JobTrustBadge job={job} />
                </div>
                <div className="text-sm text-slate-500 mt-0.5">{job.category || "Information Technology"} • Growth Stage</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-y border-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <MapPin size={16} className="text-slate-400" /> {job.city || "Remote"}
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Zap size={16} className="text-slate-400" /> {job.salary_range || "Competitive"}
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Briefcase size={16} className="text-slate-400" /> Full-time
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Calendar size={16} className="text-slate-400" /> {job.experience_required || "Mid Level"}
              </div>
            </div>
          </div>

          {/* Job Description */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
            <h2 className="text-xl font-extrabold text-slate-900 mb-6">Job Description</h2>
            <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">
              {job.description && job.description.trim().length > 30 ? (
                <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(
                  job.description
                    .replace(/&lt;/g, "<")
                    .replace(/&gt;/g, ">")
                    .replace(/&amp;/g, "&")
                    .replace(/&quot;/g, '"'),
                  { ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'span', 'div', 'table', 'tr', 'td', 'th', 'thead', 'tbody'], ALLOWED_ATTR: ['href', 'target', 'rel', 'class'] }
                ) }} />
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-slate-700 not-prose">
                  <h3 className="font-bold text-slate-900 text-base mb-2">Role Overview & Requirements</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    <strong>{job.company}</strong> is actively hiring for the position of <strong>{job.title}</strong> based in <strong>{job.city || "India"}</strong>.
                  </p>
                  
                  {job.skills_required && job.skills_required.length > 0 && (
                    <div className="mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">Key Skills Evaluated:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {job.skills_required.map((skill, idx) => (
                          <span key={idx} className="px-2.5 py-1 bg-white border border-slate-200 text-slate-800 rounded-lg text-xs font-semibold">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-slate-500">
                    Use <strong className="text-slate-800">Ask TruePilot</strong> on the right to analyze interview questions or click <strong className="text-slate-800">Apply Now</strong> to view the full employer posting directly on {job.source_type || (job as any).source || "the hiring portal"}.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Salary Benchmark Estimate */}
          <SalaryLookupCard 
            role={job.title} 
            location={job.city || "India"} 
            experienceLevel={job.experience_required || "mid"} 
          />

          {/* Insider Connections & Referral Finder (Jobright feature) */}
          <InsiderConnections 
            company={job.company} 
            role={job.title} 
          />
          
        </div>

        {/* RIGHT COLUMN (35%) Sticky */}
        <div className="w-full lg:w-[380px] flex-shrink-0 sticky top-6 space-y-6">
          
          {/* Match Score Card */}
          <div className="bg-[#222E3A] rounded-3xl p-8 flex flex-col items-center justify-center border border-slate-800">
            {scoring ? (
              <div className="flex flex-col items-center py-6">
                <div className="w-16 h-16 border-4 border-slate-600 border-t-[#00E599] rounded-full animate-spin"></div>
                <p className="text-[#00E599] text-sm font-bold mt-4 animate-pulse uppercase tracking-widest">Analyzing Fit...</p>
              </div>
            ) : score ? (
              <div className="scale-125 mb-4">
                <ScoreCircle score={score.score} size="lg" />
              </div>
            ) : (
              <p className="text-slate-400 font-medium py-8 text-center text-sm">Please Log in to see your AI Match Score.</p>
            )}
          </div>

          {score && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Sparkles size={18} fill="#00E599" className="text-[#00E599]" /> 
                Why This Job Matches You
              </h3>
              <p className="text-sm text-slate-600 font-medium leading-relaxed mb-6">
                {score.one_line_reason || "This role is a strong fit based on your experience and skill sets."}
              </p>

              <div className="space-y-4">
                {matchedSkills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Matched Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {matchedSkills.map((s, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 bg-[#e6ffee] text-[#00a36c] px-2.5 py-1 rounded border border-[#00E599]/30 text-xs font-bold">
                          <CheckCircle2 size={12} fill="currentColor" className="text-white" /> {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {missingSkills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Missing Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {missingSkills.map((s, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-600 px-2.5 py-1 rounded border border-rose-100 text-xs font-bold">
                          <XCircle size={12} fill="currentColor" className="text-white" /> {s}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <p className="text-[11px] font-bold text-slate-500">Add these keywords to your resume to increase your match score:</p>
                      <p className="text-xs font-medium text-slate-700 mt-1">{missingSkills.join(", ")}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={handleApply}
              disabled={applying || applied}
              className={`w-full py-4 rounded-full font-extrabold text-sm transition-all shadow-sm flex items-center justify-center gap-2 ${
                applied 
                  ? "bg-slate-100 text-slate-400 cursor-default" 
                  : "bg-[#00E599] text-slate-900 hover:bg-[#00d68f] hover:shadow-md"
              }`}
            >
              {applied && <CheckCircle2 size={18} />}
              {applied ? "Application Tracked" : applying ? "Applying..." : "APPLY NOW"}
            </button>
            <button 
              onClick={handleSave}
              disabled={saving}
              className={`w-full py-3.5 rounded-full font-bold text-sm border transition-colors flex items-center justify-center gap-2 ${
                isSaved 
                  ? "bg-red-50 border-red-100 text-red-500" 
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Heart size={18} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved Job" : "Save Job"}
            </button>

            <button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("open-truepilot", {
                      detail: {
                        job,
                        action: "evaluate_fit",
                      },
                    })
                  );
                }
              }}
              className="w-full py-3.5 rounded-full font-bold text-sm bg-slate-950 text-white hover:bg-slate-900 border border-slate-800 transition-all flex items-center justify-center gap-2 shadow-sm group active:scale-98"
            >
              <Sparkles size={18} className="text-[#00E599] group-hover:rotate-12 transition-transform" />
              <span>Ask TruePilot AI Copilot</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}