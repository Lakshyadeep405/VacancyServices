"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import Link from "next/link";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClientComponentClient();
  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) value = value[0];
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const token = otp.join("");
    if (token.length < 6) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });

      if (verifyError) throw verifyError;

      // Check role and redirect
      const user = data.user;
      const role = user?.user_metadata?.role || "candidate";

      if (user) {
        // Now that the user is authenticated, we can safely create their profile in public.users
        const { error: insertError } = await supabase.from("users").upsert({
          id: user.id,
          email: user.email,
          role: role,
        });
        
        if (insertError) {
          console.error("Profile setup error:", insertError);
        }
      }

      if (role === "recruiter") {
        router.push("/recruiter/onboarding");
      } else {
        router.push("/onboarding");
      }
    } catch (err: any) {
      setError(err.message || "Invalid or expired OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || isResending) return;

    setIsResending(true);
    setError(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
      });

      if (resendError) throw resendError;
      
      setResendSuccess(true);
      setResendTimer(60);
      setTimeout(() => setResendSuccess(false), 5000);
    } catch (err: any) {
      setError(err.message || "Failed to resend OTP.");
    } finally {
      setIsResending(false);
    }
  };

  // Auto-verify when all digits are filled
  useEffect(() => {
    if (otp.every(digit => digit !== "")) {
      handleVerify();
    }
  }, [otp]);

  return (
    <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-100">
      <div className="text-center mb-10">
        <div className="w-16 h-16 bg-electric/10 text-electric rounded-2xl flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-navy mb-3">Verify your email</h1>
        <p className="text-slate-600">
          We've sent a 6-digit code to <br />
          <span className="font-bold text-navy">{email}</span>
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-8">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm border border-red-100 text-center animate-shake">
            {error}
          </div>
        )}

        <div className="flex justify-between gap-2 sm:gap-4">
          {otp.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => { if(el) inputRefs.current[idx] = el; }}
              type="text"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="w-12 h-14 sm:w-14 sm:h-16 text-center text-xl font-bold bg-light border-2 border-slate-100 rounded-xl focus:border-electric focus:ring-4 focus:ring-electric/10 transition-all focus:bg-white outline-none"
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={loading || otp.some(d => d === "")}
          className="w-full py-4 bg-electric text-white rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-electric/20 disabled:opacity-50 disabled:shadow-none translate-y-0 active:translate-y-1"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Verifying...
            </span>
          ) : "Verify Account"}
        </button>
      </form>

      <div className="mt-8 text-center">
        {resendSuccess ? (
          <p className="text-teal-600 font-semibold flex items-center justify-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Code resent successfully!
          </p>
        ) : (
          <button
            onClick={handleResend}
            disabled={resendTimer > 0 || isResending}
            className={`text-sm font-bold transition-colors ${
              resendTimer > 0 ? "text-slate-400 cursor-not-allowed" : "text-electric hover:text-blue-700"
            }`}
          >
            Didn't receive the code? {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend Now"}
          </button>
        )}
      </div>

      <div className="mt-10 pt-8 border-t border-slate-100 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Link href="/signup" className="hover:text-navy font-medium underline underline-offset-4">Sign up with different email</Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-light flex flex-col justify-center items-center px-6">
      <Suspense fallback={<div>Loading...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
