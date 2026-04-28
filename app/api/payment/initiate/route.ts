import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  const cookieStore = cookies();
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
          set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }); },
          remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: "", ...options }); },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { plan, amount, planName } = await req.json();

    if (!plan || !amount || !planName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // FIXED: Validate amount as positive number
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // 1. Determine if user is candidate or recruiter
    let profileId: string | null = null;
    let profileType: "candidate" | "recruiter" | null = null;
    let firstName = user.email?.split("@")[0] || "User";
    let phone = ""; // FIXED: Don't hardcode phone

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Try candidate first (using admin to bypass RLS)
    const { data: candidate } = await supabaseAdmin
      .from("candidates")
      .select("id, full_name, phone")
      .eq("user_id", user.id)
      .single();

    if (candidate) {
      profileId = candidate.id;
      profileType = "candidate";
      firstName = candidate.full_name || firstName;
      phone = candidate.phone || phone;
    } else {
      // Try recruiter (using admin to bypass RLS)
      const { data: recruiter } = await supabaseAdmin
        .from("recruiters")
        .select("id, company_name")
        .eq("user_id", user.id)
        .single();
        
      if (recruiter) {
        profileId = recruiter.id;
        profileType = "recruiter";
        firstName = recruiter.company_name || firstName;
      }
    }

    // RECOVERY: If profile still not found, auto-create it
    if (!profileId || !profileType) {
      console.log("Profile not found for user", user.id, "Attempting auto-creation...");
      
      // A. Try users table first for role
      const { data: dbUser } = await supabaseAdmin
        .from("users")
        .select("role, full_name")
        .eq("id", user.id)
        .single();

      let recoveredRole = dbUser?.role;
      let recoveredName = dbUser?.full_name || user.user_metadata?.full_name || "";

      // B. Fallback to user_metadata if users table fails
      if (!recoveredRole) {
        recoveredRole = user.user_metadata?.role || "candidate"; // Default to candidate
      }
      
      profileType = recoveredRole as "candidate" | "recruiter";
      const tableName = profileType === "candidate" ? "candidates" : "recruiters";
      
      // ENSURE: The user record exists in public.users first (common FK constraint)
      const { error: userSyncError } = await supabaseAdmin.from("users").upsert({
        id: user.id,
        email: user.email,
        role: profileType,
        full_name: recoveredName || firstName
      }, { onConflict: "id" });

      if (userSyncError) {
        console.error("User sync error:", userSyncError);
        return NextResponse.json({ error: "Failed to sync user account: " + userSyncError.message }, { status: 500 });
      }

      const insertData: any = {
        user_id: user.id,
      };

      if (profileType === "candidate") {
        insertData.full_name = recoveredName || firstName;
      } else {
        insertData.company_name = recoveredName || "Company";
      }

      const { data: newProfile, error: createError } = await supabaseAdmin
        .from(tableName)
        .insert(insertData)
        .select("id")
        .single();

      if (newProfile) {
        profileId = newProfile.id;
        firstName = (recoveredName || firstName).split(" ")[0];
        console.log(`Auto-created ${profileType} profile:`, profileId);
      } else {
        console.error(`Failed to auto-create ${tableName}:`, createError);
        // If it failed because it already exists (race condition), try fetching one last time
        const { data: retryProfile, error: retryError } = await supabaseAdmin
          .from(tableName)
          .select("id, full_name, company_name")
          .eq("user_id", user.id)
          .maybeSingle();
        
        if (retryProfile) {
          profileId = retryProfile.id;
          firstName = (retryProfile.full_name || retryProfile.company_name || firstName).split(" ")[0];
          console.log(`Recovered ${profileType} profile on retry:`, profileId);
        } else {
           console.error("Retry also failed:", retryError);
           return NextResponse.json({ 
             error: `Failed to create ${profileType} profile. DB Error: ${createError?.message || "Unknown error"}` 
           }, { status: 500 });
        }
      }
    }

    if (!profileId || !profileType) {
      return NextResponse.json({ error: "User profile setup is incomplete. Please try logging out and in again." }, { status: 404 });
    }

    const merchantKey = process.env.PAYU_MERCHANT_KEY;
    const salt = process.env.PAYU_MERCHANT_SALT;
    const payuUrl = process.env.NODE_ENV === "production" 
      ? process.env.PAYU_BASE_URL 
      : process.env.PAYU_TEST_URL;

    if (!merchantKey || !salt || !payuUrl) {
      return NextResponse.json({ error: "PayU configuration missing" }, { status: 500 });
    }

    const txnId = `TXN_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const productInfo = planName;
    const email = user.email;

    // surl and furl - should be absolute URLs
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const surl = `${baseUrl}/api/payment/webhook`;
    const furl = `${baseUrl}/api/payment/webhook`; 

    // Hash calculation: key|txnid|amount|productinfo|firstname|email|||||||||||salt
    const hashString = `${merchantKey}|${txnId}|${amount}|${productInfo}|${firstName}|${email}|||||||||||${salt}`;
    const hash = crypto.createHash("sha512").update(hashString).digest("hex");

    // Create a pending subscription record - FIXED: Use supabaseAdmin to bypass RLS
    const subInsertData: any = {
      plan: plan,
      amount: parseFloat(amount),
      payu_txn_id: txnId,
      status: "pending",
      product_info: productInfo
    };
    
    if (profileType === "candidate") {
      subInsertData.candidate_id = profileId;
    } else {
      subInsertData.recruiter_id = profileId;
    }

    const { error: subError } = await supabaseAdmin.from("subscriptions").insert(subInsertData);

    if (subError) {
      console.error("Subscription record error:", subError);
      return NextResponse.json({ error: "Failed to create transaction record: " + subError.message }, { status: 500 });
    }

    return NextResponse.json({
      payuUrl,
      params: {
        key: merchantKey,
        txnid: txnId,
        amount,
        productinfo: productInfo,
        firstname: firstName,
        email,
        phone,
        surl,
        furl,
        hash,
        udf1: plan, // Pass plan as custom field
      }
    });

  } catch (err: any) {
    console.error("Payment initiate error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
