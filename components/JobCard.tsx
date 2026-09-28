"use client";
import React, { useState } from "react";
import Link from "next/link";
import ScoreCircle from "./ScoreCircle";
import JobTrustBadge from "./JobTrustBadge";
import { Clock, MapPin, Building, Briefcase, Calendar, Heart, Zap, Sparkles } from "@/components/Icons";
import type { Job, MatchScore } from "@/lib/types";
import { sanitizeApplyUrl } from "@/lib/sanitize";

interface JobCardProps {
  job: Job;
  matchScore?: MatchScore | null;
  showScore?: boolean;
  isInitiallySaved?: boolean;
}

export default function JobCard({ job, matchScore, showScore = true, isInitiallySaved = false }: JobCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [isSaved, setIsSaved] = useState(isInitiallySaved);
  const [saving, setSaving] = useState(false);
  
  const handleApply = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (applied) return;
    
    setApplying(true);
    try {
      const res = await fetch("/api/apply-job", {
        method: "POST",
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to apply");

      setApplied(true);
      const safeUrl = sanitizeApplyUrl(data.apply_url);
      if (safeUrl) {
        window.open(safeUrl, "_blank");
      }
    } catch (e: any) {
      if (e.message.includes("Daily application limit reached")) {
        alert(e.message);
        window.location.href = "/pricing";
      } else {
        alert("Application failed: " + e.message);
      }
    } finally {
      setApplying(false);
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  const timeAgoValue = (job as any).created_at 
    ? new Date((job as any).created_at).toLocaleDateString("en-GB", {
        day: "2-digit", month: "short", year: "numeric"
      })
    : "Recently";

  const companyInitial = (job.company || "J").charAt(0).toUpperCase();

  const isInternship = 
    job.job_type === "internship" || 
    job.employment_type?.toLowerCase().includes("intern") || 
    job.title?.toLowerCase().includes("intern");

  return (
    <div 
      className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_rgba(0,0,0,0.08)] hover:border-slate-300 transition-all duration-300 flex flex-col lg:flex-row overflow-hidden group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* MAIN JOB INFO */}
      <div className="flex-1 min-w-0 p-5 sm:p-6 lg:p-7 flex flex-col justify-between relative">
        <div className="space-y-4">
          
          {/* Top Badge Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-500 font-bold text-[10px] sm:text-[11px] bg-slate-100/90 px-2.5 sm:px-3 py-1 rounded-full flex items-center gap-1.5 border border-slate-200/50">
                <Clock size={12} className="text-slate-400 shrink-0" />
                {timeAgoValue}
              </span>
              {isInternship ? (
                <span className="text-purple-700 font-black text-[10px] sm:text-[11px] bg-purple-50 px-2.5 sm:px-3 py-1 rounded-full flex items-center gap-1 border border-purple-200">
                  🎓 Internship
                </span>
              ) : null}
              <JobTrustBadge job={job} />
            </div>
            
            <div className="flex items-center gap-2">
              {job.category && (
                <span className="text-[11px] sm:text-xs font-bold text-electric bg-blue-50/80 border border-blue-100 px-2.5 sm:px-3 py-1 rounded-full truncate max-w-[140px] sm:max-w-none">
                  {job.category}
                </span>
              )}

              {/* Mobile Score Pill */}
              {showScore && matchScore && typeof matchScore.score === 'number' && (
                <div className="lg:hidden flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 text-white shadow-xs border border-slate-800 shrink-0">
                  <span 
                    className="w-2 h-2 rounded-full shrink-0" 
                    style={{ backgroundColor: matchScore.score >= 80 ? '#14B8A6' : matchScore.score >= 60 ? '#F59E0B' : '#94A3B8' }} 
                  />
                  <span className="text-xs font-black text-[#00E599]">{matchScore.score}%</span>
                  <span className="text-[9px] text-slate-300 font-bold uppercase tracking-wider hidden xs:inline">Match</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Title & Company */}
          <div className="min-w-0 pt-1">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-slate-900 to-navy text-white font-extrabold text-base sm:text-lg flex items-center justify-center shrink-0 shadow-md shadow-slate-900/10 border border-slate-700/50">
                {companyInitial}
              </div>
              
              <div className="min-w-0 flex-1">
                <Link href={`/jobs/${job.id}`} className="block">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-900 group-hover:text-electric transition-colors truncate tracking-tight">
                    {job.title}
                  </h3>
                </Link>
                <div className="text-xs lg:text-sm text-slate-500 font-medium mt-0.5 sm:mt-1 flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-bold text-slate-700 truncate">{job.company}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Details Pill Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 mt-4 text-[11px] sm:text-xs font-bold text-slate-600">
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 border border-slate-100 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl min-w-0">
              <MapPin size={13} className="text-slate-400 shrink-0" />
              <span className="truncate">{job.city || "Remote"}</span>
            </div>
            
            {job.salary_range ? (
              <div className="flex items-center gap-1.5 sm:gap-2 bg-emerald-50/60 text-emerald-800 border border-emerald-100 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl min-w-0">
                <Zap size={13} className="text-emerald-500 shrink-0" />
                <span className="truncate">{job.salary_range}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 border border-slate-100 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl min-w-0">
                <Zap size={13} className="text-slate-400 shrink-0" />
                <span className="truncate">Competitive</span>
              </div>
            )}
            
            <div className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl min-w-0 ${
              isInternship ? "bg-purple-50/70 border border-purple-100 text-purple-800" : "bg-slate-50 border border-slate-100"
            }`}>
              <Briefcase size={13} className={isInternship ? "text-purple-500 shrink-0" : "text-slate-400 shrink-0"} />
              <span className="truncate">{job.employment_type || (isInternship ? "Internship" : "Full-time")}</span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 border border-slate-100 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl min-w-0">
              <Calendar size={13} className="text-slate-400 shrink-0" />
              <span className="truncate">{job.experience_required || (isInternship ? "Fresher / Student" : "Any Experience")}</span>
            </div>
          </div>
        </div>

        {/* Hover / Active Match Reason */}
        {matchScore && matchScore.one_line_reason && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <h4 className="flex items-center gap-1.5 font-extrabold text-[11px] text-slate-900 uppercase tracking-wider mb-1">
              <Sparkles size={13} className="text-[#00E599]" fill="#00E599" />
              Match Insight
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed font-medium line-clamp-2">
              {matchScore.one_line_reason}
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-slate-100 gap-2">
          {/* Quick Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button 
              onClick={handleSave} 
              disabled={saving}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl shrink-0 flex items-center justify-center transition-all ${
                isSaved ? "bg-rose-50 text-rose-500 border border-rose-200" : "bg-slate-100/80 text-slate-400 hover:text-rose-500 hover:bg-rose-50 border border-transparent"
              }`}
              title={isSaved ? "Saved" : "Save Job"}
              aria-label="Save job"
            >
              <Heart size={16} fill={isSaved ? "currentColor" : "none"} />
            </button>
            
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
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
              className="h-9 sm:h-10 px-2.5 sm:px-3 bg-slate-950 hover:bg-slate-900 text-[#00E599] hover:text-white rounded-xl sm:rounded-2xl font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs active:scale-95 border border-slate-800 shrink-0"
              title="Open TruePilot AI Career Copilot for this job"
              aria-label="Ask TruePilot AI Copilot"
            >
              <Sparkles size={14} className="text-[#00E599]" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center gap-2 flex-1 sm:flex-none justify-end min-w-0">
            <Link 
              href={`/jobs/${job.id}`} 
              className="flex-1 sm:flex-none text-center px-3.5 sm:px-5 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm transition-colors tracking-wide truncate"
            >
              Details
            </Link>
            
            <button 
              onClick={handleApply}
              disabled={applying || applied}
              className={`flex-1 sm:flex-none px-4 sm:px-7 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all tracking-wide shadow-sm truncate ${
                applied 
                  ? "bg-slate-100 text-slate-400 cursor-default shadow-none" 
                  : "bg-[#00E599] hover:bg-[#00d68f] text-slate-950 shadow-emerald-500/20 active:scale-95"
              }`}
            >
              {applied ? "APPLIED" : applying ? "APPLYING..." : "APPLY NOW"}
            </button>
          </div>
        </div>
      </div>

      {/* DESKTOP SCORE PANEL (Visible only on ≥ lg) */}
      <div className="hidden lg:flex w-[190px] min-w-[190px] bg-gradient-to-br from-slate-900 to-navy flex-shrink-0 flex-col items-center justify-center border-l border-slate-800 relative overflow-hidden transition-all">
        <div className="absolute top-0 right-0 w-32 h-32 bg-electric/10 rounded-full blur-2xl pointer-events-none" />
        
        {showScore && matchScore && typeof matchScore.score === 'number' ? (
          <div className="relative z-10 flex flex-col items-center">
            <ScoreCircle score={matchScore.score} size="md" />
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-600 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-[#00E599] animate-ping" />
            </div>
            <span className="text-[9px] text-slate-400 tracking-[0.2em] font-extrabold uppercase mt-1">Analyzing</span>
          </div>
        )}
      </div>
    </div>
  );
}
