const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function debugCandidateFetch() {
  const { data: candidates, error } = await supabaseAdmin
    .from("candidates")
    .select(`
      id, user_id, preferred_cities,
      users (
        full_name,
        email
      )
    `)
    .limit(1);
    
  if (error) {
    console.error("SUPABASE ERROR:", error);
  } else {
    console.log("FETCH SUCCESS:", JSON.stringify(candidates, null, 2));
  }
}

debugCandidateFetch();
