"use client";
import { useState } from "react";
import type { InterviewQuestion } from "@/lib/types";

interface InterviewPrepCardProps {
  question: InterviewQuestion;
  index: number;
}

export default function InterviewPrepCard({
  question,
  index,
}: InterviewPrepCardProps) {
  const [expanded, setExpanded] = useState(false);

  const typeConfig = {
    behavioral: {
      color: "bg-blue-50 border-blue-200 text-blue-700",
      badge: "bg-blue-100 text-blue-700",
      icon: "🎭",
      label: "Behavioral",
    },
    technical: {
      color: "bg-purple-50 border-purple-200 text-purple-700",
      badge: "bg-purple-100 text-purple-700",
      icon: "⚙️",
      label: "Technical",
    },
    situational: {
      color: "bg-amber-50 border-amber-200 text-amber-700",
      badge: "bg-amber-100 text-amber-700",
      icon: "🎯",
      label: "Situational",
    },
  };

  const config = typeConfig[question.type] || typeConfig.behavioral;

  return (
    <div
      className={`rounded-xl border overflow-hidden transition-all ${config.color}`}
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-4 flex items-start gap-3 text-left hover:brightness-95 transition-all"
      >
        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-white/60 flex items-center justify-center text-xs font-black">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-lg leading-none">{config.icon}</span>
            <span
              className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${config.badge}`}
            >
              {config.label}
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug">{question.question}</p>
        </div>
        <span className="flex-shrink-0 text-xs opacity-60 mt-1">
          {expanded ? "▲" : "▼"}
        </span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-white/40 animate-in fade-in slide-in-from-top-2 duration-200">
          {question.framework && (
            <div className="mt-3 mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">
                Framework
              </p>
              <p className="text-xs font-medium italic">{question.framework}</p>
            </div>
          )}
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-1 mt-2">
              Answer Guidance
            </p>
            <p className="text-xs leading-relaxed opacity-80">
              {question.answer_guidance}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
