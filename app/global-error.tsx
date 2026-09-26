"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global application crash:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="font-sans antialiased text-slate-800 bg-[#F8FAFC]">
        <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-3xl flex items-center justify-center font-black text-3xl mb-6 shadow-inner">
            !
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-[#0B1528] tracking-tight mb-3">
            System Error
          </h1>
          <p className="text-slate-500 max-w-md mb-8 font-medium">
            We encountered a critical error loading the application. Please try reloading the page.
          </p>
          <button
            onClick={() => reset()}
            className="bg-[#0B1528] hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-2xl transition-all shadow-md shadow-navy/20"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
