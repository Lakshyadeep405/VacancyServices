"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Sparkles, X, Zap, ShieldCheck } from "lucide-react";

export default function FreePromoModal() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Check if dismissed in this browser session or recently
    try {
      const dismissed = localStorage.getItem("vacancyservices_free_10d_dismissed");
      if (!dismissed) {
        // Show after a brief delay so the page loads first
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // In case localStorage is blocked
    }
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    try {
      localStorage.setItem("vacancyservices_free_10d_dismissed", "true");
    } catch {}
  };

  const handleCta = () => {
    handleClose();
    router.push("/jobs");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-300">
      <div 
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-slate-100 transform animate-in zoom-in-95 duration-300"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Gradient Banner */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 p-6 text-white relative">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-all backdrop-blur-sm"
            aria-label="Close modal"
          >
            <X size={18} strokeWidth={2.5} />
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-black uppercase tracking-wider mb-3">
            <Sparkles size={14} className="text-yellow-300" />
            <span>Special Launch Announcement</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
            Hey user, we are 100% free for 10 days! 🎉
          </h2>
          <p className="text-white/90 text-sm mt-1.5 font-medium leading-relaxed">
            Welcome to VacancyServices. All premium features, AI scoring, and application quotas are completely unlocked for you.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8 space-y-6">
          <div className="space-y-3.5">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              What you get during your 10-day free pass:
            </p>

            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100/80">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Zap size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Unlimited Applications & Zero Paywalls</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium">Apply to as many roles as you want daily. Zero limits or payment blocks.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-blue-50/60 border border-blue-100/80">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Instant AI Match Scoring (0–100)</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium">Upload your resume to see your exact skill match and interview fit for every listing.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">6,400+ Verified Jobs with Full Descriptions</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium">Full responsibilities, extracted technical skills, and direct employer application links.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={handleCta}
              className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group"
            >
              <span>Explore All Jobs Now</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </button>
            <button
              onClick={handleClose}
              className="py-3.5 px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all"
            >
              Got it, thanks!
            </button>
          </div>

          <p className="text-[11px] text-center text-slate-400 font-medium">
            No credit card or payment info needed. Enjoy the full platform on us!
          </p>
        </div>
      </div>
    </div>
  );
}
