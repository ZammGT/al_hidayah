import { NextRequest, NextResponse } from 'next/server';
import {
  mockCreatePromotion,
  mockDecidePromotion,
  mockListPromotions,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const status = req.nextUrl.searchParams.get('status') || undefined;
    return NextResponse.json({ promotions: mockListPromotions(status, auth) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    const promotion = mockCreatePromotion(auth, body);
    return NextResponse.json({ promotion }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...decision } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID pengajuan wajib diisi.' }, { status: 400 });
    const promotion = mockDecidePromotion(auth, id, decision);
    return NextResponse.json({ promotion });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
