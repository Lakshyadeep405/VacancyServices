import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { CANDIDATE_PLANS, RECRUITER_PLANS } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("application/x-www-form-urlencoded") && !contentType.includes("multipart/form-data")) {
      return NextResponse.json({ error: "Invalid Content-Type" }, { status: 400 });
    }

    const formData = await req.formData();
    const data: any = {};
    formData.forEach((value, key) => {
      data[key] = value;
    });

    const {
      status,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      hash: receivedHash,
      mihpayid,
      udf1: plan,
    } = data;

    const merchantKey = process.env.PAYU_MERCHANT_KEY;
    const salt = process.env.PAYU_MERCHANT_SALT;
    // IMPORTANT: baseUrl must be determined before any redirect — PayU expects redirects, not JSON
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://vacancyservices.com";

    if (!merchantKey || !salt) {
      // Must redirect — PayU cannot process a JSON 500 response and will retry endlessly
      console.error("[PayU Webhook] PAYU_MERCHANT_KEY or PAYU_MERCHANT_SALT missing in env!");
      return Response.redirect(`${baseUrl}/payment/failure?reason=config_error`, 302);
    }

    // Reverse Hash check: sha512(SALT|status|udf10|...|udf1|email|firstname|productinfo|amount|txnid|key)
    const reverseHashString = `${salt}|${status}||||||||||${plan}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${merchantKey}`;
    const computedHash = crypto.createHash("sha512").update(reverseHashString).digest("hex");

    if (computedHash !== receivedHash) {
      // Security event — log details for audit
      console.error("[PayU Webhook] Hash mismatch — possible tampered request!", {
        txnid,
        email,
        amount,
        status,
        computedHash: computedHash.slice(0, 16) + "...", // Don't log full hash
      });
      return Response.redirect(`${baseUrl}/payment/failure?reason=hash_mismatch`, 302);
    }

    if (status === "success") {
      // 1. Fetch pending subscription record
      const { data: existingSub, error: findError } = await supabaseAdmin
        .from("subscriptions")
        .select("id, status, plan, amount, candidate_id, recruiter_id")
        .eq("payu_txn_id", txnid)
        .maybeSingle();
      
      if (findError || !existingSub) {
        console.error("[PayU Webhook] Subscription record not found for txn:", txnid);
        return Response.redirect(`${baseUrl}/payment/failure?reason=transaction_not_found`, 302);
      }

      if (existingSub.status === "success") {
        // Idempotent: already processed
        return Response.redirect(`${baseUrl}/payment/success?already_processed=true`, 302);
      }

      // Security check: verify paid amount matches subscription expected amount
      const expectedAmount = parseFloat(existingSub.amount);
      const receivedAmount = parseFloat(amount);
      if (isNaN(expectedAmount) || isNaN(receivedAmount) || Math.abs(expectedAmount - receivedAmount) > 0.01) {
        console.error("[PayU Webhook] Amount tampering detected!", { expectedAmount, receivedAmount, txnid });
        return Response.redirect(`${baseUrl}/payment/failure?reason=amount_mismatch`, 302);
      }

      // Re-derive plan strictly from the database subscription record
      const verifiedPlan = existingSub.plan;
      const catalog = existingSub.recruiter_id ? RECRUITER_PLANS : CANDIDATE_PLANS;
      const planConfig = catalog[verifiedPlan as keyof typeof catalog];
      const monthsValid = planConfig?.monthsValid || 1;

      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + monthsValid);

      // 2. Update subscription record
      const { error: subError } = await supabaseAdmin
        .from("subscriptions")
        .update({
          status: "success",
          payu_payment_id: mihpayid,
          plan_started_at: new Date().toISOString(),
          plan_expires_at: expiresAt.toISOString(),
        })
        .eq("id", existingSub.id);

      if (subError) {
        console.error("Failed to update subscription:", subError);
        return Response.redirect(`${baseUrl}/payment/failure?reason=db_error`, 302);
      }

      // 3. Update candidate or recruiter profile
      if (existingSub.candidate_id) {
        const { error: candError } = await supabaseAdmin
          .from("candidates")
          .update({
            plan: verifiedPlan,
            plan_expires_at: expiresAt.toISOString(),
          })
          .eq("id", existingSub.candidate_id);

        if (candError) console.error("Failed to update candidate plan:", candError);
      } else if (existingSub.recruiter_id) {
        const { error: recError } = await supabaseAdmin
          .from("recruiters")
          .update({
            plan: verifiedPlan,
            plan_expires_at: expiresAt.toISOString(),
          })
          .eq("id", existingSub.recruiter_id);

        if (recError) console.error("Failed to update recruiter plan:", recError);
      }

      return Response.redirect(`${baseUrl}/payment/success?plan=${encodeURIComponent(verifiedPlan)}`, 302);
    } else {
      // Payment failed or cancelled
      await supabaseAdmin
        .from("subscriptions")
        .update({ status: "failed" })
        .eq("payu_txn_id", txnid);

      return Response.redirect(`${baseUrl}/payment/failure?txnid=${txnid}`, 302);
    }

  } catch (err: any) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
