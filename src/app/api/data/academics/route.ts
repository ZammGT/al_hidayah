import { NextRequest, NextResponse } from 'next/server';
import {
  mockActivatePeriod,
  mockCreatePeriod,
  mockDeleteGroup,
  mockDeletePeriod,
  mockDeleteSubject,
  mockListGroups,
  mockListPeriods,
  mockListSubjects,
  mockUpsertGroup,
  mockUpsertSubject,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { getTeacherGroupIds, isMissingGroupTeachersTable } from '@/lib/group-access';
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

    const allowedGroupIds = auth.role === 'admin'
      ? new Set(rawGroups.map((group) => group.id))
      : new Set(await getTeacherGroupIds(supabase, auth.id));
    const groupsForUser = rawGroups.filter((group) => allowedGroupIds.has(group.id));
    const groupIds = groupsForUser.map((group) => group.id);
    const [{ data: studentRows, error: studentsError }, { data: assignments, error: assignmentsError }] = await Promise.all([
      groupIds.length
        ? supabase.from('students').select('group_id, status').in('group_id', groupIds)
        : Promise.resolve({ data: [], error: null }),
      groupIds.length
        ? supabase.from('group_teachers').select('group_id, teacher_id').in('group_id', groupIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (studentsError) throw studentsError;
    if (assignmentsError && !isMissingGroupTeachersTable(assignmentsError)) throw assignmentsError;

    const teacherIds = [...new Set([
      ...groupsForUser.map((group) => group.teacher_id).filter(Boolean),
      ...(!assignmentsError ? (assignments ?? []).map((assignment) => assignment.teacher_id) : []),
    ])];
    const teachersResult = teacherIds.length
      ? await supabase.from('profiles').select('id, full_name').in('id', teacherIds)
      : { data: [], error: null };
    if (teachersResult.error) throw teachersResult.error;

    const teacherNames = new Map((teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.full_name]));
    const teachersByGroup = new Map<string, Set<string>>();
    for (const group of groupsForUser) {
      const names = new Set<string>();
      if (group.teacher_id) {
        const name = teacherNames.get(group.teacher_id);
        if (name) names.add(name);
      }
      for (const assignment of assignmentsError ? [] : assignments ?? []) {
        if (assignment.group_id !== group.id) continue;
        const name = teacherNames.get(assignment.teacher_id);
        if (name) names.add(name);
      }
      teachersByGroup.set(group.id, names);
    }
    const activeStudentCounts = new Map<string, number>();
    for (const student of studentRows ?? []) {
      if (student.group_id && student.status === 'aktif') {
        activeStudentCounts.set(student.group_id, (activeStudentCounts.get(student.group_id) ?? 0) + 1);
      }
    }
    const groups = groupsForUser.map((group) => ({
      ...group,
      teacher_name: [...(teachersByGroup.get(group.id) ?? [])].join(', ') || null,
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

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { entity, id } = await req.json();
    if (!id || !['group', 'subject', 'period'].includes(entity)) {
      return NextResponse.json({ error: 'Jenis data dan ID wajib disertakan.' }, { status: 400 });
    }

    if (isMockMode()) {
      if (entity === 'group') mockDeleteGroup(auth, id);
      else if (entity === 'subject') mockDeleteSubject(auth, id);
      else mockDeletePeriod(auth, id);
      return NextResponse.json({ ok: true });
    }

    const supabase = createSupabaseAdminClient();
    if (entity === 'group') {
      const [students, attendances, reports, applications] = await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }).eq('group_id', id),
        supabase.from('attendances').select('id', { count: 'exact', head: true }).eq('group_id', id),
        supabase.from('report_cards').select('id', { count: 'exact', head: true }).eq('group_id', id),
        supabase.from('ppdb_applications').select('id', { count: 'exact', head: true }).eq('assigned_group_id', id),
      ]);
      const error = students.error || attendances.error || reports.error || applications.error;
      if (error) throw error;
      if ((students.count ?? 0) + (attendances.count ?? 0) + (reports.count ?? 0) + (applications.count ?? 0) > 0) {
        return NextResponse.json({
          error: 'Kelompok tidak dapat dihapus karena masih terhubung dengan santri atau riwayat akademik.',
        }, { status: 409 });
      }
      const { error: deleteError } = await supabase.from('groups').delete().eq('id', id);
      if (deleteError) throw deleteError;
    } else if (entity === 'subject') {
      const [reportItems, progressLogs] = await Promise.all([
        supabase.from('report_card_items').select('id', { count: 'exact', head: true }).eq('subject_id', id),
        supabase.from('daily_progress_logs').select('id', { count: 'exact', head: true }).eq('subject_id', id),
      ]);
      const error = reportItems.error || progressLogs.error;
      if (error) throw error;
      if ((reportItems.count ?? 0) + (progressLogs.count ?? 0) > 0) {
        return NextResponse.json({
          error: 'Materi tidak dapat dihapus karena sudah digunakan pada progres atau rapor. Nonaktifkan materi jika tidak ingin dipakai lagi.',
        }, { status: 409 });
      }
      const { error: deleteError } = await supabase.from('master_subjects').delete().eq('id', id);
      if (deleteError) throw deleteError;
    } else {
      const { data: period, error: periodError } = await supabase
        .from('academic_periods')
        .select('id, is_active')
        .eq('id', id)
        .maybeSingle();
      if (periodError) throw periodError;
      if (!period) return NextResponse.json({ error: 'Semester tidak ditemukan.' }, { status: 404 });
      if (period.is_active) {
        return NextResponse.json({
          error: 'Semester aktif tidak dapat dihapus. Aktifkan semester lain terlebih dahulu.',
        }, { status: 409 });
      }
      const [groups, attendances, reports] = await Promise.all([
        supabase.from('groups').select('id', { count: 'exact', head: true }).eq('period_id', id),
        supabase.from('attendances').select('id', { count: 'exact', head: true }).eq('period_id', id),
        supabase.from('report_cards').select('id', { count: 'exact', head: true }).eq('period_id', id),
      ]);
      const error = groups.error || attendances.error || reports.error;
      if (error) throw error;
      if ((groups.count ?? 0) + (attendances.count ?? 0) + (reports.count ?? 0) > 0) {
        return NextResponse.json({
          error: 'Semester tidak dapat dihapus karena masih memiliki kelompok atau riwayat akademik.',
        }, { status: 409 });
      }
      const { error: deleteError } = await supabase.from('academic_periods').delete().eq('id', id);
      if (deleteError) throw deleteError;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
