import { NextRequest, NextResponse } from 'next/server';
import { mockListDocuments, mockUpdateDocument } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({ documents: mockListDocuments() });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID dokumen wajib diisi.' }, { status: 400 });
    return NextResponse.json({ document: mockUpdateDocument(auth, id, rest) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
