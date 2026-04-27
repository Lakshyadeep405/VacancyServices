"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, Sparkles } from "@/components/Icons";

export default function PostJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    experience_required: "Fresher",
    employment_type: "Full-time",
    work_mode: "on-site",
    city: "",
    salary_min: "",
    salary_max: "",
    application_deadline: "",
  });

  const addSkill = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && skillInput.trim()) {
      e.preventDefault();
      if (!skills.includes(skillInput.trim())) {
        setSkills([...skills, skillInput.trim()]);
      }
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      skills_required: skills,
      salary_range: `₹${formData.salary_min} - ₹${formData.salary_max}`,
    };

    try {
      const res = await fetch("/api/recruiter/post-job", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        router.push("/recruiter/dashboard");
      } else {
        alert(data.error || "Failed to post job");
      }
    } catch (err) {
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-navy">Publish New Opportunity</h1>
        <p className="text-slate-500 mt-2 font-medium">Reach top talent with AI-powered matching.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-10">
        {/* Basic Info */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-navy">Job Title</label>
            <input
              required
              placeholder="e.g. Senior Frontend Engineer"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
              className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-navy">Job Description</label>
            <textarea
              required
              rows={8}
              placeholder="Describe the role, responsibilities, and team..."
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all resize-none"
            />
          </div>
        </div>

        {/* Skills & Experience */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-8">
          <div className="space-y-4">
            <label className="text-sm font-bold text-navy flex items-center gap-2">
              Skills Required <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-400">TYPE + ENTER</span>
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {skills.map(s => (
                <span key={s} className="bg-electric/10 text-electric px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 animate-in zoom-in-95">
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-500">
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
            <input
              type="text"
              placeholder="React, TypeScript, AWS..."
              value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={addSkill}
              className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Experience</label>
              <select 
                value={formData.experience_required}
                onChange={e => setFormData({...formData, experience_required: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none appearance-none"
              >
                <option>Fresher</option>
                <option>1-2 years</option>
                <option>2-5 years</option>
                <option>5+ years</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Employment</label>
              <select 
                value={formData.employment_type}
                onChange={e => setFormData({...formData, employment_type: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none appearance-none"
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Internship</option>
                <option>Contract</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Work Mode</label>
              <select 
                value={formData.work_mode}
                onChange={e => setFormData({...formData, work_mode: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none appearance-none"
              >
                <option value="on-site">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>
        </div>

        {/* Location & Salary */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">City</label>
              <input
                placeholder="e.g. Bangalore"
                value={formData.city}
                onChange={e => setFormData({...formData, city: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-navy">Deadline</label>
              <input
                type="date"
                value={formData.application_deadline}
                onChange={e => setFormData({...formData, application_deadline: e.target.value})}
                className="w-full px-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-navy">Annual Salary (INR)</label>
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  placeholder="Min"
                  value={formData.salary_min}
                  onChange={e => setFormData({...formData, salary_min: e.target.value})}
                  className="w-full pl-8 pr-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
                />
              </div>
              <span className="font-bold text-slate-300">to</span>
              <div className="flex-1 relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={formData.salary_max}
                  onChange={e => setFormData({...formData, salary_max: e.target.value})}
                  className="w-full pl-8 pr-5 py-3 rounded-xl border border-slate-200 bg-light focus:bg-white focus:outline-none focus:ring-4 focus:ring-electric/10 focus:border-electric transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-5 bg-electric text-white rounded-3xl font-extrabold text-xl hover:bg-blue-700 transition-all shadow-[0_20px_50px_rgba(0,229,153,0.2)] disabled:opacity-50 flex items-center justify-center gap-3 active:scale-[0.98]"
        >
          {loading ? "Publishing Opportunity..." : (
            <>
              <Sparkles size={24} />
              Publish Job with AI Intelligence
            </>
          )}
        </button>
      </form>
    </div>
  );
}
