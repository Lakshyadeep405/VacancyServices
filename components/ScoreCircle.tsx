import React from "react";

interface ScoreCircleProps {
  score: number; // 0-100
  size?: "sm" | "md" | "lg";
  hideLabel?: boolean;
}

export default function ScoreCircle({ score, size = "md", hideLabel = false }: ScoreCircleProps) {
  // Size calculations based on UI reference
  const radius = size === "sm" ? 24 : size === "md" ? 42 : 56;
  const stroke = size === "sm" ? 2 : size === "md" ? 2.5 : 3;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let color = "#94A3B8"; // Gray (0-59)
  let label = "FAIR MATCH";
  
  if (score >= 80) {
    color = "#14B8A6"; // Teal
    label = "STRONG MATCH";
  } else if (score >= 60) {
    color = "#F59E0B"; // Yellow
    label = "GOOD MATCH";
  }

  const textClass = size === "sm" ? "text-lg" : size === "md" ? "text-3xl" : "text-4xl";
  const dimension = radius * 2;

  return (
    <div className="flex flex-col items-center justify-center font-sans gap-3">
      <div className="relative flex items-center justify-center">
        <svg
          height={dimension}
          width={dimension}
          className="transform -rotate-90 origin-center drop-shadow-sm"
        >
          {/* Background Track */}
          <circle
            stroke="rgba(255,255,255,0.15)"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress Indicator */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + " " + circumference}
            style={{ strokeDashoffset, transition: "stroke-dashoffset 1s ease-in-out" }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
        </svg>
        {/* Absolute Centered Text */}
        <div className="absolute flex items-center justify-center top-0 left-0 w-full h-full">
          <span className={`font-medium text-white leading-none ${textClass}`}>
            {score}<span className="text-[0.55em] ml-[1px]">%</span>
          </span>
        </div>
      </div>
      {!hideLabel && (
        <span className="text-white/70 font-semibold text-[10px] tracking-widest uppercase">
          {label}
        </span>
      )}
    </div>
  );
}
