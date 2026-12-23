import { NextRequest, NextResponse } from 'next/server';
import {
  mockListProgressLogs,
  mockSaveBatchProgress,
  mockSaveModularProgress,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const student_id = req.nextUrl.searchParams.get('studentId') || undefined;
    const group_id = req.nextUrl.searchParams.get('groupId') || undefined;
    const date = req.nextUrl.searchParams.get('date') || undefined;
    return NextResponse.json({ logs: mockListProgressLogs(auth, { student_id, group_id, date }) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (body.mode === 'batch') {
      const logs = mockSaveBatchProgress(auth, body);
      return NextResponse.json({ logs }, { status: 201 });
    }
    const result = mockSaveModularProgress(auth, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
