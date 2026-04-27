"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";

export default function RecruiterOnboarding() {
  const router = useRouter();
  const supabase = createClientComponentClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    company_name: "",
    company_website: "",
    industry: "",
    company_size: "",
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/recruiter/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Onboarding failed");

      router.push("/recruiter/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to save onboarding data.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center py-20 px-6">
      <div className="max-w-2xl w-full">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center px-4 py-1.5 bg-electric/10 text-electric rounded-full text-xs font-bold tracking-widest uppercase mb-4">
            Recruiter Setup
          </div>
          <h1 className="text-4xl font-extrabold text-navy">Set up your company profile</h1>
          <p className="text-slate-500 mt-4 text-lg">Tell us about your organization to start posting jobs.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 bg-light p-8 sm:p-12 rounded-3xl border border-slate-100">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm border border-red-100 italic">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Company Name*</label>
              <input
                required
                type="text"
                placeholder="e.g. Acme Corp"
                value={formData.company_name}
                onChange={(e) => setFormData({...formData, company_name: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Company Website</label>
              <input
                type="url"
                placeholder="https://acme.at"
                value={formData.company_website}
                onChange={(e) => setFormData({...formData, company_website: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Industry</label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({...formData, industry: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all appearance-none"
              >
                <option value="">Select industry</option>
                <option value="software">Software / IT</option>
                <option value="fintech">Fintech</option>
                <option value="healthcare">Healthcare</option>
                <option value="ecommerce">E-commerce</option>
                <option value="edtech">Edtech</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Company Size</label>
              <select
                value={formData.company_size}
                onChange={(e) => setFormData({...formData, company_size: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all appearance-none"
              >
                <option value="">Select size</option>
                <option value="1-10">1-10 employees</option>
                <option value="11-50">11-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="201-500">201-500 employees</option>
                <option value="500+">500+ employees</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-navy">Company Description</label>
            <textarea
              rows={5}
              placeholder="Tell us about your mission and culture..."
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-navy text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all shadow-xl disabled:opacity-50"
          >
            {loading ? "Saving..." : "Start Publishing Jobs →"}
          </button>
        </form>
      </div>
    </div>
  );
}
