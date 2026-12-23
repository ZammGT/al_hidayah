import { NextResponse } from 'next/server';
import { clearWaliCookie } from '@/lib/session';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearWaliCookie(res);
  return res;
}
