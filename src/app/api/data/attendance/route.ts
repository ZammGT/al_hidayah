import { NextRequest, NextResponse } from 'next/server';
import { mockListAttendances, mockSaveBulkAttendance } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiUser } from '@/lib/route-auth';
import { DEMO_CURRENT_DATE } from '@/lib/constants';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const date = req.nextUrl.searchParams.get('date') || DEMO_CURRENT_DATE;
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;

    if (isMockMode()) {
      return NextResponse.json({ attendances: mockListAttendances(auth, groupId, date) });
    }

    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from('attendances')
      .select('*')
      .eq('attendance_date', date);

    if (auth.role !== 'admin') {
      const { data: groups, error: groupsError } = await supabase
        .from('groups')
        .select('id')
        .eq('teacher_id', auth.id);
      if (groupsError) throw groupsError;
      const allowed = (groups ?? []).map((group) => group.id);
      if (!allowed.length) return NextResponse.json({ attendances: [] });
      if (groupId) {
        if (!allowed.includes(groupId)) return NextResponse.json({ attendances: [] });
        query = query.eq('group_id', groupId);
      } else {
        query = query.in('group_id', allowed);
      }
    } else if (groupId) {
      query = query.eq('group_id', groupId);
    }

    const { data: attendances, error } = await query;
    if (error) throw error;
    return NextResponse.json({ attendances: attendances ?? [] });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const { date, entries } = await req.json();
    if (!date || !Array.isArray(entries)) {
      return NextResponse.json({ error: 'Tanggal dan daftar presensi wajib diisi.' }, { status: 400 });
    }

    if (isMockMode()) {
      const attendances = mockSaveBulkAttendance(auth, date, entries);
      return NextResponse.json({ attendances });
    }

    const supabase = createSupabaseAdminClient();
    const studentIds = entries.map((entry: { student_id: string }) => entry.student_id);
    if (!studentIds.length) return NextResponse.json({ attendances: [] });

    const [{ data: students, error: studentsError }, { data: period, error: periodError }] = await Promise.all([
      supabase.from('students').select('id, group_id, status').in('id', studentIds),
      supabase.from('academic_periods').select('id').eq('is_active', true).maybeSingle(),
    ]);
    if (studentsError) throw studentsError;
    if (periodError) throw periodError;
    if (!period) return NextResponse.json({ error: 'Belum ada periode akademik aktif.' }, { status: 400 });

    const studentById = new Map((students ?? []).map((student) => [student.id, student]));
    const rows: Record<string, unknown>[] = [];
    for (const entry of entries) {
      const student = studentById.get(entry.student_id);
      if (!student || student.status !== 'aktif') {
        return NextResponse.json({ error: 'Santri aktif tidak ditemukan.' }, { status: 404 });
      }
      if (auth.role === 'guru') {
        const { data: group, error } = await supabase
          .from('groups')
          .select('id')
          .eq('id', student.group_id)
          .eq('teacher_id', auth.id)
          .maybeSingle();
        if (error) throw error;
        if (!group) return NextResponse.json({ error: 'Tidak memiliki akses ke santri ini.' }, { status: 403 });
      }
      rows.push({
        student_id: entry.student_id,
        group_id: student.group_id,
        period_id: period.id,
        attendance_date: date,
        status: entry.status,
        recorded_by: auth.id,
      });
    }

    const { data: attendances, error } = await supabase
      .from('attendances')
      .upsert(rows, { onConflict: 'student_id,attendance_date' })
      .select('*');
    if (error) throw error;
    return NextResponse.json({ attendances: attendances ?? [] });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
