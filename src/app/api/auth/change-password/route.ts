import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mockChangePassword } from '@/lib/mock-store';
import { requireApiUser, friendlyErrorMessage } from '@/lib/route-auth';
import { setAuthCookie } from '@/lib/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isMockMode } from '@/lib/utils';

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'Password baru minimal 8 karakter.'),
});

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Input tidak valid.' },
        { status: 400 }
      );
    }

    if (isMockMode()) {
      const result = mockChangePassword(auth.id, parsed.data.currentPassword, parsed.data.newPassword);
      if (!result.ok || !result.user) {
        return NextResponse.json({ error: result.error || 'Gagal mengganti password.' }, { status: 400 });
      }
      const res = NextResponse.json({ user: result.user });
      setAuthCookie(res, result.user, req);
      return res;
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await supabase.from('profiles').update({ must_change_password: false }).eq('id', auth.id);
    const updatedUser = { ...auth, must_change_password: false };
    const res = NextResponse.json({ user: updatedUser });
    setAuthCookie(res, updatedUser, req);
    return res;
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
