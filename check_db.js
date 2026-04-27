const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function checkCandidates() {
  const { data: candidates, error } = await supabaseAdmin.from("candidates").select("id, user_id, preferred_cities");
  const { data: users, error: usersError } = await supabaseAdmin.from("users").select("id, email");
  
  const userMap = {};
  users.forEach(u => userMap[u.id] = u.email);
  
  console.log("Candidate Mappings:");
  candidates.forEach(c => {
    console.log(`Candidate ${c.id.substring(0,6)} -> User ${c.user_id.substring(0,6)} (${userMap[c.user_id] || 'NO USER RECORD'})`);
  });
}

checkCandidates();
