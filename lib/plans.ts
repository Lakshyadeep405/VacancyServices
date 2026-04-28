export const PLAN_LIMITS = {
  free: 5,
  pro: 20,
  premium: 50,
  ultra: 10000, // Effectively unlimited
  recruiter_free: 1, // Only 1 free job post (managed elsewhere)
  recruiter_pro: 50, // 50 job posts (managed elsewhere)
};

export type PlanType = keyof typeof PLAN_LIMITS;
