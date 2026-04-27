"use client";
import { useState, useEffect, useMemo } from "react";
import JobCard from "./JobCard";
import type { Job, MatchScore } from "@/lib/types";

interface Props {
  jobs: Job[];
  matchScores: Record<string, MatchScore>;
  candidateId: string | null;
}

export default function JobsClient({ jobs, matchScores: initial, candidateId }: Props) {
  const [scores, setScores] = useState(initial);
  const [analyzing, setAnalyzing] = useState(false);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [analyzed, setAnalyzed] = useState(0);

  useEffect(() => {
  if (!candidateId) return;
  const unscored = jobs.filter(j => !scores[j.id]);
  if (unscored.length === 0) return;
  
  setAnalyzing(true);
  let done = 0;

  const analyzeAll = async () => {
    // Priority: filtered jobs pehle
    const filteredUnscored = unscored.filter(j => {
      const q = search.toLowerCase();
      const matchSearch = !q || j.title?.toLowerCase().includes(q) || j.company?.toLowerCase().includes(q);
      const matchCity = !cityFilter || j.city?.toLowerCase().includes(cityFilter.toLowerCase());
      const matchType = !typeFilter || j.category === typeFilter;
      return matchSearch && matchCity && matchType;
    });
    
    const priority = [
      ...filteredUnscored.slice(0, 30),
      ...unscored.filter(j => !filteredUnscored.includes(j)).slice(0, 20),
    ];

    for (let i = 0; i < priority.length; i += 10) {
      const batch = priority.slice(i, i + 10);
      await Promise.all(batch.map(async (job) => {
        try {
          const res = await fetch("/api/score-job", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ candidateId, jobId: job.id }),
          });
          const data = await res.json();
          if (data.success && data.data) {
            setScores(prev => ({ ...prev, [job.id]: data.data }));
          }
        } catch {}
        done++;
        setAnalyzed(done);
      }));
    }
    setAnalyzing(false);
  };

  analyzeAll();
}, [candidateId, search, cityFilter, typeFilter]);

  const cities = useMemo(() => {
    const c = new Set(jobs.map(j => j.city).filter(Boolean));
    return Array.from(c).sort();
  }, [jobs]);

  const categories = useMemo(() => {
    const c = new Set(jobs.map(j => j.category).filter(Boolean));
    return Array.from(c).sort();
  }, [jobs]);

  const filtered = useMemo(() => {
    return jobs
      .filter(j => {
        const q = search.toLowerCase();
        const matchSearch = !q ||
          j.title?.toLowerCase().includes(q) ||
          j.company?.toLowerCase().includes(q) ||
          j.city?.toLowerCase().includes(q);
        const matchCity = !cityFilter || j.city?.toLowerCase().includes(cityFilter.toLowerCase());
        const matchType = !typeFilter || j.category === typeFilter;
        return matchSearch && matchCity && matchType;
      })
      .sort((a, b) => (scores[b.id]?.score || 0) - (scores[a.id]?.score || 0));
  }, [jobs, scores, search, cityFilter, typeFilter]);

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold text-[#0F172A] mb-2">Discover Your Next Role</h1>
          <p className="text-slate-500">
            {jobs.length} jobs available
            {analyzing && (
              <span className="ml-2 text-blue-500 text-sm">
                • Analyzing {analyzed}/20 jobs...
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 mb-6">
          <input
            type="text"
            placeholder="Search jobs, companies..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={cityFilter}
            onChange={e => setCityFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2 text-sm"
          >
            <option value="">All Cities</option>
            {cities.slice(0, 50).map(c => (
              <option key={c as string} value={c as string}>{c as string}</option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c as string} value={c as string}>{c as string}</option>
            ))}
          </select>
          {(search || cityFilter || typeFilter) && (
            <button
              onClick={() => { setSearch(""); setCityFilter(""); setTypeFilter(""); }}
              className="text-sm text-slate-500 hover:text-red-500 px-3 py-2 border border-slate-200 rounded-lg"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-sm text-slate-400 mb-4">{filtered.length} results</p>
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {filtered.map(job => (
              <JobCard key={job.id} job={job} matchScore={scores[job.id] || null} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white border border-slate-200 rounded-xl">
            <h3 className="text-xl font-bold text-slate-700">No jobs found</h3>
            <p className="text-slate-500 mt-2">Try different filters</p>
          </div>
        )}
      </div>
    </div>
  );
}