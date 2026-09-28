"use client";
import { useState } from "react";
import Link from "next/link";
import ApplicationCard from "@/components/ApplicationCard";
import type { TrackerApplication, ApplicationStage } from "@/lib/types";

interface TrackerClientProps {
  applications: TrackerApplication[];
  candidateId: string;
}

type KanbanColumn = {
  id: ApplicationStage;
  label: string;
  icon: string;
  color: string;
};

const COLUMNS: KanbanColumn[] = [
  { id: "saved", label: "Saved", icon: "💾", color: "border-slate-300" },
  { id: "evaluating", label: "Evaluating", icon: "🔍", color: "border-blue-300" },
  { id: "cover_letter_ready", label: "CL Ready", icon: "✍️", color: "border-indigo-300" },
  { id: "applied", label: "Applied", icon: "✅", color: "border-emerald-300" },
  { id: "interviewing", label: "Interviewing", icon: "🎤", color: "border-amber-300" },
  { id: "offered", label: "Offered", icon: "🎉", color: "border-yellow-400" },
  { id: "rejected", label: "Rejected", icon: "❌", color: "border-red-300" },
];

const STAGE_ORDER: ApplicationStage[] = [
  "saved", "evaluating", "cover_letter_ready", "applied", "interviewing", "offered", "rejected"
];

