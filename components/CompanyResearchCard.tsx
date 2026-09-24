"use client";
import { useState, useEffect } from "react";
import type { CompanyResearch } from "@/lib/types";

interface CompanyResearchCardProps {
  companyName: string;
  jobTitle?: string;
  initialResearch?: CompanyResearch | null;
  className?: string;
}

export default function CompanyResearchCard({
  companyName,
  jobTitle = "",
  initialResearch = null,
  className = "",
}: CompanyResearchCardProps) {
  const [research, setResearch] = useState<CompanyResearch | null>(initialResearch);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchResearch = async () => {
    if (!companyName) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/company-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, jobTitle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch company research");
      setResearch(data.research);
    } catch (err: any) {
      setError(err.message || "Could not load company research");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!research && companyName) {
      fetchResearch();
    }
  }, [companyName, jobTitle]);

  if (loading) {
    return (
      <div className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-sm animate-pulse ${className}`}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-slate-200 rounded-xl" />
          <div className="space-y-2 flex-1">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-3 bg-slate-100 rounded w-1/4" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 bg-slate-100 rounded w-full" />
          <div className="h-3 bg-slate-100 rounded w-5/6" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center ${className}`}>
        <p className="text-xs text-slate-500 mb-2">{error}</p>
        <button
          onClick={fetchResearch}
          className="text-xs text-electric font-semibold hover:underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!research) return null;

  return (
    <div className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm ${className}`}>
      {/* Header */}
      <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🏢</span>
            <h3 className="font-bold text-lg">{research.company_name} Briefing</h3>
          </div>
          {research.size_estimate && (
            <p className="text-xs text-slate-400 mt-0.5">
              Size: {research.size_estimate}
            </p>
          )}
        </div>
        {research.glassdoor_rating && (
          <div className="bg-amber-400/20 border border-amber-400/30 px-3 py-1 rounded-full text-amber-300 text-xs font-bold flex items-center gap-1">
            <span>⭐</span> {research.glassdoor_rating.toFixed(1)} / 5
          </div>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Overview */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
            Overview
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed">
            {research.overview}
          </p>
        </div>

        {/* Culture Signals */}
        {research.culture_signals && research.culture_signals.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Culture Signals
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {research.culture_signals.map((signal, i) => (
                <span
                  key={i}
                  className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-medium px-2.5 py-1 rounded-lg"
                >
                  ✨ {signal}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tech Stack */}
        {research.tech_stack && research.tech_stack.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Known Tech Stack
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {research.tech_stack.map((tech, i) => (
                <span
                  key={i}
                  className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-mono px-2 py-0.5 rounded"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Interview Process */}
        {research.interview_process && (
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
              <span>🎯</span> Interview Insights
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {research.interview_process}
            </p>
          </div>
        )}

        {/* Recent News */}
        {research.recent_news && (
          <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            <span className="font-semibold text-slate-700">Recent Update:</span>{" "}
            {typeof research.recent_news === "string"
              ? research.recent_news
              : Array.isArray(research.recent_news)
              ? (research.recent_news as string[]).join(" • ")
              : ""}
          </div>
        )}
      </div>
    </div>
  );
}
