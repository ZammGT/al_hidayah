import { NextRequest, NextResponse } from 'next/server';
import {
  mockGetReportForStudent,
  mockListReports,
  mockMarkReportDelivered,
  mockSaveReportCard,
  mockSetReportLockStatus,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const studentId = req.nextUrl.searchParams.get('studentId');
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    const periodId = req.nextUrl.searchParams.get('periodId') || undefined;
    if (studentId) {
      return NextResponse.json({ report: mockGetReportForStudent(auth, studentId, periodId) });
    }
    return NextResponse.json({ reports: mockListReports(auth, groupId, periodId) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    const report = mockSaveReportCard(auth, body);
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (body.action === 'lock') {
      const result = mockSetReportLockStatus(auth, body.studentIds || [], Boolean(body.lock), body.periodId);
      return NextResponse.json(result);
    }
    if (body.action === 'delivery') {
      const report = mockMarkReportDelivered(auth, body.studentId, Boolean(body.delivered));
      return NextResponse.json({ report });
    }
    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