export default function TrackerClient({
  applications: initialApplications,
  candidateId,
}: TrackerClientProps) {
  const [applications, setApplications] =
    useState<TrackerApplication[]>(initialApplications);
  const [activeFilter, setActiveFilter] = useState<ApplicationStage | "all">("all");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [sweeping, setSweeping] = useState(false);
  const [sweepMsg, setSweepMsg] = useState("");

  const handleSweepStale = async () => {
    setSweeping(true);
    setSweepMsg("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sweep_stale",
          candidateId,
          daysOld: 60,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sweep failed");

      if (data.swept_count > 0) {
        setApplications((prev) =>
          prev.map((a) =>
            data.applications.some((u: any) => u.id === a.id)
              ? { ...a, stage: "no_response", outcome: "stale_no_response" }
              : a
          )
        );
        setSweepMsg(`Swept ${data.swept_count} stale applications (>60 days).`);
      } else {
        setSweepMsg("No applications older than 60 days found to sweep.");
      }
    } catch (err: any) {
      setSweepMsg(err.message || "Sweep failed");
    } finally {
      setSweeping(false);
      setTimeout(() => setSweepMsg(""), 5000);
    }
  };

  const handleStageChange = (id: string, newStage: ApplicationStage) => {
    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, stage: newStage } : a))
    );
  };

  const byStage = (stage: ApplicationStage) =>
    applications.filter((a) => (a.stage || "saved") === stage);

  const filteredApps =
    activeFilter === "all"
      ? applications
      : applications.filter((a) => (a.stage || "saved") === activeFilter);

  const totalCount = applications.length;
  const appliedCount = applications.filter(
    (a) => a.stage === "applied" || a.stage === "interviewing" || a.stage === "offered"
  ).length;
  const interviewCount = applications.filter((a) => a.stage === "interviewing").length;
  const offeredCount = applications.filter((a) => a.stage === "offered").length;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-screen-2xl mx-auto px-4 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                Application Tracker
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5 sm:mt-1">
                Your end-to-end job search pipeline
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* View Mode Toggle */}
              <div className="flex bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <button
                  onClick={() => setViewMode("kanban")}
                  className={`px-3 sm:px-4 py-2 text-xs font-bold transition-colors ${
                    viewMode === "kanban"
                      ? "bg-navy text-white"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  📋 Kanban
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`px-3 sm:px-4 py-2 text-xs font-bold transition-colors ${
                    viewMode === "list"
                      ? "bg-navy text-white"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  📝 List
                </button>
              </div>

              <button
                onClick={handleSweepStale}
                disabled={sweeping}
                className="px-3 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 disabled:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
                title="Automatically mark applications silent for 60+ days as No Response"
              >
                <span>🧹</span>
                <span>{sweeping ? "Sweeping…" : "Sweep Stale"}</span>
              </button>

              <Link
                href="/jobs"
                className="px-3.5 sm:px-5 py-2 bg-[#00E599] hover:bg-[#00d68f] text-slate-900 font-black text-xs sm:text-sm rounded-xl transition-colors"
              >
                + Add Jobs
              </Link>
            </div>
          </div>

          {sweepMsg && (
            <div className="mt-3 px-4 py-2 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold rounded-xl animate-in fade-in duration-200">
              ℹ️ {sweepMsg}
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 mt-5 sm:mt-6">
            {[
              { label: "Total Tracked", value: totalCount, icon: "📁" },
              { label: "In Pipeline", value: appliedCount, icon: "✅" },
              { label: "Interviewing", value: interviewCount, icon: "🎤" },
              { label: "Offers", value: offeredCount, icon: "🎉" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-xs"
              >
                <p className="text-xl sm:text-2xl font-black text-slate-900">
                  {stat.icon} {stat.value}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5 sm:mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ══ KANBAN VIEW ══════════════════════════════════════════ */}
        {viewMode === "kanban" && (
          <div className="-mx-4 px-4 overflow-x-auto no-scrollbar pb-4">
            <div className="flex gap-4 min-w-max">
              {COLUMNS.map((col) => {
                const colApps = byStage(col.id);
                return (
                  <div
                    key={col.id}
                    className={`w-64 flex-shrink-0 rounded-2xl border-2 ${col.color} bg-white overflow-hidden`}
                  >
                    {/* Column Header */}
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{col.icon}</span>
                        <span className="text-sm font-bold text-slate-700">
                          {col.label}
                        </span>
                      </div>
                      <span className="text-xs font-black text-slate-400 bg-slate-100 rounded-full w-5 h-5 flex items-center justify-center">
                        {colApps.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="p-3 space-y-3 min-h-[200px]">
                      {colApps.length === 0 ? (
                        <div className="text-center py-8 text-xs text-slate-300 font-medium">
                          No applications
                        </div>
                      ) : (
                        colApps.map((app) => (
                          <ApplicationCard
                            key={app.id}
                            application={app}
                            onStageChange={handleStageChange}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══ LIST VIEW ══════════════════════════════════════════ */}
        {viewMode === "list" && (
          <div className="space-y-4">
            {/* Stage Filter */}
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setActiveFilter("all")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  activeFilter === "all"
                    ? "bg-navy text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                All ({totalCount})
              </button>
              {COLUMNS.map((col) => (
                <button
                  key={col.id}
                  onClick={() => setActiveFilter(col.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                    activeFilter === col.id
                      ? "bg-navy text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {col.icon} {col.label} ({byStage(col.id).length})
                </button>
              ))}
            </div>

            {/* List Items */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {filteredApps.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-bold">No applications here yet</p>
                  <Link
                    href="/jobs"
                    className="inline-block mt-4 px-5 py-2 bg-[#00E599] text-slate-900 font-bold rounded-xl text-sm"
                  >
                    Browse & Track Jobs
                  </Link>
                </div>
              ) : (
                filteredApps.map((app, i) => (
                  <div
                    key={app.id}
                    className={`px-5 py-4 flex items-center gap-4 ${
                      i > 0 ? "border-t border-slate-50" : ""
                    } hover:bg-slate-50 transition-colors`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-sm font-black text-slate-600 flex-shrink-0">
                      {(app.job?.company || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 text-sm truncate">
                        {app.job?.title || "Unknown Role"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {app.job?.company}
                        {app.job?.city ? ` · ${app.job.city}` : ""}
                      </p>
                    </div>
                    {app.fit_score != null && (
                      <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded-lg">
                        {app.fit_score}%
                      </span>
                    )}
                    <select
                      value={app.stage || "saved"}
                      onChange={(e) => {
                        const newStage = e.target.value as ApplicationStage;
                        handleStageChange(app.id, newStage);
                        fetch("/api/applications", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            applicationId: app.id,
                            candidateId,
                            stage: newStage,
                          }),
                        });
                      }}
                      className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] bg-white"
                    >
                      {STAGE_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1).replace("_", " ")}
                        </option>
                      ))}
                    </select>
                    {app.job?.id && (
                      <Link
                        href={`/jobs/${app.job.id}/apply`}
                        className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors whitespace-nowrap"
                      >
                        Open →
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Empty state */}
        {applications.length === 0 && (
          <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 py-20 text-center">
            <div className="text-5xl mb-4">🗂️</div>
            <h3 className="text-xl font-bold text-slate-700 mb-2">
              Your tracker is empty
            </h3>
            <p className="text-slate-400 text-sm mb-6">
              Start by browsing jobs and clicking{" "}
              <strong>+ Track</strong> on any listing
            </p>
            <div className="flex gap-3 justify-center">
              <Link
                href="/jobs"
                className="px-6 py-3 bg-[#00E599] hover:bg-[#00d68f] text-slate-900 font-black rounded-xl transition-colors"
              >
                🔍 Browse Jobs
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
