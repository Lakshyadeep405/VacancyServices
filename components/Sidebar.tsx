"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Briefcase, 
  FileText, 
  User, 
  LayoutDashboard, 
  Menu, 
  X, 
  Check, 
  Plus, 
  Zap, 
  ListTodo, 
  Bookmark 
} from "@/components/Icons";
import { useState } from "react";

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRecruiterPath = pathname.startsWith("/recruiter");

  const candidateItems = [
    { href: "/dashboard", icon: <LayoutDashboard size={20} />, label: "Dashboard" },
    { href: "/jobs", icon: <Briefcase size={20} />, label: "Jobs" },
    { href: "/tracker", icon: <ListTodo size={20} />, label: "Tracker" },
    { href: "/saved-jobs", icon: <Bookmark size={20} />, label: "Saved" },
    { href: "/profile", icon: <FileText size={20} />, label: "Profile" },
    { href: "/pricing", icon: <Zap size={20} />, label: "Pricing" },
  ];

  const recruiterItems = [
    { href: "/recruiter/dashboard", icon: <LayoutDashboard size={20} />, label: "Stats" },
    { href: "/recruiter/jobs", icon: <Briefcase size={20} />, label: "My Jobs" },
    { href: "/recruiter/post-job", icon: <Plus size={20} />, label: "Post" },
    { href: "/profile", icon: <User size={20} />, label: "Account" },
  ];

  const navItems = isRecruiterPath ? recruiterItems : candidateItems;

  return (
    <>
      <button 
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 bg-white/90 backdrop-blur-md rounded-xl shadow-md border border-slate-200 text-slate-700 active:scale-95 transition-all"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle Navigation"
      >
        {mobileOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      <div className={`
        fixed top-0 left-0 h-screen w-[82px] bg-white/95 backdrop-blur-xl border-r border-slate-200/80 z-40
        flex flex-col items-center py-6 gap-6 shadow-[4px_0_24px_rgba(0,0,0,0.02)]
        transition-transform duration-300 ease-in-out overflow-y-auto no-scrollbar
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        {/* Brand Logo */}
        <Link href="/" className="mb-2 group relative flex items-center justify-center">
          <div className="w-11 h-11 bg-gradient-to-tr from-blue-600 to-electric rounded-2xl flex items-center justify-center text-white shadow-lg shadow-electric/25 group-hover:scale-105 transition-all duration-200">
            <Check size={26} strokeWidth={3} />
          </div>
        </Link>

        {/* Navigation Items */}
        <div className="flex flex-col gap-3.5 w-full px-2">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href) && item.href !== "/jobs");
            return (
              <Link 
                key={item.label}
                href={item.href}
                className="relative group flex flex-col items-center w-full focus:outline-none py-1.5"
                onClick={() => setMobileOpen(false)}
              >
                <div className={`
                  p-2.5 rounded-2xl transition-all duration-200 flex items-center justify-center
                  ${active 
                    ? "bg-slate-900 text-white shadow-lg shadow-slate-950/20 scale-105" 
                    : "text-slate-400 group-hover:text-slate-900 group-hover:bg-slate-100/80 group-hover:scale-105"}
                `}>
                  {item.icon}
                </div>
                
                <span className={`text-[10px] font-bold mt-1.5 transition-colors tracking-tight ${
                  active ? "text-slate-900 font-black" : "text-slate-400 group-hover:text-slate-700"
                }`}>
                  {item.label}
                </span>

                {/* Left Active Glow Indicator */}
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-electric rounded-r-full shadow-[0_0_12px_#3B82F6]" />
                )}

                {/* Desktop Floating Tooltip Popover */}
                <div className="hidden lg:group-hover:flex absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-1 group-hover:translate-x-0">
                  {item.label}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-30 lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
}
