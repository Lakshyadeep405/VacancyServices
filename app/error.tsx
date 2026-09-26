"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center font-black text-3xl mb-6 shadow-inner">
        !
      </div>
      <h1 className="text-3xl md:text-4xl font-black text-navy tracking-tight mb-3">
        Something went wrong
      </h1>
      <p className="text-slate-500 max-w-md mb-8 font-medium">
        An unexpected error occurred while loading this page. Our team has been notified.
      </p>
      <div className="flex flex-wrap gap-4 justify-center">
        <button
          onClick={() => reset()}
          className="bg-navy hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-2xl transition-all shadow-md shadow-navy/20"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="bg-slate-100 hover:bg-slate-200 text-navy font-bold px-6 py-3 rounded-2xl transition-all"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
