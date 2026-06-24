import { createClient } from '@supabase/supabase-js';

// تحذير: لا تستورد هذا الملف أبداً في أي ملف فيه 'use client'
// Warning: never import this file from any 'use client' component - service role key must stay server-side only

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

export function isAuthorized(request) {
  const provided = request.headers.get('x-admin-password');
  return provided && process.env.ADMIN_PASSWORD && provided === process.env.ADMIN_PASSWORD;
}
