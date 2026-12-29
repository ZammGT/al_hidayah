import { NextRequest, NextResponse } from 'next/server';
import {
  mockGetReportForStudent,
  mockListReports,
  mockMarkReportDelivered,
  mockSaveReportCard,
  mockSetReportLockStatus,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isTeacherAssignedToGroup, getTeacherGroupIds } from '@/lib/group-access';
import { isMockMode } from '@/lib/utils';
import type { ReportCardDetail, ReportCardItem, SessionUser } from '@/types/database';

async function getLiveReportDetail(
  studentId: string,
  requestedPeriodId: string | undefined,
  user: SessionUser
): Promise<ReportCardDetail> {
  const supabase = createSupabaseAdminClient();
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) throw new Error('Santri tidak ditemukan.');

  const [{ data: periods, error: periodsError }, { data: group, error: groupError }] = await Promise.all([
    supabase.from('academic_periods').select('*').order('start_date', { ascending: false }),
    student.group_id
      ? supabase.from('groups').select('*').eq('id', student.group_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (periodsError) throw periodsError;
  if (groupError) throw groupError;
  if (user.role === 'guru' && !(await isTeacherAssignedToGroup(supabase, user.id, group?.id ?? null))) {
    throw new Error('Tidak memiliki akses ke rapor santri ini.');
  }
  if (!group) throw new Error('Santri belum ditempatkan ke kelompok.');

  const period = requestedPeriodId
    ? (periods ?? []).find((item) => item.id === requestedPeriodId)
    : (periods ?? []).find((item) => item.is_active) ?? periods?.[0];
  if (!period) throw new Error('Semester aktif tidak ditemukan.');

  const [{ data: teacher, error: teacherError }, { data: report, error: reportError }, { data: logs, error: logsError }, { data: attendance, error: attendanceError }] = await Promise.all([
    group.teacher_id
      ? supabase.from('profiles').select('full_name, signature_path').eq('id', group.teacher_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('report_cards').select('*').eq('student_id', studentId).eq('period_id', period.id).maybeSingle(),
    supabase.from('daily_progress_logs').select('level, page_start, page_end, log_date, track_type').eq('student_id', studentId).eq('track_type', 'ummi_reading').order('log_date', { ascending: true }),
    supabase.from('attendances').select('status').eq('student_id', studentId).gte('attendance_date', period.start_date).lte('attendance_date', period.end_date),
  ]);
  if (teacherError) throw teacherError;
  if (reportError) throw reportError;
  if (logsError) throw logsError;
  if (attendanceError) throw attendanceError;

  let items: ReportCardItem[] = [];
  if (report) {
    const { data: reportItems, error } = await supabase
      .from('report_card_items')
      .select('*')
      .eq('report_card_id', report.id);
    if (error) throw error;
    items = reportItems ?? [];
  } else {
    const { data: subjects, error } = await supabase
      .from('master_subjects')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    const applicableSubjects = (subjects ?? []).filter(
      (subject) => !subject.applicable_levels?.length || subject.applicable_levels.includes(group.level)
    );
    items = applicableSubjects.map((subject) => ({
      id: `virtual_item_${subject.id}`,
      report_card_id: `virtual_${student.id}`,
      subject_id: subject.id,
      category_snapshot: subject.category,
      subject_name_snapshot: subject.name,
      scoring_type_snapshot: subject.scoring_type,
      kkm_snapshot: subject.kkm,
      score_numeric: null,
      score_predicate: null,
      pass_status: null,
    }));
  }

  const attendanceSummary = { hadir: 0, sakit: 0, izin: 0, alfa: 0 };
  for (const row of attendance ?? []) attendanceSummary[row.status as keyof typeof attendanceSummary] += 1;
  const scores = items
    .map((item) => item.score_numeric)
    .filter((score): score is number => score !== null && score !== undefined);
  const firstLog = logs?.[0];
  const lastLog = logs?.[logs.length - 1];
  return {
    id: report?.id ?? `virtual_${student.id}`,
    student_id: student.id,
    group_id: group.id,
    period_id: period.id,
    start_level: report?.start_level ?? firstLog?.level ?? group.level,
    start_page: report?.start_page ?? firstLog?.page_start ?? 1,
    end_level: report?.end_level ?? lastLog?.level ?? group.level,
    end_page: report?.end_page ?? lastLog?.page_end ?? 1,
    last_promotion_date: report?.last_promotion_date ?? null,
    teacher_note: report?.teacher_note ?? '',
    status: report?.status ?? 'draft',
    delivery_status: report?.delivery_status ?? 'belum_dikirim',
    delivered_at: report?.delivered_at ?? null,
    locked_by: report?.locked_by ?? null,
    locked_at: report?.locked_at ?? null,
    updated_at: report?.updated_at ?? '',
    student_name: student.full_name,
    student_nis: student.nis,
    student_gender: student.gender,
    guardian_name: student.guardian_name,
    guardian_wa: student.guardian_wa,
    group_name: group.name,
    group_level: group.level,
    teacher_name: teacher?.full_name ?? '-',
    teacher_signature_path: teacher?.signature_path ?? null,
    period_name: period.name,
    period_semester: period.semester,
    attendance_summary: attendanceSummary,
    average_score: scores.length ? scores.reduce((total, score) => total + score, 0) / scores.length : null,
    items,
  };
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const studentId = req.nextUrl.searchParams.get('studentId');
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    const periodId = req.nextUrl.searchParams.get('periodId') || undefined;
    if (!isMockMode() && studentId) {
      const report = await getLiveReportDetail(studentId, periodId, auth);
      return NextResponse.json({ report });
    }
    if (!isMockMode() && !studentId) {
      const supabase = createSupabaseAdminClient();
      const [{ data: periods, error: periodsError }, { data: allGroups, error: groupsError }] = await Promise.all([
        supabase.from('academic_periods').select('*').order('start_date', { ascending: false }),
        supabase.from('groups').select('id, name, level, teacher_id'),
      ]);
      if (periodsError) throw periodsError;
      if (groupsError) throw groupsError;
      const period = periodId
        ? (periods ?? []).find((item) => item.id === periodId)
        : (periods ?? []).find((item) => item.is_active) ?? periods?.[0];
      if (!period) return NextResponse.json({ reports: [] });

      const allowedGroupIds = auth.role === 'admin'
        ? new Set((allGroups ?? []).map((group) => group.id))
        : new Set(await getTeacherGroupIds(supabase, auth.id));
      const userGroups = (allGroups ?? []).filter((group) => allowedGroupIds.has(group.id));
      const visibleGroups = groupId
        ? userGroups.filter((group) => group.id === groupId)
        : userGroups;
      const visibleGroupIds = visibleGroups.map((group) => group.id);
      if (!visibleGroupIds.length) return NextResponse.json({ reports: [] });

      const [{ data: students, error: studentsError }, { data: teachers, error: teachersError }] = await Promise.all([
        supabase.from('students').select('*').in('group_id', visibleGroupIds).eq('status', 'aktif').order('full_name'),
        supabase.from('profiles').select('id, full_name, signature_path'),
      ]);
      if (studentsError) throw studentsError;
      if (teachersError) throw teachersError;
      const studentIds = (students ?? []).map((student) => student.id);
      if (!studentIds.length) return NextResponse.json({ reports: [] });

      const [{ data: cards, error: cardsError }, { data: attendance, error: attendanceError }] = await Promise.all([
        supabase.from('report_cards').select('*').in('student_id', studentIds).eq('period_id', period.id),
        supabase.from('attendances').select('student_id, status').in('student_id', studentIds).gte('attendance_date', period.start_date).lte('attendance_date', period.end_date),
      ]);
      if (cardsError) throw cardsError;
      if (attendanceError) throw attendanceError;
      const cardIds = (cards ?? []).map((card) => card.id);
      const { data: items, error: itemsError } = cardIds.length
        ? await supabase.from('report_card_items').select('*').in('report_card_id', cardIds)
        : { data: [], error: null };
      if (itemsError) throw itemsError;

      const groupsById = new Map(visibleGroups.map((group) => [group.id, group]));
      const teachersById = new Map((teachers ?? []).map((teacher) => [teacher.id, teacher]));
      const cardsByStudent = new Map((cards ?? []).map((card) => [card.student_id, card]));
      const itemsByCard = new Map<string, typeof items>();
      for (const item of items ?? []) {
        const cardItems = itemsByCard.get(item.report_card_id) ?? [];
        cardItems.push(item);
        itemsByCard.set(item.report_card_id, cardItems);
      }
      const attendanceByStudent = new Map<string, { hadir: number; sakit: number; izin: number; alfa: number }>();
      for (const row of attendance ?? []) {
        const counts = attendanceByStudent.get(row.student_id) ?? { hadir: 0, sakit: 0, izin: 0, alfa: 0 };
        if (row.status in counts) counts[row.status as keyof typeof counts] += 1;
        attendanceByStudent.set(row.student_id, counts);
      }
      const reports = (students ?? []).map((student) => {
        const group = groupsById.get(student.group_id);
        const teacher = group?.teacher_id ? teachersById.get(group.teacher_id) : undefined;
        const card = cardsByStudent.get(student.id);
        const cardItems = card ? itemsByCard.get(card.id) ?? [] : [];
        const scores = cardItems
          .map((item) => item.score_numeric)
          .filter((score): score is number => score !== null && score !== undefined);
        return {
          id: card?.id ?? `virtual_${student.id}`,
          student_id: student.id,
          group_id: student.group_id,
          period_id: period.id,
          start_level: card?.start_level ?? group?.level ?? null,
          start_page: card?.start_page ?? null,
          end_level: card?.end_level ?? group?.level ?? null,
          end_page: card?.end_page ?? null,
          last_promotion_date: card?.last_promotion_date ?? null,
          teacher_note: card?.teacher_note ?? '',
          status: card?.status ?? 'draft',
          delivery_status: card?.delivery_status ?? 'belum_dikirim',
          delivered_at: card?.delivered_at ?? null,
          locked_by: card?.locked_by ?? null,
          locked_at: card?.locked_at ?? null,
          updated_at: card?.updated_at ?? '',
          student_name: student.full_name,
          student_nis: student.nis,
          student_gender: student.gender,
          guardian_name: student.guardian_name,
          guardian_wa: student.guardian_wa,
          group_name: group?.name ?? '-',
          group_level: group?.level ?? 'jilid_1',
          teacher_name: teacher?.full_name ?? '-',
          teacher_signature_path: teacher?.signature_path ?? null,
          period_name: period.name,
          period_semester: period.semester,
          attendance_summary: attendanceByStudent.get(student.id) ?? { hadir: 0, sakit: 0, izin: 0, alfa: 0 },
          average_score: scores.length ? scores.reduce((total, score) => total + score, 0) / scores.length : null,
          items: cardItems,
        };
      });
      return NextResponse.json({ reports });
    }
    if (studentId) {
      return NextResponse.json({ report: mockGetReportForStudent(auth, studentId, periodId) });
    }
    return NextResponse.json({ reports: mockListReports(auth, groupId, periodId) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!isMockMode()) {
      if (!body.student_id || !Array.isArray(body.items)) {
        return NextResponse.json({ error: 'Data santri dan nilai wajib disertakan.' }, { status: 400 });
      }
      const current = await getLiveReportDetail(body.student_id, body.period_id, auth);
      const supabase = createSupabaseAdminClient();
      const status = body.status ?? current.status;
      const { data: report, error: reportError } = await supabase
        .from('report_cards')
        .upsert({
          student_id: current.student_id,
          group_id: current.group_id,
          period_id: current.period_id,
          start_level: body.start_level ?? current.start_level,
          start_page: body.start_page ?? current.start_page,
          end_level: body.end_level ?? current.end_level,
          end_page: body.end_page ?? current.end_page,
          last_promotion_date: body.last_promotion_date ?? current.last_promotion_date,
          teacher_note: body.teacher_note ?? current.teacher_note,
          status,
          locked_by: status === 'locked' ? auth.id : null,
          locked_at: status === 'locked' ? new Date().toISOString() : null,
        }, { onConflict: 'student_id,period_id' })
        .select('*')
        .single();
      if (reportError) throw reportError;

      const { error: deleteItemsError } = await supabase
        .from('report_card_items')
        .delete()
        .eq('report_card_id', report.id);
      if (deleteItemsError) throw deleteItemsError;
      if (body.items.length) {
        const rows = body.items.map((item: Record<string, unknown>) => ({
          report_card_id: report.id,
          subject_id: item.subject_id || null,
          category_snapshot: item.category_snapshot,
          subject_name_snapshot: item.subject_name_snapshot,
          scoring_type_snapshot: item.scoring_type_snapshot,
          kkm_snapshot: item.kkm_snapshot ?? null,
          score_numeric: item.score_numeric ?? null,
          score_predicate: item.score_predicate ?? null,
          pass_status: item.pass_status ?? null,
        }));
        const { error: insertItemsError } = await supabase.from('report_card_items').insert(rows);
        if (insertItemsError) throw insertItemsError;
      }
      const savedReport = await getLiveReportDetail(body.student_id, current.period_id, auth);
      return NextResponse.json({ report: savedReport });
    }
    const report = mockSaveReportCard(auth, body);
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();

    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();

      // 1. Aksi Lock / Unlock Rapor (untuk mode live / Supabase)
      if (body.action === 'lock') {
        const studentIds: string[] = Array.isArray(body.studentIds) ? body.studentIds : [];
        if (studentIds.length === 0) {
          return NextResponse.json({ error: 'Tidak ada santri yang dipilih.' }, { status: 400 });
        }

        // Gunakan periodId dari body jika ada, jika tidak cari semester aktif
        let periodId = body.periodId;
        if (!periodId) {
          const { data: period, error: periodError } = await supabase
            .from('academic_periods')
            .select('id')
            .eq('is_active', true)
            .maybeSingle();
          if (periodError) throw periodError;
          if (!period) return NextResponse.json({ error: 'Belum ada semester aktif.' }, { status: 400 });
          periodId = period.id;
        }

        const shouldLock = Boolean(body.lock);
        const { data: reports, error } = await supabase
          .from('report_cards')
          .update({
            status: shouldLock ? 'locked' : 'draft',
            locked_by: shouldLock ? auth.id : null,
            locked_at: shouldLock ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .in('student_id', studentIds)
          .eq('period_id', periodId)
          .select('*');

        if (error) throw error;
        return NextResponse.json({ ok: true, updated: reports?.length ?? 0, reports });
      }

      // 2. Aksi Update Status Distribusi (Delivery)
      if (body.action === 'delivery' && body.studentId) {
        const { data: period, error: periodError } = await supabase
          .from('academic_periods')
          .select('id')
          .eq('is_active', true)
          .maybeSingle();
        if (periodError) throw periodError;
        if (!period) return NextResponse.json({ error: 'Belum ada semester aktif.' }, { status: 400 });

        const delivered = Boolean(body.delivered);
        const { data: report, error } = await supabase
          .from('report_cards')
          .update({
            delivery_status: delivered ? 'sudah_dikirim' : 'belum_dikirim',
            delivered_at: delivered ? new Date().toISOString() : null,
          })
          .eq('student_id', body.studentId)
          .eq('period_id', period.id)
          .select('*')
          .maybeSingle();
        if (error) throw error;
        if (!report) return NextResponse.json({ error: 'Rapor belum tersimpan untuk santri ini.' }, { status: 404 });
        return NextResponse.json({ report });
      }

      return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
    }

    if (body.action === 'lock') {
      const result = mockSetReportLockStatus(auth, body.studentIds || [], Boolean(body.lock), body.periodId);
      return NextResponse.json(result);
    }
    if (body.action === 'delivery') {
      const report = mockMarkReportDelivered(auth, body.studentId, Boolean(body.delivered));
      return NextResponse.json({ report });
    }
    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}