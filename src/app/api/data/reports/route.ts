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
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const studentId = req.nextUrl.searchParams.get('studentId');
    const groupId = req.nextUrl.searchParams.get('groupId') || undefined;
    const periodId = req.nextUrl.searchParams.get('periodId') || undefined;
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

      const userGroups = auth.role === 'admin'
        ? allGroups ?? []
        : (allGroups ?? []).filter((group) => group.teacher_id === auth.id);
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
      if (body.action !== 'delivery' || !body.studentId) {
        return NextResponse.json({ error: 'Aksi live yang didukung hanya pembaruan status distribusi.' }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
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
