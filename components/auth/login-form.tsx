"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import Link from "next/link";
import type { UserRole } from "@/lib/types";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClientComponentClient();

  const [role, setRole] = useState<UserRole>("candidate");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("recruiter") === "true") {
      setRole("recruiter");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Please enter both email and password.");
      setLoading(false);
      return;
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      if (authData.user) {
        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("role")
          .eq("id", authData.user.id)
          .single();

        if (userError || !userData) {
          throw new Error("User profile not found. Please contact support.");
        }

        // Redirect based on role
        if (userData.role === "recruiter") {
          router.push("/recruiter");
        } else if (userData.role === "candidate") {
          const { data: candidateData } = await supabase
            .from("candidates")
            .select("id")
            .eq("user_id", authData.user.id)
            .single();

          if (candidateData) {
            router.push("/dashboard");
          } else {
            router.push("/onboarding");
          }
        }
      }
    } catch (err: any) {
      if (err.message && err.message.toLowerCase().includes("email not confirmed")) {
        // Automatically resend OTP
        await supabase.auth.resend({ type: 'signup', email });
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      } else {
        setError(err.message || "Invalid credentials or login failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${location.origin}/auth/callback`,
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: any) {
      console.error("OAuth error:", err);
      setError("Google login failed. Please try email login.");
    }
  };

  return (
    <div className="bg-white p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 max-w-md w-full">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-navy">Welcome back</h1>
        <p className="text-slate-500 text-sm mt-2">Log in to your account to continue</p>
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
        onClick={handleGoogleLogin}
        className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors mb-6"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        <span className="text-sm font-semibold text-slate-700">Continue with Google</span>
      </button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-slate-500">Or continue with email</span>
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
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-electric text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Signing In..." : "Log in"}
        </button>
      </form>

      <div className="mt-8 text-center text-sm text-slate-600">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-electric font-semibold hover:underline">
          Sign up
        </Link>
      </div>
    </div>
  );
}
