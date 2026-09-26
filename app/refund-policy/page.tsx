import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | VacancyServices",
  description: "Detailed cancellation, refund, and subscription management policy for VacancyServices.",
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-slate-700 leading-relaxed">
      <h1 className="text-3xl md:text-4xl font-black text-navy mb-4 tracking-tight">Cancellation &amp; Refund Policy</h1>
      <p className="text-sm font-semibold text-slate-400 mb-8">Last Updated: September 26, 2026</p>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-navy mb-2">1. Overview</h2>
          <p>
            At VacancyServices, we strive to deliver the highest quality job matching and recruitment platform. We understand that circumstances may arise where you need to request a refund or cancel a paid subscription. This Cancellation and Refund Policy outlines our procedures and timelines.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">2. Subscription Cancellation</h2>
          <p>
            Users can cancel their active subscriptions at any time through their account dashboard or by writing to our support team at lakshyadeep192@gmail.com. When you cancel:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Your account will retain access to the paid tier benefits until the end of your current paid billing period (e.g., end of the 1-month, 3-month, or 12-month cycle).</li>
            <li>No further automated renewals or recurring charges will be initiated following cancellation.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">3. Refund Eligibility</h2>
          <p>Refunds are considered under the following conditions:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li><strong>Billing Errors &amp; Duplicate Charges:</strong> In the event of technical glitches resulting in multiple charges for the same subscription period, a full refund for the duplicate transaction will be issued immediately upon verification.</li>
            <li><strong>Service Non-Delivery:</strong> If paid features (such as upgraded application quotas or AI match scoring) fail to activate due to platform system errors and cannot be resolved within 48 hours of reporting.</li>
            <li><strong>Cooling-off Period:</strong> If you request a refund within 48 hours of your initial subscription purchase and have utilized fewer than 5 job applications under the paid plan, you are eligible for a prorated or full refund.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">4. Non-Refundable Circumstances</h2>
          <p>Refunds will not be issued in cases where:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>The refund request is submitted after the applicable cooling-off period.</li>
            <li>The user has heavily utilized the quota limits of the subscription plan.</li>
            <li>An account has been suspended or terminated due to violations of our Terms of Service (e.g., fraudulent job postings, spamming, abuse).</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">5. Refund Processing Timeline</h2>
          <p>
            Approved refunds will be processed back to the original method of payment (credit card, debit card, UPI, or net banking) via our payment gateway partner (PayU).
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mt-3">
            <p className="font-semibold text-navy">
              Standard Processing Timeframe: 5 to 7 business days from the date of refund approval, depending on your issuing bank&rsquo;s clearing cycle.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">6. How to Request a Refund</h2>
          <p>
            To initiate a cancellation or refund inquiry, please provide your registered email address, transaction reference ID (from your payment confirmation or invoice), and reason for the request:
          </p>
          <p className="mt-2 font-semibold text-navy">
            Email: lakshyadeep192@gmail.com<br />
            Phone: +91 7321816546<br />
            Operating Hours: Monday – Saturday, 10:00 AM – 7:00 PM IST
          </p>
        </div>
      </section>
    </div>
  );
}
