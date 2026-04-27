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
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password || !fullName || (role === "recruiter" && !companyName)) {
      setError("All fields are required.");
      setLoading(false);
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }

    // Strong password policy
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      setLoading(false);
      return;
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must include uppercase, lowercase, and a number.");
      setLoading(false);
      return;
    }

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: role,
            full_name: fullName,
            company_name: companyName,
          },
        },
      });

      if (authError) throw authError;

      const user = data.user;
      if (!user) {
        setError("Account created, but could not retrieve user data. Please check your email.");
        return;
      }

      if (data.session) {
        // Email confirmation is disabled, push straight to onboarding
        router.push(role === 'recruiter' ? '/recruiter/onboarding' : '/onboarding');
      } else {
        // Always redirect to verify-email to handle OTP
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      // Role is stored in user_metadata (set below), NOT passed as URL param
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: any) {
      console.error("OAuth error:", err);
      setError("Google signup failed. Please try email signup.");
    }
  };

  if (success) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 max-w-md w-full text-center">
        <div className="text-electric mb-6 flex justify-center">
          <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-navy mb-3">Registration Successful!</h2>
        <p className="text-slate-600 mb-8 leading-relaxed">
          Please check your email to confirm your account and get started.
        </p>
        <Link 
          href="/" 
          className="text-white bg-electric px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-sm inline-block"
        >
          Go to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 max-w-md w-full">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-navy">Create an account</h1>
        <p className="text-slate-500 text-sm mt-2">Join jobtrue.ai to find your perfect fit</p>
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

      <button
        onClick={handleGoogleSignup}
        className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors mb-6"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        <span className="text-sm font-semibold text-slate-700">Sign up with Google</span>
      </button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-slate-500">Or sign up with email</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-4 py-2.5 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
            placeholder="John Doe"
            required
          />
        </div>

        {role === "recruiter" && (
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Company Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-4 py-2.5 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
              placeholder="Acme Corp"
              required
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Email address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
            placeholder="you@example.com"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2.5 bg-light border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-electric focus:bg-white transition-all text-sm"
            placeholder="••••••••"
            required
            minLength={8}
          />
          <p className="text-xs text-slate-400 mt-1">Min 8 chars, with uppercase, lowercase & number</p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-electric text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Creating Account..." : "Create account"}
        </button>
      </form>

      <div className="mt-8 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="text-electric font-semibold hover:underline">
          Log in
        </Link>
      </div>
    </div>
  );
}
