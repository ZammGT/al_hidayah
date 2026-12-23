import 'server-only';
import { createClient } from '@supabase/supabase-js';

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY belum diisi di environment variable server.');
  }
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function toSyntheticEmail(username: string): string {
  const domain = process.env.INTERNAL_AUTH_DOMAIN || 'tpq-alhidayah.invalid';
  return `${username.trim().toLowerCase()}@${domain}`;
}
