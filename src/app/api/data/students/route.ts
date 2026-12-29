import { NextRequest, NextResponse } from 'next/server';
import { generateUniqueAccessCode } from '@/lib/access-code';
import { mockCreateStudent, mockListGroups, mockListStudents, mockUpdateStudent, mockDeleteStudent } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { getTeacherGroupIds, isMissingGroupTeachersTable } from '@/lib/group-access';
import { isMockMode } from '@/lib/utils';
import type { ProgressTrack, SafeStudent } from '@/types/database';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    const date = req.nextUrl.searchParams.get('date') || undefined;
    if (isMockMode()) {
      return NextResponse.json({ students: mockListStudents(auth, groupId, date) });
    }

    const supabase = createSupabaseAdminClient();
    const [{ data: groups, error: groupsError }, { data: assignments, error: assignmentsError }] = await Promise.all([
      supabase.from('groups').select('id, name, level, teacher_id'),
      supabase.from('group_teachers').select('group_id, teacher_id'),
    ]);
    if (groupsError) throw groupsError;
    if (assignmentsError && !isMissingGroupTeachersTable(assignmentsError)) throw assignmentsError;

    const accessibleGroupIds = auth.role === 'admin'
      ? new Set(groups.map((group) => group.id))
      : new Set(await getTeacherGroupIds(supabase, auth.id));
    const visibleGroups = groups.filter((group) => accessibleGroupIds.has(group.id));
    const allowedGroupIds = new Set(visibleGroups.map((group) => group.id));
    const teacherIds = [...new Set([
      ...visibleGroups.map((group) => group.teacher_id).filter(Boolean),
      ...(!assignmentsError ? (assignments ?? []).filter((assignment) => accessibleGroupIds.has(assignment.group_id)).map((assignment) => assignment.teacher_id) : []),
    ])];
    const { data: teachers, error: teachersError } = teacherIds.length
      ? await supabase.from('profiles').select('id, full_name').in('id', teacherIds)
      : { data: [], error: null };
    if (teachersError) throw teachersError;

    let query = supabase.from('students').select('*').order('created_at', { ascending: false }).eq('status', 'aktif');
    if (groupId) query = query.eq('group_id', groupId);
    if (auth.role !== 'admin') {
      if (allowedGroupIds.size === 0) return NextResponse.json({ students: [] });
      query = query.in('group_id', [...allowedGroupIds]);
    }

    const { data: rows, error } = await query;
    if (error) throw error;
    const rowIds = (rows ?? []).map((row) => row.id);

    const attendancePromise = rowIds.length && date
      ? supabase.from('attendances').select('student_id, status').eq('attendance_date', date).in('student_id', rowIds)
      : Promise.resolve({ data: [], error: null });
    const todayLogsPromise = rowIds.length && date
      ? supabase.from('daily_progress_logs').select('student_id, track_type').eq('log_date', date).in('student_id', rowIds)
      : Promise.resolve({ data: [], error: null });
    const latestLogsPromise = rowIds.length
      ? supabase
          .from('daily_progress_logs')
          .select('student_id, level, page_end, log_date')
          .eq('track_type', 'ummi_reading')
          .in('student_id', rowIds)
          .order('log_date', { ascending: false })
      : Promise.resolve({ data: [], error: null });

    const [attendanceResult, todayLogsResult, latestLogsResult] = await Promise.all([
      attendancePromise,
      todayLogsPromise,
      latestLogsPromise,
    ]);
    if (attendanceResult.error) throw attendanceResult.error;
    if (todayLogsResult.error) throw todayLogsResult.error;
    if (latestLogsResult.error) throw latestLogsResult.error;

    const attendanceByStudent = new Map((attendanceResult.data ?? []).map((row) => [row.student_id, row.status]));
    const todayCountByStudent = new Map<string, number>();
    for (const row of todayLogsResult.data ?? []) {
      todayCountByStudent.set(row.student_id, (todayCountByStudent.get(row.student_id) ?? 0) + 1);
    }
    const latestByStudent = new Map<string, { level: string | null; page_end: number | null }>();
    for (const row of latestLogsResult.data ?? []) {
      if (!latestByStudent.has(row.student_id)) {
        latestByStudent.set(row.student_id, { level: row.level, page_end: row.page_end });
      }
    }

    const groupById = new Map(visibleGroups.map((group) => [group.id, group]));
    const teacherById = new Map((teachers ?? []).map((teacher) => [teacher.id, teacher.full_name]));
    const teacherNamesByGroup = new Map<string, Set<string>>();
    for (const group of visibleGroups) {
      const names = new Set<string>();
      if (group.teacher_id) {
        const name = teacherById.get(group.teacher_id);
        if (name) names.add(name);
      }
      for (const assignment of assignmentsError ? [] : assignments ?? []) {
        if (assignment.group_id !== group.id) continue;
        const name = teacherById.get(assignment.teacher_id);
        if (name) names.add(name);
      }
      teacherNamesByGroup.set(group.id, names);
    }
    const students: SafeStudent[] = rows.map((row) => {
      const group = row.group_id ? groupById.get(row.group_id) : undefined;
      const latest = latestByStudent.get(row.id);
      const todayCount = todayCountByStudent.get(row.id) ?? 0;
      const { access_code_hash: accessCodeHash, ...student } = row;
      return {
        ...student,
        has_access_code: Boolean(accessCodeHash),
        group_name: group?.name ?? null,
        group_level: group?.level ?? null,
        teacher_name: group ? [...(teacherNamesByGroup.get(group.id) ?? [])].join(', ') || null : null,
        latest_level: (latest?.level ?? group?.level ?? null) as SafeStudent['latest_level'],
        latest_page: latest?.page_end ?? null,
        today_attendance: (attendanceByStudent.get(row.id) ?? null) as SafeStudent['today_attendance'],
        today_logs_count: todayCount,
        today_summary: todayCount > 0 ? `${todayCount} setoran tercatat hari ini` : null,
      };
    });
    return NextResponse.json({ students });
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
    if (isMockMode()) {
      const result = await mockCreateStudent(auth, body);
      return NextResponse.json(result, { status: 201 });
    }

    if (body.gender !== 'L' && body.gender !== 'P') {
      return NextResponse.json({ error: 'Jenis kelamin santri tidak valid.' }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    let groupId: string | null = null;
    if (typeof body.group_id === 'string' && body.group_id) {
      const selectedMockGroup = mockListGroups(auth).find((group) => group.id === body.group_id);
      let groupQuery = supabase.from('groups').select('id');
      if (UUID_PATTERN.test(body.group_id)) {
        groupQuery = groupQuery.eq('id', body.group_id);
      } else if (selectedMockGroup) {
        groupQuery = groupQuery
          .eq('name', selectedMockGroup.name)
          .eq('level', selectedMockGroup.level);
      } else {
        return NextResponse.json({ error: 'Kelompok santri tidak valid.' }, { status: 400 });
      }
      const { data: group, error } = await groupQuery.maybeSingle();
      if (error) throw error;
      if (!group) {
        return NextResponse.json({
          error: 'Kelompok yang dipilih belum tersedia di Supabase. Tambahkan kelompok tersebut terlebih dahulu.',
        }, { status: 400 });
      }
      groupId = group.id;
    }

    const year = new Date().getFullYear();
    let nis = typeof body.nis === 'string' ? body.nis.trim() : '';
    if (!nis) {
      const { data: existingNis, error } = await supabase
        .from('students')
        .select('nis')
        .like('nis', `${year}-%`);
      if (error) throw error;
      const maxSequence = (existingNis ?? []).reduce((maximum, student) => {
        const sequence = Number(student.nis.split('-').at(-1));
        return Number.isInteger(sequence) ? Math.max(maximum, sequence) : maximum;
      }, 0);
      nis = `${year}-${String(maxSequence + 1).padStart(3, '0')}`;
    }

    const { code, hash } = await generateUniqueAccessCode(async (accessCodeHash) => {
      const { data, error } = await supabase
        .from('students')
        .select('id')
        .eq('access_code_hash', accessCodeHash)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    });
    const activeTracks: ProgressTrack[] = Array.isArray(body.active_tracks) && body.active_tracks.length
      ? body.active_tracks
      : ['ummi_reading'];
    const monthlyInfaqAmount = Number(body.monthly_infaq_amount ?? 50000);
    if (!Number.isInteger(monthlyInfaqAmount) || monthlyInfaqAmount < 0) {
      return NextResponse.json({ error: 'Nominal infaq bulanan tidak valid.' }, { status: 400 });
    }

    const { data: student, error } = await supabase
      .from('students')
      .insert({
        nis,
        full_name: String(body.full_name).trim(),
        birth_date: body.birth_date || null,
        gender: body.gender,
        guardian_name: body.guardian_name || null,
        guardian_wa: body.guardian_wa || null,
        address: body.address || null,
        group_id: groupId,
        active_tracks: activeTracks,
        status: 'aktif',
        monthly_infaq_amount: monthlyInfaqAmount,
        access_code_hash: hash,
        access_code_active: true,
        access_code_updated_at: new Date().toISOString(),
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505' && error.message.includes('nis')) {
        throw new Error(`NIS "${nis}" sudah terdaftar.`);
      }
      throw error;
    }

    const { access_code_hash: accessCodeHash, ...safeStudent } = student;
    const result = {
      student: {
        ...safeStudent,
        has_access_code: Boolean(accessCodeHash),
        group_name: null,
        group_level: null,
        teacher_name: null,
        latest_level: null,
        latest_page: null,
        today_attendance: null,
        today_logs_count: 0,
        today_summary: null,
      } satisfies SafeStudent,
      generatedCode: code,
    };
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
    if (!isMockMode()) {
      const updates: Record<string, unknown> = {};
      for (const key of [
        'full_name',
        'birth_date',
        'gender',
        'guardian_name',
        'guardian_wa',
        'address',
        'group_id',
        'active_tracks',
        'status',
        'monthly_infaq_amount',
      ]) {
        if (key in rest) updates[key] = rest[key];
      }
      if (typeof updates.full_name === 'string') updates.full_name = updates.full_name.trim();
      if (typeof updates.birth_date === 'string' && !updates.birth_date.trim()) updates.birth_date = null;
      if (updates.group_id === '') updates.group_id = null;
      if (updates.gender !== undefined && updates.gender !== 'L' && updates.gender !== 'P') {
        return NextResponse.json({ error: 'Jenis kelamin santri tidak valid.' }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
      const { data: student, error } = await supabase
        .from('students')
        .update(updates)
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (!student) return NextResponse.json({ error: 'Santri tidak ditemukan.' }, { status: 404 });
      const { access_code_hash: accessCodeHash, ...safeStudent } = student;
      return NextResponse.json({
        student: {
          ...safeStudent,
          has_access_code: Boolean(accessCodeHash),
          group_name: null,
          group_level: null,
          teacher_name: null,
          latest_level: null,
          latest_page: null,
          today_attendance: null,
          today_logs_count: 0,
          today_summary: null,
        } satisfies SafeStudent,
      });
    }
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
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { data: student, error: lookupError } = await supabase
        .from('students')
        .select('access_code_active')
        .eq('id', id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!student) return NextResponse.json({ error: 'Santri tidak ditemukan.' }, { status: 404 });
      if (student.access_code_active) {
        return NextResponse.json({
          error: 'Nonaktifkan kode akses santri terlebih dahulu sebelum menghapus.',
        }, { status: 400 });
      }
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    mockDeleteStudent(auth, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}