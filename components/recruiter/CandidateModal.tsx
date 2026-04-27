"use client";

import { X, Sparkles, CheckCircle2, AlertCircle, FileText, MapPin, Briefcase } from "@/components/Icons";
import ScoreCircle from "@/components/ScoreCircle";
import { ApplicationWithDetails } from "@/lib/types";

interface CandidateModalProps {
  application: ApplicationWithDetails;
  onClose: () => void;
  onStatusUpdate: (status: any) => void;
}

export default function CandidateModal({ application, onClose, onStatusUpdate }: CandidateModalProps) {
  const { candidate, match_score } = application;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-navy/60 backdrop-blur-sm" onClick={onClose} />
      
      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-4xl max-h-[90vh] rounded-[40px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-navy text-white rounded-2xl flex items-center justify-center text-2xl font-bold">
              {candidate.full_name?.charAt(0)}
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-navy">{candidate.full_name}</h2>
              <p className="text-slate-500 font-medium">{candidate.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:text-navy">
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left: AI & Skills */}
            <div className="lg:col-span-2 space-y-10">
              
              {/* Match Insights */}
              <div className="bg-light p-8 rounded-3xl border border-slate-100 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-electric/20 text-electric rounded-xl flex items-center justify-center">
                      <Sparkles size={20} />
                    </div>
                    <h3 className="text-xl font-bold text-navy">AI Intelligence Report</h3>
                  </div>
                  <ScoreCircle score={match_score?.score || 0} size="md" />
                </div>
                
                <div className="space-y-4">
                  <p className="text-slate-700 leading-relaxed italic font-medium">
                    "{match_score?.one_line_reason}"
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                    <div className="space-y-3">
                      <h4 className="text-xs font-extrabold text-teal-600 uppercase tracking-widest flex items-center gap-2">
                        <CheckCircle2 size={16} /> Matched Skills
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match_score?.matched_skills?.map(s => (
                          <span key={s} className="px-3 py-1 bg-white border border-teal-100 text-teal-700 rounded-lg text-sm font-bold">{s}</span>
                        )) || "N/A"}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="text-xs font-extrabold text-amber-600 uppercase tracking-widest flex items-center gap-2">
                        <AlertCircle size={16} /> Gaps Found
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match_score?.missing_skills?.map(s => (
                          <span key={s} className="px-3 py-1 bg-white border border-amber-100 text-amber-700 rounded-lg text-sm font-bold">{s}</span>
                        )) || "None"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Resume Text */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <FileText className="text-slate-400" size={24} />
                  <h3 className="text-xl font-bold text-navy">Resume Content</h3>
                </div>
                <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 text-slate-600 text-sm leading-relaxed max-height-[400px] overflow-y-auto whitespace-pre-wrap font-mono">
                  {candidate.resume_text || "Resume text not extracted."}
                </div>
              </div>
            </div>

            {/* Right: Sidebar Info */}
            <div className="space-y-8">
              <div className="space-y-6">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Candidate Info</h4>
                <div className="space-y-4">
                   <div className="flex items-center gap-3 text-slate-600">
                     <MapPin size={18} className="text-slate-400" />
                     <span className="font-bold">{candidate.city || "Not specified"}</span>
                   </div>
                   <div className="flex items-center gap-3 text-slate-600">
                     <Briefcase size={18} className="text-slate-400" />
                     <span className="font-bold">{candidate.experience_level || "Fresher"}</span>
                   </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-4">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Decision Hub</h4>
                <div className="flex flex-col gap-3">
                   <button 
                    onClick={() => onStatusUpdate('shortlisted')}
                    className="w-full py-4 bg-teal-500 text-white rounded-2xl font-bold hover:bg-teal-600 transition-all shadow-lg shadow-teal-500/20"
                   >
                     Shortlist Portfolio
                   </button>
                   <button 
                    onClick={() => onStatusUpdate('in_review')}
                    className="w-full py-4 bg-navy text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
                   >
                     Move to Review
                   </button>
                   <button 
                    onClick={() => onStatusUpdate('rejected')}
                    className="w-full py-4 bg-white border border-red-100 text-red-500 rounded-2xl font-bold hover:bg-red-50 transition-all"
                   >
                     Reject Candidate
                   </button>
                </div>
              </div>

              <div className="bg-light p-6 rounded-3xl border border-slate-100">
                 <label className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block mb-3">Internal Notes</label>
                 <textarea 
                  className="w-full bg-white border border-slate-200 rounded-xl p-4 text-sm focus:outline-none focus:ring-4 focus:ring-navy/5 resize-none"
                  placeholder="Only visible to your team..."
                  rows={4}
                 />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
