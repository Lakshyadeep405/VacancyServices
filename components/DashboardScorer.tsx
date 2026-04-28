"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "@/components/Icons";

interface Props {
  candidateId: string;
  hasScores: boolean;
}

export default function DashboardScorer({ candidateId, hasScores }: Props) {
  const [scoring, setScoring] = useState(false);

  useEffect(() => {
    if (hasScores) return;

    const runBatchScore = async () => {
      try {
        setScoring(true);
        const res = await fetch("/api/batch-score-latest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId }),
        });
        
        if (res.ok) {
          // Refresh the page to show new scores
          window.location.reload();
        }
      } catch (err) {
        console.error("Batch scoring failed", err);
      } finally {
        setScoring(false);
      }
    };

    runBatchScore();
  }, [candidateId, hasScores]);

  if (!scoring && hasScores) return null;

  return (
    <div className="bg-electric/10 border border-electric/20 rounded-xl p-4 flex items-center gap-4 animate-pulse">
      <div className="w-10 h-10 bg-electric/20 rounded-full flex items-center justify-center text-electric">
        <Sparkles size={20} />
      </div>
      <div>
        <p className="text-electric font-bold text-sm uppercase tracking-wider">AI Analysis in Progress</p>
        <p className="text-slate-600 text-xs font-medium">We are matching your profile with the latest jobs. Hang tight!</p>
      </div>
    </div>
  );
}
