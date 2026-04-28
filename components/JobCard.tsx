"use client";
import React, { useState } from "react";
import Link from "next/link";
import { createClientComponentClient } from "@/lib/supabase";
import ScoreCircle from "./ScoreCircle";
import { Clock, MapPin, Building, Briefcase, Calendar, Heart, Zap, Sparkles } from "@/components/Icons";
import type { Job, MatchScore } from "@/lib/types";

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
  const supabase = createClientComponentClient();
  
  const handleApply = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (applied) return;
    
    setApplying(true);
    try {
      // First check daily limit, if it passes, this route handles the DB insert
      const res = await fetch("/api/apply-job", {
        method: "POST",
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to apply");

      setApplied(true);
      // The secure apply_url is returned only after passing the quota checks
      if (data.apply_url) window.open(data.apply_url, "_blank");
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

  return (
    <div 
      className="bg-white rounded-3xl border border-slate-200 overflow-hidden transition-all hover:shadow-xl hover:border-slate-300 flex flex-col lg:flex-row"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* LEFT SIDE: Main Info */}
      <div className="flex-1 min-w-0 p-5 lg:p-6 flex flex-col justify-between relative">
        <div className="space-y-4">
          <div className="flex items-center justify-between lg:justify-start gap-3">
            <span className="text-slate-500 font-medium text-[10px] lg:text-xs bg-slate-100/80 px-2 py-0.5 rounded flex items-center gap-1">
              <Clock size={12} />
              {timeAgoValue}
            </span>
          </div>
          
          {/* Title & Company */}
          <div className="min-w-0">
            <div className="flex items-start gap-3 lg:gap-4 min-w-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-50 border border-slate-100 rounded-xl flex-shrink-0 mt-1 flex items-center justify-center">
                <Building className="text-slate-300" size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/jobs/${job.id}`} className="block group">
                  <h3 className="text-xl lg:text-2xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors truncate">
                    {job.title}
                  </h3>
                </Link>
                <div className="text-xs lg:text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-slate-700 truncate max-w-[150px]">{job.company}</span>
                  {job.category && (
                    <>
                      <span>/</span>
                      <span className="truncate">{job.category}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-y-3 mt-4 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-slate-400" />
              <span className="truncate">{job.city || "Remote"}</span>
            </div>
            {job.salary_range && (
              <div className="flex items-center gap-2">
                <Zap size={16} className="text-slate-400" />
                <span className="truncate">{job.salary_range}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Briefcase size={16} className="text-slate-400" />
              <span>Full-time</span>
            </div>
            {job.experience_required && (
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-slate-400" />
                <span className="truncate">{job.experience_required}</span>
              </div>
            )}
          </div>
        </div>

        {/* Hover Expanded State */}
        {isHovered && matchScore && (
          <div className="mt-6 pt-5 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
            <h4 className="flex items-center gap-2 font-bold text-slate-900 mb-2">
              <Sparkles size={16} className="text-[#00E599]" fill="#00E599" />
              Why This Job Is A Match
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              {matchScore.one_line_reason || "Based on your background and domain expertise, this role aligns well with your trajectory."}
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between mt-6 pt-4 border-t border-slate-50 gap-4">
          <div className="flex-1"></div>
          
          <div className="flex items-center justify-center lg:justify-end gap-3 w-full sm:w-auto">
            <button 
              onClick={handleSave} 
              disabled={saving}
              className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center transition-colors ${
                isSaved ? "bg-red-50 text-red-500" : "bg-slate-100 text-slate-400 hover:text-red-500 hover:bg-slate-200"
              }`}
            >
              <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
            </button>
            <Link href={`/jobs/${job.id}`} className="flex-1 sm:flex-none text-center px-4 lg:px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-full font-bold text-xs lg:text-sm transition-colors tracking-wide">
              Details
            </Link>
            <button 
              onClick={handleApply}
              disabled={applying || applied}
              className={`flex-1 sm:flex-none px-6 lg:px-8 py-2.5 rounded-full font-black text-xs lg:text-sm transition-colors tracking-wide shadow-md ${
                applied 
                  ? "bg-slate-100 text-slate-400 cursor-default" 
                  : "bg-[#00E599] hover:bg-[#00d68f] text-slate-900"
              }`}
            >
              {applied ? "APPLIED" : applying ? "APPLY..." : "APPLY NOW"}
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Score Panel */}
      <div className="w-full lg:w-[180px] lg:min-w-[180px] bg-[#222E3A] order-first lg:order-last flex-shrink-0 flex items-center justify-center py-6 lg:py-0 border-b lg:border-b-0 lg:border-l border-slate-800 relative z-10 transition-all">
        {showScore && matchScore && typeof matchScore.score === 'number' ? (
          <ScoreCircle score={matchScore.score} size="md" />
        ) : (
          <div className="flex flex-col items-center gap-2 lg:gap-3 px-4 text-center">
            <div className="w-12 h-12 lg:w-16 lg:h-16 rounded-full border-2 border-dashed border-slate-600 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-[#00E599] animate-ping"></div>
            </div>
            <span className="text-[8px] lg:text-[10px] text-slate-400 tracking-[0.2em] font-bold uppercase">Analyzing</span>
          </div>
        )}
      </div>
    </div>
  );
}
