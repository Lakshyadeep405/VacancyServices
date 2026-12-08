"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Zap,
  Play,
  Square,
  Upload,
  FileText,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Settings,
  LogIn,
  RefreshCw,
  Eye,
  Download,
} from "lucide-react";

interface AutopilotData {
  state: {
    running: boolean;
    pid: number | null;
    phase: string;
    started_at: string | null;
    finished_at: string | null;
    current_job: string;
    progress: {
      total_jobs: number;
      jd_fetched: number;
      scored: number;
      qualified: number;
      resumes_built: number;
      applied: number;
      ready_to_submit: number;
      blocked: number;
      failed: number;
    };
    last_error: string;
  };
  logs: string[];
  applications: any[];
  stats: {
    totalJobs: number;
    withJd: number;
    totalTracked: number;
    resumesBuilt: number;
    applied: number;
    readyToSubmit: number;
    needsAction: number;
  };
  settings: {
    target_location: string;
    include_remote: boolean;
    target_roles: string[];
    exclude_bpo_calling_chat: boolean;
    min_match_score: number;
    max_applications_per_run: number;
    auto_submit: boolean;
    headless_browser: boolean;
    crawl_fresh_before_apply: boolean;
    sources: string[];
    generate_cover_letter: boolean;
  };
  profileReady: boolean;
  freellm: {
    ok: boolean;
    url: string;
    modelsCount: number;
    sampleModels: string[];
    error?: string;
  };
}

