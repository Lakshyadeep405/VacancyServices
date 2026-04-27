"use client";

import { XCircle, ArrowLeft, Mail } from "@/components/Icons";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function FailureContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");
  const txnid = searchParams.get("txnid");

  return (
    <div className="max-w-md w-full bg-white rounded-[40px] shadow-2xl p-10 text-center border border-slate-100">
      <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-8">
        <XCircle size={48} className="text-rose-500" strokeWidth={3} />
      </div>
      
      <h1 className="text-3xl font-black text-navy mb-4">Payment Failed</h1>
      <p className="text-slate-500 font-medium mb-4">
        Something went wrong while processing your payment. Don't worry, if any amount was deducted, it will be refunded within 5-7 business days.
      </p>

      {txnid && (
        <div className="bg-slate-50 rounded-xl p-3 mb-8">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Transaction ID</p>
          <p className="text-sm font-mono font-bold text-slate-700">{txnid}</p>
        </div>
      )}

      <div className="space-y-4">
        <Link 
          href="/pricing"
          className="w-full py-4 bg-electric text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-electric/25"
        >
          Try Again <ArrowLeft size={18} className="rotate-180" />
        </Link>
        
        <Link 
          href="mailto:support@jobtrue.ai"
          className="w-full py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-black text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
        >
          <Mail size={18} /> Contact Support
        </Link>
      </div>

      <p className="mt-8 text-xs text-slate-400 font-medium lowercase">
        Error Code: {reason || "PAYMENT_CANCELLED"}
      </p>
    </div>
  );
}

export default function PaymentFailurePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <Suspense fallback={<div>Loading...</div>}>
        <FailureContent />
      </Suspense>
    </div>
  );
}
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-8">
          <XCircle size={48} className="text-rose-500" strokeWidth={3} />
        </div>
        
        <h1 className="text-3xl font-black text-navy mb-4">Payment Failed</h1>
        <p className="text-slate-500 font-medium mb-4">
          Something went wrong while processing your payment. Don't worry, if any amount was deducted, it will be refunded within 5-7 business days.
        </p>

        {txnid && (
          <div className="bg-slate-50 rounded-xl p-3 mb-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Transaction ID</p>
            <p className="text-sm font-mono font-bold text-slate-700">{txnid}</p>
          </div>
        )}

        <div className="space-y-4">
          <Link 
            href="/pricing"
            className="w-full py-4 bg-electric text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-electric/25"
          >
            Try Again <ArrowLeft size={18} className="rotate-180" />
          </Link>
          
          <Link 
            href="mailto:support@jobtrue.ai"
            className="w-full py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-black text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            <Mail size={18} /> Contact Support
          </Link>
        </div>

        <p className="mt-8 text-xs text-slate-400 font-medium lowercase">
          Error Code: {reason || "PAYMENT_CANCELLED"}
        </p>
      </div>
    </div>
  );
}
