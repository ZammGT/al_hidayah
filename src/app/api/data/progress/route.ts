import { NextRequest, NextResponse } from 'next/server';
import {
  mockListProgressLogs,
  mockSaveBatchProgress,
  mockSaveModularProgress,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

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

    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { student_id, log_date, attendance, note, tracks } = body;

      // 1. Pastikan santri benar-benar ada di Supabase
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, group_id')
        .eq('id', student_id)
        .maybeSingle();

      if (studentError) throw studentError;
      if (!student) {
        return NextResponse.json({ error: 'Santri tidak ditemukan.' }, { status: 404 });
      }

      // 2. Simpan presensi (sesuaikan nama tabel jika berbeda, misal 'attendance' atau 'attendances')
      if (attendance) {
        const { error: attError } = await supabase
          .from('attendance')
          .upsert(
            {
              student_id,
              log_date,
              status: attendance,
              recorded_by: auth.id,
            },
            { onConflict: 'student_id,log_date' }
          );
        if (attError) throw attError;
      }

      // 3. Simpan semua track setoran ke tabel progress_logs
      const rows = (Array.isArray(tracks) ? tracks : []).map((tr: Record<string, unknown>) => ({
        student_id,
        teacher_id: auth.id,
        log_date,
        track_type: tr.track_type,
        level: tr.level ?? null,
        page_start: tr.page_start ?? null,
        page_end: tr.page_end ?? null,
        subject_id: tr.subject_id ?? null,
        verse_range: tr.verse_range ?? null,
        quality: tr.quality ?? null,
        note: note || null,
      }));

      const { data: logs, error: logsError } = await supabase
        .from('progress_logs')
        .insert(rows)
        .select('*');

      if (logsError) throw logsError;

      return NextResponse.json({ logs }, { status: 201 });
    }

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
}
