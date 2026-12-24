import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type { DailyProgressLog, ReportCardItem, WaliPortalData } from '@/types/database';

export async function getSupabaseWaliPortalData(studentId: string): Promise<WaliPortalData | null> {
  const supabase = createSupabaseAdminClient();
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('id, nis, full_name, gender, status, active_tracks, group_id, access_code_active')
    .eq('id', studentId)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student || !student.access_code_active) return null;

  const [{ data: periods, error: periodsError }, { data: group, error: groupError }] = await Promise.all([
    supabase.from('academic_periods').select('*').order('start_date', { ascending: false }),
    student.group_id
      ? supabase.from('groups').select('id, name, level, teacher_id').eq('id', student.group_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (periodsError) throw periodsError;
  if (groupError) throw groupError;
  const period = periods?.find((item) => item.is_active) ?? periods?.[0];
  if (!period) return null;

  const [{ data: teacher, error: teacherError }, { data: logRows, error: logsError }, { data: allReports, error: reportsError }, { data: certificates, error: certificatesError }, { data: currentInfaq, error: infaqError }] = await Promise.all([
    group?.teacher_id
      ? supabase.from('profiles').select('full_name').eq('id', group.teacher_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('daily_progress_logs').select('*').eq('student_id', studentId).order('log_date', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('report_cards').select('*').eq('student_id', studentId),
    supabase.from('level_promotions').select('id, from_level, to_level, exam_date, certificate_number, certificate_issued_at').eq('student_id', studentId).eq('status', 'passed'),
    supabase.from('infaq_payments').select('month, year, amount, status, paid_at').eq('student_id', studentId).eq('month', new Date().getMonth() + 1).eq('year', new Date().getFullYear()).maybeSingle(),
  ]);
  if (teacherError) throw teacherError;
  if (logsError) throw logsError;
  if (reportsError) throw reportsError;
  if (certificatesError) throw certificatesError;
  if (infaqError) throw infaqError;

  const logs = (logRows ?? []) as DailyProgressLog[];
  const subjectIds = [...new Set(logs.map((log) => log.subject_id).filter((id): id is string => Boolean(id)))];
  const { data: subjects, error: subjectsError } = subjectIds.length
    ? await supabase.from('master_subjects').select('id, name').in('id', subjectIds)
    : { data: [], error: null };
  if (subjectsError) throw subjectsError;
  const subjectNames = new Map((subjects ?? []).map((subject) => [subject.id, subject.name]));
  const enrichedLogs = logs.map((log) => ({
    ...log,
    subject_name: log.subject_id ? subjectNames.get(log.subject_id) ?? null : null,
  }));
  const readingLogs = enrichedLogs.filter((log) => log.track_type === 'ummi_reading');
  const prayerLogs = enrichedLogs.filter((log) => log.track_type === 'daily_prayer');
  const tahfidzLogs = enrichedLogs.filter((log) => log.track_type === 'tahfidz');
  const worshipLogs = enrichedLogs.filter((log) => log.track_type === 'worship_practice');

  const countAttendance = async (periodId: string) => {
    const selectedPeriod = periods?.find((item) => item.id === periodId);
    if (!selectedPeriod) return { hadir: 0, sakit: 0, izin: 0, alfa: 0 };
    const { data, error } = await supabase
      .from('attendances')
      .select('status')
      .eq('student_id', studentId)
      .gte('attendance_date', selectedPeriod.start_date)
      .lte('attendance_date', selectedPeriod.end_date);
    if (error) throw error;
    const counts = { hadir: 0, sakit: 0, izin: 0, alfa: 0 };
    for (const row of data ?? []) counts[row.status as keyof typeof counts] += 1;
    return counts;
  };

  const lockedCards = (allReports ?? []).filter((report) => report.status === 'locked');
  const lockedCardIds = lockedCards.map((report) => report.id);
  const { data: reportItems, error: itemsError } = lockedCardIds.length
    ? await supabase.from('report_card_items').select('*').in('report_card_id', lockedCardIds)
    : { data: [], error: null };
  if (itemsError) throw itemsError;
  const itemsByReport = new Map<string, ReportCardItem[]>();
  for (const item of (reportItems ?? []) as ReportCardItem[]) {
    const rows = itemsByReport.get(item.report_card_id) ?? [];
    rows.push(item);
    itemsByReport.set(item.report_card_id, rows);
  }
  const lockedReports = await Promise.all(lockedCards.map(async (report) => {
    const items = itemsByReport.get(report.id) ?? [];
    const numericScores = items
      .map((item) => item.score_numeric)
      .filter((score): score is number => score !== null && score !== undefined);
    return {
      id: report.id,
      period_id: report.period_id,
      period_name: periods?.find((item) => item.id === report.period_id)?.name ?? '-',
      period_semester: periods?.find((item) => item.id === report.period_id)?.semester ?? 'ganjil',
      start_level: report.start_level,
      start_page: report.start_page,
      end_level: report.end_level,
      end_page: report.end_page,
      last_promotion_date: report.last_promotion_date,
      teacher_note: report.teacher_note,
      locked_at: report.locked_at,
      attendance_summary: await countAttendance(report.period_id),
      items,
      average_score: numericScores.length
        ? numericScores.reduce((total, score) => total + score, 0) / numericScores.length
        : null,
    };
  }));

  const attendanceSummary = await countAttendance(period.id);
  const totalAttendance = attendanceSummary.hadir + attendanceSummary.sakit + attendanceSummary.izin + attendanceSummary.alfa;
  return {
    student: {
      id: student.id,
      nis: student.nis,
      full_name: student.full_name,
      gender: student.gender,
      status: student.status,
      active_tracks: student.active_tracks,
      group_name: group?.name ?? 'Belum Ditempatkan',
      group_level: group?.level ?? 'pra_tk',
      teacher_name: teacher?.full_name ?? '-',
    },
    period: { id: period.id, name: period.name, semester: period.semester },
    latestReading: readingLogs[0]
      ? {
          level: readingLogs[0].level ?? group?.level ?? 'jilid_1',
          page_start: readingLogs[0].page_start,
          page_end: readingLogs[0].page_end,
          quality: readingLogs[0].quality,
          log_date: readingLogs[0].log_date,
        }
      : null,
    latestPrayer: prayerLogs[0]
      ? {
          subject_name: prayerLogs[0].subject_name ?? 'Doa Harian',
          quality: prayerLogs[0].quality,
          log_date: prayerLogs[0].log_date,
        }
      : null,
    latestTahfidz: tahfidzLogs[0]
      ? {
          subject_name: tahfidzLogs[0].subject_name ?? 'Juz Amma',
          verse_range: tahfidzLogs[0].verse_range,
          quality: tahfidzLogs[0].quality,
          log_date: tahfidzLogs[0].log_date,
        }
      : null,
    attendanceSummary: {
      ...attendanceSummary,
      total: totalAttendance,
      percentage: totalAttendance ? Math.round((attendanceSummary.hadir / totalAttendance) * 100) : 0,
    },
    currentInfaq: currentInfaq ?? null,
    readingLogs,
    prayerLogs,
    tahfidzLogs,
    worshipLogs,
    lockedReports,
    hasPendingReport: (allReports ?? []).some((report) => report.status !== 'locked') || (allReports ?? []).length === 0,
    certificates: certificates ?? [],
  };
}
