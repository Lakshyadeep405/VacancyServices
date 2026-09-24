"use client";
import { useState } from "react";
import Link from "next/link";
import FitReport from "@/components/FitReport";
import CoverLetterGenerator from "@/components/CoverLetterGenerator";
import CompanyResearchCard from "@/components/CompanyResearchCard";
import SalaryLookupCard from "@/components/SalaryLookupCard";
import type { FitReport as FitReportType } from "@/lib/types";

interface ApplyClientProps {
  job: {
    id: string;
    title: string;
    company: string;
    city: string | null;
    description: string | null;
    skills_required: string[] | null;
    experience_required: string | null;
    salary_range: string | null;
    apply_url: string | null;
  };
  candidate: {
    id: string;
    resume_text: string | null;
  };
  existingScore: {
    score: number;
    one_line_reason: string | null;
    matched_skills: string[] | null;
    missing_skills: string[] | null;
  } | null;
}

type Step = "overview" | "evaluate" | "cover_letter" | "done";

const STEPS: { id: Step; label: string; icon: string }[] = [
  { id: "overview", label: "Job Overview", icon: "📋" },
  { id: "evaluate", label: "Fit Analysis", icon: "🎯" },
  { id: "cover_letter", label: "Cover Letter", icon: "✍️" },
  { id: "done", label: "Apply", icon: "🚀" },
];

