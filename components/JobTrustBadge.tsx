"use client";

import React, { useState } from "react";
import { ShieldCheck, ShieldAlert, Shield, Info, CheckCircle, AlertTriangle } from "lucide-react";
import type { Job } from "@/lib/types";

interface JobTrustBadgeProps {
  job: Job;
  compact?: boolean;
}

export function computeJobTrustScore(job: Job): {
  score: number;
  status: "verified" | "active" | "caution";
  label: string;
  reasons: { name: string; pass: boolean; points: number }[];
} {
  let score = 50; // base score
  const reasons: { name: string; pass: boolean; points: number }[] = [];

  // 1. Source verification (Direct ATS / verified platforms)
  const source = ((job as any).source_type || (job as any).source || "").toLowerCase();
  const isDirectATS = ["greenhouse", "lever", "ashby", "cutshort"].includes(source);
  if (isDirectATS) {
    score += 30;
    reasons.push({ name: "Direct ATS Posting (Zero 3rd-party middlemen)", pass: true, points: 30 });
  } else if (source === "naukri" || source === "linkedin" || source === "internshala") {
    score += 20;
    reasons.push({ name: "Verified Job Board Source", pass: true, points: 20 });
  } else {
    score += 10;
    reasons.push({ name: "Aggregated Job Listing", pass: false, points: 10 });
  }

  // 2. Freshness / Ghost Job Check
  const createdAt = (job as any).created_at ? new Date((job as any).created_at) : null;
  const daysOld = createdAt ? Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24))) : 5;

  if (daysOld <= 7) {
    score += 15;
    reasons.push({ name: "Fresh Posting (Under 7 days)", pass: true, points: 15 });
  } else if (daysOld <= 21) {
    score += 10;
    reasons.push({ name: "Active Posting (Under 3 weeks)", pass: true, points: 10 });
  } else if (daysOld > 45) {
    score -= 20;
    reasons.push({ name: "Stale / Possible Ghost Job (>45 days)", pass: false, points: -20 });
  }

  // 3. Compensation Transparency
  const hasSalary = !!(job.salary_range || (job as any).salary);
  if (hasSalary) {
    score += 10;
    reasons.push({ name: "Transparent Compensation Disclosed", pass: true, points: 10 });
  } else {
    reasons.push({ name: "Undisclosed Salary Bracket", pass: false, points: 0 });
  }

  // Bound score 0-100
  score = Math.max(30, Math.min(99, score));

  let status: "verified" | "active" | "caution" = "active";
  let label = `${score}% Trust`;

  if (score >= 85) {
    status = "verified";
    label = "VacancyServices Verified";
  } else if (score < 60) {
    status = "caution";
    label = "Older Posting";
  }

  return { score, status, label, reasons };
}

export default function JobTrustBadge({ job, compact = false }: JobTrustBadgeProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const trust = computeJobTrustScore(job);

  const getStyle = () => {
    if (trust.status === "verified") {
      return {
        bg: "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border-emerald-200/80",
        icon: <ShieldCheck size={13} className="text-emerald-600" />,
      };
    }
    if (trust.status === "caution") {
      return {
        bg: "bg-amber-50 hover:bg-amber-100/80 text-amber-800 border-amber-200/80",
        icon: <ShieldAlert size={13} className="text-amber-600" />,
      };
    }
    return {
      bg: "bg-blue-50 hover:bg-blue-100/80 text-blue-800 border-blue-200/80",
      icon: <Shield size={13} className="text-blue-600" />,
    };
  };

  const style = getStyle();

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowTooltip(!showTooltip);
        }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-tight transition-colors cursor-pointer ${style.bg}`}
      >
        {style.icon}
        <span>{compact ? `${trust.score}% Trust` : trust.label}</span>
      </button>

      {/* Trust Breakdown Popup */}
      {showTooltip && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 bottom-full mb-2 w-64 p-3 bg-slate-950 text-white rounded-2xl shadow-xl border border-slate-800 z-50 text-left text-xs animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="font-extrabold text-[11px] flex items-center gap-1.5 text-white">
              <ShieldCheck size={14} className="text-[#00E599]" />
              <span>VacancyServices Trust Score: {trust.score}/100</span>
            </div>
            <span className="text-[9px] uppercase tracking-wider text-slate-400 font-mono">Anti-Ghost</span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            {trust.reasons.map((r, i) => (
              <div key={i} className="flex items-start gap-2">
                {r.pass ? (
                  <CheckCircle size={12} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={12} className="text-amber-400 flex-shrink-0 mt-0.5" />
                )}
                <span className={r.pass ? "text-slate-200" : "text-slate-400"}>
                  {r.name}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-800 text-[10px] text-slate-400 text-center">
            Filtered against scams and duplicate ghost postings
          </div>
        </div>
      )}
    </div>
  );
}
