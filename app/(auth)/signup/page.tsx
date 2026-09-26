import SignupForm from "@/components/auth/signup-form";
import { Metadata } from "next";

import { Check } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Sign Up | VacancyServices",
  description: "Create your VacancyServices account to start your career journey or find top talent.",
};

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      {/* Background Graphic Elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-50 rounded-full blur-3xl opacity-50" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-slate-100 rounded-full blur-3xl opacity-50" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center items-center space-x-2">
          <div className="w-8 h-8 bg-[#185FA5] rounded-lg flex items-center justify-center text-white">
            <Check size={20} strokeWidth={3} />
          </div>
          <span className="text-2xl font-black text-[#0F172A] tracking-tighter">
            vacancy<span className="text-[#185FA5]">services</span>
          </span>
        </div>
        
        <SignupForm />
        
        <div className="mt-8 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} VacancyServices. All rights reserved.
        </div>
      </div>
    </div>
  );
}
