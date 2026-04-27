import LoginForm from "@/components/auth/login-form";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In | Jobtrue.ai",
  description: "Sign in to your Jobtrue account to manage your jobs or applications.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      {/* Background Graphic Elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-50 rounded-full blur-3xl opacity-50" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-slate-100 rounded-full blur-3xl opacity-50" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <span className="text-2xl font-black text-[#0F172A] tracking-tighter">
            jobtrue<span className="text-[#185FA5]">.ai</span>
          </span>
        </div>
        
        <LoginForm />
        
        <div className="mt-8 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} Jobtrue.ai. All rights reserved.
        </div>
      </div>
    </div>
  );
}
