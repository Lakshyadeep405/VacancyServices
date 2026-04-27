import Link from "next/link";
import ScoreCircle from "./ScoreCircle";
import type { Job, MatchScore } from "@/lib/types";

interface JobCardProps {
  job: Job;
  matchScore?: MatchScore | null;
}

export default function JobCard({ job, matchScore }: JobCardProps) {
  // Highlight if it's an excellent match
  const isHighMatch = matchScore && matchScore.score >= 85;

  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all hover:shadow-md ${
        isHighMatch ? "border-l-4 border-l-[#16A34A]" : "border-l-4 border-l-transparent"
      }`}
    >
      <div className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
        
        {/* LEFT SIDE: Details */}
        <div className="flex-1 space-y-2">
          <Link href={`/jobs/${job.id}`} className="block group">
            <h3 className="text-xl font-bold text-[#0F172A] group-hover:text-[#185FA5] transition-colors">
              {job.title}
            </h3>
          </Link>
          
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="font-medium text-slate-800">{job.company}</span>
            
            {(job.city || job.state) && (
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.242-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {job.city}{job.city && job.state ? ", " : ""}{job.state}
              </span>
            )}

            {job.category && (
              <span className="bg-blue-50 text-[#185FA5] px-2 py-0.5 rounded-full text-xs font-semibold border border-blue-100">
                {job.category}
              </span>
            )}
          </div>
          
          {/* Skills Required Tags */}
          {job.skills_required && job.skills_required.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {job.skills_required.slice(0, 4).map((skill, idx) => (
                <span 
                  key={idx} 
                  className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-medium border border-slate-200"
                >
                  {skill}
                </span>
              ))}
              {job.skills_required.length > 4 && (
                <span className="text-slate-400 text-xs py-1">
                  +{job.skills_required.length - 4} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* RIGHT SIDE: Action & Score */}
        <div className="flex flex-row md:flex-col items-center justify-between md:items-end gap-4 min-w-[120px]">
          {matchScore ? (
            <ScoreCircle score={matchScore.score} size="md" />
          ) : (
            <div className="flex flex-col items-center justify-center h-[56px]">
              <span className="text-slate-400 text-sm font-medium italic">Analyzing...</span>
            </div>
          )}
          
          <Link 
            href={`/jobs/${job.id}`} 
            className="bg-[#185FA5] hover:bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-semibold transition-colors shadow-sm"
          >
            View Details
          </Link>
        </div>
        
      </div>
      
      {/* BOTTOM: One Line Reason (AI Insight) */}
      {matchScore && matchScore.one_line_reason && (
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-start gap-2">
          <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm text-slate-700">{matchScore.one_line_reason}</span>
        </div>
      )}
    </div>
  );
}
