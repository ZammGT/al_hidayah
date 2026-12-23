import { NextRequest, NextResponse } from 'next/server';
import { mockGetAdminDashboard } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const periodId = req.nextUrl.searchParams.get('periodId') || undefined;
    const stats = mockGetAdminDashboard(periodId);
    return NextResponse.json({ stats });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
