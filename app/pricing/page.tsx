"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@/lib/supabase";
import { Check, Zap, Rocket, Star, Sparkles, HelpCircle } from "lucide-react";
import Link from "next/link";

// ─── CANDIDATE PLANS ────────────────────────────────────────────────────────
const CANDIDATE_PLANS = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    numericAmount: "0",
    period: "/month",
    description: "Essential tools to kick off your job search",
    features: [
      "5 applications per day",
      "Basic AI Resume match scores",
      "Community support",
      "Standard job search & filters",
    ],
    buttonText: "Current Plan",
    highlight: false,
    color: "slate",
    badge: null,
    icon: "zap",
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹199",
    numericAmount: "199",
    period: "/month",
    description: "For active job seekers who want daily momentum",
    features: [
      "20 applications per day",
      "Detailed AI match breakdown",
      "Skills gap analysis per job",
      "AI Cover Letter Generator (10/day)",
      "Email support",
    ],
    buttonText: "Upgrade to Pro",
    highlight: false,
    color: "blue",
    badge: "Most Popular",
    icon: "rocket",
  },
  {
    id: "premium",
    name: "Premium",
    price: "₹499",
    numericAmount: "499",
    period: "/month",
    description: "Maximum visibility and AI acceleration",
    features: [
      "50 applications per day",
      "Unlimited AI Resume Scoring",
      "Unlimited AI Cover Letters",
      "Interview prep questions per job",
      "Application Tracker sync",
      "Priority email support",
    ],
    buttonText: "Get Premium",
    highlight: true,
    color: "electric",
    badge: "Best Value",
    icon: "star",
  },
  {
    id: "ultra",
    name: "Ultra",
    price: "₹999",
    numericAmount: "999",
    period: "/month",
    description: "Unlimited power for high-frequency applicants",
    features: [
      "Unlimited applications per day",
      "All Premium features included",
      "Auto-fill job applications",
      "Direct recruiter contact finder",
      "1-on-1 resume review feedback",
      "24/7 VIP priority support",
    ],
    buttonText: "Go Ultra",
    highlight: false,
    color: "purple",
    badge: "Power User",
    icon: "sparkles",
  },
];

const FAQ = [
  {
    q: "Can I cancel my subscription?",
    a: "Yes, you can cancel at any time. Your plan stays active until the end of the current billing cycle.",
  },
  {
    q: "How do daily application limits work?",
    a: "Limits reset every midnight IST. Free users get 5/day, Pro 20/day, Premium 50/day, and Ultra is unlimited.",
  },
  {
    q: "Is payment secure?",
    a: "All transactions are processed through PayU India — an RBI-authorized, 256-bit encrypted payment gateway.",
  },
  {
    q: "Are there hidden charges?",
    a: "No. Prices shown are all-inclusive. You will never be billed for unexpected surcharges.",
  },
  {
    q: "Can I switch or upgrade plans?",
    a: "Yes. You can upgrade at any time to immediately expand your application quota and AI features.",
  },
];

function PlanIcon({ icon, className }: { icon: string; className?: string }) {
  const props = { size: 22, className };
  if (icon === "rocket") return <Rocket {...props} />;
  if (icon === "star") return <Star {...props} />;
  if (icon === "sparkles") return <Sparkles {...props} />;
  return <Zap {...props} />;
}

export default function PricingPage() {
  const [currentPlan, setCurrentPlan] = useState("free");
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

      const { data: candidate } = await supabase
        .from("candidates")
        .select("plan")
        .eq("user_id", session.user.id)
        .single();

      if (candidate) {
        setCurrentPlan(candidate.plan || "free");
      }

      setLoading(false);
    }
    fetchPlan();
  }, [supabase]);

  const handleUpgrade = async (planId: string, amount: string, planName: string) => {
    if (planId === currentPlan || planId === "free") return;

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

  const plans = CANDIDATE_PLANS;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-electric"></div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen pt-16 sm:pt-24 pb-16 sm:pb-24 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        {/* ── Header ── */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-3 sm:mb-4">
            <Zap size={14} /> Accelerate Your Career
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-navy mb-3 sm:mb-4 tracking-tight">
            Simple, transparent <span className="text-electric">pricing</span>
          </h1>
          <p className="text-slate-500 text-base sm:text-lg font-medium max-w-2xl mx-auto px-2 sm:px-0">
            Choose the plan that fits your job search. Cancel anytime. No hidden fees.
          </p>
        </div>

        {/* ── Plan Cards ── */}
        <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const isCurrentPlan = currentPlan === plan.id;
            const isFree = plan.numericAmount === "0";

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-5 sm:p-7 flex flex-col transition-all duration-300 ${
                  plan.highlight
                    ? "bg-white border-2 border-electric shadow-xl shadow-electric/10 sm:scale-[1.02]"
                    : "bg-white border border-slate-200/80 shadow-xs hover:shadow-md"
                }`}
              >
                {/* Badge */}
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-1/2 -translate-x-1/2 text-[11px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full text-white shadow-sm ${
                      plan.highlight ? "bg-electric" : "bg-navy"
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                {/* Plan Header */}
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                      plan.highlight
                        ? "bg-electric text-white shadow-sm shadow-electric/30"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <PlanIcon icon={plan.icon} />
                  </div>
                  <div>
                    <h3 className="font-black text-navy text-lg">{plan.name}</h3>
                    <p className="text-xs text-slate-400 font-medium">{plan.period.replace("/", "") || "Forever"}</p>
                  </div>
                </div>

                {/* Price */}
                <div className="mb-4">
                  <span className="text-4xl font-black text-navy">{plan.price}</span>
                  <span className="text-slate-400 font-semibold text-sm">{plan.period}</span>
                </div>

                <p className="text-xs text-slate-500 mb-6 leading-relaxed min-h-[36px]">
                  {plan.description}
                </p>

                {/* Features */}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs font-semibold text-slate-600">
                      <div className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  onClick={() => handleUpgrade(plan.id, plan.numericAmount, plan.name)}
                  disabled={isCurrentPlan || isFree || upgrading === plan.id}
                  className={`w-full py-3.5 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 ${
                    isCurrentPlan
                      ? "bg-slate-100 text-slate-400 cursor-default"
                      : isFree
                      ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      : plan.highlight
                      ? "bg-electric text-white hover:bg-blue-700 shadow-md shadow-electric/25 hover:shadow-lg"
                      : "bg-navy text-white hover:bg-slate-800 shadow-sm"
                  } disabled:opacity-50`}
                >
                  {upgrading === plan.id ? (
                    <span className="animate-pulse">Connecting to PayU...</span>
                  ) : isCurrentPlan ? (
                    "✓ Active Plan"
                  ) : (
                    plan.buttonText
                  )}
                </button>
              </div>
            );
          })}
        </div>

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

        {/* ── Security / Compliance footer note ── */}
        <div className="mt-16 text-center space-y-2">
          <p className="text-slate-400 text-sm font-medium">
            🔒 Secure payments via <span className="font-bold text-slate-600">PayU India</span> &bull; All plans are monthly &bull; Cancel anytime
          </p>
          <p className="text-xs text-slate-400">
            Read our <Link href="/refund-policy" className="underline hover:text-navy">Cancellation &amp; Refund Policy</Link> and <Link href="/terms" className="underline hover:text-navy">Terms of Service</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
