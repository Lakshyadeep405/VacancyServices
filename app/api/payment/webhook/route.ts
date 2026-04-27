import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

// Use service role to bypass RLS for webhook
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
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

    if (!merchantKey || !salt) {
      console.error("PayU credentials missing in webhook");
      return NextResponse.json({ error: "Configuration error" }, { status: 500 });
    }

    // Reverse Hash check: sha512(SALT|status|udf10|udf9|udf8|udf7|udf6|udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
    const reverseHashString = `${salt}|${status}||||||||||${plan}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${merchantKey}`;
    const computedHash = crypto.createHash("sha512").update(reverseHashString).digest("hex");

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (computedHash !== receivedHash) {
      console.error("Hash mismatch!", { computedHash, receivedHash });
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
