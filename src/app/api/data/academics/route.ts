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
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    if (isMockMode()) {
      return NextResponse.json({
        periods: mockListPeriods(),
        groups: mockListGroups(auth),
        subjects: mockListSubjects(auth.role === 'admin'),
      });
    }

    const supabase = createSupabaseAdminClient();
    const [{ data: periods, error: periodsError }, { data: rawGroups, error: groupsError }, { data: subjects, error: subjectsError }] = await Promise.all([
      supabase.from('academic_periods').select('*').order('start_date', { ascending: false }),
      supabase.from('groups').select('*').order('name'),
      supabase.from('master_subjects').select('*').order('sort_order').order('name'),
    ]);
    if (periodsError) throw periodsError;
    if (groupsError) throw groupsError;
    if (subjectsError) throw subjectsError;

    const groupsForUser = auth.role === 'admin'
      ? rawGroups
      : rawGroups.filter((group) => group.teacher_id === auth.id);
    const groupIds = groupsForUser.map((group) => group.id);
    const teacherIds = [...new Set(groupsForUser.map((group) => group.teacher_id).filter(Boolean))];
    const [{ data: studentRows, error: studentsError }, teachersResult] = await Promise.all([
      groupIds.length
        ? supabase.from('students').select('group_id, status').in('group_id', groupIds)
        : Promise.resolve({ data: [], error: null }),
      teacherIds.length
        ? supabase.from('profiles').select('id, full_name').in('id', teacherIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (studentsError) throw studentsError;
    if (teachersResult.error) throw teachersResult.error;

    const teacherNames = new Map((teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.full_name]));
    const activeStudentCounts = new Map<string, number>();
    for (const student of studentRows ?? []) {
      if (student.group_id && student.status === 'aktif') {
        activeStudentCounts.set(student.group_id, (activeStudentCounts.get(student.group_id) ?? 0) + 1);
      }
    }
    const groups = groupsForUser.map((group) => ({
      ...group,
      teacher_name: group.teacher_id ? teacherNames.get(group.teacher_id) ?? null : null,
      student_count: activeStudentCounts.get(group.id) ?? 0,
    }));

    return NextResponse.json({ periods, groups, subjects });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { entity, payload } = await req.json();
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      if (entity === 'group') {
        const groupPayload = {
          name: String(payload?.name ?? '').trim(),
          level: payload?.level,
          teacher_id: payload?.teacher_id || null,
          schedule_text: payload?.schedule_text || null,
          room_name: payload?.room_name || null,
          period_id: payload?.period_id || null,
        };
        if (!groupPayload.name || !groupPayload.level) {
          return NextResponse.json({ error: 'Nama dan tingkatan kelompok wajib diisi.' }, { status: 400 });
        }
        if (groupPayload.teacher_id) {
          const { data: teacher, error } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', groupPayload.teacher_id)
            .eq('role', 'guru')
            .maybeSingle();
          if (error) throw error;
          if (!teacher) {
            return NextResponse.json({ error: 'Pengajar yang dipilih belum terdaftar di Supabase.' }, { status: 400 });
          }
        }
        const query = payload?.id
          ? supabase.from('groups').update(groupPayload).eq('id', payload.id)
          : supabase.from('groups').insert(groupPayload);
        const { data: group, error } = await query.select('*').single();
        if (error) throw error;
        return NextResponse.json({ group }, { status: payload?.id ? 200 : 201 });
      }
      if (entity === 'period') {
        const { data: period, error } = await supabase
          .from('academic_periods')
          .insert(payload)
          .select('*')
          .single();
        if (error) throw error;
        return NextResponse.json({ period }, { status: 201 });
      }
      if (entity === 'subject') {
        const subjectPayload = {
          category: payload?.category,
          name: String(payload?.name ?? '').trim(),
          applicable_levels: payload?.applicable_levels ?? null,
          scoring_type: payload?.scoring_type,
          kkm: payload?.kkm ?? null,
          sort_order: payload?.sort_order ?? 0,
          is_active: payload?.is_active ?? true,
        };
        const query = payload?.id
          ? supabase.from('master_subjects').update(subjectPayload).eq('id', payload.id)
          : supabase.from('master_subjects').insert(subjectPayload);
        const { data: subject, error } = await query.select('*').single();
        if (error) throw error;
        return NextResponse.json({ subject }, { status: payload?.id ? 200 : 201 });
      }
      return NextResponse.json({ error: 'Entitas akademik tidak dikenali.' }, { status: 400 });
    }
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
    if (!isMockMode()) {
      if (entity !== 'period_activate' || !id) {
        return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
      const { error: clearError } = await supabase
        .from('academic_periods')
        .update({ is_active: false })
        .eq('is_active', true);
      if (clearError) throw clearError;
      const { data: period, error } = await supabase
        .from('academic_periods')
        .update({ is_active: true })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ period });
    }
    if (entity === 'period_activate' && id) {
      return NextResponse.json({ period: mockActivatePeriod(auth, id) });
    }
    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
