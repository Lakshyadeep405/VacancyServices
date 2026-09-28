import type { Metadata } from "next";
import Link from "next/link";
import { Shield, FileText, CheckCircle, AlertCircle, HelpCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions | VacancyServices",
  description: "Terms and conditions governing the use of VacancyServices job matching and recruitment platform.",
};

export default function TermsPage() {
  const lastUpdated = "September 29, 2026";

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Card */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200/80 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-4">
            <FileText size={14} /> Legal Documentation
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-navy tracking-tight mb-4">
            Terms and Conditions
          </h1>
          <p className="text-sm font-semibold text-slate-400">
            Last Updated: {lastUpdated} &bull; Effective Date: September 29, 2026
          </p>
          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-500 leading-relaxed">
            Please read these Terms and Conditions (&ldquo;Terms&rdquo;) carefully before using the VacancyServices website, mobile interfaces, and digital APIs (&ldquo;Platform&rdquo; or &ldquo;Service&rdquo;), operated by VacancyServices (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), accessible at{" "}
            <Link href="/" className="text-blue-600 font-bold hover:underline">
              https://vacancyservices.com
            </Link>.
          </div>
        </div>

        {/* Content Body */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200/80 space-y-10 text-slate-600 text-sm md:text-base leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">1</span>
              Acceptance of Terms
            </h2>
            <p>
              By accessing, browsing, registering for, or using our Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy. If you do not agree with any part of these Terms, you must discontinue your use of our Platform immediately.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">2</span>
              Eligibility and Account Registration
            </h2>
            <p>
              You must be at least 18 years of age or possess legal parental/guardian consent to use this Platform. When creating an account:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>You agree to provide true, accurate, current, and complete credentials during signup and onboarding.</li>
              <li>You are solely responsible for maintaining the confidentiality of your account credentials, login cookies, and password.</li>
              <li>You agree to notify us immediately at <span className="font-semibold text-navy">support@vacancyservices.com</span> upon discovering any unauthorized account usage or security compromise.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">3</span>
              Nature of Services and AI Disclaimer
            </h2>
            <p>
              VacancyServices operates an online job portal and algorithmic career matching engine. Features include automated resume parsing, AI-powered skill extraction, algorithmic job compatibility scoring, and recruiter applicant tracking.
            </p>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-900 text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle size={16} className="text-amber-600" />
                No Employment Guarantee
              </div>
              <p>
                Compatibility scores, skill highlights, and job recommendations are algorithmic aids designed to optimize the search process. VacancyServices does not guarantee interviews, employment offers, background verification, or hiring results from recruiters.
              </p>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">4</span>
              User Obligations and Acceptable Use
            </h2>
            <p>Users agree to strictly refrain from the following prohibited activities:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Submitting fraudulent, fabricated, or forged resumes, certifications, or identity documentation.</li>
              <li>Posting duplicate, spam, misleading, non-existent, or pyramid/commission-only recruitment notices.</li>
              <li>Automated scraping, crawling, or extracting platform data, applicant records, or job listings without express written permission.</li>
              <li>Attempting to bypass authentication, manipulate payment parameters, exploit PostgREST RPC endpoints, or perform unauthorized security probes.</li>
              <li>Using discriminatory, offensive, abusive, or unlawful language in job posts or communication.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">5</span>
              Subscriptions, Payments, and Billing
            </h2>
            <p>
              Certain advanced platform capabilities (such as increased daily job application quotas, AI resume enhancements, and recruiter posting privileges) require paid subscriptions.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Pricing &amp; Currency:</strong> All prices are displayed and charged in Indian Rupees (INR), inclusive of applicable goods and services taxes unless stated otherwise.</li>
              <li><strong>Payment Processing:</strong> Transactions are securely processed through RBI-authorized payment aggregators (including PayU). We do not store sensitive debit/credit card numbers or CVVs on our servers.</li>
              <li><strong>Billing Cycle:</strong> Plans are activated immediately upon successful payment confirmation from our gateway and are valid for the purchased tenure (e.g., 30 days, 90 days, or 365 days).</li>
              <li><strong>Cancellations &amp; Refunds:</strong> All payments are subject to our dedicated <Link href="/refund-policy" className="text-blue-600 font-bold hover:underline">Cancellation &amp; Refund Policy</Link>.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">6</span>
              Intellectual Property Rights
            </h2>
            <p>
              All software, source code, UI designs, proprietary matching algorithms, logos, and trademarks on VacancyServices are the exclusive intellectual property of VacancyServices. Candidates and recruiters retain ownership of their personal resumes, trademarks, and job post texts while granting VacancyServices a non-exclusive license to display and process them for service delivery.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">7</span>
              Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by applicable Indian laws, VacancyServices, its founders, directors, and employees shall not be liable for any indirect, punitive, consequential, or incidental damages, loss of profits, data corruption, or inability to access services arising from platform downtime, cyber incidents, or employment disputes between candidates and employers.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">8</span>
              Governing Law and Dispute Resolution
            </h2>
            <p>
              These Terms shall be interpreted and governed in accordance with the laws of the Republic of India. Any claims, legal actions, or disputes arising out of or in connection with these Terms shall be subject to the exclusive jurisdiction of the competent courts located in New Delhi / Bihar, India.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center text-sm font-black">9</span>
              Grievance Officer &amp; Contact Information
            </h2>
            <p>
              In accordance with the Information Technology Act, 2000 and rules made thereunder, user grievances can be submitted to our designated Grievance Officer:
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mt-4 space-y-2 text-sm">
              <p className="font-bold text-navy text-base">VacancyServices Grievance &amp; Legal Desk</p>
              <p><span className="font-semibold text-slate-700">Official Email:</span> support@vacancyservices.com / lakshyadeep192@gmail.com</p>
              <p><span className="font-semibold text-slate-700">Contact Telephone:</span> +91 7321816546</p>
              <p><span className="font-semibold text-slate-700">Operational Hours:</span> Monday – Saturday, 10:00 AM – 7:00 PM IST</p>
              <p><span className="font-semibold text-slate-700">Resolution Window:</span> Inquiries acknowledged within 24 hours, resolved within 15 business days.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
