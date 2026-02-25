import { getSupabaseClient } from './src/storage/database/supabase-client.js';

async function checkTable() {
  const client = getSupabaseClient();
  
  // 检查 users 表结构
  const { data, error } = await client
    .from('users')
    .select('*')
    .limit(1);
    
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log('Table structure check passed');
  
  // 直接执行 SQL 添加列（如果不存在）
  const { error: rpcError } = await client.rpc('exec_sql', {
    sql: `
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS username VARCHAR(20) UNIQUE,
      ADD COLUMN IF NOT EXISTS password VARCHAR(100);
    `
  });
  
  if (rpcError) {
    console.error('RPC Error:', rpcError);
  } else {
    console.log('Columns added successfully');
  }
}

checkTable();
