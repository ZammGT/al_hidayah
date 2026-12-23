import { NextRequest, NextResponse } from 'next/server';
import {
  mockGetSettings,
  mockListAuditLogs,
  mockUpdateSettings,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({
      settings: mockGetSettings(),
      auditLogs: mockListAuditLogs(100),
    });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    return NextResponse.json({ settings: mockUpdateSettings(auth, body) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
