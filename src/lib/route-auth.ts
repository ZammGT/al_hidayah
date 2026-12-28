import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { getAuthSession, getAuthSessionFromRequest } from '@/lib/session';
import { isMockMode } from '@/lib/utils';
import { mockGetProfileById } from '@/lib/mock-store';
import type { SessionUser } from '@/types/database';

export function friendlyErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const supabaseError = err as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const message = typeof supabaseError.message === 'string' ? supabaseError.message : '';
    if (message) {
      if (/fetch failed|ECONNREFUSED|timeout|paused|project is paused/i.test(message)) {
        return 'Database sedang tidak aktif atau dalam mode jeda otomatis. Silakan aktifkan kembali database Supabase atau tunggu beberapa saat.';
      }
      return message;
    }
  }
  if (err instanceof Error) {
    const msg = err.message || '';
    if (/fetch failed|ECONNREFUSED|timeout|paused|project is paused/i.test(msg)) {
      return 'Database sedang tidak aktif atau dalam mode jeda otomatis. Silakan aktifkan kembali database Supabase atau tunggu beberapa saat.';
    }
    return msg;
  }
  return 'Terjadi kesalahan pada server.';
}

export function requireApiUser(req: NextRequest): SessionUser | NextResponse {
  const session = getAuthSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }
  if (isMockMode()) {
    const fresh = mockGetProfileById(session.id);
    if (!fresh) {
      return NextResponse.json({ error: 'Sesi tidak valid atau akun dinonaktifkan.' }, { status: 401 });
    }
    return fresh;
  }
  return session;
}

export function requireApiAdmin(req: NextRequest): SessionUser | NextResponse {
  const result = requireApiUser(req);
  if (result instanceof NextResponse) return result;
  if (result.role !== 'admin') {
    return NextResponse.json({ error: 'Akses ditolak. Fitur ini khusus Admin TPQ.' }, { status: 403 });
  }
  return result;
}

export async function requirePageUser(options?: {
  allowRole?: Array<'admin' | 'guru'>;
  allowMustChangePassword?: boolean;
}): Promise<SessionUser> {
  const session = await getAuthSession();
  if (!session) redirect('/login');
  const user = isMockMode() ? mockGetProfileById(session.id) : session;
  if (!user) redirect('/login');
  if (user.must_change_password && !options?.allowMustChangePassword) {
    redirect('/ganti-password');
  }
  if (options?.allowRole && !options.allowRole.includes(user.role)) {
    redirect(user.role === 'admin' ? '/admin' : '/guru');
  }
  return user;
}
