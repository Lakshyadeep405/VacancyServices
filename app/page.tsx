import Link from "next/link";
import { cookies } from "next/headers";

export default async function Home() {
  const cookieStore = cookies();
  const hasAuthCookie = cookieStore.getAll().some((c) => c.name.startsWith("sb-"));
  let isLoggedIn = false;

  if (hasAuthCookie) {
    try {
      const { createServerClient } = await import("@supabase/ssr");
      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            get(name: string) {
              return cookieStore.get(name)?.value;
            },
          },
        }
      );
      const { data } = await supabase.auth.getUser();
      isLoggedIn = !!data?.user;
    } catch {
      isLoggedIn = false;
    }
  }

  return (
    <div className="min-h-screen bg-light text-navy font-sans pt-16 overflow-hidden">
      
      {/* ═══════ HERO SECTION ═══════ */}
      <section className="relative px-4 sm:px-6 pt-12 sm:pt-24 pb-16 sm:pb-32 max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Floating Badges (Desktop/Tablet only to prevent mobile overflow) */}
        <div className="hidden sm:flex absolute top-16 left-4 md:left-24 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="bg-white/80 backdrop-blur border border-slate-200 px-4 py-2 rounded-full shadow-sm font-semibold text-sm text-electric flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-electric animate-pulse-ring"></span>
            Adds 5,000+ New Fresh Jobs & Internships Daily
          </div>
        </div>
        <div className="absolute top-32 right-4 md:right-24 animate-slide-up hidden sm:flex" style={{ animationDelay: '0.4s' }}>
          <div className="bg-white/80 backdrop-blur border border-slate-200 px-4 py-2 rounded-full shadow-sm font-semibold text-sm text-slate-700 flex items-center gap-2">
            🚀 10x Faster
          </div>
        </div>
        <div className="absolute bottom-40 right-16 md:right-32 animate-slide-up hidden md:flex" style={{ animationDelay: '0.6s' }}>
          <div className="bg-white/80 backdrop-blur border border-slate-200 px-4 py-2 rounded-full shadow-sm font-semibold text-sm text-slate-700 flex items-center gap-2">
            🎯 98% Match
          </div>
        </div>

        <div className="z-10 max-w-4xl mx-auto flex flex-col items-center">
          {/* Mobile-only daily badge */}
          <div className="sm:hidden mb-3 inline-flex items-center px-3 py-1 bg-electric/10 text-electric rounded-full text-[11px] font-bold tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-electric mr-1.5 animate-pulse"></span>
            5,000+ Fresh Jobs Daily in India
          </div>

          <div className="mb-4 sm:mb-6 inline-flex items-center px-4 py-1.5 bg-electric/10 text-electric rounded-full text-xs font-bold tracking-wide uppercase">
            The Future of Hiring
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.15] sm:leading-[1.1] mb-4 sm:mb-6 text-navy">
            Find the job that <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric to-blue-400">
              actually fits you.
            </span>
          </h1>

          <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 text-[11px] sm:text-xs font-bold mb-6 text-center max-w-[92vw] sm:max-w-none">
            <span>🎉</span>
            <span>Special Launch: 100% Free Platform Access!</span>
          </div>

          <p className="text-base sm:text-lg md:text-xl text-slate-600 mb-8 sm:mb-10 max-w-2xl font-medium leading-relaxed px-2 sm:px-0">
            Drop your resume. Get your AI match score. Discover verified full-time jobs and college internships with direct employer links.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto px-3 sm:px-0">
            {process.env.PERSONAL_MODE !== "false" ? (
              <>
                <Link 
                  href="/autopilot" 
                  className="px-8 py-3.5 sm:py-4 bg-[#00E599] text-slate-900 rounded-xl font-black text-base sm:text-lg hover:bg-[#00d18b] transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>⚡ Open Personal Autopilot</span>
                </Link>
                <Link 
                  href="/jobs" 
                  className="px-8 py-3.5 sm:py-4 bg-electric text-white rounded-xl font-bold text-base sm:text-lg hover:bg-blue-700 transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>💼 Browse Bhopal Jobs</span>
                </Link>
                <Link 
                  href="/tracker" 
                  className="px-6 py-3.5 sm:py-4 bg-white text-slate-700 rounded-xl font-semibold text-base sm:text-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-xs w-full sm:w-auto text-center"
                >
                  Tracker
                </Link>
              </>
            ) : isLoggedIn ? (
              <>
                <Link 
                  href="/jobs" 
                  className="px-8 py-3.5 sm:py-4 bg-electric text-white rounded-xl font-bold text-base sm:text-lg hover:bg-blue-700 transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>💼 Browse Jobs</span>
                </Link>
                <Link 
                  href="/internships" 
                  className="px-8 py-3.5 sm:py-4 bg-purple-600 text-white rounded-xl font-bold text-base sm:text-lg hover:bg-purple-700 transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>🎓 Browse Internships</span>
                </Link>
                <Link 
                  href="/dashboard" 
                  className="px-6 py-3.5 sm:py-4 bg-white text-slate-700 rounded-xl font-semibold text-base sm:text-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-xs w-full sm:w-auto text-center"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link 
                  href="/jobs" 
                  className="px-7 py-3.5 sm:py-4 bg-electric text-white rounded-xl font-bold text-base sm:text-lg hover:bg-blue-700 transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>💼 Explore Jobs</span>
                </Link>
                <Link 
                  href="/internships" 
                  className="px-7 py-3.5 sm:py-4 bg-purple-600 text-white rounded-xl font-bold text-base sm:text-lg hover:bg-purple-700 transition-all shadow-md transform hover:-translate-y-0.5 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <span>🎓 Explore Internships</span>
                </Link>
                <Link 
                  href="/signup" 
                  className="px-6 py-3.5 sm:py-4 bg-white text-emerald-700 rounded-xl font-bold text-base sm:text-lg border border-emerald-200 hover:border-emerald-300 hover:bg-emerald-50 transition-all shadow-xs w-full sm:w-auto text-center flex items-center justify-center gap-2"
                >
                  <span>Free Sign Up</span>
                  <span className="text-[10px] bg-emerald-500 text-white font-extrabold px-1.5 py-0.5 rounded-full uppercase">100% Free</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ STATS BAR ═══════ */}
      <section className="border-y border-slate-200 bg-white py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="pt-4 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-navy mb-1 sm:mb-2">5,000+</p>
            <p className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-widest">Fresh Jobs Daily</p>
          </div>
          <div className="pt-6 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-navy mb-1 sm:mb-2">All Over India</p>
            <p className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-widest">Jobs & Internships</p>
          </div>
          <div className="pt-6 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-electric mb-1 sm:mb-2">AI Match</p>
            <p className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-widest">Precision Scoring</p>
          </div>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section id="how-it-works" className="py-14 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto bg-light">
        <div className="text-center mb-10 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-navy mb-3 sm:mb-4">How it works</h2>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">Three simple steps to land your dream role.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 lg:gap-12 relative">
          {/* Connecting line for desktop */}
          <div className="hidden md:block absolute top-[40px] left-[15%] right-[15%] h-0.5 bg-slate-200 -z-10"></div>
          
          {[
            { step: "1", title: "Upload Resume", desc: "Our AI extracts your skills and experience instantly from your PDF." },
            { step: "2", title: "Get AI Score", desc: "We match your profile against thousands of jobs and score your fit from 0-100." },
            { step: "3", title: "Apply Directly", desc: "Get direct application links and manage your career progress in one place." }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center text-center relative z-10 p-4 sm:p-0 bg-white sm:bg-transparent rounded-2xl sm:rounded-none border sm:border-none border-slate-100 shadow-xs sm:shadow-none">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white border border-slate-200 rounded-full flex items-center justify-center text-xl sm:text-2xl font-bold text-electric mb-4 sm:mb-6 shadow-xs">
                {item.step}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-navy">{item.title}</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xs">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ FEATURED CATEGORIES ═══════ */}
      <section className="py-14 sm:py-24 px-4 sm:px-6 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-navy mb-8 sm:mb-12 text-center">Featured Categories</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
            {["Software Engineering", "Product Management", "Data Science", "Design", "Marketing", "Sales", "Finance", "Healthcare"].map((category, i) => (
              <Link key={i} href={`/jobs?category=${encodeURIComponent(category)}`} className="group p-3.5 sm:p-6 rounded-xl border border-slate-200 bg-light hover:bg-white hover:border-electric hover:shadow-xs transition-all text-center">
                <span className="font-semibold text-xs sm:text-base text-navy group-hover:text-electric transition-colors">{category}</span>
              </Link>
            ))}
          </div>
          <div className="text-center mt-8 sm:mt-12">
            <Link href="/jobs" className="inline-flex items-center text-electric font-semibold text-sm sm:text-base hover:text-blue-700">
              View all jobs <span className="ml-2">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════ TESTIMONIALS ═══════ */}
      <section className="py-14 sm:py-24 px-4 sm:px-6 bg-light border-y border-slate-200">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center text-navy mb-10 sm:mb-16">Trusted by job seekers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8">
            {[
              { text: "The match score saved me hours of reading job descriptions. Found my new role in just 9 days.", name: "Alex R.", role: "Frontend Developer" },
              { text: "I stopped applying to roles where I had a low score. Best decision ever. Got 3 interviews this week.", name: "Sarah M.", role: "Product Manager" },
              { text: "The AI cover letter generator is scarily good. It pulled the perfect bullet points from my resume.", name: "Jordan K.", role: "Data Analyst" }
            ].map((item, i) => (
              <div key={i} className="bg-white p-5 sm:p-8 rounded-2xl border border-slate-200 shadow-xs hover:shadow-sm transition-shadow">
                <div className="flex gap-1 mb-4 sm:mb-6 text-yellow-400">
                  {[...Array(5)].map((_, j) => (
                    <svg key={j} width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                  ))}
                </div>
                <p className="text-sm sm:text-lg text-slate-700 mb-4 sm:mb-6 italic">"{item.text}"</p>
                <div>
                  <p className="font-bold text-navy text-sm sm:text-base">{item.name}</p>
                  <p className="text-xs sm:text-sm text-slate-500">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ FOOTER CTA ═══════ */}
      <footer className="py-14 sm:py-24 bg-navy text-center px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-blue-900/40 via-navy to-navy pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl mx-auto">
          {isLoggedIn ? (
            <>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white mb-4 sm:mb-6">
                Welcome back 👋
              </h2>
              <p className="text-sm sm:text-lg text-slate-300 mb-8 sm:mb-10 max-w-xl mx-auto">
                Your AI match scores are ready. Keep exploring jobs tailored to your skills.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                <Link 
                  href="/jobs" 
                  className="px-8 py-3.5 sm:py-4 bg-electric text-white rounded-xl font-semibold text-base sm:text-lg hover:bg-blue-500 transition-colors shadow-lg w-full sm:w-auto"
                >
                  Browse Jobs
                </Link>
                <Link 
                  href="/dashboard" 
                  className="px-8 py-3.5 sm:py-4 bg-transparent text-white border border-slate-600 hover:border-slate-400 hover:bg-slate-800 rounded-xl font-semibold text-base sm:text-lg transition-all shadow-lg w-full sm:w-auto"
                >
                  My Dashboard
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white mb-4 sm:mb-6">
                Ready to find your match?
              </h2>
              <p className="text-sm sm:text-lg text-slate-300 mb-8 sm:mb-10 max-w-xl mx-auto">
                Join thousands of candidates who are letting AI do the heavy lifting in their job search.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                <Link 
                  href="/signup" 
                  className="px-8 py-3.5 sm:py-4 bg-electric text-white rounded-xl font-semibold text-base sm:text-lg hover:bg-blue-500 transition-colors shadow-lg w-full sm:w-auto"
                >
                  Get Started Free
                </Link>
                <Link 
                  href="/jobs" 
                  className="px-8 py-3.5 sm:py-4 bg-transparent text-white border border-slate-600 hover:border-slate-400 hover:bg-slate-800 rounded-xl font-semibold text-base sm:text-lg transition-all shadow-lg w-full sm:w-auto"
                >
                  Browse Jobs
                </Link>
              </div>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
