import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] text-slate-900 font-sans overflow-hidden">
      
      {/* ═══════ HERO SECTION ═══════ */}
      <section className="relative pt-24 pb-32 px-4 max-w-7xl mx-auto flex flex-col items-center justify-center text-center sm:pt-32 sm:pb-40">
        
        {/* Floating Stickers (Absolute) */}
        <div className="absolute top-12 left-10 md:left-24 animate-float-slow hidden sm:block">
          <div className="bg-[#FFB5E8] px-4 py-2 rounded-2xl rotate-[-12deg] sticker-shadow border-2 border-black font-bold text-sm">
            ✨ AI Powered
          </div>
        </div>
        <div className="absolute top-32 right-10 md:right-24 animate-float-reverse hidden sm:block">
          <div className="bg-[#B28DFF] px-4 py-2 rounded-2xl rotate-[8deg] sticker-shadow border-2 border-black font-bold text-sm text-white">
            🚀 10x Faster
          </div>
        </div>
        <div className="absolute bottom-20 left-20 animate-float-fast hidden md:block">
          <div className="bg-[#AFF8D8] p-3 rounded-full rotate-[-5deg] sticker-shadow border-2 border-black">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </div>
        </div>
        <div className="absolute bottom-32 right-32 animate-float hidden md:block">
          <div className="bg-[#FFFFB5] px-4 py-2 rounded-2xl rotate-[15deg] sticker-shadow border-2 border-black font-bold text-sm">
            🎯 98% Match
          </div>
        </div>

        <div className="z-10 animate-slide-up max-w-4xl">
          <div className="inline-block mb-6 px-4 py-1.5 bg-black text-white rounded-full text-sm font-bold tracking-wide uppercase border-2 border-transparent hover:scale-105 transition-transform cursor-pointer shadow-lg">
            Built for Gen-Z & beyond
          </div>
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter leading-[1.1] mb-6 drop-shadow-sm">
            Find the job that <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#185FA5] to-[#B28DFF] drop-shadow-none">actually fits you.</span>
          </h1>
          <p className="text-xl sm:text-2xl text-slate-600 mb-10 max-w-2xl mx-auto font-medium">
            Drop your resume. Get your AI match score. One-click apply. 
            Stop guessing, start flexing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link 
              href="/signup" 
              className="px-8 py-4 bg-[#185FA5] text-white rounded-xl font-black text-lg border-2 border-black sticker-shadow hover:-translate-y-1 transition-all w-full sm:w-auto"
            >
              Get Started Free →
            </Link>
            <Link 
              href="/jobs" 
              className="px-8 py-4 bg-white text-[#185FA5] rounded-xl font-black text-lg border-2 border-[#185FA5] hover:bg-slate-50 sticker-shadow hover:-translate-y-1 transition-all w-full sm:w-auto"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════ COMPANIES MARQUEE ═══════ */}
      <section className="py-10 border-y-2 border-slate-200 bg-white overflow-hidden relative">
        <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-white to-transparent z-10"></div>
        <div className="absolute right-0 top-0 w-24 h-full bg-gradient-to-l from-white to-transparent z-10"></div>
        <p className="text-center font-bold text-slate-400 uppercase tracking-widest text-sm mb-6">Where our users land jobs</p>
        <div className="flex w-[200%] animate-marquee">
          <div className="flex w-1/2 justify-around items-center px-4">
            {["Google", "Stripe", "Notion", "Linear", "Figma", "Spotify", "Vercel", "Discord", "Razorpay", "Zomato", "Swiggy", "Cred"].map(company => (
              <span key={`1-${company}`} className="text-3xl font-black text-slate-300 mx-8">{company}</span>
            ))}
          </div>
          <div className="flex w-1/2 justify-around items-center px-4">
            {["Google", "Stripe", "Notion", "Linear", "Figma", "Spotify", "Vercel", "Discord", "Razorpay", "Zomato", "Swiggy", "Cred"].map(company => (
              <span key={`2-${company}`} className="text-3xl font-black text-slate-300 mx-8">{company}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section id="how-it-works" className="py-24 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black mb-4">How it works</h2>
          <p className="text-xl text-slate-500 font-medium max-w-2xl mx-auto">Three steps to your next role. No cap.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: "01", title: "Drop your resume", desc: "Our AI instantly parses your PDF—no more manual entry.", color: "bg-[#FFB5E8]", rotate: "rotate-[-2deg]" },
            { step: "02", title: "Get scored instantly", desc: "See your exact 0-100 match score for every open role.", color: "bg-[#AFF8D8]", rotate: "rotate-[3deg]" },
            { step: "03", title: "Apply & flex", desc: "Generate a custom cover letter and apply in one click.", color: "bg-[#FFFFB5]", rotate: "rotate-[-1deg]" }
          ].map((item, i) => (
            <div key={i} className={`${item.color} p-8 rounded-3xl border-4 border-black sticker-shadow ${item.rotate} hover:rotate-0 transition-transform duration-300 relative`}>
              <div className="w-16 h-16 bg-white border-2 border-black rounded-full flex items-center justify-center font-black text-2xl mb-6 shadow-[4px_4px_0_0_rgba(0,0,0,1)]">
                {item.step}
              </div>
              <h3 className="text-2xl font-bold mb-3">{item.title}</h3>
              <p className="text-slate-800 font-medium text-lg leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ STATS STICKERS ═══════ */}
      <section className="py-20 bg-[#0F172A] border-y-4 border-black overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-4 relative z-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { value: "10k+", label: "fresh jobs/week", color: "bg-[#FF9CEE]", tilt: "-rotate-6" },
            { value: "120+", label: "cities covered", color: "bg-[#6EB5FF]", tilt: "rotate-3" },
            { value: "98%", label: "match accuracy", color: "bg-[#B28DFF]", tilt: "-rotate-2" },
            { value: "0", label: "spam listings", color: "bg-[#AFF8D8]", tilt: "rotate-6" }
          ].map((stat, i) => (
            <div key={i} className={`flex flex-col items-center justify-center p-6 ${stat.color} rounded-2xl border-2 border-black sticker-shadow ${stat.tilt} hover:scale-105 transition-transform`}>
              <span className="text-4xl md:text-5xl font-black text-black">{stat.value}</span>
              <span className="text-sm md:text-lg font-bold text-black/80 mt-1 text-center">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ TESTIMONIALS ═══════ */}
      <section className="py-24 px-4 max-w-7xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-black text-center mb-16">Don't just take our word for it</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-4">
          {[
            { text: "Found job in 9 days. The match score is literally magic.", author: "@alex_codes", tilt: "rotate-[-4deg]" },
            { text: "Saved me from writing 200 applications. The AI cover letter generator is powerful.", author: "@sarah_designs", tilt: "rotate-[5deg]" },
            { text: "Finally a UI that doesn't feel like a spreadsheet. Got 3 interviews this week.", author: "@dev_jordan", tilt: "rotate-[-3deg]" }
          ].map((item, i) => (
            <div key={i} className={`bg-white p-8 rounded-3xl border-4 border-black sticker-shadow ${item.tilt} hover:rotate-0 transition-all duration-300`}>
              <div className="flex gap-1 mb-4 text-[#FF9CEE]">
                {[...Array(5)].map((_, j) => (
                  <svg key={j} width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="black" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                ))}
              </div>
              <p className="text-xl font-bold mb-6">&ldquo;{item.text}&rdquo;</p>
              <p className="font-black text-slate-500">{item.author}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ FAQ ═══════ */}
      <section id="faq" className="py-24 px-4 max-w-3xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-black text-center mb-12">Spilling the Tea (FAQ)</h2>
        <div className="space-y-4">
          {[
            { q: "Is it free?", a: "100% free for candidates. We only charge recruiters to post premium listings." },
            { q: "How does AI scoring work?", a: "We run your resume against the job description using Groq & Llama 3.1 to generate an honest 0-100 fit score." },
            { q: "Do recruiters see my profile?", a: "Only if you apply to their job or opt-in. Your data is yours." },
            { q: "Is it India-only?", a: "We currently index 120+ tier 1, 2, and 3 cities in India, plus global remote roles!" }
          ].map((faq, i) => (
            <details key={i} className="group bg-white rounded-2xl border-2 border-black sticker-shadow [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 font-bold text-xl cursor-pointer">
                {faq.q}
                <span className="transition group-open:rotate-180">
                  <svg fill="none" height="24" shapeRendering="geometricPrecision" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                </span>
              </summary>
              <p className="px-6 pb-6 text-lg text-slate-600 font-medium">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ═══════ FOOTER CTA ═══════ */}
      <footer className="py-24 bg-[#B28DFF] border-t-4 border-black text-center px-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,black_1px,transparent_1px)] [background-size:24px_24px]"></div>
        <div className="relative z-10 max-w-3xl mx-auto">
          <h2 className="text-5xl md:text-6xl font-black text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] mb-8">
            Ready to find your match?
          </h2>
          <Link 
            href="/signup" 
            className="inline-block px-10 py-5 bg-white text-black rounded-full font-black text-xl border-4 border-black sticker-shadow hover:scale-105 transition-transform"
          >
            Create Free Account
          </Link>
        </div>
      </footer>
    </div>
  );
}
