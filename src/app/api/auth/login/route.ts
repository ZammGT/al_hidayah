import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mockAuthenticateUser } from '@/lib/mock-store';
import { setAuthCookie } from '@/lib/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { toSyntheticEmail } from '@/lib/supabase/admin';
import { isMockMode, normalizeUsername } from '@/lib/utils';
import { USERNAME_REGEX } from '@/lib/constants';
import { friendlyErrorMessage } from '@/lib/route-auth';
import type { SessionUser } from '@/types/database';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const GENERIC_ERROR = 'Username atau password tidak sesuai.';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
    }

    const username = normalizeUsername(parsed.data.username);
    if (!USERNAME_REGEX.test(username)) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    if (isMockMode()) {
      const user = mockAuthenticateUser(username, parsed.data.password);
      if (!user) {
        return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
      }
      const res = NextResponse.json({ user });
      setAuthCookie(res, user, req);
      return res;
    }

    // Mode Live Supabase Auth (email sintetis internal, tidak pernah diekspos)
    const supabase = await createSupabaseServerClient();
    const syntheticEmail = toSyntheticEmail(username);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: syntheticEmail,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }
    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('id, username, full_name, role, is_examiner, is_active, must_change_password')
      .eq('id', data.user.id)
      .single();

    if (profError || !profile || !profile.is_active) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    const user: SessionUser = {
      id: profile.id,
      username: profile.username,
      full_name: profile.full_name,
      role: profile.role,
      is_examiner: Boolean(profile.is_examiner),
      must_change_password: Boolean(profile.must_change_password),
    };
    const res = NextResponse.json({ user });
    setAuthCookie(res, user, req);
    return res;
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
