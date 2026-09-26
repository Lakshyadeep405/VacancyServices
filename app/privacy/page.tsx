import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | VacancyServices",
  description: "Learn how VacancyServices collects, uses, protects, and handles candidate and recruiter data under applicable data protection laws.",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-slate-700 leading-relaxed">
      <h1 className="text-3xl md:text-4xl font-black text-navy mb-4 tracking-tight">Privacy Policy</h1>
      <p className="text-sm font-semibold text-slate-400 mb-8">Last Updated: September 26, 2026</p>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-navy mb-2">1. Overview & Commitment</h2>
          <p>
            VacancyServices (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to protecting the privacy of candidates and recruiters. This Privacy Policy explains our data collection, processing, storage, and retention practices in compliance with the Digital Personal Data Protection (DPDP) Act, 2023 and other applicable data privacy regulations.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">2. Information We Collect</h2>
          <p>We collect information necessary to provide job matching, resume analysis, and recruitment services:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li><strong>Account Data:</strong> Name, email address, authentication credentials, and user role.</li>
            <li><strong>Candidate Profiles:</strong> Resume documents (PDF), extracted work experience, skills, college/education history, CGPA, target cities, and job categories.</li>
            <li><strong>Recruiter Data:</strong> Company name, official contact details, job listings, and hiring requirements.</li>
            <li><strong>Transactional Data:</strong> Payment transaction identifiers, subscription status, plan durations, and billing records (processed via PCI-DSS compliant partner PayU; we do not store full card numbers or CVVs).</li>
            <li><strong>Usage & Telemetry:</strong> Log data, browser headers, IP addresses, and interaction metrics to safeguard against abuse and optimize system performance.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">3. How We Use Your Data</h2>
          <p>We process your personal information for specific, lawful purposes:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>To match candidate resumes with job openings and calculate match scores.</li>
            <li>To transmit applications to recruiters when candidates explicitly choose to apply.</li>
            <li>To enforce plan usage quotas and verify subscription entitlements.</li>
            <li>To detect, prevent, and remediate platform abuse, spam, and security vulnerabilities.</li>
            <li>To communicate transactional alerts, account verifications, and customer support responses.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">4. Access Controls & Disclosure</h2>
          <p>
            Candidate profile details and resumes are only accessible to verified recruiters when the candidate has actively submitted an application to that recruiter&rsquo;s job posting. We do not sell or rent personal information to third-party data brokers or marketing networks.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">5. Data Storage, Security & Retention</h2>
          <p>
            Your data is stored in secured databases with encryption in transit (TLS 1.3) and at rest (AES-256). We enforce Row Level Security (RLS) and strict identity verification on all database queries. Data is retained for as long as your account remains active or as required by statutory record-keeping obligations.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">6. Your Rights Under DPDP Act 2023</h2>
          <p>As a data principal, you have the right to:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Access a summary of your personal data processed by the platform.</li>
            <li>Request correction or updating of inaccurate personal data.</li>
            <li>Request erasure of your resume, profile data, or entire account.</li>
            <li>Withdraw consent for optional data processing operations.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-navy mb-2">7. Grievance Officer & Contact</h2>
          <p>
            For privacy inquiries, data access, or deletion requests, you may contact our Grievance Officer:
          </p>
          <p className="mt-2 font-semibold text-navy">
            Grievance Officer: Lakshyadeep<br />
            Email: lakshyadeep192@gmail.com<br />
            Phone: +91 7321816546
          </p>
        </div>
      </section>
    </div>
  );
}
