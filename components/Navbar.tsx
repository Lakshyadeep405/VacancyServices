"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import type { UserRole } from "@/lib/types";
import { Check } from "@/components/Icons";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClientComponentClient();

  const [session, setSession] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [plan, setPlan] = useState<string>("free");
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getAuthData() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);

        if (session?.user) {
          const { data: userData } = await supabase
            .from("users")
            .select("role")
            .eq("id", session.user.id)
            .single();
          
          if (userData) {
            setRole(userData.role as UserRole);
            
            if (userData.role === 'candidate') {
              const res = await fetch("/api/payment/status");
              const data = await res.json();
              if (data.plan) setPlan(data.plan);
            }
          }
        }
      } catch (error) {
        console.error("Navbar auth error:", error);
      } finally {
        setLoading(false);
      }
    }
    getAuthData();
  }, [supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const isActive = (path: string) => pathname === path;

  const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link
      href={href}
      className={`text-sm font-semibold transition-colors ${
        isActive(href) ? "text-electric" : "text-slate-600 hover:text-slate-900"
      }`}
    >
      {children}
    </Link>
  );

  const isPersonalMode = process.env.NEXT_PUBLIC_PERSONAL_MODE !== "false";

  const renderLinks = () => {
    if (isPersonalMode) {
      return (
        <div className="flex items-center w-full justify-between lg:justify-end">
          <div className="hidden lg:flex items-center space-x-6 mr-8">
            <Link href="/autopilot" className={`text-sm font-black ${isActive('/autopilot') ? 'text-blue-600' : 'text-slate-700 hover:text-navy'} tracking-tight`}>⚡ Autopilot</Link>
            <Link href="/jobs" className={`text-sm font-bold ${isActive('/jobs') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Jobs</Link>
            <Link href="/tracker" className={`text-sm font-bold ${isActive('/tracker') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Tracker</Link>
            <Link href="/dashboard" className={`text-sm font-bold ${isActive('/dashboard') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Dashboard</Link>
            <Link href="/profile" className={`text-sm font-bold ${isActive('/profile') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Profile</Link>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Personal Autopilot
          </span>
        </div>
      );
    }

    if (loading) return null;

    if (!session) {
      return (
        <>
          <div className="hidden lg:flex items-center space-x-6 mr-6">
            <Link href="/jobs" className={`text-sm font-bold ${isActive('/jobs') && !isActive('/internships') ? 'text-electric' : 'text-slate-600 hover:text-slate-900'}`}>
              Jobs
            </Link>
            <Link href="/internships" className={`text-sm font-bold ${isActive('/internships') ? 'text-purple-600' : 'text-slate-600 hover:text-purple-600'}`}>
              Internships
            </Link>
            <Link href="/jobs" className="text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Free Access Active
            </Link>
          </div>
          <div className="flex items-center space-x-5 border-l pl-6 border-slate-200">
            <Link
              href="/login"
              className="text-sm font-bold text-slate-700 hover:text-slate-900"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="bg-[#00E599] text-slate-900 px-5 py-2 rounded-xl text-sm font-extrabold hover:bg-[#00d68f] transition-all shadow-sm tracking-wide"
            >
              Sign Up
            </Link>
          </div>
        </>
      );
    }

    return (
      <div className="flex items-center w-full justify-between lg:justify-end">
        {/* Desktop Links */}
        <div className="hidden lg:flex items-center space-x-6 mr-8">
          <Link href="/jobs" className={`text-sm font-bold ${isActive('/jobs') && !isActive('/internships') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Jobs</Link>
          <Link href="/internships" className={`text-sm font-bold ${isActive('/internships') ? 'text-purple-600' : 'text-slate-600 hover:text-purple-600'} tracking-tight`}>Internships</Link>
          <Link href="/tracker" className={`text-sm font-bold ${isActive('/tracker') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Tracker</Link>
          <Link href="/dashboard" className={`text-sm font-bold ${isActive('/dashboard') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Dashboard</Link>
          <Link href="/saved-jobs" className={`text-sm font-bold ${isActive('/saved-jobs') ? 'text-electric' : 'text-slate-600 hover:text-navy'} tracking-tight`}>Saved</Link>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Free Access Active
          </span>
          <Link href="/profile" className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:bg-electric/10 hover:text-electric transition-all ml-2">
            <span className="font-bold text-xs">{session.user.email?.[0].toUpperCase()}</span>
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs font-extrabold text-slate-400 hover:text-red-500 transition-colors uppercase tracking-widest pl-4 border-l border-slate-100 ml-2"
          >
            Log out
          </button>
        </div>
      </div>
    );
  };

  const renderMobileLinks = () => {
    if (loading) return null;
    
    if (!session) {
      return (
        <div className="flex flex-col space-y-4 px-4 pt-4 pb-6">
          <Link href="/jobs" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700">Jobs</Link>
          <Link href="/internships" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-purple-700">Internships</Link>
          <Link href="/jobs" onClick={() => setIsOpen(false)} className="text-sm font-bold text-emerald-600">Browse Jobs (Free Access)</Link>
          <hr className="border-slate-100" />
          <Link href="/login" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700">Log in</Link>
          <Link href="/signup" onClick={() => setIsOpen(false)} className="bg-[#00E599] text-slate-900 border border-slate-900 shadow-sm text-center px-4 py-2 rounded-lg text-sm font-extrabold pb-2.5">Sign up</Link>
        </div>
      );
    }

    return (
      <div className="flex flex-col space-y-3 px-5 pt-4 pb-6">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <Link href="/jobs" onClick={() => setIsOpen(false)} className="text-sm font-bold text-slate-900">Jobs</Link>
            <span className="text-slate-300">|</span>
            <Link href="/internships" onClick={() => setIsOpen(false)} className="text-sm font-bold text-purple-700">Internships</Link>
          </div>
          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Free Access Active</span>
        </div>
        <Link href="/dashboard" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700 hover:text-electric py-1">Dashboard</Link>
        <Link href="/tracker" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700 hover:text-electric py-1">Application Tracker</Link>
        <Link href="/saved-jobs" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700 hover:text-electric py-1">Saved Jobs</Link>
        <Link href="/profile" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-slate-700 hover:text-electric py-1">My Profile</Link>
        <hr className="border-slate-100 my-1" />
        <button onClick={() => { setIsOpen(false); handleLogout(); }} className="text-left text-sm font-bold text-red-600 hover:text-red-700 py-1">Log out</button>
      </div>
    );
  }

  return (
    <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 h-16 fixed w-full top-0 left-0 z-50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2.5 shrink-0 pr-2 sm:pr-8 group">
          <div className="w-8 h-8 bg-gradient-to-tr from-blue-600 to-electric rounded-xl flex items-center justify-center text-white shadow-sm shadow-electric/25 group-hover:scale-105 transition-transform">
            <Check size={20} strokeWidth={3} />
          </div>
          <span className="text-xl font-black text-navy tracking-tight">
            vacancy<span className="text-electric">services</span>
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden lg:flex flex-1 items-center">
          {renderLinks()}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="lg:hidden flex items-center">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-slate-600 p-2 focus:outline-none"
            aria-label="Toggle menu"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              {isOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l18 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div className="lg:hidden absolute top-16 left-0 w-full bg-white border-b border-slate-200 shadow-xl transition-all duration-300">
          {renderMobileLinks()}
        </div>
      )}
    </nav>
  );
}
