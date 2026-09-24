"use client";

import React, { useState } from "react";
import { Users, ExternalLink, Sparkles, Copy, Check, MessageSquare, Briefcase } from "lucide-react";

interface InsiderConnectionsProps {
  company: string;
  role: string;
}

export default function InsiderConnections({ company, role }: InsiderConnectionsProps) {
  const [copied, setCopied] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<"connection" | "referral" | "recruiter">("referral");

  // Clean company name (strip Pvt Ltd, etc.)
  const cleanCompany = (company || "Company").replace(/(Pvt\.?|Ltd\.?|Technologies|Solutions|Services)/gi, "").trim();

  // LinkedIn target search URLs
  const recruiterSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
    `${cleanCompany} (Recruiter OR Talent Acquisition OR HR Manager)`
  )}`;

  const peerSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
    `${cleanCompany} (${role.split(" ")[0] || "Engineer"} OR Tech Lead OR Engineering Manager)`
  )}`;

  // Tailored outreach templates (Under 300 chars for LinkedIn connection request limit)
  const templates = {
    referral: `Hi! I saw the ${role} opening at ${cleanCompany} and was impressed by your team's work. With experience matching the stack, I'd love to connect and see if you might be open to passing along my resume for a referral. Thanks for your time!`,
    recruiter: `Hi! I came across the ${role} position at ${cleanCompany}. Given my background in this domain, I believe I can bring immediate value to the team. Would love to connect and share my profile with you!`,
    connection: `Hi! I came across your profile while exploring ${cleanCompany}'s engineering initiatives for ${role}. Always great connecting with fellow tech professionals in this space!`,
  };

  const currentText = templates[selectedTemplate];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAskCopilot = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open-truepilot", {
          detail: {
            job: { title: role, company: cleanCompany },
            action: "cold_message",
          },
        })
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users size={20} />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Insider Connections & Referrals</h3>
            <p className="text-xs text-slate-500">Bypass the ATS queue by connecting directly with hiring teams at {cleanCompany}</p>
          </div>
        </div>
        <span className="hidden sm:inline-flex text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100">
          Jobright Feature
        </span>
      </div>

      {/* Target Connections Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        <a
          href={recruiterSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 group-hover:text-indigo-600">
              <Briefcase size={15} />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-900">Find Recruiters</div>
              <div className="text-[11px] text-slate-500">Talent Acquisition at {cleanCompany}</div>
            </div>
          </div>
          <ExternalLink size={14} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-transform" />
        </a>

        <a
          href={peerSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 group-hover:text-emerald-600">
              <Users size={15} />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-900">Find Future Teammates</div>
              <div className="text-[11px] text-slate-500">Engineers & Leads for Referrals</div>
            </div>
          </div>
          <ExternalLink size={14} className="text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
        </a>
      </div>

      {/* 1-Click Message Generator */}
      <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <MessageSquare size={14} className="text-slate-500" />
            <span>1-Click LinkedIn Note</span>
            <span className="text-[10px] text-slate-400 font-normal">({currentText.length}/300 chars)</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setSelectedTemplate("referral")}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-lg transition-colors ${
                selectedTemplate === "referral" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              Referral
            </button>
            <button
              onClick={() => setSelectedTemplate("recruiter")}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-lg transition-colors ${
                selectedTemplate === "recruiter" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              Recruiter
            </button>
            <button
              onClick={() => setSelectedTemplate("connection")}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-lg transition-colors ${
                selectedTemplate === "connection" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              Casual
            </button>
          </div>
        </div>

        <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-700 font-normal leading-relaxed mb-3 select-all">
          {currentText}
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={handleAskCopilot}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 transition-colors"
          >
            <Sparkles size={13} />
            <span>Customize with TruePilot</span>
          </button>

          <button
            onClick={handleCopy}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${
              copied
                ? "bg-emerald-600 text-white"
                : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            {copied ? (
              <>
                <Check size={13} />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Copy Note</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
