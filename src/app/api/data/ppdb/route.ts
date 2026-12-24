import { NextRequest, NextResponse } from 'next/server';
import {
  mockConvertPpdbToStudent,
  mockCreatePpdb,
  mockListPpdb,
  mockUpdatePpdb,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { isPpdbEnabled } from '@/lib/utils';

function disabledResponse() {
  return NextResponse.json({ error: 'Fitur PPDB sedang dinonaktifkan.' }, { status: 404 });
}

export async function GET(req: NextRequest) {
  try {
    if (!isPpdbEnabled()) return disabledResponse();
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({ applications: mockListPpdb() });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isPpdbEnabled()) return disabledResponse();
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    const application = mockCreatePpdb(auth, body);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!isPpdbEnabled()) return disabledResponse();
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID pendaftar wajib diisi.' }, { status: 400 });
    return NextResponse.json({ application: mockUpdatePpdb(auth, id, rest) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!isPpdbEnabled()) return disabledResponse();
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, groupId } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID pendaftar wajib diisi.' }, { status: 400 });
    const result = await mockConvertPpdbToStudent(auth, id, groupId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
