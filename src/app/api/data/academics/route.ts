import { NextRequest, NextResponse } from 'next/server';
import {
  mockActivatePeriod,
  mockCreatePeriod,
  mockListGroups,
  mockListPeriods,
  mockListSubjects,
  mockUpsertGroup,
  mockUpsertSubject,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({
      periods: mockListPeriods(),
      groups: mockListGroups(auth),
      subjects: mockListSubjects(auth.role === 'admin'),
    });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { entity, payload } = await req.json();
    if (entity === 'period') {
      return NextResponse.json({ period: mockCreatePeriod(auth, payload) }, { status: 201 });
    }
    if (entity === 'group') {
      return NextResponse.json({ group: mockUpsertGroup(auth, payload) }, { status: 201 });
    }
    if (entity === 'subject') {
      return NextResponse.json({ subject: mockUpsertSubject(auth, payload) }, { status: 201 });
    }
    return NextResponse.json({ error: 'Entitas akademik tidak dikenali.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { entity, id } = await req.json();
    if (entity === 'period_activate' && id) {
      return NextResponse.json({ period: mockActivatePeriod(auth, id) });
    }
    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
