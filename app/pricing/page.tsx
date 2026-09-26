"use client";

import React, { useState, useEffect } from "react";
import { Check, Rocket, Zap, Sparkles, Star, Briefcase } from "@/components/Icons";
import { createClientComponentClient } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// ─── CANDIDATE PLANS ────────────────────────────────────────────────────────
const CANDIDATE_PLANS = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    numericAmount: "0",
    period: "",
    description: "Start your job search",
    features: [
      "5 job applications / day",
      "AI job matching",
      "Basic job filters",
      "Standard support",
    ],
    buttonText: "Current Plan",
    highlight: false,
    color: "slate",
    icon: "zap",
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹99",
    numericAmount: "99",
    period: "/month",
    description: "For active job seekers",
    features: [
      "20 job applications / day",
      "AI job scoring & ranking",
      "Advanced filters",
      "Priority email support",
      "Profile analytics",
    ],
    buttonText: "Upgrade to Pro",
    highlight: false,
    color: "electric",
    badge: null,
    icon: "rocket",
  },
  {
    id: "premium",
    name: "Premium",
    price: "₹199",
    numericAmount: "199",
    period: "/month",
    description: "Serious about your career",
    features: [
      "50 job applications / day",
      "All jobs AI scored",
      "Profile visibility boost",
      "Resume optimization tips",
      "Priority support",
    ],
    buttonText: "Go Premium",
    highlight: true,
    color: "navy",
    badge: "Most Popular",
    icon: "star",
  },
  {
    id: "ultra",
    name: "Ultra",
    price: "₹399",
    numericAmount: "399",
    period: "/month",
    description: "Unlimited applications",
    features: [
      "Unlimited job applications",
      "All AI features unlocked",
      "Direct recruiter chat",
      "Hidden job alerts",
      "Dedicated support",
    ],
    buttonText: "Go Ultra",
    highlight: false,
    color: "black",
    badge: null,
    icon: "sparkles",
  },
];

// ─── RECRUITER PLANS ─────────────────────────────────────────────────────────
const RECRUITER_PLANS = [
  {
    id: "recruiter_free",
    name: "Starter",
    price: "₹0",
    numericAmount: "0",
    period: "",
    description: "Try VacancyServices for hiring",
    features: [
      "1 free job post",
      "Up to 5 candidates can apply",
      "Basic candidate search",
      "AI match percentages",
    ],
    buttonText: "Current Plan",
    highlight: false,
    color: "slate",
    badge: null,
    icon: "zap",
  },
  {
    id: "recruiter_pro",
    name: "Business Pro",
    price: "₹1,999",
    numericAmount: "1999",
    period: "/month",
    description: "Scale your hiring pipeline",
    features: [
      "50 active job posts",
      "Unlimited candidates can apply",
      "AI candidate ranking & scoring",
      "Bulk candidate messaging",
      "Priority support",
    ],
    buttonText: "Get Business Pro",
    highlight: true,
    color: "electric",
    badge: "For High Growth",
    icon: "briefcase",
  },
];

const FAQ = [
  {
    q: "Can I cancel my subscription?",
    a: "Yes, you can cancel at any time. Your plan stays active until the end of the billing cycle.",
  },
  {
    q: "How do daily application limits work?",
    a: "Limits reset every midnight IST. Free users get 5/day, Pro 20/day, Premium 50/day, Ultra is unlimited.",
  },
  {
    q: "Is payment secure?",
    a: "All transactions are processed through PayU India — one of India's most trusted payment gateways.",
  },
  {
    q: "Are there hidden charges?",
    a: "No. Prices shown are all-inclusive. GST may apply as per government regulations.",
  },
  {
    q: "What happens after my 1 free recruiter post?",
    a: "After your free post (with 5-candidate limit), upgrade to Business Pro to unlock 50 posts with unlimited applicants.",
  },
  {
    q: "Can I switch plans?",
    a: "Yes. You can upgrade at any time. Downgrades take effect at the end of the current billing cycle.",
  },
];

function PlanIcon({ icon, className }: { icon: string; className?: string }) {
  const props = { size: 22, className };
  if (icon === "rocket") return <Rocket {...props} />;
  if (icon === "star") return <Star {...props} />;
  if (icon === "sparkles") return <Sparkles {...props} />;
  if (icon === "briefcase") return <Briefcase {...props} />;
  return <Zap {...props} />;
}

