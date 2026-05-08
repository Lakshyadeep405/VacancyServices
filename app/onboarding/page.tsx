"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import ResumeUpload from "@/components/ResumeUpload";
import { INDIA_LOCATIONS, CATEGORIES } from "@/lib/locations";

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClientComponentClient();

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
  const [selectedState, setSelectedState] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [isNewUpload, setIsNewUpload] = useState(false);

  useEffect(() => {
    async function checkProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data } = await supabase
        .from("candidates")
        .select("id, college, cgpa, resume_skills, preferred_cities, preferred_categories")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (data) {
        setIsUpdateMode(true);
        setCollege(data.college || "");
        setCgpa(data.cgpa?.toString() || "");
        setSkills((data.resume_skills || []).join(", "));
        setSelectedCities(data.preferred_cities || []);
        setSelectedCategories(data.preferred_categories || []);
      }
      setLoading(false);
    }
    checkProfile();
  }, [supabase, router]);

  const handleFileUpload = (uploadedFile: File, isCached?: boolean) => {
    setFile(uploadedFile);
    if (!isCached) {
      setIsNewUpload(true);
    }
    setError(null);
  };

  const removeCity = (cityToRemove: string) => {
    setSelectedCities(selectedCities.filter(city => city !== cityToRemove));
  };

  const proceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !isUpdateMode) {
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
    if (!file && !isUpdateMode) return;

    setSubmitting(true);
    setError(null);

    try {
      // If user uploaded a new resume or needs profile extraction, use the full extract-resume flow
      if (file && (isNewUpload || !isUpdateMode)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("college", college);
        formData.append("cgpa", cgpa);
        formData.append("skills", skills);
        formData.append("cities", selectedCities.join(","));
        formData.append("categories", selectedCategories.join(","));

        const res = await fetch("/api/extract-resume", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to process profile");
      } else {
        // Update mode without new resume — just update preferences
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const skillsArray = skills ? skills.split(",").map(s => s.trim()).filter(Boolean) : [];

        const { data: updatedCand, error: updateError } = await supabase
          .from("candidates")
          .update({
            college: college || null,
            cgpa: cgpa ? parseFloat(cgpa) : null,
            resume_skills: skillsArray,
            preferred_cities: selectedCities,
            preferred_categories: selectedCategories,
          })
          .eq("user_id", user.id)
          .select("id")
          .single();

        if (updateError) throw new Error(updateError.message);
        
        if (updatedCand?.id) {
          await fetch("/api/score-all-jobs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ candidateId: updatedCand.id }),
          });
        }
      }

      router.push("/jobs");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-light flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-electric"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light flex flex-col justify-center items-center p-4 py-20">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 overflow-hidden">
        
        {/* Progress Header */}
        <div className="bg-navy p-8 text-white text-center">
          <h1 className="text-3xl font-bold mb-3 tracking-tight">{isUpdateMode ? "Update Your Profile" : "Complete Your Profile"}</h1>
          <div className="flex justify-center items-center space-x-3 text-sm font-semibold max-w-sm mx-auto">
            <span className={step === 1 ? "text-electric" : "text-slate-400"}>1. Resume</span>
            <span className="text-slate-500">→</span>
            <span className={step === 2 ? "text-electric" : "text-slate-400"}>2. Preferences</span>
          </div>
        </div>

        <div className="p-10">
          {error && (
            <div className="mb-8 bg-red-50 text-red-600 border border-red-100 p-4 rounded-lg text-sm font-medium flex items-center gap-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={proceedToStep2} className="space-y-8 animate-fade-in">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Upload your latest resume (PDF)
                </label>
                <ResumeUpload onUpload={handleFileUpload} />
              </div>

              <div className="flex justify-end pt-6 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={!file && !isUpdateMode}
                  className="bg-electric text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdateMode && !file ? "Keep Current Resume & Continue" : "Continue"}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleFinalSubmit} className="space-y-8 animate-fade-in text-slate-700">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">College / University</label>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. Stanford University"
                    className="w-full px-4 py-3 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">CGPA (out of 10)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    placeholder="e.g. 8.5"
                    className="w-full px-4 py-3 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Core Skills</label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. React, Node.js, Python (comma separated)"
                  className="w-full px-4 py-3 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
                />
              </div>

              {/* Preferred Cities */}
              <div className="space-y-4">
                <label className="block text-sm font-semibold text-slate-700 border-b border-slate-100 pb-2">Preferred Work Locations</label>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">State or Region</label>
                    <select
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                      className="w-full px-4 py-3 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
                    >
                      <option value="">Select State...</option>
                      {Object.keys(INDIA_LOCATIONS).map(state => <option key={state} value={state}>{state}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">City</label>
                    <select
                      disabled={!selectedState}
                      onChange={(e) => {
                        const val = e.target.value;
                        if(val && !selectedCities.includes(val)) {
                          setSelectedCities([...selectedCities, val]);
                        }
                        // Reset to empty so user can pick again
                        e.target.value = "";
                      }}
                      className="w-full px-4 py-3 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">Select City to Add...</option>
                      {selectedState && INDIA_LOCATIONS[selectedState].map(city => <option key={city} value={city}>{city}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedCities.length === 0 ? (
                      <span className="text-slate-400 text-sm italic">No locations selected</span>
                  ) : (
                    selectedCities.map(city => (
                      <div
                        key={city}
                        className="px-3 py-1.5 rounded-full text-sm font-semibold transition-all bg-electric/10 text-electric border border-electric/20 flex items-center justify-between gap-2"
                      >
                        {city}
                        <button type="button" onClick={() => removeCity(city)} className="hover:text-red-500 font-black text-lg leading-none pt-0.5">&times;</button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Preferred Categories */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3 border-b border-slate-100 pb-2">Preferred Job Categories</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleSelection(cat, selectedCategories, setSelectedCategories)}
                      className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                        selectedCategories.includes(cat)
                          ? "bg-electric/10 text-electric border border-electric/20"
                          : "bg-light text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-8 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-slate-500 font-semibold hover:text-slate-800 transition-colors"
                  disabled={submitting}
                >
                  &larr; Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-navy text-white px-8 py-3 rounded-lg font-bold hover:bg-slate-800 transition shadow-sm disabled:opacity-50"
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
