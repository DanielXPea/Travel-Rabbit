import { getSupabaseClient } from './src/storage/database/supabase-client.js';

async function main() {
  const client = getSupabaseClient();
  
  // 尝试直接查询 users 表，看是否有 password 字段
  const { data, error } = await client
    .from('users')
    .select('id, username, password, email')
    .limit(1);
    
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Success:', data);
  }
}

main();
