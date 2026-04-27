"use client";

import { useEffect, useState, Suspense } from "react";
import { CheckCircle2, ArrowRight } from "@/components/Icons";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get("plan") || "Pro";
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push("/dashboard");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="max-w-md w-full bg-white rounded-[40px] shadow-2xl p-10 text-center border border-slate-100">
      <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8">
        <CheckCircle2 size={48} className="text-green-500" strokeWidth={3} />
      </div>
      
      <h1 className="text-3xl font-black text-navy mb-4">Payment Successful!</h1>
      <p className="text-slate-500 font-medium mb-8">
        Congratulations! Your <span className="text-electric font-bold">{plan.toUpperCase()}</span> plan is now active. 
        You can now start using all our premium features.
      </p>

      <div className="bg-slate-50 rounded-2xl p-6 mb-8">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Redirecting to Dashboard in</p>
        <p className="text-3xl font-black text-navy">{countdown}s</p>
      </div>

      <Link 
        href="/dashboard"
        className="w-full py-4 bg-navy text-white rounded-2xl font-black text-sm hover:bg-[#1a2530] transition-all flex items-center justify-center gap-2"
      >
        Go to Dashboard <ArrowRight size={18} />
      </Link>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <Suspense fallback={<div>Loading...</div>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8">
          <CheckCircle2 size={48} className="text-green-500" strokeWidth={3} />
        </div>
        
        <h1 className="text-3xl font-black text-navy mb-4">Payment Successful!</h1>
        <p className="text-slate-500 font-medium mb-8">
          Congratulations! Your <span className="text-electric font-bold">{plan.toUpperCase()}</span> plan is now active. 
          You can now start using all our premium features.
        </p>

        <div className="bg-slate-50 rounded-2xl p-6 mb-8">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Redirecting to Dashboard in</p>
          <p className="text-3xl font-black text-navy">{countdown}s</p>
        </div>

        <Link 
          href="/dashboard"
          className="w-full py-4 bg-navy text-white rounded-2xl font-black text-sm hover:bg-[#1a2530] transition-all flex items-center justify-center gap-2"
        >
          Go to Dashboard <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}
