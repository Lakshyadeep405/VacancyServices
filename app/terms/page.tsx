import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | VacancyServices",
  description: "Terms and conditions governing the use of VacancyServices job matching platform.",
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-slate-700 leading-relaxed">
      <h1 className="text-3xl md:text-4xl font-black text-navy mb-4 tracking-tight">Terms of Service</h1>
      <p className="text-sm font-semibold text-slate-400 mb-8">Last Updated: September 26, 2026</p>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-navy mb-2">1. Agreement to Terms</h2>
          <p>
            By accessing or using VacancyServices (the &ldquo;Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), accessible at vacancyservices.online or through any associated API, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not access the Platform.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">2. Eligibility & Accounts</h2>
          <p>
            To use our services, you must be at least 18 years old or possess legal parental or guardian consent. When you create an account, you must provide accurate, current, and complete information. You are responsible for safeguarding your password and session credentials. You agree to notify us immediately of any unauthorized use of your account.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">3. Services & AI Job Matching</h2>
          <p>
            VacancyServices provides resume parsing, algorithmic and AI-driven job scoring, and recruiter matching features. Match scores and compatibility summaries are generated algorithmically to assist your job search and do not guarantee an interview, employment offer, or hiring outcome.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">4. User Conduct & Acceptable Use</h2>
          <p>You agree not to:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Submit fraudulent, forged, or misleading resume information or credentials.</li>
            <li>Post spam, duplicate listings, or unauthorized recruitment notices.</li>
            <li>Attempt to bypass access controls, tamper with pricing or payment requests, or perform security probes.</li>
            <li>Scrape, automate bulk extraction, or reverse-engineer proprietary algorithms or datasets without explicit written permission.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">5. Subscriptions & Payments</h2>
          <p>
            Certain features (such as higher daily application limits, advanced AI match insights, and recruiter job listings) require paid subscriptions. Payments are securely processed through PayU or authorized gateway partners. Subscriptions are billed on the indicated billing cycle and are subject to our Cancellation &amp; Refund Policy.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">6. Intellectual Property</h2>
          <p>
            All content, features, and functionality of VacancyServices (excluding candidate-uploaded resumes and recruiter trademarks) are the exclusive property of VacancyServices and protected by international copyright, trademark, and other intellectual property laws.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">7. Limitation of Liability & Disclaimer</h2>
          <p>
            VacancyServices is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis. In no event shall VacancyServices, its officers, or developers be liable for any indirect, incidental, special, consequential, or punitive damages arising from the use of the platform.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">8. Governing Law & Dispute Resolution</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of India, without regard to its conflict of law provisions. Any legal action or proceeding arising under these Terms will be brought exclusively in the courts of New Delhi, India.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">9. Contact Information</h2>
          <p>
            For questions regarding these Terms of Service, contact us at:
          </p>
          <p className="mt-2 font-semibold text-navy">
            Email: lakshyadeep192@gmail.com<br />
            Phone: +91 7321816546
          </p>
        </div>
      </section>
    </div>
  );
}
