"use client";
import { useState } from "react";
import Link from "next/link";
import type { TrackerApplication, ApplicationStage } from "@/lib/types";

interface ApplicationCardProps {
  application: TrackerApplication;
  onStageChange?: (id: string, newStage: ApplicationStage) => void;
}

const STAGE_COLORS: Record<ApplicationStage, string> = {
  saved: "bg-slate-100 text-slate-600",
  evaluating: "bg-blue-100 text-blue-700",
  cover_letter_ready: "bg-indigo-100 text-indigo-700",
  applied: "bg-emerald-100 text-emerald-700",
  interviewing: "bg-amber-100 text-amber-800",
  offered: "bg-yellow-100 text-yellow-800",
  rejected: "bg-red-100 text-red-700",
  no_response: "bg-slate-100 text-slate-500",
};

const STAGE_LABELS: Record<ApplicationStage, string> = {
  saved: "💾 Saved",
  evaluating: "🔍 Evaluating",
  cover_letter_ready: "✍️ CL Ready",
  applied: "✅ Applied",
  interviewing: "🎤 Interviewing",
  offered: "🎉 Offered",
  rejected: "❌ Rejected",
  no_response: "🔇 No Response",
};

export default function ApplicationCard({
  application,
  onStageChange,
}: ApplicationCardProps) {
  const [updating, setUpdating] = useState(false);
  const job = application.job;

  const daysSince = application.applied_at
    ? Math.floor(
        (Date.now() - new Date(application.applied_at).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  const handleStageChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStage = e.target.value as ApplicationStage;
    setUpdating(true);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: application.id,
          candidateId: application.candidate_id,
          stage: newStage,
        }),
      });
      if (res.ok) {
        onStageChange?.(application.id, newStage);
      }
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
      {/* Top bar — stage color */}
      <div
        className={`h-1 rounded-t-2xl ${
          application.stage === "offered"
            ? "bg-gradient-to-r from-yellow-400 to-amber-300"
            : application.stage === "interviewing"
            ? "bg-gradient-to-r from-amber-400 to-orange-300"
            : application.stage === "applied"
            ? "bg-gradient-to-r from-emerald-400 to-teal-300"
            : application.stage === "rejected"
            ? "bg-red-300"
            : "bg-slate-200"
        }`}
      />

      <div className="p-4">
        {/* Company initial + info */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-sm font-black text-slate-600 flex-shrink-0">
            {(job?.company || "?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-slate-900 text-sm truncate">
              {job?.title || "Unknown Role"}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {job?.company || "Unknown Company"}
              {job?.city ? ` · ${job.city}` : ""}
            </p>
          </div>
        </div>

        {/* Fit score */}
        {application.fit_score != null && (
          <div className="mt-3 flex items-center gap-2">
            <div
              className={`text-xs font-bold px-2 py-1 rounded-lg ${
                application.fit_score >= 75
                  ? "bg-emerald-50 text-emerald-700"
                  : application.fit_score >= 50
                  ? "bg-blue-50 text-blue-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {application.fit_score}% match
            </div>
            {daysSince !== null && (
              <span className="text-xs text-slate-400">
                {daysSince === 0 ? "Today" : `${daysSince}d ago`}
              </span>
            )}
          </div>
        )}

        {/* Stage selector */}
        <div className="mt-3">
          <select
            value={application.stage}
            onChange={handleStageChange}
            disabled={updating}
            className={`w-full text-xs font-bold px-2 py-1.5 rounded-lg border-0 outline-none cursor-pointer transition-all ${
              STAGE_COLORS[application.stage]
            } ${updating ? "opacity-60" : ""}`}
          >
            {(Object.keys(STAGE_LABELS) as ApplicationStage[]).map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="mt-3 pt-3 border-t border-slate-50 flex flex-wrap gap-2">
          {job?.id && (
            <Link
              href={`/jobs/${job.id}`}
              className="flex-1 text-center text-xs py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors"
            >
              View Job
            </Link>
          )}
          {(application as any).tailored_resume_pdf && (
            <a
              href={`/api/personal/files?path=${encodeURIComponent((application as any).tailored_resume_pdf)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center text-xs py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition-colors"
            >
              Tailored PDF
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