export default function PricingPage() {
  const [tab, setTab] = useState<"candidate" | "recruiter">("candidate");
  const [currentPlan, setCurrentPlan] = useState("free");
  const [userRole, setUserRole] = useState<"candidate" | "recruiter" | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const supabase = createClientComponentClient();
  const router = useRouter();

  useEffect(() => {
    async function fetchPlan() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      // Try candidate first
      const { data: candidate } = await supabase
        .from("candidates")
        .select("plan")
        .eq("user_id", session.user.id)
        .single();

      if (candidate) {
        setCurrentPlan(candidate.plan || "free");
        setUserRole("candidate");
        setTab("candidate");
        setLoading(false);
        return;
      }

      // Try recruiter
      const { data: recruiter } = await supabase
        .from("recruiters")
        .select("plan")
        .eq("user_id", session.user.id)
        .single();

      if (recruiter) {
        setCurrentPlan(recruiter.plan || "recruiter_free");
        setUserRole("recruiter");
        setTab("recruiter");
      }

      setLoading(false);
    }
    fetchPlan();
  }, [supabase]);

  const handleUpgrade = async (planId: string, amount: string, planName: string) => {
    if (planId === currentPlan || planId === "free" || planId === "recruiter_free") return;

    setUpgrading(planId);
    try {
      const res = await fetch("/api/payment/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, amount, planName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initiate payment");

      // Build PayU form and submit
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.payuUrl;

      for (const key in data.params) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = data.params[key];
        form.appendChild(input);
      }

      document.body.appendChild(form);
      form.submit();
    } catch (err: any) {
      alert("Payment failed to start: " + err.message);
      setUpgrading(null);
    }
  };

  const plans = tab === "candidate" ? CANDIDATE_PLANS : RECRUITER_PLANS;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-electric"></div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen pt-24 pb-24 px-6">
      <div className="max-w-6xl mx-auto">

        {/* ── Header ── */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-black text-navy mb-4 tracking-tight">
            Simple, transparent <span className="text-electric">pricing</span>
          </h1>
          <p className="text-slate-500 text-lg font-medium max-w-2xl mx-auto">
            Pay only for what you need. Cancel anytime. No hidden fees.
          </p>
        </div>

        {/* ── Tab Toggle ── */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
            <button
              onClick={() => setTab("candidate")}
              className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                tab === "candidate"
                  ? "bg-electric text-white shadow"
                  : "text-slate-500 hover:text-navy"
              }`}
            >
              👤 For Candidates
            </button>
            <button
              onClick={() => setTab("recruiter")}
              className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                tab === "recruiter"
                  ? "bg-electric text-white shadow"
                  : "text-slate-500 hover:text-navy"
              }`}
            >
              🏢 For Recruiters / HR
            </button>
          </div>
        </div>

        {/* ── Plan Cards ── */}
        <div
          className={`grid gap-6 ${
            tab === "candidate"
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto"
          }`}
        >
          {plans.map((plan) => {
            const isCurrentPlan = currentPlan === plan.id;
            const isFree = plan.numericAmount === "0";

            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-[28px] p-7 flex flex-col transition-all duration-300 border ${
                  plan.highlight
                    ? "border-electric ring-2 ring-electric/20 shadow-[0_20px_50px_rgba(0,102,255,0.12)] scale-[1.03] z-10"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-xl"
                }`}
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-electric text-white px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest shadow-lg whitespace-nowrap">
                    {plan.badge}
                  </div>
                )}

                {/* Icon + Name */}
                <div className="mb-6">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${
                      isFree
                        ? "bg-slate-100 text-slate-500"
                        : plan.highlight
                        ? "bg-electric/10 text-electric"
                        : "bg-navy/10 text-navy"
                    }`}
                  >
                    <PlanIcon icon={plan.icon} />
                  </div>
                  <h3 className="text-xl font-extrabold text-navy">{plan.name}</h3>
                  <p className="text-slate-400 text-sm font-semibold mt-0.5">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-navy">{plan.price}</span>
                    {plan.period && (
                      <span className="text-slate-400 font-bold text-sm">{plan.period}</span>
                    )}
                  </div>
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-green-50 flex items-center justify-center">
                        <Check size={11} className="text-green-500" strokeWidth={3} />
                      </div>
                      <span className="text-sm font-semibold text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  onClick={() => handleUpgrade(plan.id, plan.numericAmount, plan.name)}
                  disabled={isCurrentPlan || isFree || upgrading !== null}
                  className={`w-full py-3.5 rounded-2xl font-black text-sm transition-all ${
                    isCurrentPlan
                      ? "bg-slate-100 text-slate-400 cursor-default"
                      : isFree
                      ? "bg-slate-100 text-slate-400 cursor-default"
                      : plan.highlight
                      ? "bg-electric text-white hover:bg-blue-700 shadow-lg shadow-electric/25 hover:scale-[1.02]"
                      : "bg-navy text-white hover:bg-[#1a2530] hover:scale-[1.02]"
                  }`}
                >
                  {upgrading === plan.id ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Redirecting to PayU...
                    </div>
                  ) : isCurrentPlan ? (
                    "✓ CURRENT PLAN"
                  ) : (
                    plan.buttonText
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* ── Recruiter Notice ── */}
        {tab === "recruiter" && (
          <div className="mt-8 max-w-3xl mx-auto bg-amber-50 border border-amber-200 rounded-2xl p-5 flex gap-4 items-start">
            <span className="text-2xl">💡</span>
            <div>
              <p className="font-bold text-amber-800 text-sm">How the free recruiter post works</p>
              <p className="text-amber-700 text-sm mt-1">
                Your first job post is completely free — but only <strong>5 candidates</strong> can apply to it.
                Once you upgrade to <strong>Business Pro (₹1,999/month)</strong>, you unlock up to{" "}
                <strong>50 concurrent job posts</strong> with <strong>unlimited candidates</strong> applying to each.
              </p>
            </div>
          </div>
        )}

        {/* ── FAQ ── */}
        <div className="mt-24 border-t border-slate-200 pt-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-navy">Frequently Asked Questions</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-8 max-w-4xl mx-auto">
            {FAQ.map((item, i) => (
              <div key={i}>
                <h4 className="font-bold text-navy mb-1.5 text-sm">{item.q}</h4>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Money-back note ── */}
        <div className="mt-16 text-center">
          <p className="text-slate-400 text-sm font-medium">
            🔒 Secure payments via{" "}
            <span className="font-bold text-slate-600">PayU India</span> &nbsp;·&nbsp; All plans are
            monthly &nbsp;·&nbsp; Cancel anytime
          </p>
        </div>
      </div>
    </div>
  );
}
