"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Bookmark,
  GraduationCap
} from "@/components/Icons";
import { LogOut, CreditCard, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { createClientComponentClient } from "@/lib/supabase";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClientComponentClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/dashboard", icon: <LayoutDashboard size={20} />, label: "Dashboard" },
    { href: "/jobs", icon: <Briefcase size={20} />, label: "Jobs" },
    { href: "/internships", icon: <GraduationCap size={20} />, label: "Internships" },
    { href: "/tracker", icon: <ListTodo size={20} />, label: "Tracker" },
    { href: "/saved-jobs", icon: <Bookmark size={20} />, label: "Saved" },
    { href: "/profile", icon: <FileText size={20} />, label: "Profile" },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const isCurrentActive = (href: string) => {
    if (href === "/jobs") {
      return pathname === "/jobs" || (pathname.startsWith("/jobs/") && !pathname.startsWith("/internships"));
    }
    if (href === "/internships") {
      return pathname === "/internships" || pathname.startsWith("/internships/");
    }
    return pathname === href || (href !== "/" && pathname.startsWith(href));
  };

  return (
    <>
      {/* ══════ MOBILE TOP APP BAR (Phone screens < lg) ══════ */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90 z-30 px-4 flex items-center justify-between shadow-xs">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-gradient-to-tr from-blue-600 to-electric rounded-xl flex items-center justify-center text-white shadow-sm shadow-electric/25">
            <Check size={18} strokeWidth={3} />
          </div>
          <span className="text-lg font-black text-navy tracking-tight">
            vacancy<span className="text-electric">services</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Free Pass
          </span>

          <button 
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 active:scale-95 transition-all"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Navigation Menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* ══════ DESKTOP FIXED SIDEBAR RAIL (≥ lg) ══════ */}
      <aside className={`
        fixed top-0 left-0 h-screen w-[82px] bg-white/95 backdrop-blur-xl border-r border-slate-200/80 z-40
        hidden lg:flex flex-col items-center py-6 gap-6 shadow-[4px_0_24px_rgba(0,0,0,0.02)]
        overflow-y-auto no-scrollbar
      `}>
        {/* Brand Logo */}
        <Link href="/" className="mb-2 group relative flex items-center justify-center" title="VacancyServices Home">
          <div className="w-11 h-11 bg-gradient-to-tr from-blue-600 to-electric rounded-2xl flex items-center justify-center text-white shadow-lg shadow-electric/25 group-hover:scale-105 transition-all duration-200">
            <Check size={26} strokeWidth={3} />
          </div>
        </Link>

        {/* Navigation Items */}
        <div className="flex flex-col gap-3.5 w-full px-2">
          {navItems.map((item) => {
            const active = isCurrentActive(item.href);
            return (
              <Link 
                key={item.label}
                href={item.href}
                className="relative group flex flex-col items-center w-full focus:outline-none py-1.5"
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
      </aside>

      {/* ══════ MOBILE BOTTOM NAVIGATION BAR (Phone screens < lg) ══════ */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] px-2 py-1.5 flex items-center justify-around pb-safe">
        {navItems.map((item) => {
          const active = isCurrentActive(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 py-1 min-h-[48px] rounded-xl transition-all ${
                active ? "text-electric" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <div className={`p-1 rounded-xl transition-transform ${active ? "scale-110" : ""}`}>
                {item.icon}
              </div>
              <span className={`text-[10px] mt-0.5 tracking-tight ${active ? "font-black text-slate-900" : "font-medium text-slate-500"}`}>
                {item.label}
              </span>
              {active && (
                <span className="w-1.5 h-1 bg-electric rounded-full mt-0.5" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* ══════ MOBILE SLIDE-OUT DRAWER MENU ══════ */}
      {mobileOpen && (
        <>
          <div 
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 lg:hidden animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed top-0 right-0 h-full w-[280px] max-w-[85vw] bg-white z-50 shadow-2xl flex flex-col justify-between p-6 overflow-y-auto animate-in slide-in-from-right duration-200 lg:hidden">
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-tr from-blue-600 to-electric rounded-xl flex items-center justify-center text-white shadow-sm">
                    <Check size={18} strokeWidth={3} />
                  </div>
                  <span className="font-black text-navy text-base">Menu</span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Close Menu"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Free Pass Banner */}
              <div className="mb-5 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                <div className="flex items-center gap-1.5 font-extrabold uppercase tracking-wide text-[10px] text-emerald-700 mb-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  10-Day Free Pass Active
                </div>
                <p className="text-[11px] font-medium text-emerald-600">All AI match scoring and limits unlocked.</p>
              </div>

              {/* Navigation Links */}
              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const active = isCurrentActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                        active 
                          ? "bg-slate-900 text-white" 
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="h-[1px] bg-slate-100 my-2" />

                <Link
                  href="/pricing"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100"
                >
                  <CreditCard size={18} />
                  <span>Pricing & Plans</span>
                </Link>
                <Link
                  href="/terms"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100"
                >
                  <ShieldCheck size={18} />
                  <span>Terms & Privacy</span>
                </Link>
              </div>
            </div>

            {/* Logout button at bottom */}
            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 font-bold text-xs transition-colors"
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
