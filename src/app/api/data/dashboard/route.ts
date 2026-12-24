import { NextRequest, NextResponse } from 'next/server';
import { mockGetAdminDashboard } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { MONTHS_ID, UMMI_LEVELS } from '@/lib/constants';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';
import type { AcademicPeriod, AdminDashboardStats } from '@/types/database';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const periodId = req.nextUrl.searchParams.get('periodId') || undefined;
    if (isMockMode()) {
      return NextResponse.json({ stats: mockGetAdminDashboard(periodId) });
    }

    const supabase = createSupabaseAdminClient();
    let periodQuery = supabase.from('academic_periods').select('*');
    periodQuery = periodId
      ? periodQuery.eq('id', periodId)
      : periodQuery.eq('is_active', true);
    const { data: selectedPeriod, error: periodError } = await periodQuery.maybeSingle();
    let activePeriod = selectedPeriod;
    if (periodError) throw periodError;
    if (!activePeriod && !periodId) {
      const result = await supabase
        .from('academic_periods')
        .select('*')
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (result.error) throw result.error;
      activePeriod = result.data;
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const attendanceStart = new Date(year, now.getMonth() - 5, 1).toISOString().slice(0, 10);
    const [{ data: students, error: studentsError }, { data: groups, error: groupsError }, { data: teachers, error: teachersError }, { data: payments, error: paymentsError }, { data: attendance, error: attendanceError }, { data: promotions, error: promotionsError }, { data: announcements, error: announcementsError }] = await Promise.all([
      supabase.from('students').select('id, status, group_id, monthly_infaq_amount'),
      supabase.from('groups').select('id, name, level, teacher_id'),
      supabase.from('profiles').select('id').eq('role', 'guru').eq('is_active', true),
      supabase.from('infaq_payments').select('amount, status').eq('month', month).eq('year', year),
      supabase.from('attendances').select('attendance_date, status').gte('attendance_date', attendanceStart),
      supabase.from('level_promotions').select('*, students(full_name, nis)').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
      supabase.from('announcements').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(3),
    ]);
    if (studentsError) throw studentsError;
    if (groupsError) throw groupsError;
    if (teachersError) throw teachersError;
    if (paymentsError) throw paymentsError;
    if (attendanceError) throw attendanceError;
    if (promotionsError) throw promotionsError;
    if (announcementsError) throw announcementsError;

    const activeStudents = (students ?? []).filter((student) => student.status === 'aktif');
    const groupsById = new Map((groups ?? []).map((group) => [group.id, group]));
    const currentPayments = payments ?? [];
    const paidPayments = currentPayments.filter((payment) => payment.status === 'lunas');
    const reportRows = activePeriod?.id
      ? await supabase.from('report_cards').select('student_id, group_id, status').eq('period_id', activePeriod.id)
      : { data: [], error: null };
    if (reportRows.error) throw reportRows.error;

    const monthBuckets = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(year, now.getMonth() - 5 + index, 1);
      return {
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        month: MONTHS_ID[date.getMonth()].slice(0, 3),
        hadir: 0,
        izin: 0,
        sakit: 0,
        alfa: 0,
      };
    });
    const attendanceByMonth = new Map(monthBuckets.map((bucket) => [bucket.key, bucket]));
    for (const row of attendance ?? []) {
      const bucket = attendanceByMonth.get(row.attendance_date.slice(0, 7));
      if (bucket && row.status in bucket) bucket[row.status as 'hadir' | 'izin' | 'sakit' | 'alfa'] += 1;
    }
    const monthlyAttendance = monthBuckets.map((bucket) => {
      const total = bucket.hadir + bucket.izin + bucket.sakit + bucket.alfa;
      return { ...bucket, rate: total ? Math.round((bucket.hadir / total) * 100) : 0 };
    });

    const reportProgressByGroup = (groups ?? []).map((group) => {
      const groupStudents = activeStudents.filter((student) => student.group_id === group.id);
      const groupReports = (reportRows.data ?? []).filter((report) => report.group_id === group.id);
      const counts = { belum_mulai: 0, draft: 0, submitted: 0, locked: 0 };
      for (const student of groupStudents) {
        const report = groupReports.find((item) => item.student_id === student.id);
        if (!report) counts.belum_mulai += 1;
        else if (report.status === 'draft') counts.draft += 1;
        else if (report.status === 'submitted') counts.submitted += 1;
        else counts.locked += 1;
      }
      const total = groupStudents.length;
      return {
        group_id: group.id,
        group_name: group.name,
        level: group.level,
        teacher_name: 'Belum ditugaskan',
        total_students: total,
        ...counts,
        completion_pct: total ? Math.round(((counts.locked + counts.submitted) / total) * 100) : 0,
      };
    });
    const activePeriodData: AcademicPeriod = activePeriod ?? {
      id: '',
      name: 'Belum diatur',
      semester: 'ganjil',
      start_date: `${year}-01-01`,
      end_date: `${year}-12-31`,
      is_active: false,
    };
    const stats: AdminDashboardStats = {
      activePeriod: activePeriodData,
      totalActiveStudents: activeStudents.length,
      totalTeachers: teachers?.length ?? 0,
      totalGroups: groups?.length ?? 0,
      infaqPaidCount: paidPayments.length,
      infaqTotalCount: currentPayments.length,
      infaqPaidPercentage: currentPayments.length ? Math.round((paidPayments.length / currentPayments.length) * 100) : 0,
      infaqPaidAmount: paidPayments.reduce((total, payment) => total + payment.amount, 0),
      infaqTargetAmount: currentPayments.reduce((total, payment) => total + payment.amount, 0),
      levelDistribution: UMMI_LEVELS.map((level) => ({
        level: level.value,
        label: level.shortLabel,
        count: activeStudents.filter((student) => groupsById.get(student.group_id ?? '')?.level === level.value).length,
      })),
      monthlyAttendance,
      reportProgressByGroup,
      pendingPromotions: (promotions ?? []).map((promotion) => ({
        ...promotion,
        student_name: promotion.students?.full_name ?? null,
        student_nis: promotion.students?.nis ?? null,
      })),
      recentAnnouncements: announcements ?? [],
    };
    return NextResponse.json({ stats });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
