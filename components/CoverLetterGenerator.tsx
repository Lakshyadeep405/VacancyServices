"use client";
import { useState } from "react";
import type { ResumeTailoring } from "@/lib/types";

interface CoverLetterGeneratorProps {
  candidateId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  tailoringHints?: string[];
  redFlags?: string[];
}

type Phase = "idle" | "drafting" | "reviewing" | "revising" | "done" | "error";

interface GenerationResult {
  draft_text: string;
  reviewer_feedback: string;
  reviewer_score: number | null;
  revisions: string[];
  final_text: string;
  candidate_name: string;
  job_title: string;
  company: string;
}

const PHASE_LABELS: Record<Phase, string> = {
  idle: "",
  drafting: "✍️ Phase 1 of 3: Drafting cover letter…",
  reviewing: "🔍 Phase 2 of 3: Reviewer critiquing draft…",
  revising: "✨ Phase 3 of 3: Applying feedback & finalizing…",
  done: "✅ Cover letter ready!",
  error: "❌ Generation failed",
};

export default function CoverLetterGenerator({
  candidateId,
  jobId,
  jobTitle,
  company,
  tailoringHints = [],
  redFlags = [],
}: CoverLetterGeneratorProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"final" | "draft" | "review">(
    "final"
  );
  const [copied, setCopied] = useState(false);

  // Tailoring state
  const [tailoring, setTailoring] = useState<ResumeTailoring | null>(null);
  const [loadingTailoring, setLoadingTailoring] = useState(false);

  const handleGenerate = async () => {
    setPhase("drafting");
    setError("");
    setResult(null);

    try {
      // Simulate phase progression for UX
      const phaseTimer1 = setTimeout(() => setPhase("reviewing"), 4000);
      const phaseTimer2 = setTimeout(() => setPhase("revising"), 9000);

      const res = await fetch("/api/generate-cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          jobId,
          tailoringHints,
          redFlags,
        }),
      });

      clearTimeout(phaseTimer1);
      clearTimeout(phaseTimer2);

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      setResult(data.data);
      setPhase("done");
    } catch (err: any) {
      setError(err.message);
      setPhase("error");
    }
  };

  const handleGetTailoring = async () => {
    setLoadingTailoring(true);
    try {
      const res = await fetch("/api/tailor-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, jobId }),
      });
      const data = await res.json();
      if (res.ok) setTailoring(data.tailoring);
    } finally {
      setLoadingTailoring(false);
    }
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-navy to-slate-800 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="text-2xl">✍️</div>
            <div>
              <h3 className="font-bold text-lg">AI Cover Letter Generator</h3>
              <p className="text-xs text-slate-400">
                {jobTitle} · {company}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            3-phase pipeline: Drafter writes → Reviewer critiques → Reviser
            perfects. Tailored specifically to this role.
          </p>
        </div>

        <div className="p-5">
          {/* Generate Button */}
          {phase === "idle" || phase === "error" ? (
            <div className="space-y-3">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                  {error}
                </div>
              )}
              <button
                onClick={handleGenerate}
                className="w-full py-3 bg-[#00E599] hover:bg-[#00d68f] text-slate-900 font-black rounded-xl transition-colors text-sm tracking-wide flex items-center justify-center gap-2"
              >
                ✨ Generate Tailored Cover Letter
              </button>
              <p className="text-center text-xs text-slate-400">
                ~15-25 seconds · 3 AI agents working in sequence
              </p>
            </div>
          ) : phase !== "done" ? (
            /* Loading state */
            <div className="py-8 text-center space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-[#00E599] border-t-transparent rounded-full animate-spin" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {PHASE_LABELS[phase]}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Using Gemini AI · Do not close this tab
                </p>
              </div>
              {/* Phase progress */}
              <div className="flex items-center justify-center gap-2 mt-4">
                {["drafting", "reviewing", "revising"].map((p, i) => (
                  <div key={p} className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full transition-colors ${
                        phase === p
                          ? "bg-[#00E599] animate-pulse"
                          : i <
                            ["drafting", "reviewing", "revising"].indexOf(phase)
                          ? "bg-emerald-300"
                          : "bg-slate-200"
                      }`}
                    />
                    {i < 2 && <div className="w-6 h-px bg-slate-200" />}
                  </div>
                ))}
              </div>
            </div>
          ) : result ? (
            /* Results */
            <div className="space-y-4">
              {/* Tabs */}
              <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
                {[
                  { key: "final", label: "✨ Final" },
                  { key: "draft", label: "📝 Draft" },
                  { key: "review", label: "🔍 Review Notes" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                      activeTab === tab.key
                        ? "bg-white shadow-sm text-slate-900"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 relative">
                <pre className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                  {activeTab === "final"
                    ? result.final_text
                    : activeTab === "draft"
                    ? result.draft_text
                    : `Reviewer Score: ${result.reviewer_score || "N/A"}/10\n\n${result.reviewer_feedback}\n\nSuggested Revisions:\n${result.revisions.map((r, i) => `${i + 1}. ${r}`).join("\n")}`}
                </pre>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() =>
                    handleCopy(
                      activeTab === "final"
                        ? result.final_text
                        : result.draft_text
                    )
                  }
                  className="flex-1 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-bold text-slate-700 transition-colors"
                >
                  {copied ? "✓ Copied!" : "📋 Copy Text"}
                </button>
                <button
                  onClick={handleGenerate}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-bold text-slate-700 transition-colors"
                >
                  🔄 Regenerate
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Resume Tailoring Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              📄 Resume Tailoring Tips
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              AI suggestions to optimize your resume for this role
            </p>
          </div>
          {!tailoring && (
            <button
              onClick={handleGetTailoring}
              disabled={loadingTailoring}
              className="text-xs px-4 py-2 bg-[#00E599] hover:bg-[#00d68f] disabled:bg-slate-100 disabled:text-slate-400 text-slate-900 font-bold rounded-xl transition-colors"
            >
              {loadingTailoring ? "Analyzing…" : "Analyze"}
            </button>
          )}
        </div>

        {tailoring ? (
          <div className="p-5 space-y-4">
            {tailoring.skills_to_emphasize.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-2">
                  ✅ Skills to Emphasize
                </h4>
                <div className="flex flex-wrap gap-2">
                  {tailoring.skills_to_emphasize.map((s, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {tailoring.keywords_to_include.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-blue-700 uppercase tracking-widest mb-2">
                  🔑 ATS Keywords to Add
                </h4>
                <div className="flex flex-wrap gap-2">
                  {tailoring.keywords_to_include.map((s, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {tailoring.bullet_suggestions.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-purple-700 uppercase tracking-widest mb-2">
                  ✏️ Bullet Point Rewrites
                </h4>
                <ul className="space-y-2">
                  {tailoring.bullet_suggestions.map((s, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-600 bg-purple-50 border border-purple-100 rounded-lg px-3 py-2"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : !loadingTailoring ? (
          <div className="px-5 py-4 text-xs text-slate-400 text-center">
            Click "Analyze" to get personalized resume suggestions for this role
          </div>
        ) : (
          <div className="px-5 py-6 text-center">
            <div className="w-6 h-6 border-2 border-[#00E599] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400 mt-2">Analyzing resume…</p>
          </div>
        )}
      </div>
    </div>
  );
}
