"use client";

import Link from "next/link";
import { Mail, Phone, ExternalLink } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-200 pt-12 pb-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Logo & About */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-[#0066FF] rounded-lg flex items-center justify-center text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="text-xl font-bold text-navy tracking-tight">
                vacancy<span className="text-[#0066FF]">services</span>
              </span>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed max-w-xs">
              AI-powered job matching platform designed to connect the right talent with the right opportunities instantly.
            </p>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-navy">Contact Us</h3>
            <div className="space-y-3">
              <a 
                href="tel:+917321816546" 
                className="flex items-center space-x-3 text-slate-600 hover:text-[#0066FF] transition-colors group"
              >
                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#0066FF]/10">
                  <Phone size={14} className="group-hover:scale-110 transition-transform" />
                </div>
                <span className="text-sm font-semibold">+91 7321816546</span>
              </a>
              <a 
                href="mailto:lakshyadeep192@gmail.com" 
                className="flex items-center space-x-3 text-slate-600 hover:text-[#0066FF] transition-colors group"
              >
                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#0066FF]/10">
                  <Mail size={14} className="group-hover:scale-110 transition-transform" />
                </div>
                <span className="text-sm font-semibold">lakshyadeep192@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Feedback Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-navy">Feedback</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Help us improve! Share your thoughts and suggestions with our team.
            </p>
            <a 
              href="https://forms.gle/qzrufNtQcvTjcQqh7" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 bg-navy text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-sm"
            >
              <span>Share Feedback</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-400 text-xs font-semibold">
            &copy; {currentYear} VacancyServices. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-4 md:gap-6">
            <Link href="/privacy" className="text-xs font-semibold text-slate-400 hover:text-navy transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="text-xs font-semibold text-slate-400 hover:text-navy transition-colors">Terms of Service</Link>
            <Link href="/refund-policy" className="text-xs font-semibold text-slate-400 hover:text-navy transition-colors">Cancellation &amp; Refund</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
