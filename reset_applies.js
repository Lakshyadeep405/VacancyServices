const { createClient } = require("@supabase/supabase-js");

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function resetApplies() {
  // Delete all job_applications for your account to reset the monthly usage counter
  const { data: users } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("email", "skillwalah.1@gmail.com");

  if (!users?.length) { console.log("User not found"); return; }
  const userId = users[0].id;

  const { data: cands } = await supabaseAdmin
    .from("candidates")
    .select("id")
    .eq("user_id", userId);

  if (!cands?.length) { console.log("Candidate not found"); return; }
  const candidateId = cands[0].id;

  const { error } = await supabaseAdmin
    .from("job_applications")
    .delete()
    .eq("candidate_id", candidateId);

  if (error) console.error("Error:", error);
  else console.log("✅ Monthly usage reset for", "skillwalah.1@gmail.com");
}

resetApplies();
