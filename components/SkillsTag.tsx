import React from "react";

interface SkillsTagProps {
  skill: string;
  matched: boolean;
  className?: string;
}

export default function SkillsTag({ skill, matched, className = "" }: SkillsTagProps) {
  if (matched) {
    return (
      <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200 ${className}`} title={`${skill} is strongly matched with your profile.`}>
        <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        {skill}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 ${className}`} title={`You are missing ${skill}. Consider adding this to your resume.`}>
      <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
      {skill}
    </div>
  );
}
