const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'crawler/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
    const today = new Date().toISOString().split('T')[0];
    const { data, count, error } = await supabase
        .table('jobs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today);
    
    if (error) {
        console.error('Error:', error);
        return;
    }
    
    console.log(`Total jobs added today: ${count}`);
    
    const { count: categorizedCount } = await supabase
        .table('jobs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today)
        .not('category', 'is', null)
        .neq('category', 'Other');
        
    console.log(`Categorized jobs (not 'Other'): ${categorizedCount}`);
}

check();
