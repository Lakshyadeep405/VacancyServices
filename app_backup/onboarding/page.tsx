"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";

const CITIES = ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Pune", "Chennai", "Kolkata", "Remote"];
const CATEGORIES = ["Software Engineering", "Data Science", "Product Management", "Design", "Marketing", "Finance", "Operations", "Sales"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClientComponentClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [file, setFile] = useState<File | null>(null);
  const [college, setCollege] = useState("");
  const [cgpa, setCgpa] = useState("");
  const [skills, setSkills] = useState("");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    async function checkProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // Check if candidate profile already exists
      const { data } = await supabase
        .from("candidates")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (data) {
        // Skip onboarding if they already have a profile
        router.push("/jobs");
      } else {
        setLoading(false);
      }
    }
    checkProfile();
  }, [supabase, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      if (selected.type !== "application/pdf") {
        setError("Only PDF files are allowed.");
        setFile(null);
        return;
      }
      if (selected.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB.");
        setFile(null);
        return;
      }
      setFile(selected);
      setError(null);
    }
  };

  const proceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload your PDF resume to continue.");
      return;
    }
    setError(null);
    setStep(2);
  };

  const toggleSelection = (item: string, list: string[], setList: (val: string[]) => void) => {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("college", college);
    formData.append("cgpa", cgpa);
    formData.append("skills", skills);
    formData.append("cities", selectedCities.join(","));
    formData.append("categories", selectedCategories.join(","));

    try {
      const res = await fetch("/api/extract-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to process profile");
      }

      // Redirect to jobs upon successful onboarding
      router.push("/jobs");
      router.refresh(); // refresh server components to clear stale cache
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] bg-slate-50 flex flex-col justify-center items-center p-4 py-12">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden">
        {/* Progress Header */}
        <div className="bg-[#0F172A] p-6 text-white text-center">
          <h1 className="text-2xl font-bold mb-2">Complete Your Candidate Profile</h1>
          <div className="flex justify-center items-center space-x-2 text-sm font-medium">
            <span className={step === 1 ? "text-blue-400" : "text-slate-400"}>1. Resume Upload</span>
            <span className="text-slate-500">→</span>
            <span className={step === 2 ? "text-blue-400" : "text-slate-400"}>2. Professional Preferences</span>
          </div>
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-6 bg-red-50 text-red-600 border border-red-100 p-4 rounded-md text-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={proceedToStep2} className="space-y-6 animate-fade-in">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-10 text-center hover:bg-slate-50 transition-colors">
                <svg className="mx-auto h-12 w-12 text-slate-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div className="mb-4 text-slate-600">
                  {file ? (
                    <p className="font-semibold text-blue-600">{file.name}</p>
                  ) : (
                    <p>Select a PDF resume (Max 5MB)</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white border border-slate-300 text-slate-700 font-medium px-4 py-2 rounded shadow-sm hover:bg-slate-50"
                >
                  Browse Files
                </button>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  className="bg-[#185FA5] text-white px-8 py-2 rounded font-semibold hover:bg-blue-700 transition"
                >
                  Continue
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleFinalSubmit} className="space-y-6 animate-fade-in text-slate-700">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold mb-2">College / University</label>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. Stanford University"
                    className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">CGPA (out of 10)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    placeholder="e.g. 8.5"
                    className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Core Skills</label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. React, Node.js, Python (comma separated)"
                  className="w-full px-4 py-2 border border-slate-300 rounded focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5] transition-all"
                />
              </div>

              {/* Preferred Cities */}
              <div>
                <label className="block text-sm font-semibold mb-3 border-b border-slate-100 pb-2">Preferred Work Locations</label>
                <div className="flex flex-wrap gap-2">
                  {CITIES.map(city => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => toggleSelection(city, selectedCities, setSelectedCities)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                        selectedCities.includes(city)
                          ? "bg-blue-100 text-[#185FA5] border border-blue-200"
                          : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preferred Categories */}
              <div>
                <label className="block text-sm font-semibold mb-3 border-b border-slate-100 pb-2">Preferred Job Categories</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleSelection(cat, selectedCategories, setSelectedCategories)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                        selectedCategories.includes(cat)
                          ? "bg-blue-100 text-[#185FA5] border border-blue-200"
                          : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-slate-500 font-medium hover:text-slate-800"
                  disabled={submitting}
                >
                  ← Back to Upload
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#0F172A] text-white px-8 py-2 rounded font-semibold hover:bg-slate-800 transition disabled:opacity-50"
                >
                  {submitting ? "Processing..." : "Complete Profile"}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
