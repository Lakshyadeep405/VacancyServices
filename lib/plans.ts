/**
 * lib/plans.ts
 * Centralized Single Source of Truth for Subscription Plans, Pricing, and Daily Quotas.
 */

export interface PlanConfig {
  id: string;
  name: string;
  pricePaise: number;
  monthsValid: number;
  dailyApplications: number;
  dailyAiCalls: number;
  maxJobs?: number;
}

export const CANDIDATE_PLANS: Record<string, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    pricePaise: 0,
    monthsValid: 0,
    dailyApplications: 500,
    dailyAiCalls: 10,
  },
  pro: {
    id: "pro",
    name: "Pro",
    pricePaise: 9900, // ₹99
    monthsValid: 1,
    dailyApplications: 20,
    dailyAiCalls: 50,
  },
  premium: {
    id: "premium",
    name: "Premium",
    pricePaise: 19900, // ₹199
    monthsValid: 3,
    dailyApplications: 50,
    dailyAiCalls: 150,
  },
  ultra: {
    id: "ultra",
    name: "Ultra",
    pricePaise: 39900, // ₹399
    monthsValid: 12,
    dailyApplications: 500,
    dailyAiCalls: 500,
  },
} as const;

export const RECRUITER_PLANS: Record<string, PlanConfig> = {
  recruiter_free: {
    id: "recruiter_free",
    name: "Starter",
    pricePaise: 0,
    monthsValid: 0,
    dailyApplications: 0,
    dailyAiCalls: 20,
    maxJobs: 1,
  },
  recruiter_pro: {
    id: "recruiter_pro",
    name: "Recruiter Pro",
    pricePaise: 99900, // ₹999
    monthsValid: 1,
    dailyApplications: 0,
    dailyAiCalls: 200,
    maxJobs: 50,
  },
} as const;

// Backward-compatible quota mapping for application limits
export const PLAN_LIMITS: Record<string, number> = {
  free: CANDIDATE_PLANS.free.dailyApplications,
  pro: CANDIDATE_PLANS.pro.dailyApplications,
  premium: CANDIDATE_PLANS.premium.dailyApplications,
  ultra: CANDIDATE_PLANS.ultra.dailyApplications,
  recruiter_free: 1,
  recruiter_pro: 50,
};

// Backward-compatible quota mapping for AI calls
export const AI_LIMITS: Record<string, number> = {
  free: CANDIDATE_PLANS.free.dailyAiCalls,
  pro: CANDIDATE_PLANS.pro.dailyAiCalls,
  premium: CANDIDATE_PLANS.premium.dailyAiCalls,
  ultra: CANDIDATE_PLANS.ultra.dailyAiCalls,
  recruiter_free: RECRUITER_PLANS.recruiter_free.dailyAiCalls,
  recruiter_pro: RECRUITER_PLANS.recruiter_pro.dailyAiCalls,
};

export type PlanType = keyof typeof PLAN_LIMITS;
