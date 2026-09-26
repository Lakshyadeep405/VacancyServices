import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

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
      // FIXED: Add idempotency check
      const { data: existingSub } = await supabaseAdmin
        .from("subscriptions")
        .select("id, status")
        .eq("payu_txn_id", txnid)
        .single();
      
      if (existingSub && existingSub.status === "success") {
        // Already processed, skip duplicate
        return Response.redirect(`${baseUrl}/payment/success?already_processed=true`, 302);
      }

      // 1. Update subscription record
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1); // 1 month plan

      const { data: sub, error: subError } = await supabaseAdmin
        .from("subscriptions")
        .update({
          status: "success",
          payu_payment_id: mihpayid,
          plan_started_at: new Date().toISOString(),
          plan_expires_at: expiresAt.toISOString(),
        })
        .eq("payu_txn_id", txnid)
        .select("candidate_id, recruiter_id")
        .single();

      if (subError || !sub) {
        console.error("Failed to update subscription:", subError);
        return Response.redirect(`${baseUrl}/payment/failure?reason=db_error`, 302);
      }

      // 2. Update candidate or recruiter plan
      if (sub.candidate_id) {
        const { error: candError } = await supabaseAdmin
          .from("candidates")
          .update({
            plan: plan,
            plan_expires_at: expiresAt.toISOString(),
          })
          .eq("id", sub.candidate_id);

        if (candError) console.error("Failed to update candidate plan:", candError);
      } else if (sub.recruiter_id) {
        const { error: recError } = await supabaseAdmin
          .from("recruiters")
          .update({
            plan: plan,
            plan_expires_at: expiresAt.toISOString(),
          })
          .eq("id", sub.recruiter_id);

        if (recError) console.error("Failed to update recruiter plan:", recError);
      }

      return Response.redirect(`${baseUrl}/payment/success?plan=${plan}`, 302);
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
