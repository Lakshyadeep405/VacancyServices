/**
 * ai-rate-limit.ts
 * Server-side per-user daily AI usage limiter backed by Supabase.
 * Prevents a single user from exhausting the Gemini quota.
 *
 * Prerequisites: run ai_usage_migration.sql to create the ai_usage table.
 */
import { createClient } from "@supabase/supabase-js";

// Daily AI call limits per plan (free unlocked during 10-day promotional period)
const AI_DAILY_LIMITS: Record<string, number> = {
  free:     99999, // 100% Free during 10-day launch
  pro:      99999,
  premium:  99999,
  ultra:    99999,
};

export interface RateLimitResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetInfo: string;
}

/**
 * Check if the user is within their daily AI call limit, and if so, increment.
 * Call this at the TOP of every AI API route before invoking Gemini.
 *
 * @param userId   - Supabase user.id
 * @param plan     - The user's current plan (e.g. "free", "pro")
 * @returns RateLimitResult
 */
export async function checkAndIncrementAIUsage(
  userId: string,
  plan: string
): Promise<RateLimitResult> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  // Resolve effective limit for this plan (default to free)
  const limit = AI_DAILY_LIMITS[plan] ?? AI_DAILY_LIMITS["free"];

  // Today's date in IST (UTC+5:30) as a date string "YYYY-MM-DD"
  const nowUtc = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const nowIst = new Date(nowUtc.getTime() + istOffsetMs);
  const todayIst = nowIst.toISOString().slice(0, 10); // "YYYY-MM-DD"

  // Upsert: if no row for today, insert with count=0; then read the current count
  const { data: existing, error: selectError } = await supabase
    .from("ai_usage")
    .select("id, count")
    .eq("user_id", userId)
    .eq("date", todayIst)
    .maybeSingle();

  if (selectError) {
    // On DB error, fail open (allow the call) to avoid blocking users during outages
    console.error("[AI Rate Limit] DB select error:", selectError.message);
    return { allowed: true, used: 0, limit, remaining: limit, resetInfo: "Resets at midnight IST" };
  }

  const currentCount = existing?.count ?? 0;

  if (currentCount >= limit) {
    return {
      allowed: false,
      used: currentCount,
      limit,
      remaining: 0,
      resetInfo: "Resets at midnight IST. Upgrade your plan for more.",
    };
  }

  // Increment (upsert)
  if (existing) {
    await supabase
      .from("ai_usage")
      .update({ count: currentCount + 1 })
      .eq("id", existing.id);
  } else {
    await supabase.from("ai_usage").insert({
      user_id: userId,
      date: todayIst,
      count: 1,
    });
  }

  return {
    allowed: true,
    used: currentCount + 1,
    limit,
    remaining: limit - (currentCount + 1),
    resetInfo: "Resets at midnight IST",
  };
}
