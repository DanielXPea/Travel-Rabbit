import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || '';

const client = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data, error } = await client
    .from('phone_verification_codes')
    .select('*')
    .eq('phone_number', '13900139000')
    .order('created_at', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error:', error);
    process.exit(1);
  }

  console.log('Verification code:', data?.[0]?.code);
}

main();
