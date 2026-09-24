"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import InterviewPrepCard from "@/components/InterviewPrepCard";
import type { InterviewPrep, CompanyResearch, SalaryData } from "@/lib/types";

function InterviewPrepContent() {
  const searchParams = useSearchParams();
  const jobId = searchParams.get("jobId") || "";
  const candidateId = searchParams.get("candidateId") || "";

  const [prep, setPrep] = useState<InterviewPrep | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [company, setCompany] = useState<CompanyResearch | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [loadingCompany, setLoadingCompany] = useState(false);

  const [salary, setSalary] = useState<SalaryData | null>(null);
  const [loadingSalary, setLoadingSalary] = useState(false);

  const [activeTab, setActiveTab] = useState<"behavioral" | "technical">(
    "behavioral"
  );

  const handleGenerate = async () => {
    if (!jobId || !candidateId) {
      setError("Missing jobId or candidateId in URL parameters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, jobId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPrep(data.prep);
      setCompanyName(data.prep?.company_briefing?.split(" ")[0] || "");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyResearch = async () => {
    if (!companyName.trim()) return;
    setLoadingCompany(true);
    try {
      const res = await fetch("/api/company-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName: companyName.trim(), jobTitle }),
      });
      const data = await res.json();
      if (res.ok) setCompany(data.research);
    } finally {
      setLoadingCompany(false);
    }
  };

  const handleSalaryLookup = async () => {
    if (!jobTitle.trim()) return;
    setLoadingSalary(true);
    try {
      const res = await fetch("/api/salary-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: jobTitle,
          location: "India",
          experience_level: "mid",
        }),
      });
      const data = await res.json();
      if (res.ok) setSalary(data.salary);
    } finally {
      setLoadingSalary(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-16">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/tracker"
            className="text-sm text-slate-400 hover:text-slate-600 flex items-center gap-1 mb-3 transition-colors"
          >
            ← Back to Tracker
          </Link>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-2xl">
              🎤
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                Interview Preparation
              </h1>
              <p className="text-slate-500 text-sm">
                AI-tailored questions, company research & salary insights
              </p>
            </div>
          </div>
        </div>

        {/* Job & Company Fields */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Software Engineer"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Zepto, Swiggy, Google"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm"
              />
            </div>
          </div>

          {!prep ? (
            <div className="flex gap-3">
              <button
                onClick={handleGenerate}
                disabled={loading || !jobId || !candidateId}
                className="flex-1 py-3 bg-[#00E599] hover:bg-[#00d68f] disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-black rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                    Generating questions…
                  </>
                ) : (
                  "🎤 Generate Interview Questions"
                )}
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={handleCompanyResearch}
                disabled={loadingCompany || !companyName.trim()}
                className="flex-1 py-2.5 border border-slate-200 hover:border-slate-300 disabled:opacity-50 text-slate-700 font-bold rounded-xl text-xs transition-colors"
              >
                {loadingCompany ? "Researching…" : "🏢 Research Company"}
              </button>
              <button
                onClick={handleSalaryLookup}
                disabled={loadingSalary || !jobTitle.trim()}
                className="flex-1 py-2.5 border border-slate-200 hover:border-slate-300 disabled:opacity-50 text-slate-700 font-bold rounded-xl text-xs transition-colors"
              >
                {loadingSalary ? "Looking up…" : "💰 Salary Range"}
              </button>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
              >
                🔄 Regenerate
              </button>
            </div>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-600 bg-red-50 p-3 rounded-xl">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main — Questions */}
          <div className="lg:col-span-2">
            {prep ? (
              <div className="space-y-5">
                {/* Best Angle */}
                <div className="bg-gradient-to-r from-[#00E599]/10 to-blue-500/10 border border-[#00E599]/30 rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
                    ⭐ Your Best Angle
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {prep.your_best_angle}
                  </p>
                </div>

                {/* Tab Switch */}
                <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm">
                  <button
                    onClick={() => setActiveTab("behavioral")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === "behavioral"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    🎭 Behavioral ({prep.behavioral_questions.length})
                  </button>
                  <button
                    onClick={() => setActiveTab("technical")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === "technical"
                        ? "bg-purple-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    ⚙️ Technical ({prep.technical_questions.length})
                  </button>
                </div>

                {/* Questions */}
                <div className="space-y-3">
                  {(activeTab === "behavioral"
                    ? prep.behavioral_questions
                    : prep.technical_questions
                  ).map((q, i) => (
                    <InterviewPrepCard key={i} question={q} index={i} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-20 text-center">
                <div className="text-5xl mb-4">🎤</div>
                <h3 className="text-lg font-bold text-slate-600 mb-2">
                  No questions generated yet
                </h3>
                <p className="text-sm text-slate-400">
                  Click "Generate Interview Questions" to get started
                </p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Salary Negotiation Tips */}
            {prep?.salary_negotiation_tips && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                  💰 Salary Negotiation
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {prep.salary_negotiation_tips}
                </p>
              </div>
            )}

            {/* Salary Range */}
            {salary && (
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-3">
                  📊 Market Salary Range
                </h3>
                <div className="text-center">
                  <p className="text-xs text-emerald-600 font-medium mb-1">
                    {salary.experience_level} · {salary.location}
                  </p>
                  <div className="flex items-end justify-center gap-1 mt-2">
                    <span className="text-sm text-emerald-600">
                      {salary.currency}{" "}
                      {salary.min_salary.toLocaleString("en-IN")}
                    </span>
                    <span className="text-emerald-400 mx-1">–</span>
                    <span className="text-xl font-black text-emerald-800">
                      {salary.max_salary.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-500 mt-2 leading-tight">
                    {salary.source_note}
                  </p>
                </div>
              </div>
            )}

            {/* Company Research */}
            {company ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    🏢 {company.company_name}
                  </h3>
                </div>
                <div className="p-5 space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {company.overview}
                  </p>

                  {company.culture_signals.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Culture
                      </p>
                      <ul className="space-y-1">
                        {company.culture_signals.map((c, i) => (
                          <li key={i} className="text-xs text-slate-500 flex items-start gap-1.5">
                            <span className="text-[#00E599] mt-0.5">→</span>
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {company.tech_stack.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Tech Stack
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {company.tech_stack.map((t, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded-full"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                      Interview Process
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {company.interview_process}
                    </p>
                  </div>

                  {company.glassdoor_rating && (
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-400 text-sm">★</span>
                      <span className="text-sm font-bold text-slate-700">
                        {company.glassdoor_rating}
                      </span>
                      <span className="text-xs text-slate-400">Glassdoor</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center text-xs text-slate-400">
                Enter a company name and click "Research Company" to see culture
                signals, tech stack, and interview process insights
              </div>
            )}

            {/* Company Briefing from AI */}
            {prep?.company_briefing && !company && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                  📋 Company Briefing
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {prep.company_briefing}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InterviewPrepPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="w-8 h-8 border-4 border-[#00E599] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InterviewPrepContent />
    </Suspense>
  );
}

