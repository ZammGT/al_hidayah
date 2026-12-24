import { NextRequest, NextResponse } from 'next/server';
import { getWaliSessionFromRequest } from '@/lib/session';
import { mockGetWaliPortalData } from '@/lib/mock-store';
import { isMockMode } from '@/lib/utils';
import { friendlyErrorMessage } from '@/lib/route-auth';
import { getSupabaseWaliPortalData } from '@/lib/wali-portal';

export async function GET(req: NextRequest) {
  try {
    const wali = getWaliSessionFromRequest(req);
    if (!wali) {
      return NextResponse.json({ error: 'Sesi wali santri belum aktif.' }, { status: 401 });
    }
    if (isMockMode()) {
      const data = mockGetWaliPortalData(wali.studentId);
      if (!data) {
        return NextResponse.json({ error: 'Data santri tidak ditemukan atau kode nonaktif.' }, { status: 404 });
      }
      return NextResponse.json({ data });
    }
    const data = await getSupabaseWaliPortalData(wali.studentId);
    if (!data) {
      return NextResponse.json({ error: 'Data santri tidak ditemukan atau kode nonaktif.' }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
