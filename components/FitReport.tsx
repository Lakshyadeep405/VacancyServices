"use client";
import { useState } from "react";
import { getRecommendationLabel, getRecommendationColor } from "@/lib/fit-evaluation";
import type { FitReport as FitReportType } from "@/lib/types";

interface FitReportProps {
  report: FitReportType;
  className?: string;
}

const DIMENSION_ICONS: Record<string, string> = {
  "Core Skills Match": "⚙️",
  "Seniority Alignment": "📊",
  "Domain / Industry Relevance": "🎯",
  "Growth Potential": "🚀",
  "Culture & Soft Skills Signal": "🤝",
};

function DimensionBar({ score, max }: { score: number; max: number }) {
  const pct = Math.round((score / max) * 100);
  const color =
    pct >= 75
      ? "bg-emerald-400"
      : pct >= 50
      ? "bg-blue-400"
      : pct >= 30
      ? "bg-amber-400"
      : "bg-red-400";
  return (
    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function FitReport({ report, className = "" }: FitReportProps) {
  const [expanded, setExpanded] = useState(false);

  const dimensions = report.dimensions
    ? Object.values(report.dimensions)
    : [];

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm ${className}`}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-navy to-slate-800 p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">
              AI Fit Analysis
            </p>
            <div className="flex items-center gap-3">
              <span className="text-5xl font-black">{report.overall_score}</span>
              <div>
                <div className="text-sm font-medium text-slate-300">/100</div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border mt-0.5 ${getRecommendationColor(
                    report.recommendation
                  )}`}
                >
                  {getRecommendationLabel(report.recommendation)}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1 border border-slate-600 px-3 py-1.5 rounded-full"
          >
            {expanded ? "▲ Collapse" : "▼ Full Report"}
          </button>
        </div>

        {report.one_line_summary && (
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            {report.one_line_summary}
          </p>
        )}
      </div>

      {/* Dimension Score Bars (always visible) */}
      <div className="p-5 space-y-3">
        {dimensions.map((dim) => (
          <div key={dim.name}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-slate-600 font-medium flex items-center gap-1.5">
                <span>{DIMENSION_ICONS[dim.name] || "📌"}</span>
                {dim.name}
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {dim.score}
                <span className="text-slate-400 font-normal">
                  /{dim.max_score}
                </span>
              </span>
            </div>
            <DimensionBar score={dim.score} max={dim.max_score} />
          </div>
        ))}
      </div>

      {/* Expandable Details */}
      {expanded && (
        <div className="border-t border-slate-100 p-5 space-y-5 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Dimension Explanations */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Breakdown
            </h4>
            {dimensions.map((dim) => (
              <div
                key={dim.name}
                className="bg-slate-50 rounded-xl p-3 border border-slate-100"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span>{DIMENSION_ICONS[dim.name] || "📌"}</span>
                  <span className="text-sm font-semibold text-slate-800">
                    {dim.name}
                  </span>
                  <span className="ml-auto text-xs font-bold text-slate-600">
                    {dim.score}/{dim.max_score}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {dim.explanation}
                </p>
              </div>
            ))}
          </div>

          {/* Red Flags */}
          {report.red_flags && report.red_flags.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-red-400 mb-2">
                ⚠️ Red Flags
              </h4>
              <ul className="space-y-1">
                {report.red_flags.map((flag, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg border border-red-100"
                  >
                    <span className="mt-0.5 text-red-400">•</span>
                    {flag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tailoring Hints */}
          {report.tailoring_hints && report.tailoring_hints.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">
                💡 Tailoring Hints
              </h4>
              <ul className="space-y-1">
                {report.tailoring_hints.map((hint, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-emerald-800 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-100"
                  >
                    <span className="mt-0.5 text-emerald-500">→</span>
                    {hint}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
