import { NextRequest, NextResponse } from 'next/server';
import { getAuthSessionFromRequest } from '@/lib/session';
import { mockGetProfileById } from '@/lib/mock-store';
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const session = getAuthSessionFromRequest(req);
  if (!session) return NextResponse.json({ user: null });
  const user = isMockMode() ? mockGetProfileById(session.id) : session;
  return NextResponse.json({ user });
}
