/**
 * lib/ai-rate-limit.ts
 * Server-side per-user daily AI usage limiter backed by Supabase.
 * Executes atomic increment via RPC increment_ai_usage to prevent race conditions.
 */
import { createClient } from "@supabase/supabase-js";
import { AI_LIMITS } from "@/lib/plans";

export interface RateLimitResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetInfo: string;
}

/**
 * Check if the user is within their daily AI call limit, and if so, atomically increment.
 * Call this at the TOP of every AI API route before invoking Gemini/Groq.
 */
export async function checkAndIncrementAIUsage(
  userId: string,
  plan: string = "free"
): Promise<RateLimitResult> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  // Resolve effective limit for this plan from centralized lib/plans
  const limit = AI_LIMITS[plan] ?? AI_LIMITS["free"] ?? 10;

  // Today's date in IST (UTC+5:30) as a date string "YYYY-MM-DD"
  const nowUtc = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const nowIst = new Date(nowUtc.getTime() + istOffsetMs);
  const todayIst = nowIst.toISOString().slice(0, 10); // "YYYY-MM-DD"

  // 1. Try atomic database RPC increment
  const { data: rpcCount, error: rpcError } = await supabase.rpc("increment_ai_usage", {
    p_user_id: userId,
    p_date: todayIst,
  });

  if (!rpcError && typeof rpcCount === "number") {
    const allowed = rpcCount <= limit;
    return {
      allowed,
      used: rpcCount,
      limit,
      remaining: Math.max(0, limit - rpcCount),
      resetInfo: allowed ? "Resets at midnight IST" : "Daily AI quota exceeded. Resets at midnight IST. Please contact support or submit our feedback form for guidance.",
    };
  }

  // 2. Fallback to direct table upsert if RPC is unavailable
  const { data: existing, error: selectError } = await supabase
    .from("ai_usage")
    .select("id, count")
    .eq("user_id", userId)
    .eq("date", todayIst)
    .maybeSingle();

  if (selectError) {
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
      resetInfo: "Daily AI quota exceeded. Resets at midnight IST. Please contact support or submit our feedback form for guidance.",
    };
  }

  if (existing) {
    await supabase
      .from("ai_usage")
      .update({ count: currentCount + 1, updated_at: new Date().toISOString() })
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
    remaining: Math.max(0, limit - (currentCount + 1)),
    resetInfo: "Resets at midnight IST",
  };
}
