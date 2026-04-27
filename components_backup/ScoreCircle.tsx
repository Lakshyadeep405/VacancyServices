import React from "react";

interface ScoreCircleProps {
  score: number; // 0-100
  size?: "sm" | "md" | "lg";
}

export default function ScoreCircle({ score, size = "md" }: ScoreCircleProps) {
  // Size calculations
  const radius = size === "sm" ? 20 : size === "md" ? 28 : 36;
  const stroke = size === "sm" ? 3 : size === "md" ? 4 : 5;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  
  // Calculate sweep length
  const strokeDashoffset = circumference - (score / 100) * circumference;

  // Determine color based on requested rules
  let color = "#9CA3AF"; // Gray (0-49)
  if (score >= 80) color = "#16A34A"; // Green (80-100)
  else if (score >= 50) color = "#185FA5"; // Blue (50-79)

  // Typography scaling
  const textClass = size === "sm" ? "text-sm" : size === "md" ? "text-xl" : "text-3xl";
  const labelClass = size === "sm" ? "text-[8px]" : size === "md" ? "text-[10px]" : "text-xs";
  
  // Container size
  const dimension = radius * 2;

  return (
    <div className="relative flex flex-col items-center justify-center font-sans">
      <svg
        height={dimension}
        width={dimension}
        className="transform -rotate-90 origin-center drop-shadow-sm"
      >
        {/* Background Track */}
        <circle
          stroke="#E2E8F0"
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
      <div className="absolute flex flex-col items-center justify-center top-0 left-0 w-full h-full">
        <span className={`font-bold text-slate-800 leading-none ${textClass}`}>
          {score}
        </span>
        {size !== "sm" && (
          <span className={`text-slate-500 font-medium ${labelClass} mt-0.5`}>
            % match
          </span>
        )}
      </div>
    </div>
  );
}
