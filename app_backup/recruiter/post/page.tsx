"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";

const CITIES = ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Pune", "Chennai", "Remote"];
const CATEGORIES = ["Software Engineering", "Data Science", "Product Management", "Design", "Marketing", "Finance", "Operations", "Sales"];

export default function PostJobPage() {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [recruiterId, setRecruiterId] = useState<string | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Field State
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [city, setCity] = useState(CITIES[0]);
  const [state, setState] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [salary, setSalary] = useState("");
  const [applyUrl, setApplyUrl] = useState("");

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: rec } = await supabase
        .from("recruiters")
        .select("id, company_name")
        .eq("user_id", user.id)
        .single();

      if (rec) {
        setRecruiterId(rec.id);
        if (rec.company_name) setCompanyName(rec.company_name);
      } else {
        alert("Recruiter profile not found. Are you logged in as a candidate?");
        router.push("/");
      }
      setInitialLoad(false);
    }
    loadData();
  }, [supabase, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recruiterId) return;

    setSubmitting(true);
    setError(null);

    // Convert comma-separated skills to an array
    const skillsArray = skills ? skills.split(",").map(s => s.trim()).filter(Boolean) : [];

    const { error: insertError } = await supabase.from("jobs").insert({
      recruiter_id: recruiterId,
      title,
      company: companyName, // Allows recruiter to override or use default
      city,
      state,
      category,
      description,
      skills_required: skillsArray,
      experience_required: experience || null,
      salary_range: salary || null,
      apply_url: applyUrl || null,
      source_type: "recruiter",
      is_active: true
    });

    setSubmitting(false);

    if (insertError) {
      console.error(insertError);
      setError(insertError.message || "Failed to post the job. Please try again.");
    } else {
      router.push("/recruiter");
      router.refresh();
    }
  };

  if (initialLoad) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#185FA5]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        
        <div className="bg-[#0F172A] p-8 text-white">
          <h1 className="text-2xl font-bold tracking-tight">Post a New Job</h1>
          <p className="text-slate-400 mt-2">Create a new listing and match with top AI-scored candidates immediately.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 border border-red-100 p-4 rounded-md text-sm mb-6">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Job Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Company Name *</label>
              <input
                required
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] bg-white"
              >
                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">City *</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] bg-white"
              >
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">State / Region</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Maharashtra"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Job Description *</label>
              <textarea
                required
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the responsibilities, requirements, and benefits..."
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Required Skills *</label>
              <input
                required
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. React, TypeScript, Next.js (comma separated)"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
              <p className="text-xs text-slate-500 mt-1">Our AI uses these exact skills to score candidates.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Required Experience</label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 3-5 years"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Salary Range</label>
              <input
                type="text"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="e.g. $100k - $120k or 15-20 LPA"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Application URL (Optional)</label>
              <input
                type="url"
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://your-ats.com/apply"
                className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]"
              />
              <p className="text-xs text-slate-500 mt-1">If blank, candidates will just be recorded in Jobtrue.ai.</p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#185FA5] hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {submitting ? "Publishing Job..." : "Publish Job"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
