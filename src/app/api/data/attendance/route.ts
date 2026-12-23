import { NextRequest, NextResponse } from 'next/server';
import { mockListAttendances, mockSaveBulkAttendance } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiUser } from '@/lib/route-auth';
import { DEMO_CURRENT_DATE } from '@/lib/constants';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const date = req.nextUrl.searchParams.get('date') || DEMO_CURRENT_DATE;
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    return NextResponse.json({ attendances: mockListAttendances(auth, groupId, date) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const { date, entries } = await req.json();
    if (!date || !Array.isArray(entries)) {
      return NextResponse.json({ error: 'Tanggal dan daftar presensi wajib diisi.' }, { status: 400 });
    }
    const attendances = mockSaveBulkAttendance(auth, date, entries);
    return NextResponse.json({ attendances });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 403 });
  }
}
