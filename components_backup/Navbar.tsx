"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import type { UserRole } from "@/lib/types";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClientComponentClient();

  const [session, setSession] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getAuthData() {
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
        }
      }
      setLoading(false);
    }
    getAuthData();
  }, [supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const isActive = (path: string) => pathname === path;

  // Render navigation links based on auth and role
  const renderLinks = () => {
    if (loading) return null;

    if (!session) {
      return (
        <>
          <Link href="/#how-it-works" className="text-white font-medium hover:text-slate-300 transition-colors hidden lg:block">
            How It Works
          </Link>
          <Link href="/#faq" className="text-white font-medium hover:text-slate-300 transition-colors hidden lg:block">
            FAQ
          </Link>
          <Link
            href="/login"
            className="text-white font-medium hover:text-slate-300 transition-colors md:ml-4"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="bg-[#185FA5] text-white px-4 py-2 rounded font-bold hover:bg-blue-700 transition-all shadow-md active:scale-95"
          >
            Sign Up
          </Link>
        </>
      );
    }

    if (role === "candidate") {
      return (
        <>
          <Link
            href="/jobs"
            className={`font-medium transition-all duration-200 ${
              isActive("/jobs") ? "text-blue-400 border-b-2 border-blue-400" : "text-white hover:text-slate-300"
            }`}
          >
            Jobs
          </Link>
          <Link
            href="/dashboard"
            className={`font-medium transition-all duration-200 ${
              isActive("/dashboard") ? "text-blue-400 border-b-2 border-blue-400" : "text-white hover:text-slate-300"
            }`}
          >
            Dashboard
          </Link>
          <button
            onClick={handleLogout}
            className="text-white font-medium border border-slate-700 px-3 py-1 rounded hover:bg-slate-800 transition-all"
          >
            Logout
          </button>
        </>
      );
    }

    if (role === "recruiter") {
      return (
        <>
          <Link
            href="/recruiter/post"
            className={`font-medium transition-all duration-200 ${
              isActive("/recruiter/post") ? "text-blue-400 border-b-2 border-blue-400" : "text-white hover:text-slate-300"
            }`}
          >
            Post Job
          </Link>
          <Link
            href="/recruiter"
            className={`font-medium transition-all duration-200 ${
              isActive("/recruiter") ? "text-blue-400 border-b-2 border-blue-400" : "text-white hover:text-slate-300"
            }`}
          >
            My Jobs
          </Link>
          <button
            onClick={handleLogout}
            className="text-white font-medium border border-slate-700 px-3 py-1 rounded hover:bg-slate-800 transition-all"
          >
            Logout
          </button>
        </>
      );
    }

    return null;
  };

  return (
    <nav className="bg-[#0F172A] border-b border-slate-800 h-16 fixed w-full top-0 left-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2 group">
          <span className="text-xl font-black text-white tracking-tighter transition-transform group-hover:scale-105">
            jobtrue<span className="text-blue-500">.ai</span>
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center space-x-8">
          {renderLinks()}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-white p-2 focus:outline-none"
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
        <div className="md:hidden absolute top-16 left-0 w-full bg-[#0F172A] border-b border-slate-800 pb-6 transition-all duration-300 animate-slide-down">
          <div className="flex flex-col space-y-4 px-4 pt-4">
            {renderLinks()}
          </div>
        </div>
      )}
    </nav>
  );
}
