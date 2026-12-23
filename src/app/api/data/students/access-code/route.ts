import { NextRequest, NextResponse } from 'next/server';
import { mockResetStudentAccessCode, mockToggleStudentAccessCode } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, action } = (await req.json()) as {
      id?: string;
      action?: 'reset' | 'activate' | 'deactivate';
    };
    if (!id) return NextResponse.json({ error: 'ID santri wajib disertakan.' }, { status: 400 });
    if (action === 'reset') {
      const result = await mockResetStudentAccessCode(auth, id);
      return NextResponse.json(result);
    }
    if (action === 'activate' || action === 'deactivate') {
      const student = mockToggleStudentAccessCode(auth, id, action === 'activate');
      return NextResponse.json({ student });
    }
    return NextResponse.json({ error: 'Aksi kode tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
