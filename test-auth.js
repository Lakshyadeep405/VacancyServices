const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const SUPABASE_URL = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)[1];
const SUPABASE_KEY = env.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)[1];

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function check() {
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error(error);
  } else {
    for (const u of data.users) {
      console.log(`User: ${u.email}, Confirmed at: ${u.confirmed_at}`);
      if (!u.confirmed_at) {
        console.log(`Auto-confirming ${u.email}...`);
        const { error: updateError } = await supabase.auth.admin.updateUserById(u.id, { email_confirm: true });
        if (updateError) {
          console.error("Failed to confirm:", updateError);
        } else {
          console.log(`Confirmed ${u.email}`);
        }
      }
    }
  }
}
check();
