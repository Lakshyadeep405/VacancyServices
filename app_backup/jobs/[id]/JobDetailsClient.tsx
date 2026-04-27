"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import ScoreCircle from "@/components/ScoreCircle";
import type { Job, MatchScore } from "@/lib/types";

interface Props {
  job: Job;
  candidateId: string | null;
  initialScore: MatchScore | null;
}

export default function JobDetailsClient({
  job,
  candidateId,
  initialScore,
}: Props) {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [score, setScore] = useState<MatchScore | null>(initialScore);
  const [scoring, setScoring] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  // Copilot State
  const [copilotText, setCopilotText] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [activeCopilotType, setActiveCopilotType] =
    useState<"cover_letter" | "analysis" | null>(null);

  // =========================
  // 🚀 AUTO SCORING FIXED
  // =========================
  useEffect(() => {
    const runScoring = async () => {
      if (!candidateId) return;

      try {
        setScoring(true);

        // 🔍 Check existing score
        const { data: existing } = await supabase
          .from("match_scores")
          .select("*")
          .eq("candidate_id", candidateId)
          .eq("job_id", job.id)
          .maybeSingle();

        if (existing) {
          setScore(existing);
          setScoring(false);
          return;
        }

        console.log("🚀 Triggering scoring API...");

        const res = await fetch("/api/score-job", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            candidateId,
            jobId: job.id,
          }),
        });

        const data = await res.json();

        if (res.ok && data.data) {
          console.log("✅ Score received:", data.data);
          setScore(data.data);
        } else {
          console.error("❌ Score API failed:", data);
        }
      } catch (err) {
        console.error("❌ Scoring error:", err);
      } finally {
        setScoring(false);
      }
    };

    runScoring();

    // =========================
    // ✅ CHECK APPLICATION STATUS
    // =========================
    if (candidateId) {
      supabase
        .from("applications")
        .select("id")
        .eq("candidate_id", candidateId)
        .eq("job_id", job.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setApplied(true);
        });
    }
  }, [candidateId, job.id]);

  // =========================
  // APPLY FUNCTION
  // =========================
  const handleApply = async () => {
    if (!candidateId) {
      alert("Please login to apply.");
      return;
    }

    setApplying(true);

    try {
      const { error } = await supabase.from("applications").insert({
        candidate_id: candidateId,
        job_id: job.id,
        status: "applied",
      });

      if (error) throw error;

      setApplied(true);

      if (job.apply_url) {
        window.open(job.apply_url, "_blank");
      } else {
        alert("Application recorded!");
      }
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Apply failed");
    } finally {
      setApplying(false);
    }
  };

  // =========================
  // COPILOT FUNCTION
  // =========================
  const runCopilot = async (type: "cover_letter" | "analysis") => {
    if (!candidateId) {
      alert("Login required");
      return;
    }

    setActiveCopilotType(type);
    setCopilotLoading(true);
    setCopilotText("");

    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          candidateId,
          jobId: job.id,
          type,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setCopilotText(data.text);
      } else {
        setCopilotText(data.error);
      }
    } catch {
      setCopilotText("AI error");
    } finally {
      setCopilotLoading(false);
    }
  };

  // =========================
  // UI
  // =========================
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">

      {/* HEADER */}
      <div className="bg-white rounded-xl border p-8 flex justify-between">

        <div>
          <h1 className="text-2xl font-bold">{job.title}</h1>
          <p>{job.company} • {job.city}</p>

          <button
            onClick={handleApply}
            disabled={applying || applied}
            className="mt-4 px-6 py-2 bg-black text-white rounded"
          >
            {applied ? "Applied" : applying ? "Applying..." : "Apply Now"}
          </button>
        </div>

        {/* SCORE */}
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-2">Your AI Match</p>

          {candidateId ? (
            scoring ? (
              <p className="text-blue-500">Analyzing...</p>
            ) : score ? (
              <ScoreCircle score={score.score} />
            ) : (
              <p className="text-gray-400">No score</p>
            )
          ) : (
            <p className="text-gray-400">Login required</p>
          )}
        </div>

      </div>

      {/* DESCRIPTION */}
      <div className="bg-white border p-6 rounded">
        <h2 className="font-bold mb-2">About</h2>
        <p>{job.description}</p>
      </div>

      {/* SKILLS */}
      <div className="bg-white border p-6 rounded">
        <h2 className="font-bold mb-2">Skills</h2>
        <div className="flex gap-2 flex-wrap">
          {job.skills_required?.map((s, i) => (
            <span key={i} className="bg-gray-100 px-2 py-1 rounded">
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* COPILOT */}
      <div className="bg-white border p-6 rounded">
        <h2 className="font-bold mb-4">AI Copilot</h2>

        <button onClick={() => runCopilot("cover_letter")} className="mr-2">
          Cover Letter
        </button>

        <button onClick={() => runCopilot("analysis")}>
          Analyze Fit
        </button>

        {copilotLoading && <p>Loading...</p>}
        {copilotText && <pre>{copilotText}</pre>}
      </div>

    </div>
  );
}