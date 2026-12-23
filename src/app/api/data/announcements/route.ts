import { NextRequest, NextResponse } from 'next/server';
import {
  mockDeleteAnnouncement,
  mockListAnnouncements,
  mockUpsertAnnouncement,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({ announcements: mockListAnnouncements(auth.role) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!body?.title || !body?.body) {
      return NextResponse.json({ error: 'Judul dan isi pengumuman wajib diisi.' }, { status: 400 });
    }
    return NextResponse.json({ announcement: mockUpsertAnnouncement(auth, body) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID pengumuman wajib diisi.' }, { status: 400 });
    mockDeleteAnnouncement(auth, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
