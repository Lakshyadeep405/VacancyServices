import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getPersonalProfile, isPersonalMode } from "@/lib/personal-store";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  if (isPersonalMode()) {
    const candidate = getPersonalProfile();
    return (
      <div className="bg-light min-h-screen pb-20">
        <div className="w-full bg-navy text-white py-6 sm:py-12 px-4 shadow-xs mb-6 sm:mb-8">
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold mb-1 sm:mb-2 tracking-tight">Master Personal Profile</h1>
              <p className="text-slate-300 text-xs sm:text-base font-medium">{candidate.email || candidate.location}</p>
            </div>
            <Link
              href="/autopilot"
              className="inline-flex items-center justify-center gap-2 bg-[#00E599] hover:bg-[#00cf89] text-slate-900 px-5 sm:px-6 py-2.5 rounded-xl text-sm font-black transition-colors w-full sm:w-auto text-center"
            >
              Edit Profile & Answers in Autopilot
            </Link>
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><span className="text-xs font-bold text-slate-400 uppercase">Name</span><p className="font-bold text-navy">{candidate.name || "Not set"}</p></div>
              <div><span className="text-xs font-bold text-slate-400 uppercase">Phone</span><p className="font-bold text-navy">{candidate.phone || "Not set"}</p></div>
              <div><span className="text-xs font-bold text-slate-400 uppercase">Location</span><p className="font-bold text-navy">{candidate.location}</p></div>
              <div><span className="text-xs font-bold text-slate-400 uppercase">Headline</span><p className="font-bold text-navy">{candidate.headline || "Not set"}</p></div>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase block mb-2">Skills ({candidate.skills.length})</span>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((s, i) => (
                  <span key={i} className="bg-electric/10 text-electric px-3 py-1 rounded-md text-xs font-bold">{s}</span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase block mb-2">Master Resume Context</span>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 max-h-64 overflow-y-auto font-mono text-xs text-slate-600 whitespace-pre-wrap">
                {candidate.resume_text || "No base resume uploaded yet. Open Autopilot to upload your PDF."}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: candidate } = await supabase
    .from("candidates")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!candidate) redirect("/onboarding");

  return (
    <div className="bg-light min-h-screen pb-20">
      <div className="w-full bg-navy text-white py-6 sm:py-12 px-4 shadow-xs mb-6 sm:mb-8">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold mb-1 sm:mb-2 tracking-tight">Your Profile</h1>
            <p className="text-slate-300 text-xs sm:text-base font-medium break-all">{user.email}</p>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white px-5 sm:px-6 py-2.5 rounded-xl border border-white/10 text-sm font-semibold transition-colors w-full sm:w-auto text-center"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            Edit Profile
          </Link>
        </div>
      </div>
      
      <div className="max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 sm:p-8">
              <h2 className="text-xl font-bold text-navy mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
                <svg className="w-6 h-6 text-electric" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>
                Professional Details
              </h2>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Full Name</label>
                    <p className="text-navy font-semibold text-lg">{candidate.name || "Not provided"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Phone Number</label>
                    <p className="text-navy font-semibold text-lg">{candidate.phone || "Not provided"}</p>
                  </div>
                </div>
                
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Resume Configuration</label>
                  {candidate.resume_url ? (
                     <div className="flex items-center gap-3 bg-green-50 text-green-700 p-4 rounded-xl border border-green-100">
                       <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                       <span className="font-semibold">Resume uploaded and active for AI matchmaking</span>
                     </div>
                   ) : (
                     <div className="flex items-center gap-3 bg-yellow-50 text-yellow-700 p-4 rounded-xl border border-yellow-200">
                       <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                       <span className="font-medium">Missing Resume. Jobs won't be scored.</span>
                     </div>
                   )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
               <h2 className="text-xl font-bold text-navy mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
                 <svg className="w-6 h-6 text-electric" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                 Parsable Context
               </h2>
               <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 max-h-64 overflow-y-auto font-mono text-sm text-slate-500 whitespace-pre-wrap">
                 {candidate.resume_text ? candidate.resume_text.substring(0, 500) + "...\n\n[Truncated for view]" : "No parsed resume text available. Please update your profile by uploading a clean PDF."}
               </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
              <h2 className="text-lg font-bold text-navy mb-4 border-b border-slate-100 pb-3">Preferences</h2>
              
              <div className="mb-6">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-3">Job Categories</label>
                <div className="flex flex-wrap gap-2">
                  {candidate.preferred_categories && candidate.preferred_categories.length > 0 ? (
                    candidate.preferred_categories.map((cat: string, i: number) => (
                      <span key={i} className="bg-electric/10 text-electric px-3 py-1.5 rounded-md text-sm font-semibold border border-electric/20">{cat}</span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500 italic">None selected</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
