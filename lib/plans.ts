export const PLAN_LIMITS = {
  free: 10000, // 100% Free during 10-day promotional launch period
  pro: 20,
  premium: 50,
  ultra: 10000, // Effectively unlimited
  recruiter_free: 5, // Expanded free posts
  recruiter_pro: 50, // 50 job posts (managed elsewhere)
};

export type PlanType = keyof typeof PLAN_LIMITS;