export default function AutopilotPage() {
  const [data, setData] = useState<AutopilotData | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"console" | "profile" | "settings">("console");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [skillsInput, setSkillsInput] = useState("");
  const [rolesInput, setRolesInput] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [apRes, profRes] = await Promise.all([
        fetch("/api/autopilot", { cache: "no-store" }),
        fetch("/api/personal/profile", { cache: "no-store" }),
      ]);
      const apJson = await apRes.json();
      const profJson = await profRes.json();
      if (apJson?.success) {
        setData(apJson);
        setRolesInput((apJson.settings?.target_roles || []).join(", "));
      }
      if (profJson?.success) {
        setProfile(profJson.profile);
        setSkillsInput((profJson.profile?.skills || []).join(", "));
      }
    } catch (e: any) {
      console.error("Failed to fetch autopilot state:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Poll every 2.5s when autopilot is running
  useEffect(() => {
    if (!data?.state?.running) return;
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/autopilot", { cache: "no-store" });
        const json = await res.json();
        if (json?.success) setData(json);
      } catch {
        // ignore transient poll errors
      }
    }, 2500);
    return () => clearInterval(id);
  }, [data?.state?.running]);

  const handleSaveProfileAndSettings = async (overrideSettings?: any) => {
    setSaving(true);
    setBanner(null);
    try {
      const updatedProfile = profile
        ? {
            ...profile,
            skills: skillsInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          }
        : undefined;

      const updatedSettings = overrideSettings || (data?.settings
        ? {
            ...data.settings,
            target_roles: rolesInput
              .split(",")
              .map((r) => r.trim())
              .filter(Boolean),
          }
        : undefined);

      const res = await fetch("/api/personal/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: updatedProfile,
          settings: updatedSettings,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save");
      setProfile(json.profile);
      setData((prev) => (prev ? { ...prev, settings: json.settings, profileReady: Boolean(json.profile?.name || json.profile?.resume_text) } : prev));
      setBanner({ type: "ok", msg: "Profile & Autopilot settings saved locally." });
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message || "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/personal/profile", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Resume upload failed");
      setProfile(json.profile);
      setSkillsInput((json.profile?.skills || []).join(", "));
      setBanner({ type: "ok", msg: `Parsed base resume "${file.name}" into your Master Profile via FreeLLMAPI.` });
      await fetchAll();
    } catch (err: any) {
      setBanner({ type: "err", msg: err.message || "Upload failed" });
    } finally {
      setUploading(false);
    }
  };

  const handleStartAutopilot = async (dryRun = false) => {
    setStarting(true);
    setBanner(null);
    try {
      await handleSaveProfileAndSettings();
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          dryRun,
          settings: data?.settings
            ? {
                ...data.settings,
                target_roles: rolesInput.split(",").map((r) => r.trim()).filter(Boolean),
              }
            : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to start Autopilot");
      setBanner({ type: "ok", msg: dryRun ? "Autopilot started in Safe Fill & Review mode." : "Autopilot launched! Watch live logs below." });
      setActiveTab("console");
      await fetchAll();
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message || "Could not start Autopilot" });
    } finally {
      setStarting(false);
    }
  };

  const handleStopAutopilot = async () => {
    try {
      await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "stop" }),
      });
      setBanner({ type: "ok", msg: "Stop signal sent." });
      await fetchAll();
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message || "Failed to stop" });
    }
  };

  const handleOpenBrowserLogin = async () => {
    try {
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "open_browser_login" }),
      });
      const json = await res.json();
      setBanner({ type: "ok", msg: json.message || "Browser opened for portal sign-in." });
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message || "Failed to open login browser" });
    }
  };

  const handleMarkApplied = async (id: string) => {
    await fetch("/api/autopilot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_app", id, stage: "applied", status: "applied" }),
    });
    await fetchAll();
  };

  if (loading || !data || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-500">Loading Personal Autopilot...</p>
        </div>
      </div>
    );
  }

  const { state, stats, settings, freellm, applications, logs } = data;
  const isRunning = state.running;

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-6 px-4 sm:px-8 pb-24">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER HERO */}
        <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <span className={`w-2 h-2 rounded-full ${freellm.ok ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                  {freellm.ok ? `FreeLLMAPI Connected (${freellm.modelsCount} models)` : "FreeLLMAPI Offline (Fallback Active)"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-blue-500/20 text-blue-200 border border-blue-400/30">
                  Personal Mode · Zero BPO / Calling / Chat Filter On
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight flex items-center gap-3">
                <Zap className="text-[#00E599]" size={30} />
                Personal AI Job Autopilot
              </h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                Start once: fetches full JDs, scores fit against your Master Profile, builds a custom JD-tailored PDF resume for every role, and auto-fills applications in Playwright.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleOpenBrowserLogin}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/15 transition-all"
                title="Open Chromium once to sign into Internshala / LinkedIn so sessions persist"
              >
                <LogIn size={16} />
                Portal Login (Once)
              </button>

              {isRunning ? (
                <button
                  onClick={handleStopAutopilot}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-black shadow-lg transition-all"
                >
                  <Square size={16} />
                  Stop Autopilot
                </button>
              ) : (
                <button
                  onClick={() => handleStartAutopilot(false)}
                  disabled={starting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#00E599] hover:bg-[#00cf89] text-slate-900 text-sm font-black shadow-lg transition-all disabled:opacity-60"
                >
                  <Play size={16} />
                  {starting ? "Launching..." : settings.auto_submit ? "Start Auto-Apply" : "Start Autopilot"}
                </button>
              )}
            </div>
          </div>

          {/* KPI STRIP */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-white/10">
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Clean Jobs</p>
              <p className="text-2xl font-black text-white mt-0.5">{stats.totalJobs}</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Full JDs</p>
              <p className="text-2xl font-black text-blue-300 mt-0.5">{stats.withJd}</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Tailored PDFs</p>
              <p className="text-2xl font-black text-[#00E599] mt-0.5">{stats.resumesBuilt}</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Ready to Send</p>
              <p className="text-2xl font-black text-indigo-300 mt-0.5">{stats.readyToSubmit}</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Applied</p>
              <p className="text-2xl font-black text-emerald-400 mt-0.5">{stats.applied}</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Needs Action</p>
              <p className="text-2xl font-black text-amber-300 mt-0.5">{stats.needsAction}</p>
            </div>
          </div>
        </div>

        {banner && (
          <div
            className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between ${
              banner.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span>{banner.msg}</span>
            <button onClick={() => setBanner(null)} className="text-xs underline ml-4">
              Dismiss
            </button>
          </div>
        )}

        {!data.profileReady && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-extrabold text-amber-900 text-sm">Step 1 Required: Upload your base PDF resume or fill Master Profile</h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Autopilot uses your Master Profile as strict ground truth so tailored resumes never fabricate experience.
                </p>
              </div>
            </div>
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shrink-0">
              <Upload size={15} />
              {uploading ? "Parsing PDF..." : "Upload Base Resume PDF"}
              <input type="file" accept="application/pdf" className="hidden" onChange={handleResumeUpload} />
            </label>
          </div>
        )}

        {/* TABS */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab("console")}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all ${
              activeTab === "console" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Live Run & Tailored Resumes ({applications.length})
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all ${
              activeTab === "profile" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Master Profile & Answers Bank
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all ${
              activeTab === "settings" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Autopilot Rules & Filters
          </button>
        </div>

        {/* TAB 1: LIVE RUN & TAILORED RESUMES */}
        {activeTab === "console" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Run Status & Terminal Logs */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-black text-slate-900 flex items-center gap-2">
                    <Sparkles size={18} className="text-blue-600" />
                    Run Status: <span className="uppercase text-blue-600">{state.phase}</span>
                  </h2>
                  <button
                    onClick={fetchAll}
                    className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
                    title="Refresh"
                  >
                    <RefreshCw size={16} className={isRunning ? "animate-spin text-blue-600" : ""} />
                  </button>
                </div>

                {state.current_job && (
                  <p className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-2 rounded-xl">
                    Working on: {state.current_job}
                  </p>
                )}

                {state.last_error && (
                  <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                    {state.last_error}
                  </p>
                )}

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <div className="text-lg font-black text-slate-900">{state.progress.scored}</div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Scored</div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <div className="text-lg font-black text-blue-600">{state.progress.qualified}</div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Qualified</div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <div className="text-lg font-black text-indigo-600">{state.progress.resumes_built}</div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">PDFs Built</div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <div className="text-lg font-black text-emerald-600">{state.progress.applied}</div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Applied</div>
                  </div>
                </div>

                <div className="bg-slate-950 text-emerald-300 rounded-2xl p-4 font-mono text-xs h-80 overflow-y-auto space-y-1">
                  {logs.length === 0 ? (
                    <p className="text-slate-500">No autopilot logs yet. Configure your profile and click Start Autopilot.</p>
                  ) : (
                    logs.map((line, idx) => (
                      <div key={idx} className="leading-relaxed break-words">
                        {line}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right: Tailored Resumes & Applications Feed */}
            <div className="lg:col-span-7 space-y-4">
              {applications.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
                  <FileText className="mx-auto text-slate-300" size={40} />
                  <h3 className="font-extrabold text-slate-800">No Tailored Resumes or Applications Yet</h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Upload your base PDF resume, check your target settings (default: Bhopal, non-BPO/calling/chat), and hit Start Autopilot.
                  </p>
                </div>
              ) : (
                applications.map((app) => (
                  <div key={app.id} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                              app.status === "applied"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : app.status === "ready_to_submit"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                : app.status === "blocked"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            {app.status || app.stage}
                            {app.blocked_by ? ` (${app.blocked_by})` : ""}
                          </span>
                          {typeof app.fit_score === "number" && (
                            <span className="text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full">
                              Match {app.fit_score}%
                            </span>
                          )}
                          <span className="text-xs font-semibold text-slate-400">{app.source}</span>
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900 mt-1.5">
                          <Link href={`/jobs/${app.job_id}`} className="hover:text-blue-600 transition-colors">
                            {app.job_title}
                          </Link>
                        </h3>
                        <p className="text-sm font-semibold text-slate-600">
                          {app.company} · {app.city}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {app.tailored_resume_pdf && (
                          <>
                            <button
                              onClick={() => setPreviewUrl(`/api/personal/files?path=${encodeURIComponent(app.tailored_resume_pdf)}`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold border border-blue-200"
                            >
                              <Eye size={14} /> Preview CV
                            </button>
                            <a
                              href={`/api/personal/files?path=${encodeURIComponent(app.tailored_resume_pdf)}&download=1`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold"
                            >
                              <Download size={14} /> PDF
                            </a>
                          </>
                        )}
                        {app.screenshot_path && (
                          <button
                            onClick={() => setPreviewUrl(`/api/personal/files?path=${encodeURIComponent(app.screenshot_path)}`)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold"
                          >
                            Screenshot
                          </button>
                        )}
                      </div>
                    </div>

                    {app.tailoring_summary?.target_role_angle && (
                      <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-xs space-y-1">
                        <p className="font-bold text-slate-800">
                          Resume Adjustment: <span className="font-medium text-slate-600">{app.tailoring_summary.target_role_angle}</span>
                        </p>
                        {Array.isArray(app.tailoring_summary.keywords_integrated) && app.tailoring_summary.keywords_integrated.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {app.tailoring_summary.keywords_integrated.map((kw: string, i: number) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                                + {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {app.form_summary && (
                      <p className="text-xs text-slate-600">{app.form_summary}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {app.apply_url && (
                        <a
                          href={app.apply_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                        >
                          Open Job Posting <ExternalLink size={12} />
                        </a>
                      )}
                      {app.status !== "applied" && (
                        <button
                          onClick={() => handleMarkApplied(app.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                        >
                          <CheckCircle2 size={12} /> Mark Applied
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MASTER PROFILE & ANSWERS BANK */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Master Profile (Strict Ground Truth)</h2>
                  <p className="text-xs text-slate-500">Every tailored PDF resume is built strictly from this data + your base resume.</p>
                </div>
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold">
                  <Upload size={14} />
                  {uploading ? "Parsing PDF..." : "Upload / Replace Base PDF"}
                  <input type="file" accept="application/pdf" className="hidden" onChange={handleResumeUpload} />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                  <input
                    value={profile.name || ""}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                    placeholder="Your Full Name"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
                  <input
                    value={profile.email || ""}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                    placeholder="you@email.com"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Phone</label>
                  <input
                    value={profile.phone || ""}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                    placeholder="+91 ..."
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Location</label>
                  <input
                    value={profile.location || ""}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                    placeholder="Bhopal, Madhya Pradesh, India"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">LinkedIn URL</label>
                  <input
                    value={profile.linkedin_url || ""}
                    onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">GitHub / Portfolio URL</label>
                  <input
                    value={profile.github_url || ""}
                    onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Headline</label>
                <input
                  value={profile.headline || ""}
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                  placeholder="Full Stack Developer / Operations Analyst..."
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Skills (comma-separated)</label>
                <textarea
                  rows={2}
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Base Summary</label>
                <textarea
                  rows={3}
                  value={profile.summary || ""}
                  onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Raw Master Resume Text</label>
                <textarea
                  rows={6}
                  value={profile.resume_text || ""}
                  onChange={(e) => setProfile({ ...profile, resume_text: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                  placeholder="Paste or upload PDF above..."
                />
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 h-fit">
              <h2 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3">Auto-Apply Answers Bank</h2>
              <p className="text-xs text-slate-500">Used by the browser agent when forms ask screening questions.</p>

              {[
                { key: "current_ctc", label: "Current CTC / Salary" },
                { key: "expected_ctc", label: "Expected CTC / Salary" },
                { key: "notice_period", label: "Notice Period / Availability" },
                { key: "willing_to_relocate", label: "Willing to Relocate?" },
                { key: "work_authorization", label: "Work Authorization" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-xs font-bold text-slate-500 uppercase">{field.label}</label>
                  <input
                    value={profile.answers_bank?.[field.key] || ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        answers_bank: { ...profile.answers_bank, [field.key]: e.target.value },
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                  />
                </div>
              ))}

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Years of Experience</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={profile.years_of_experience ?? 0}
                  onChange={(e) => setProfile({ ...profile, years_of_experience: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>

              <button
                onClick={() => handleSaveProfileAndSettings()}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm transition-all"
              >
                {saving ? "Saving..." : "Save Master Profile & Answers"}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS */}
        {activeTab === "settings" && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs max-w-3xl space-y-5">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Settings size={18} className="text-blue-600" />
              Autopilot Targeting & Safety Controls
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Target City</label>
                <input
                  value={settings.target_location}
                  onChange={(e) => setData({ ...data, settings: { ...settings, target_location: e.target.value } })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Target Roles (optional, comma-separated)</label>
                <input
                  value={rolesInput}
                  onChange={(e) => setRolesInput(e.target.value)}
                  placeholder="Leave empty to match all clean roles"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Min Match Score ({settings.min_match_score}%)</label>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  value={settings.min_match_score}
                  onChange={(e) => setData({ ...data, settings: { ...settings, min_match_score: Number(e.target.value) } })}
                  className="w-full mt-3"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Max Applications Per Run</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.max_applications_per_run}
                  onChange={(e) => setData({ ...data, settings: { ...settings, max_applications_per_run: Number(e.target.value) } })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.auto_submit}
                  onChange={(e) => setData({ ...data, settings: { ...settings, auto_submit: e.target.checked } })}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-bold text-slate-800">
                  Auto-Submit Final Form (when OFF, fills form + attaches tailored PDF and pauses for your review)
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!settings.headless_browser}
                  onChange={(e) => setData({ ...data, settings: { ...settings, headless_browser: !e.target.checked } })}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-bold text-slate-800">
                  Show Browser Window Live (watch Playwright fill forms in real time)
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.crawl_fresh_before_apply}
                  onChange={(e) => setData({ ...data, settings: { ...settings, crawl_fresh_before_apply: e.target.checked } })}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-bold text-slate-800">
                  Crawl Fresh Jobs Before Applying (Internshala & LinkedIn for target city)
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.generate_cover_letter}
                  onChange={(e) => setData({ ...data, settings: { ...settings, generate_cover_letter: e.target.checked } })}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-bold text-slate-800">
                  Generate Tailored Cover Letter PDF & Text Alongside Each Resume
                </span>
              </label>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              BPO, telecalling, cold calling, voice process, and chat support jobs are permanently filtered out across all runs.
            </div>

            <button
              onClick={() => handleSaveProfileAndSettings()}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm"
            >
              {saving ? "Saving..." : "Save Autopilot Rules"}
            </button>
          </div>
        )}
      </div>

      {/* PREVIEW MODAL FOR PDF / SCREENSHOT */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="font-extrabold text-sm text-slate-800">Generated Document Preview</span>
              <div className="flex items-center gap-3">
                <a href={`${previewUrl}&download=1`} className="text-xs font-bold text-blue-600 hover:underline">
                  Download
                </a>
                <button onClick={() => setPreviewUrl(null)} className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-bold">
                  Close
                </button>
              </div>
            </div>
            {previewUrl.includes(".png") ? (
              <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center">
                <img src={previewUrl} alt="Form screenshot" className="max-w-full rounded-xl shadow-md" />
              </div>
            ) : (
              <iframe src={previewUrl} className="w-full flex-1 border-0" title="Tailored PDF Preview" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
