import { NextRequest, NextResponse } from 'next/server';
import {
  mockListProgressLogs,
  mockSaveBatchProgress,
  mockSaveModularProgress,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

function optionalText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const student_id = req.nextUrl.searchParams.get('studentId') || undefined;
    const group_id = req.nextUrl.searchParams.get('groupId') || undefined;
    const date = req.nextUrl.searchParams.get('date') || undefined;

    if (isMockMode()) {
      return NextResponse.json({ logs: mockListProgressLogs(auth, { student_id, group_id, date }) });
    }

    const supabase = createSupabaseAdminClient();
    const { data: groups, error: groupsError } = await supabase
      .from('groups')
      .select('id, teacher_id');
    if (groupsError) throw groupsError;

    const allowedGroupIds = auth.role === 'admin'
      ? null
      : new Set((groups ?? []).filter((group) => group.teacher_id === auth.id).map((group) => group.id));

    let query = supabase
      .from('daily_progress_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (student_id) query = query.eq('student_id', student_id);
    if (date) query = query.eq('log_date', date);

    if (allowedGroupIds) {
      if (allowedGroupIds.size === 0) return NextResponse.json({ logs: [] });
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .in('group_id', [...allowedGroupIds]);
      if (studentsError) throw studentsError;
      let studentIds = (students ?? []).map((student) => student.id);
      if (group_id) {
        if (!allowedGroupIds.has(group_id)) return NextResponse.json({ logs: [] });
        const { data: groupedStudents, error } = await supabase
          .from('students')
          .select('id')
          .eq('group_id', group_id);
        if (error) throw error;
        studentIds = (groupedStudents ?? []).map((student) => student.id);
      }
      if (studentIds.length === 0) return NextResponse.json({ logs: [] });
      query = query.in('student_id', studentIds);
    } else if (group_id) {
      const { data: students, error } = await supabase
        .from('students')
        .select('id')
        .eq('group_id', group_id);
      if (error) throw error;
      const studentIds = (students ?? []).map((student) => student.id);
      if (studentIds.length === 0) return NextResponse.json({ logs: [] });
      query = query.in('student_id', studentIds);
    }

    const { data: logs, error } = await query;
    if (error) throw error;
    return NextResponse.json({ logs: logs ?? [] });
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

      if (body.mode === 'batch') {
        const entries = Array.isArray(body.entries) ? body.entries : [];
        if (!body.log_date || !body.track_type || !entries.length) {
          return NextResponse.json({ error: 'Tanggal, jenis setoran, dan daftar santri wajib diisi.' }, { status: 400 });
        }

        const studentIds = entries.map((entry: { student_id: string }) => entry.student_id);
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id, group_id, status')
          .in('id', studentIds);
        if (studentsError) throw studentsError;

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
            recorded_by: auth.id,
            log_date: body.log_date,
            track_type: body.track_type,
            subject_id: body.subject_id || null,
            verse_range: body.verse_range || null,
            quality: entry.quality,
            note: entry.note?.trim() || null,
          });
        }

        const { data: logs, error } = await supabase
          .from('daily_progress_logs')
          .insert(rows)
          .select('*');
        if (error) throw error;
        return NextResponse.json({ logs: logs ?? [] }, { status: 201 });
      }

      const { student_id, log_date, attendance, note, tracks } = body;
      if (!student_id || !log_date || !Array.isArray(tracks) || tracks.length === 0) {
        return NextResponse.json({ error: 'Santri, tanggal, dan jenis setoran wajib diisi.' }, { status: 400 });
      }

      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, group_id, status')
        .eq('id', student_id)
        .maybeSingle();
      if (studentError) throw studentError;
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

      if (attendance) {
        const { data: period, error: periodError } = await supabase
          .from('academic_periods')
          .select('id')
          .eq('is_active', true)
          .maybeSingle();
        if (periodError) throw periodError;
        if (!period) return NextResponse.json({ error: 'Belum ada periode akademik aktif.' }, { status: 400 });

        const { error: attError } = await supabase
          .from('attendances')
          .upsert(
            {
              student_id,
              group_id: student.group_id,
              period_id: period.id,
              attendance_date: log_date,
              status: attendance,
              recorded_by: auth.id,
            },
            { onConflict: 'student_id,attendance_date' }
          );
        if (attError) throw attError;
      }

      const rows = tracks.map((tr: Record<string, unknown>) => ({
        student_id,
        recorded_by: auth.id,
        log_date,
        track_type: tr.track_type,
        level: tr.level ?? null,
        page_start: tr.page_start ?? null,
        page_end: tr.page_end ?? null,
        subject_id: optionalText(tr.subject_id),
        verse_range: optionalText(tr.verse_range),
        quality: tr.quality,
        note: note?.trim() || null,
      }));

      const { data: logs, error: logsError } = await supabase
        .from('daily_progress_logs')
        .insert(rows)
        .select('*');
      if (logsError) throw logsError;

      return NextResponse.json({ logs: logs ?? [] }, { status: 201 });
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
