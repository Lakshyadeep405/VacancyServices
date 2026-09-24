"use client";
import { useState, useEffect } from "react";
import type { SalaryData } from "@/lib/types";

interface SalaryLookupCardProps {
  role: string;
  location: string;
  experienceLevel?: string;
  className?: string;
}

export default function SalaryLookupCard({
  role,
  location,
  experienceLevel = "mid",
  className = "",
}: SalaryLookupCardProps) {
  const [salary, setSalary] = useState<SalaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchSalary = async () => {
    if (!role || !location) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/salary-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, location, experience_level: experienceLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Salary lookup failed");
      setSalary(data.salary);
    } catch (err: any) {
      setError(err.message || "Failed to load salary estimate");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role && location) {
      fetchSalary();
    }
  }, [role, location, experienceLevel]);

  if (loading) {
    return (
      <div className={`bg-white border border-slate-200 rounded-2xl p-5 shadow-sm animate-pulse ${className}`}>
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
        <div className="h-8 bg-slate-100 rounded w-1/2" />
      </div>
    );
  }

  if (error || !salary) return null;

  const formatAmount = (val: number, currency: string) => {
    if (!val) return "N/A";
    if (currency === "INR") {
      if (val >= 100000) return `₹${(val / 100000).toFixed(1)} LPA`;
      return `₹${val.toLocaleString()}`;
    }
    if (currency === "USD") return `$${val.toLocaleString()}`;
    if (currency === "EUR") return `€${val.toLocaleString()}`;
    if (currency === "GBP") return `£${val.toLocaleString()}`;
    return `${currency} ${val.toLocaleString()}`;
  };

  return (
    <div className={`bg-emerald-50/60 border border-emerald-100 rounded-2xl p-5 shadow-sm ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">💰</span>
          <h4 className="font-bold text-sm text-emerald-950">
            Market Salary Benchmark
          </h4>
        </div>
        <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full capitalize">
          {salary.experience_level} Level
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3 text-center bg-white p-3 rounded-xl border border-emerald-100/60">
        <div>
          <div className="text-xs text-slate-400 font-medium">Min</div>
          <div className="text-sm font-bold text-slate-700">
            {formatAmount(salary.min_salary, salary.currency)}
          </div>
        </div>
        <div className="border-x border-slate-100">
          <div className="text-xs text-emerald-600 font-bold uppercase tracking-wider">
            Median
          </div>
          <div className="text-base font-black text-emerald-700">
            {formatAmount(salary.median_salary, salary.currency)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400 font-medium">Max</div>
          <div className="text-sm font-bold text-slate-700">
            {formatAmount(salary.max_salary, salary.currency)}
          </div>
        </div>
      </div>

      {salary.source_note && (
        <p className="text-[11px] text-emerald-800/70 italic leading-snug">
          ℹ️ {salary.source_note}
        </p>
      )}
    </div>
  );
}
