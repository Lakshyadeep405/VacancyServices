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
  initialApplication?: any;
}

export default function JobDetailsClient({
  job,
  candidateId,
  initialScore,
  isInitiallySaved = false,
  initialApplication = null,
}: Props) {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [score, setScore] = useState<MatchScore | null>(initialScore);
  const [scoring, setScoring] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(initialApplication?.status === "applied");
  const [isSaved, setIsSaved] = useState(isInitiallySaved);
  const [saving, setSaving] = useState(false);
  const [tailoringPdf, setTailoringPdf] = useState(false);
  const [autoApplying, setAutoApplying] = useState(false);
  const [tailoredApp, setTailoredApp] = useState<any>(initialApplication);
  const [actionMsg, setActionMsg] = useState<string>("");

  useEffect(() => {
    // In personal mode, score & application state come from local store + on-demand AI evaluation
    if (candidateId === "personal-user") return;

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

  const handleBuildTailoredPdf = async () => {
    setTailoringPdf(true);
    setActionMsg("");
    try {
      const res = await fetch("/api/personal/tailor-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tailoring failed");
      if (data.application) setTailoredApp(data.application);
      if (data.fit) {
        setScore({
          id: `local-${job.id}`,
          candidate_id: "personal-user",
          job_id: job.id,
          score: data.fit.overall_score,
          matched_skills: data.fit.matched_skills || [],
          missing_skills: data.fit.missing_skills || [],
          one_line_reason: data.fit.one_line_summary || "",
          computed_at: new Date().toISOString(),
        });
      }
      setActionMsg("Built JD-tailored Resume PDF & Cover Letter!");
    } catch (e: any) {
      setActionMsg(e.message || "Could not tailor PDF");
    } finally {
      setTailoringPdf(false);
    }
  };

  const handleAutoApplySingle = async () => {
    setAutoApplying(true);
    setActionMsg("");
    try {
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", jobId: job.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to launch auto-applier");
      setActionMsg("Autopilot started for this job! Track progress in /autopilot.");
    } catch (e: any) {
      setActionMsg(e.message || "Launch failed");
    } finally {
      setAutoApplying(false);
    }
  };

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
    <div className="bg-[#F8FAFC] min-h-screen pt-3 sm:pt-4 pb-28 lg:pb-20 px-4 sm:px-6 lg:px-12">
      <Link href="/jobs" className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-500 hover:text-slate-800 mb-4 sm:mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to jobs
      </Link>

      <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8 max-w-7xl mx-auto">
        
        {/* LEFT COLUMN (65%) */}
        <div className="flex-1 w-full space-y-6">
          
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">{job.title}</h1>
              
              {/* Mobile Match Score Pill */}
              {score && typeof score.score === 'number' && (
                <div className="lg:hidden shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 text-white shadow-xs">
                  <span 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: score.score >= 80 ? '#14B8A6' : score.score >= 60 ? '#F59E0B' : '#94A3B8' }} 
                  />
                  <span className="text-sm font-black text-[#00E599]">{score.score}%</span>
                  <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">Match</span>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center shrink-0">
                <Building className="text-slate-400" size={20} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2 flex-wrap">
                  <span className="truncate">{job.company}</span>
                  <JobTrustBadge job={job} />
                </div>
                <div className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">{job.category || "Information Technology"} • Growth Stage</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 py-4 sm:py-6 border-y border-slate-100 text-xs sm:text-sm font-semibold text-slate-700">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin size={16} className="text-slate-400 shrink-0" /> 
                <span className="truncate">{job.city || "Remote"}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Zap size={16} className="text-slate-400 shrink-0" /> 
                <span className="truncate">{job.salary_range || "Competitive"}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase size={16} className="text-slate-400 shrink-0" /> 
                <span className="truncate">Full-time</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Calendar size={16} className="text-slate-400 shrink-0" /> 
                <span className="truncate">{job.experience_required || "Mid Level"}</span>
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
              onClick={handleBuildTailoredPdf}
              disabled={tailoringPdf}
              className="w-full py-3.5 rounded-full font-extrabold text-sm bg-blue-600 text-white hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Sparkles size={16} />
              <span>{tailoringPdf ? "Building Tailored PDF..." : "Build Tailored Resume PDF"}</span>
            </button>

            <button
              onClick={handleAutoApplySingle}
              disabled={autoApplying}
              className="w-full py-3.5 rounded-full font-extrabold text-sm bg-slate-900 text-[#00E599] hover:bg-slate-800 border border-slate-700 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Zap size={16} />
              <span>{autoApplying ? "Starting Autopilot..." : "Auto-Tailor & Apply (Playwright)"}</span>
            </button>

            {actionMsg && (
              <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800">
                {actionMsg}{" "}
                <Link href="/autopilot" className="underline ml-1">Open Autopilot</Link>
              </div>
            )}

            {tailoredApp?.tailored_resume_pdf && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
                <div className="font-extrabold text-emerald-900">Tailored Resume Ready</div>
                {tailoredApp.tailoring_summary?.target_role_angle && (
                  <p className="text-emerald-800">{tailoredApp.tailoring_summary.target_role_angle}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/api/personal/files?path=${encodeURIComponent(tailoredApp.tailored_resume_pdf)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    Open Tailored Resume PDF
                  </a>
                  {tailoredApp.cover_letter_pdf && (
                    <a
                      href={`/api/personal/files?path=${encodeURIComponent(tailoredApp.cover_letter_pdf)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold"
                    >
                      Cover Letter PDF
                    </a>
                  )}
                </div>
              </div>
            )}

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

      {/* ══════ MOBILE STICKY BOTTOM ACTION BAR (screens < lg) ══════ */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] flex items-center gap-2.5 pb-safe">
        <button 
          onClick={handleSave}
          disabled={saving}
          className={`w-11 h-11 rounded-2xl shrink-0 border flex items-center justify-center transition-all ${
            isSaved 
              ? "bg-rose-50 border-rose-200 text-rose-500" 
              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
          }`}
          title={isSaved ? "Saved" : "Save Job"}
          aria-label="Save job"
        >
          <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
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
          className="h-11 px-3.5 rounded-2xl bg-slate-950 text-[#00E599] font-bold text-xs border border-slate-800 flex items-center gap-1.5 shrink-0"
          title="Ask TruePilot AI"
          aria-label="Ask TruePilot AI"
        >
          <Sparkles size={14} className="text-[#00E599]" />
          <span>Ask AI</span>
        </button>

        <button
          onClick={handleApply}
          disabled={applying || applied}
          className={`flex-1 h-11 rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all shadow-sm flex items-center justify-center gap-1.5 ${
            applied 
              ? "bg-slate-100 text-slate-400 cursor-default" 
              : "bg-[#00E599] hover:bg-[#00d68f] text-slate-950 shadow-emerald-500/20 active:scale-98"
          }`}
        >
          {applied && <CheckCircle2 size={16} />}
          <span>{applied ? "APPLIED" : applying ? "APPLYING..." : "APPLY NOW"}</span>
        </button>
      </div>
    </div>
  );
}