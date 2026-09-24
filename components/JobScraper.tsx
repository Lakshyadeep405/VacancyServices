"use client";
import { useState } from "react";
import type { LiveJob } from "@/lib/types";

interface JobScraperProps {
  candidateId: string | null;
  onJobAdded?: (job: LiveJob) => void;
}

const LOCATIONS = [
  "Bengaluru, Karnataka, India",
  "Mumbai, Maharashtra, India",
  "Delhi, India",
  "Hyderabad, Telangana, India",
  "Pune, Maharashtra, India",
  "Chennai, Tamil Nadu, India",
  "Gurgaon, Haryana, India",
  "Remote",
  "United States",
  "London, United Kingdom",
  "Singapore",
];

const WORK_MODES = [
  { value: "", label: "Any Mode" },
  { value: "remote", label: "🏠 Remote" },
  { value: "hybrid", label: "🔀 Hybrid" },
  { value: "onsite", label: "🏢 On-site" },
];

const JOB_AGES = [
  { value: "", label: "Any Time" },
  { value: 1, label: "Last 24 hours" },
  { value: 7, label: "Last 7 days" },
  { value: 14, label: "Last 14 days" },
  { value: 30, label: "Last 30 days" },
];

export default function JobScraper({ candidateId, onJobAdded }: JobScraperProps) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [customLocation, setCustomLocation] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [jobage, setJobage] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<LiveJob[]>([]);
  const [error, setError] = useState("");
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const res = await fetch("/api/scrape-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query.trim(),
          location: customLocation.trim() || location,
          jobage: jobage || undefined,
          remote: workMode || undefined,
          limit: 20,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setResults(data.jobs || []);
      if ((data.jobs || []).length === 0) {
        setError("No results found. Try a different query or location.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to search jobs");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToTracker = async (job: LiveJob) => {
    if (!candidateId) {
      alert("Please complete your profile first.");
      return;
    }
    setSavingId(job.external_id);

    try {
      // First, upsert the job into the jobs table so we have an internal ID
      const saveRes = await fetch("/api/scrape-jobs/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job, candidateId }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error || "Save failed");

      setAddedIds((prev) => new Set(prev).add(job.external_id));
      onJobAdded?.(job);
    } catch (err: any) {
      alert("Failed to save: " + err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#00E599]/10 to-blue-500/10 border-b border-slate-100 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#00E599]/20 flex items-center justify-center text-lg">
            🔍
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Live Job Search</h2>
            <p className="text-xs text-slate-500">
              Search real-time listings from LinkedIn — no account needed
            </p>
          </div>
        </div>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Job title, skill, or keyword…"
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] focus:ring-2 focus:ring-[#00E599]/20 text-sm transition-all"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-6 py-3 bg-[#00E599] hover:bg-[#00d68f] disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-bold rounded-xl text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                Searching…
              </>
            ) : (
              <>🔍 Search Jobs</>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Location
            </label>
            <select
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setCustomLocation("");
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm bg-white"
            >
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              <option value="custom">Custom…</option>
            </select>
            {location === "custom" && (
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder="e.g. Berlin, Germany"
                className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm"
              />
            )}
          </div>

          {/* Work Mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Work Mode
            </label>
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm bg-white"
            >
              {WORK_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Job Age */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Posted Within
            </label>
            <select
              value={jobage}
              onChange={(e) =>
                setJobage(e.target.value === "" ? "" : parseInt(e.target.value))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00E599] text-sm bg-white"
            >
              {JOB_AGES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="mx-5 mb-5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          ⚠️ {error}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="border-t border-slate-100">
          <div className="px-5 py-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
              {results.length} Live Results
            </p>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <span className="w-2 h-2 bg-[#00E599] rounded-full animate-pulse" />
              Live from LinkedIn
            </span>
          </div>

          <div className="divide-y divide-slate-50">
            {results.map((job) => {
              const added = addedIds.has(job.external_id);
              const saving = savingId === job.external_id;
              return (
                <div
                  key={job.external_id}
                  className="px-5 py-4 hover:bg-slate-50 transition-colors flex items-center gap-4"
                >
                  {/* Company icon placeholder */}
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-500 flex-shrink-0">
                    {job.company.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-slate-900 hover:text-[#00B37E] transition-colors text-sm truncate block"
                    >
                      {job.title}
                    </a>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                      <span className="font-medium">{job.company}</span>
                      <span>·</span>
                      <span>{job.location}</span>
                      {job.posted_at && (
                        <>
                          <span>·</span>
                          <span>{job.posted_at}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs px-3 py-1.5 border border-slate-200 hover:border-slate-300 rounded-full text-slate-600 font-medium transition-colors"
                    >
                      View ↗
                    </a>
                    <button
                      onClick={() => handleSaveToTracker(job)}
                      disabled={added || saving}
                      className={`text-xs px-3 py-1.5 rounded-full font-bold transition-colors ${
                        added
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                          : saving
                          ? "bg-slate-100 text-slate-400"
                          : "bg-[#00E599] hover:bg-[#00d68f] text-slate-900"
                      }`}
                    >
                      {added ? "✓ Saved" : saving ? "…" : "+ Track"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
