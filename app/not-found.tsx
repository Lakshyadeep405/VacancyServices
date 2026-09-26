import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-20 h-20 bg-blue-50 text-electric rounded-3xl flex items-center justify-center font-black text-3xl mb-6 shadow-inner">
        404
      </div>
      <h1 className="text-3xl md:text-4xl font-black text-navy tracking-tight mb-3">
        Page Not Found
      </h1>
      <p className="text-slate-500 max-w-md mb-8 font-medium">
        The page you are looking for doesn&rsquo;t exist or may have been moved. Let&rsquo;s get you back on track.
      </p>
      <div className="flex flex-wrap gap-4 justify-center">
        <Link
          href="/"
          className="bg-navy hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-2xl transition-all shadow-md shadow-navy/20"
        >
          Go Home
        </Link>
        <Link
          href="/jobs"
          className="bg-electric hover:bg-blue-600 text-white font-bold px-6 py-3 rounded-2xl transition-all shadow-md shadow-electric/20"
        >
          Browse Jobs
        </Link>
      </div>
    </div>
  );
}
