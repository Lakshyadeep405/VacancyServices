"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import JobCard from "./JobCard";
import JobScraper from "./JobScraper";
import type { Job, MatchScore } from "@/lib/types";
import { Search, ChevronDown, ChevronLeft, ChevronRight, Sparkles, Briefcase, GraduationCap } from "@/components/Icons";

interface Props {
  jobs: Job[];
  matchScores: Record<string, MatchScore>; // Format: { jobId: MatchScore }
  candidateId: string | null;
  initialSearch: string;
  totalCount: number;
  currentPage: number;
  savedJobIds?: string[];
  appliedJobIds?: string[];
  pageType?: "jobs" | "internships";
}

export default function JobsClient({ 
  jobs, 
  matchScores: initial, 
  candidateId, 
  initialSearch,
  totalCount,
  currentPage,
  savedJobIds = [],
  appliedJobIds = [],
  pageType = "jobs"
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [scores, setScores] = useState(initial);
  const [analyzing, setAnalyzing] = useState(false);
  const [search, setSearch] = useState(initialSearch);
  const [analyzed, setAnalyzed] = useState(0);
  
  const isInternships = pageType === "internships";
  const basePath = isInternships ? "/internships" : "/jobs";

  const currentSort = searchParams.get("sort") || (candidateId ? "match" : "newest");
  const [sortBy, setSortBy] = useState(currentSort);

  // Update local scores when props change (for pagination)
  useEffect(() => {
    setScores(prev => ({ ...prev, ...initial }));
  }, [initial]);

  // ══════ SORTING & REFRESH ══════
  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    const params = new URLSearchParams(searchParams.toString());
    params.set("sort", newSort);
    params.set("page", "1");
    router.push(`${basePath}?${params.toString()}`);
  };

  // ══════ SEARCH & FILTER ══════
  const handleSearch = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (search) params.set("q", search);
    else params.delete("q");
    params.set("page", "1"); // Reset to page 1 on new search
    router.push(`${basePath}?${params.toString()}`);
  };

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.set("page", "1");
    router.push(`${basePath}?${params.toString()}`);
  };

  const currentCity = searchParams.get("city") || "";
  const currentCategory = searchParams.get("category") || "";

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`${basePath}?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalPages = Math.ceil(totalCount / 20) || 1;

  const [activeTab, setActiveTab] = useState<"browse" | "live">("browse");

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 lg:pb-20 px-4 sm:px-6 lg:px-12 pt-4 sm:pt-6">
      
      {/* ══════ TOP HEADER ══════ */}
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-200 pb-3 mb-4 sm:mb-5 gap-3 sm:gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 lg:gap-8">
          
          {/* Main Title & Type Switcher */}
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              {isInternships ? "INTERNSHIPS" : "JOBS"}
            </h1>

            {/* Opportunity Switcher Pill */}
            <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
              <Link
                href="/jobs"
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                  !isInternships
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Browse Full-time & Direct Jobs"
              >
                <Briefcase size={12} />
                <span>Jobs</span>
              </Link>
              <Link
                href="/internships"
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                  isInternships
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Browse Internships for Students & Freshers"
              >
                <GraduationCap size={13} />
                <span>Internships</span>
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 text-[11px] sm:text-xs lg:text-[13px] font-bold text-slate-500 pb-1 whitespace-nowrap overflow-x-auto no-scrollbar">
            <button 
              onClick={() => setActiveTab("browse")} 
              className={`${activeTab === "browse" ? "text-slate-900 border-b-[3px] border-slate-900 font-extrabold" : "hover:text-slate-800"} pb-2 transition-colors`}
            >
              Browse {isInternships ? "Internships" : "Jobs"}
            </button>
            <button 
              onClick={() => setActiveTab("live")} 
              className={`${activeTab === "live" ? "text-slate-900 border-b-[3px] border-slate-900 font-extrabold" : "hover:text-slate-800"} pb-2 transition-colors flex items-center gap-1.5`}
            >
              <span className="w-2 h-2 rounded-full bg-[#00E599] animate-pulse" />
              <span>🔍 Live Scraper</span>
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSearch(); }}
            className="relative flex-1 md:w-[280px]"
          >
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input 
              type="text" 
              placeholder={isInternships ? "Search internships, stipend, roles..." : "Search jobs, skills, companies..."} 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-white border focus:border-electric border-slate-200 rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none transition-all shadow-xs"
            />
          </form>
        </div>
      </div>

      {/* ══════ FILTER ROW ══════ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between my-4 sm:my-6 gap-3">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3 w-full sm:flex sm:flex-wrap sm:w-auto">
          <select 
            value={currentCity}
            onChange={(e) => handleFilterChange("city", e.target.value)}
            className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 shadow-xs border border-slate-200 rounded-full px-2.5 sm:px-4 py-2 sm:py-2 text-[11px] sm:text-[13px] font-bold outline-none focus:border-electric cursor-pointer truncate appearance-none min-w-0"
            style={{ paddingRight: '1.8rem', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '1.1em' }}
          >
            <option value="">Locations</option>
            <option value="Remote">Remote</option>
            <option value="Bangalore">Bangalore</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi NCR</option>
          </select>

          <select 
            value={currentCategory}
            onChange={(e) => handleFilterChange("category", e.target.value)}
            className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 shadow-xs border border-slate-200 rounded-full px-2.5 sm:px-4 py-2 sm:py-2 text-[11px] sm:text-[13px] font-bold outline-none focus:border-electric cursor-pointer truncate appearance-none min-w-0"
            style={{ paddingRight: '1.8rem', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '1.1em' }}
          >
            <option value="">Roles</option>
            <option value="Engineering">Engineering</option>
            <option value="Data">Data & AI</option>
            <option value="Product">Product</option>
          </select>

          <select 
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 shadow-xs border border-slate-200 rounded-full px-2.5 sm:px-4 py-2 sm:py-2 text-[11px] sm:text-[13px] font-bold outline-none focus:border-electric cursor-pointer truncate appearance-none min-w-0"
            style={{ paddingRight: '1.8rem', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '1.1em' }}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="match">Best Match</option>
          </select>
        </div>
      </div>

      {analyzing && (
        <div className="w-full max-w-[850px] mb-6">
           <span className="bg-electric/10 text-electric font-bold px-3 py-1.5 rounded-full text-[10px] lg:text-[11px] flex items-center gap-2 w-max border border-electric/20">
             <Sparkles size={14} className="animate-pulse" />
             AI Matching jobs for you...
           </span>
        </div>
      )}

      {activeTab === "live" ? (
        <div className="max-w-5xl mb-12">
          <JobScraper candidateId={candidateId} />
        </div>
      ) : (
        <>
          {/* ══════ MAIN LAYOUT ══════ */}
          <div className="flex flex-col gap-6 w-full max-w-5xl">
            {jobs.length > 0 ? (
              jobs.map(job => (
                <JobCard 
                  key={job.id} 
                  job={job} 
                  matchScore={scores[job.id] || null} 
                  isInitiallySaved={savedJobIds.includes(job.id)}
                />
              ))
            ) : (
              <div className="text-center py-32 bg-white border border-dashed border-slate-300 rounded-3xl mt-8">
                <p className="text-slate-400 font-medium">No {isInternships ? "internships" : "jobs"} found for your search.</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* ══════ PAGINATION ══════ */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 sm:gap-4 mt-8 sm:mt-12 flex-wrap">
          <button 
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1.5 sm:p-2 rounded-full border border-slate-200 bg-white disabled:opacity-30 hover:bg-slate-50 transition-all text-slate-600"
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>
          
          <div className="flex items-center gap-1.5 sm:gap-2">
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              // Simple pagination logic to show current page and neighbors
              let pageNum = currentPage;
              if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;
              
              if (pageNum <= 0 || pageNum > totalPages) return null;

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full font-bold text-xs sm:text-sm transition-all ${
                    currentPage === pageNum 
                    ? "bg-navy text-white shadow-md scale-105" 
                    : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button 
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-1.5 sm:p-2 rounded-full border border-slate-200 bg-white disabled:opacity-30 hover:bg-slate-50 transition-all text-slate-600"
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}