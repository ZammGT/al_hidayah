import { NextRequest, NextResponse } from 'next/server';
import {
  mockBulkSetGroupInfaq,
  mockListInfaq,
  mockUpdateInfaq,
} from '@/lib/mock-store';
import { DEMO_CURRENT_MONTH, DEMO_CURRENT_YEAR } from '@/lib/constants';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const month = Number(req.nextUrl.searchParams.get('month')) || DEMO_CURRENT_MONTH;
    const year = Number(req.nextUrl.searchParams.get('year')) || DEMO_CURRENT_YEAR;
    return NextResponse.json({ payments: mockListInfaq(month, year) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID catatan infaq wajib diisi.' }, { status: 400 });
    return NextResponse.json({ payment: mockUpdateInfaq(auth, id, rest) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { groupId, amount } = await req.json();
    if (!groupId || typeof amount !== 'number' || amount < 0) {
      return NextResponse.json({ error: 'Kelompok dan nominal valid wajib diisi.' }, { status: 400 });
    }
    return NextResponse.json(mockBulkSetGroupInfaq(auth, groupId, amount));
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
