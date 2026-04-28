"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import Link from "next/link";
import type { UserRole } from "@/lib/types";

export default function SignupForm() {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [role, setRole] = useState<UserRole>("candidate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignup = async () => {
    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
          data: {
            role: role
          }
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: any) {
      console.error("OAuth error:", err);
      setError("Google signup failed. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 max-w-md w-full">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-navy">Create an account</h1>
        <p className="text-slate-500 text-sm mt-2">Join jobtrue.ai with just one click</p>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-light rounded-lg mb-8">
        <button
          onClick={() => setRole("candidate")}
          className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${
            role === "candidate" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Job Seeker
        </button>
        <button
          onClick={() => setRole("recruiter")}
          className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${
            role === "recruiter" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Recruiter
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100 mb-4">
          {error}
        </div>
      )}

      <button
        onClick={handleGoogleSignup}
        disabled={loading}
        className="w-full flex items-center justify-center gap-3 py-3.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all mb-4 shadow-sm group disabled:opacity-50"
      >
        <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        <span className="text-sm font-black text-slate-700">Sign up with Google</span>
      </button>

      <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest mt-6">
        No password required
      </p>

      <div className="mt-8 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="text-electric font-semibold hover:underline">
          Log in
        </Link>
      </div>
    </div>
  );
}
