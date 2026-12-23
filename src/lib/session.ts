import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, WALI_COOKIE_NAME } from '@/lib/constants';
import type { SessionUser } from '@/types/database';

interface SignedPayload<T> {
  data: T;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.WALI_SESSION_SECRET;
  if (!secret) {
    throw new Error('WALI_SESSION_SECRET belum diatur di environment variable.');
  }
  return secret;
}

function signToken<T>(payload: T, ttlSeconds: number): string {
  const envelope: SignedPayload<T> = {
    data: payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken<T>(token: string | undefined | null): T | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  try {
    const expected = createHmac('sha256', getSessionSecret()).update(body).digest();
    const actual = Buffer.from(sig, 'base64url');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SignedPayload<T>;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function isSecureRequest(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return req.nextUrl.protocol === 'https:';
}

export function setAuthCookie(res: NextResponse, user: SessionUser, req: NextRequest): void {
  const token = signToken<SessionUser>(user, 60 * 60 * 24 * 7); // 7 hari
  res.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(res: NextResponse): void {
  res.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function setWaliCookie(res: NextResponse, studentId: string, req: NextRequest): void {
  const token = signToken<{ studentId: string }>({ studentId }, 60 * 60 * 24); // 24 jam
  res.cookies.set(WALI_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24,
  });
}

export function clearWaliCookie(res: NextResponse): void {
  res.cookies.set(WALI_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getAuthSession(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifyToken<SessionUser>(store.get(AUTH_COOKIE_NAME)?.value);
}

export function getAuthSessionFromRequest(req: NextRequest): SessionUser | null {
  return verifyToken<SessionUser>(req.cookies.get(AUTH_COOKIE_NAME)?.value);
}

export async function getWaliSession(): Promise<{ studentId: string } | null> {
  const store = await cookies();
  return verifyToken<{ studentId: string }>(store.get(WALI_COOKIE_NAME)?.value);
}

export function getWaliSessionFromRequest(req: NextRequest): { studentId: string } | null {
  return verifyToken<{ studentId: string }>(req.cookies.get(WALI_COOKIE_NAME)?.value);
}
