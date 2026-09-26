import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Calendar, FileText, GraduationCap, Briefcase, CheckCircle2 } from "@/components/Icons";
import { redirect } from "next/navigation";
import { sanitizeApplyUrl } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export default async function CandidateProfilePage({ params }: { params: { candidateId: string } }) {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  // 1. Authenticate Recruiter
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: recruiter } = await supabase
    .from("recruiters")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!recruiter) redirect("/recruiter/onboarding");

  // 2. Authorization check: Ensure candidate applied to at least one job posted by this recruiter
  const { data: application } = await supabase
    .from("job_applications")
    .select(`
      id,
      jobs!inner(recruiter_id)
    `)
    .eq("candidate_id", params.candidateId)
    .eq("jobs.recruiter_id", recruiter.id)
    .limit(1)
    .maybeSingle();

  if (!application) {
    return (
      <div className="p-8 text-center mt-20 max-w-md mx-auto">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 font-black text-2xl">
          !
        </div>
        <h2 className="text-2xl font-bold text-navy">Profile Unavailable</h2>
        <p className="text-slate-500 mt-2 font-medium text-sm">
          Recruiters can only view full profiles of candidates who have actively submitted applications to their job postings.
        </p>
        <Link href="/recruiter/jobs" className="text-electric mt-6 inline-block font-bold hover:underline">
          Back to My Jobs
        </Link>
      </div>
    );
  }

  // 3. Fetch Candidate with User data
  // We join users to get full_name and email
  const { data: candidate, error } = await supabase
    .from("candidates")
    .select(`
      *,
      users (
        full_name,
        email
      )
    `)
    .eq("id", params.candidateId)
    .single();

  if (error || !candidate) {
    return (
      <div className="p-8 text-center mt-20">
        <h2 className="text-2xl font-bold text-navy">Candidate Not Found</h2>
        <Link href="/recruiter/jobs" className="text-electric mt-4 inline-block font-bold">Back to Dashboard</Link>
      </div>
    );
  }

  const candidateData = {
    ...candidate,
    full_name: candidate.users?.full_name || "Unknown Candidate",
    email: candidate.users?.email || "",
  };

  const safeResumeUrl = candidateData.resume_url ? sanitizeApplyUrl(candidateData.resume_url) : null;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <Link 
        href="/recruiter/jobs"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800 mb-8 transition-colors"
      >
        <ArrowLeft size={16} /> Back to My Jobs
      </Link>

      <div className="space-y-8">
        {/* Profile Header */}
        <div className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-xl flex flex-col md:flex-row items-center gap-10">
          <div className="w-32 h-32 bg-light rounded-[32px] flex items-center justify-center text-4xl font-black text-electric shadow-inner">
            {candidateData.full_name.charAt(0)}
          </div>
          <div className="text-center md:text-left space-y-2">
            <h1 className="text-4xl font-black text-navy tracking-tight">{candidateData.full_name}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-slate-500 font-bold text-sm">
              <span className="flex items-center gap-1.5"><Mail size={16} className="text-slate-300"/> {candidateData.email}</span>
              <span className="flex items-center gap-1.5"><MapPin size={16} className="text-slate-300"/> {candidateData.city || "Not Specified"}</span>
              <span className="flex items-center gap-1.5"><Calendar size={16} className="text-slate-300"/> {candidateData.experience_years || 0} Years Experience</span>
            </div>
            <div className="pt-4 flex justify-center md:justify-start gap-3">
               {safeResumeUrl ? (
                 <a 
                   href={safeResumeUrl} 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="bg-navy text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-navy/20"
                 >
                   <FileText size={16} /> View Resume
                 </a>
               ) : (
                 <span className="text-slate-400 text-sm font-bold italic">No Resume Uploaded</span>
               )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Details Column */}
          <div className="md:col-span-2 space-y-8">
            {/* About / Summary */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <h3 className="text-xl font-bold text-navy mb-6 flex items-center gap-2">
                  <Briefcase size={20} className="text-electric" /> Professional Summary
                </h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Candidate has {candidateData.experience_years || "zero"} years of professional experience{candidateData.city ? ` and is based in ${candidateData.city}` : ""}. 
                  They are currently exploring opportunities that match their specialized skill set.
                </p>
            </div>

            {/* Skills */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <h3 className="text-xl font-bold text-navy mb-6 flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-electric" /> Core Competencies
                </h3>
                <div className="flex flex-wrap gap-3">
                  {(candidateData.resume_skills || []).length > 0 ? (
                    candidateData.resume_skills.map((skill: string, i: number) => (
                      <span key={i} className="bg-light text-navy px-4 py-2 rounded-xl text-sm font-bold border border-slate-100">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 italic font-medium">No skills extracted yet.</span>
                  )}
                </div>
            </div>
          </div>

          {/* Sidebar Column */}
          <div className="space-y-8">
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-lg font-bold text-navy flex items-center gap-2">
                  <GraduationCap size={20} className="text-electric" /> Education
                </h3>
                <div className="space-y-1">
                   <p className="font-extrabold text-slate-800">{candidateData.college || "University Not Specified"}</p>
                   {candidateData.cgpa && <p className="text-sm font-bold text-slate-500">CGPA: {candidateData.cgpa}</p>}
                </div>
            </div>

            <div className="bg-electric p-8 rounded-[32px] text-white shadow-xl shadow-electric/20 space-y-4">
                <h3 className="text-lg font-black tracking-tight">Direct Action</h3>
                <p className="text-xs font-bold text-white/80 leading-relaxed">Interested in this candidate? You can reach out to them directly via email.</p>
                <a href={`mailto:${candidateData.email}`} className="block w-full bg-white text-electric text-center py-3 rounded-xl font-bold text-sm shadow-inner transition-transform hover:scale-105">
                  Send Email
                </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
