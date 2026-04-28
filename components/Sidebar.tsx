"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FileText, User, LayoutDashboard, BrainCircuit, HeartHandshake, Menu, X, Check, Plus, Zap } from "@/components/Icons";
import { useState } from "react";

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRecruiterPath = pathname.startsWith("/recruiter");

  const candidateItems = [
    { href: "/dashboard", icon: <LayoutDashboard size={22} />, label: "Dashboard" },
    { href: "/jobs", icon: <Briefcase size={22} />, label: "Jobs" },
    { href: "/profile", icon: <FileText size={22} />, label: "My Profile" },
    { href: "/pricing", icon: <Zap size={22} />, label: "Pricing" },
  ];

  const recruiterItems = [
    { href: "/recruiter/dashboard", icon: <LayoutDashboard size={22} />, label: "Stats" },
    { href: "/recruiter/jobs", icon: <Briefcase size={22} />, label: "My Jobs" },
    { href: "/recruiter/post-job", icon: <Plus size={22} />, label: "Post" },
    { href: "/profile", icon: <User size={22} />, label: "Account" },
  ];

  const navItems = isRecruiterPath ? recruiterItems : candidateItems;

  return (
    <>
      <button 
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-slate-600"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <div className={`
        fixed top-0 left-0 h-screen w-[80px] bg-white border-r border-slate-200 z-40
        flex flex-col items-center py-6 gap-6
        transition-transform duration-300 ease-in-out
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <Link href="/" className="mb-2">
          <div className="w-10 h-10 bg-electric rounded-xl flex items-center justify-center text-white">
            <Check size={24} strokeWidth={3} />
          </div>
        </Link>

        <div className="flex flex-col gap-6 w-full">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link 
                key={item.label}
                href={item.href}
                className="relative group flex flex-col items-center w-full focus:outline-none"
                onClick={() => setMobileOpen(false)}
              >
                <div className={`
                  transition-all duration-200
                  ${active ? "text-slate-900" : "text-slate-400 group-hover:text-slate-800"}
                `}>
                  {item.icon}
                </div>
                <span className={`text-[10px] font-semibold mt-1 transition-colors ${active ? "text-slate-900" : "text-slate-400 group-hover:text-slate-700"}`}>
                  {item.label}
                </span>

                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-black rounded-r" />
                )}
              </Link>
            )
          })}
        </div>
      </div>

      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
}
