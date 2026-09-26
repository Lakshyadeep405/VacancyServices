import LoginForm from "@/components/auth/login-form";
import { Metadata } from "next";
import { Suspense } from "react";

import { Check } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Log In | VacancyServices",
  description: "Sign in to your VacancyServices account to manage your jobs or applications.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-light flex flex-col justify-center items-center p-4">
      {/* Background Graphic Elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-electric/10 rounded-full blur-3xl opacity-60" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-navy/5 rounded-full blur-3xl opacity-60" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center items-center space-x-2">
          <div className="w-8 h-8 bg-electric rounded-lg flex items-center justify-center text-white">
            <Check size={20} strokeWidth={3} />
          </div>
          <span className="text-2xl font-black text-navy tracking-tighter">
            vacancy<span className="text-electric">services</span>
          </span>
        </div>
        
        <Suspense fallback={<div>Loading...</div>}>
          <LoginForm />
        </Suspense>
        
        <div className="mt-8 text-center text-xs text-slate-400 font-medium">
          &copy; {new Date().getFullYear()} VacancyServices. All rights reserved.
        </div>
      </div>
    </div>
  );
}
