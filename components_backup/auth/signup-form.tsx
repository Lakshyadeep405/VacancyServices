"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import Link from "next/link";
import type { UserRole } from "@/lib/types";

export default function SignupForm() {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("candidate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // 1. Validation
    if (!email || !password || !role) {
      setError("All fields are required.");
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    try {
      // 2. Supabase Auth Signup
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: role,
          },
        },
      });

      if (authError) throw authError;

      const user = data.user;
      
      // If user is null (shouldn't happen on success, but for safety)
      if (!user) {
        setError("Account created, but could not retrieve user data. Please check your email.");
        return;
      }

      // 3. Insert into public.users table using user object directly
      const { error: insertError } = await supabase.from("users").insert({
        id: user.id,
        email: user.email,
        role: role,
      });

      if (insertError) {
        console.error("DB Insert Error:", insertError);
        setError("Account created but profile setup failed. This is usually due to RLS or Email Confirmation settings.");
        return;
      }

      // 4. Handle Redirection / Success Message
      if (data.session) {
        // If email confirmation is off, we have a session, redirect immediately
        router.push(role === "candidate" ? "/onboarding" : "/recruiter");
      } else {
        // If email confirmation is on, session is null, show success message
        setSuccess(true);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center p-8 bg-white rounded-lg shadow-xl border border-gray-100 max-w-md w-full animate-fade-in">
        <div className="text-blue-600 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Registration Successful!</h2>
        <p className="text-slate-600 mb-6">
          Please check your email to confirm your account and get started.
        </p>
        <Link 
          href="/" 
          className="text-white bg-[#0F172A] px-6 py-2 rounded font-medium hover:bg-slate-800 transition-colors"
        >
          Go to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-lg shadow-2xl border border-gray-100 max-w-md w-full">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="text-slate-500 text-sm mt-1">Join jobtrue.ai to find your perfect fit</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded text-sm border border-red-100">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="email">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent transition-all"
            placeholder="you@example.com"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent transition-all"
            placeholder="••••••••"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Register as a
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("candidate")}
              className={`py-2 px-4 rounded border font-medium transition-all ${
                role === "candidate"
                  ? "bg-[#185FA5] text-white border-transparent shadow-md"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              Candidate
            </button>
            <button
              type="button"
              onClick={() => setRole("recruiter")}
              className={`py-2 px-4 rounded border font-medium transition-all ${
                role === "recruiter"
                  ? "bg-[#185FA5] text-white border-transparent shadow-md"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              Recruiter
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#0F172A] text-white rounded font-bold hover:bg-slate-800 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed mt-4"
        >
          {loading ? "Creating Account..." : "Sign Up"}
        </button>
      </form>

      <div className="mt-8 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="text-[#185FA5] font-semibold hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
}