export default function ApplyClient({
  job,
  candidate,
  existingScore,
}: ApplyClientProps) {
  const [activeStep, setActiveStep] = useState<Step>("overview");
  const [fitReport, setFitReport] = useState<FitReportType | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState("");
  const [tracked, setTracked] = useState(false);
  const [tracking, setTracking] = useState(false);

  const handleEvaluate = async () => {
    if (!candidate.resume_text) {
      setEvalError("Please upload your resume first from your Profile page.");
      return;
    }
    setEvaluating(true);
    setEvalError("");
    try {
      const res = await fetch("/api/evaluate-fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidate.id, jobId: job.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFitReport(data.report);
      setActiveStep("cover_letter");
    } catch (err: any) {
      setEvalError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  const handleTrack = async () => {
    setTracking(true);
    try {
      await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          jobId: job.id,
          stage: "applied",
        }),
      });
      setTracked(true);
      setActiveStep("done");
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-16">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            href={`/jobs/${job.id}`}
            className="text-sm text-slate-400 hover:text-slate-600 flex items-center gap-1 mb-3 transition-colors"
          >
            ← Back to job
          </Link>
          <h1 className="text-2xl font-black text-slate-900">{job.title}</h1>
          <p className="text-slate-500 text-sm">
            {job.company}
            {job.city ? ` · ${job.city}` : ""}
            {job.salary_range ? ` · ${job.salary_range}` : ""}
          </p>
        </div>

        {/* Step Progress */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {STEPS.map((step, i) => {
            const isActive = step.id === activeStep;
            const isDone =
              STEPS.findIndex((s) => s.id === activeStep) > i;
            return (
              <div key={step.id} className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => setActiveStep(step.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                    isActive
                      ? "bg-navy text-white border-navy"
                      : isDone
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-white text-slate-400 border-slate-200"
                  }`}
                >
                  <span>{isDone ? "✓" : step.icon}</span>
                  {step.label}
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`w-6 h-px ${isDone ? "bg-emerald-300" : "bg-slate-200"}`} />
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* STEP: Overview */}
            {activeStep === "overview" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-900">
                    📋 Job Overview
                  </h2>
                </div>
                <div className="p-6 space-y-5">
                  {/* Skills Required */}
                  {(job.skills_required || []).length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                        Required Skills
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {(job.skills_required || []).map((s, i) => (
                          <span
                            key={i}
                            className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  {job.description && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                        Job Description
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {job.description.substring(0, 1200)}
                        {job.description.length > 1200 ? "…" : ""}
                      </p>
                    </div>
                  )}

                  {/* Salary Benchmark */}
                  {job.title && (job.city || "Remote") && (
                    <SalaryLookupCard role={job.title} location={job.city || "Remote"} />
                  )}

                  {/* Company Research */}
                  {job.company && (
                    <CompanyResearchCard companyName={job.company} jobTitle={job.title} />
                  )}

                  <button
                    onClick={() => setActiveStep("evaluate")}
                    className="w-full py-3 bg-navy hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors"
                  >
                    🎯 Next: Analyze My Fit →
                  </button>
                </div>
              </div>
            )}

            {/* STEP: Fit Evaluation */}
            {activeStep === "evaluate" && (
              <div className="space-y-4">
                {fitReport ? (
                  <FitReport report={fitReport} />
                ) : existingScore ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-sm text-slate-500 mb-3">
                      Previous score:{" "}
                      <strong className="text-slate-900">
                        {existingScore.score}/100
                      </strong>{" "}
                      — {existingScore.one_line_reason}
                    </p>
                    <p className="text-xs text-slate-400">
                      Run a fresh 5-dimension analysis for detailed insights.
                    </p>
                  </div>
                ) : null}

                {!fitReport && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    {!candidate.resume_text ? (
                      <div className="text-center py-4">
                        <p className="text-sm text-amber-600 font-medium mb-3">
                          ⚠️ No resume found. Please upload your resume first.
                        </p>
                        <Link
                          href="/profile"
                          className="px-5 py-2 bg-amber-100 text-amber-700 font-bold rounded-xl text-sm"
                        >
                          Upload Resume →
                        </Link>
                      </div>
                    ) : (
                      <>
                        {evalError && (
                          <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl mb-4">
                            {evalError}
                          </p>
                        )}
                        <button
                          onClick={handleEvaluate}
                          disabled={evaluating}
                          className="w-full py-3 bg-[#00E599] hover:bg-[#00d68f] disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-black rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                        >
                          {evaluating ? (
                            <>
                              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                              Analyzing all 5 dimensions…
                            </>
                          ) : (
                            "🎯 Run Full Fit Analysis"
                          )}
                        </button>
                        <p className="text-center text-xs text-slate-400 mt-2">
                          Core Skills · Seniority · Domain · Growth · Culture
                        </p>
                      </>
                    )}
                  </div>
                )}

                {fitReport && (
                  <button
                    onClick={() => setActiveStep("cover_letter")}
                    className="w-full py-3 bg-navy hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors"
                  >
                    ✍️ Next: Generate Cover Letter →
                  </button>
                )}
              </div>
            )}

            {/* STEP: Cover Letter */}
            {activeStep === "cover_letter" && (
              <CoverLetterGenerator
                candidateId={candidate.id}
                jobId={job.id}
                jobTitle={job.title}
                company={job.company}
                tailoringHints={fitReport?.tailoring_hints || []}
                redFlags={fitReport?.red_flags || []}
              />
            )}

            {/* STEP: Done */}
            {activeStep === "done" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-center py-16">
                <div className="text-5xl mb-4">🚀</div>
                <h2 className="text-2xl font-black text-slate-900 mb-2">
                  Ready to Apply!
                </h2>
                <p className="text-slate-500 text-sm mb-6 max-w-sm mx-auto">
                  Your fit analysis and cover letter are ready. Apply directly or
                  track this application in your pipeline.
                </p>
                <div className="flex gap-3 justify-center">
                  {job.apply_url && (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3 bg-[#00E599] hover:bg-[#00d68f] text-slate-900 font-black rounded-xl text-sm transition-colors"
                    >
                      Apply Now ↗
                    </a>
                  )}
                  <button
                    onClick={handleTrack}
                    disabled={tracked || tracking}
                    className="px-6 py-3 bg-navy hover:bg-slate-800 disabled:bg-slate-200 text-white font-bold rounded-xl text-sm transition-colors"
                  >
                    {tracked ? "✓ Tracked!" : tracking ? "Saving…" : "+ Add to Tracker"}
                  </button>
                  <Link
                    href="/tracker"
                    className="px-6 py-3 border border-slate-200 hover:border-slate-300 text-slate-700 font-bold rounded-xl text-sm transition-colors"
                  >
                    View Tracker
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Quick Info */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                Quick Info
              </h3>
              <div className="space-y-2">
                {job.experience_required && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-400">📅</span>
                    <span className="text-slate-600">{job.experience_required}</span>
                  </div>
                )}
                {job.salary_range && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-400">💰</span>
                    <span className="text-slate-600">{job.salary_range}</span>
                  </div>
                )}
                {job.city && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-400">📍</span>
                    <span className="text-slate-600">{job.city}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Steps Navigator */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                Application Steps
              </h3>
              <div className="space-y-2">
                {STEPS.map((step) => (
                  <button
                    key={step.id}
                    onClick={() => setActiveStep(step.id)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                      activeStep === step.id
                        ? "bg-navy text-white font-bold"
                        : "hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <span>{step.icon}</span>
                    {step.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interview Prep Link */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
              <h3 className="font-bold text-amber-900 text-sm mb-1">
                🎤 Interview Prep
              </h3>
              <p className="text-xs text-amber-700 mb-3">
                Generate tailored behavioral + technical questions for this role
              </p>
              <Link
                href={`/interview/new?jobId=${job.id}&candidateId=${candidate.id}`}
                className="block text-center py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs rounded-xl transition-colors"
              >
                Prepare for Interview →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
