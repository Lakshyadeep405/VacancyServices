const { createClient } = require("@supabase/supabase-js");
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDuplicates() {
  const { data, error } = await supabase.from("jobs").select("apply_url, count()");
  // Supabase doesn't support GROUP BY easily in JS client without RPC or raw SQL.
  // We'll fetch a bunch and check.
  const { data: allJobs, error: err2 } = await supabase.from("jobs").select("apply_url").limit(1000);
  
  if (err2) {
    console.error(err2);
    return;
  }
  
  const counts = {};
  allJobs.forEach(j => {
    counts[j.apply_url] = (counts[j.apply_url] || 0) + 1;
  });
  
  const dups = Object.entries(counts).filter(([url, count]) => count > 1);
  console.log("Duplicate apply_urls found:", dups.length);
  if (dups.length > 0) {
    console.log("Example duplicates:", dups.slice(0, 5));
  }
}

checkDuplicates();
