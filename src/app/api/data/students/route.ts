import { NextRequest, NextResponse } from 'next/server';
import { mockCreateStudent, mockListStudents, mockUpdateStudent, mockDeleteStudent } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    const date = req.nextUrl.searchParams.get('date') || undefined;
    return NextResponse.json({ students: mockListStudents(auth, groupId, date) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!body?.full_name) {
      return NextResponse.json({ error: 'Nama lengkap santri wajib diisi.' }, { status: 400 });
    }
    const result = await mockCreateStudent(auth, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID santri wajib disertakan.' }, { status: 400 });
    const student = mockUpdateStudent(auth, id, rest);
    return NextResponse.json({ student });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
export async function DELETE(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID santri wajib disertakan.' }, { status: 400 });
    mockDeleteStudent(auth, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}