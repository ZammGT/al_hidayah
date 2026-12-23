import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/lib/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isMockMode } from '@/lib/utils';

export async function POST() {
  if (!isMockMode()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Abaikan bila gagal logout remote
    }
  }
  const res = NextResponse.json({ ok: true });
  clearAuthCookie(res);
  return res;
}
