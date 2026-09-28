import type { Metadata } from "next";
import Link from "next/link";
import { RefreshCw, CheckCircle2, Clock, XCircle, ShieldCheck, Mail, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | VacancyServices",
  description: "Official cancellation and refund policy for VacancyServices job matching subscriptions and paid services.",
};

export default function RefundPolicyPage() {
  const lastUpdated = "September 29, 2026";

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Card */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200/80 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-4">
            <RefreshCw size={14} /> Consumer Protection Policy
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-navy tracking-tight mb-4">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="text-sm font-semibold text-slate-400">
            Last Updated: {lastUpdated} &bull; Effective Date: September 29, 2026
          </p>
          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-500 leading-relaxed">
            At VacancyServices (&ldquo;Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), we are committed to transparent, reliable, and fair service delivery for candidates and recruiters. This Cancellation and Refund Policy clearly outlines your rights regarding subscription cancellations, refund eligibility, and settlement timelines.
          </div>
        </div>

        {/* Content Body */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200/80 space-y-10 text-slate-600 text-sm md:text-base leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">1</span>
              Digital Services &amp; Subscriptions
            </h2>
            <p>
              VacancyServices provides digital, cloud-based software services including AI-powered resume parsing, daily job application quotas, candidate-job match scoring, and recruiter hiring workspaces. Because our services deliver immediate digital access upon activation, cancellations and refunds are governed by the terms specified below.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">2</span>
              Subscription Cancellation Policy
            </h2>
            <p>
              You have the right to cancel your paid subscription plan at any time through your account settings or by contacting customer support:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <h3 className="font-bold text-navy mb-2 flex items-center gap-2 text-sm md:text-base">
                  <CheckCircle2 size={18} className="text-emerald-500" />
                  Access Until Expiration
                </h3>
                <p className="text-xs md:text-sm text-slate-500">
                  Upon cancellation, your subscription tier benefits (such as application limits and AI scores) will remain active until the conclusion of your current prepaid billing cycle.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <h3 className="font-bold text-navy mb-2 flex items-center gap-2 text-sm md:text-base">
                  <XCircle size={18} className="text-rose-500" />
                  No Unsolicited Renewals
                </h3>
                <p className="text-xs md:text-sm text-slate-500">
                  Following cancellation, your payment method will not be debited for subsequent billing cycles. Your account will automatically revert to the Free tier after expiration.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">3</span>
              Refund Eligibility Criteria
            </h2>
            <p>Refund requests are evaluated under the following verified circumstances:</p>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-navy text-sm">Duplicate or Erroneous Transactions</h4>
                  <p className="text-xs md:text-sm text-slate-500">
                    If technical issues or gateway anomalies result in multiple debits for the same plan, the duplicate amount will be refunded in full immediately upon verification.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-navy text-sm">System Outage &amp; Non-Delivery of Paid Features</h4>
                  <p className="text-xs md:text-sm text-slate-500">
                    If paid features (e.g., plan quota upgrade or applicant tracking) fail to activate due to platform defects and our technical team cannot resolve the issue within 48 hours of notification.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-navy text-sm">Cooling-Off Period (24-Hour Guarantee)</h4>
                  <p className="text-xs md:text-sm text-slate-500">
                    If you submit a written refund request within 24 hours of your initial subscription purchase and have submitted 3 or fewer job applications under the paid plan, you are eligible for a 100% full refund.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">4</span>
              Non-Refundable Circumstances
            </h2>
            <p>Refunds will not be approved under the following conditions:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Requests submitted after the expiration of the 24-hour cooling-off window.</li>
              <li>Subscriptions where the applicant or recruiter has substantially consumed allocated quotas (e.g., over 3 applications submitted or recruiter job posted).</li>
              <li>Dissatisfaction with job matching outcomes or failure to receive interview invitations (as job match scoring is an advisory tool, not an employment guarantee).</li>
              <li>Accounts suspended, restricted, or terminated due to violations of our <Link href="/terms" className="text-blue-600 font-semibold hover:underline">Terms of Service</Link> (including fraudulent resumes, spamming, or security tampering).</li>
            </ul>
          </section>

          {/* Section 5 - PAYU CRITICAL REQUIREMENT */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">5</span>
              Refund Processing Timeline
            </h2>
            <p>
              Once your refund request is received and approved by our support team, the credit will be initiated back to your original source of payment (Credit Card, Debit Card, Net Banking, or UPI) through our payment gateway partner, PayU Payments Private Limited.
            </p>

            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-5 flex items-start gap-4">
              <Clock size={24} className="text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-navy text-sm md:text-base">
                  Standard Bank Settlement Window: 5 to 7 Business Days
                </h4>
                <p className="text-xs md:text-sm text-slate-600 mt-1">
                  Refunds are credited to the original payment source within <strong>5 to 7 working days</strong> from the date of refund approval, depending on your issuing bank&rsquo;s internal processing cycles.
                </p>
              </div>
            </div>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-black text-navy tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-black">6</span>
              How to Submit a Cancellation or Refund Request
            </h2>
            <p>
              To request a refund or report a billing concern, please contact our support desk with your registered account email and transaction reference ID:
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Mail size={16} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-semibold uppercase">Email Support</span>
                  <a href="mailto:support@vacancyservices.com" className="font-bold text-navy hover:text-blue-600 transition-colors">
                    support@vacancyservices.com / lakshyadeep192@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Phone size={16} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-semibold uppercase">Customer Care Contact</span>
                  <a href="tel:+917321816546" className="font-bold text-navy hover:text-blue-600 transition-colors">
                    +91 7321816546
                  </a>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/70 text-xs text-slate-500">
                <p><strong>Operating Support Hours:</strong> Monday through Saturday, 10:00 AM – 7:00 PM IST</p>
                <p className="mt-1">All refund requests are acknowledged within 24 hours with an investigation ticket number.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
