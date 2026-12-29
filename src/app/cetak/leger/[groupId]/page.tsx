import { PrintToolbar } from '@/components/print/print-toolbar';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import {
  mockListGroups,
  mockListReports,
  mockListTeachers,
} from '@/lib/mock-store';
import { getPrintSettings, resolvePrintSettingsImages, resolvePrivatePrintImage } from '@/lib/print-settings';
import { requirePageUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isTeacherAssignedToGroup } from '@/lib/group-access';
import { isMockMode } from '@/lib/utils';
import type { ReportCardDetail, UmmiLevel } from '@/types/database';

type LegerRow = Pick<ReportCardDetail, 'student_id' | 'student_nis' | 'student_name' | 'end_level' | 'end_page' | 'average_score' | 'attendance_summary'> & {
  items: Pick<ReportCardDetail['items'][number], 'scoring_type_snapshot' | 'subject_name_snapshot' | 'score_numeric'>[];
};

type LegerGroup = { name: string; level: UmmiLevel; teacher_name: string | null };

export default async function CetakLegerPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const user = await requirePageUser({ allowRole: ['admin', 'guru'] });
  const { groupId } = await params;
  let teacherSignaturePath: string | null = null;
  let group: LegerGroup | null = null;
  let reports: LegerRow[] = [];

  if (isMockMode()) {
    const groups = mockListGroups(user);
    group = groups.find((item) => item.id === groupId) ?? null;
    reports = mockListReports(user, groupId);
    const teacher = mockListTeachers().find((item) => item.group_ids.includes(groupId));
    teacherSignaturePath = teacher?.signature_path ?? null;
  } else {
    const supabase = createSupabaseAdminClient();
    const { data: groupData, error: groupError } = await supabase
      .from('groups')
      .select('id, name, level, teacher_id')
      .eq('id', groupId)
      .maybeSingle();
    if (groupError) throw groupError;

    if (groupData && (user.role === 'admin' || await isTeacherAssignedToGroup(supabase, user.id, groupId))) {
      const [{ data: students, error: studentsError }, { data: period, error: periodError }, { data: teacher, error: teacherError }] = await Promise.all([
        supabase.from('students').select('id, nis, full_name').eq('group_id', groupId).eq('status', 'aktif').order('full_name'),
        supabase.from('academic_periods').select('id, start_date, end_date').eq('is_active', true).maybeSingle(),
        groupData.teacher_id
          ? supabase.from('profiles').select('full_name, signature_path').eq('id', groupData.teacher_id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (studentsError) throw studentsError;
      if (periodError) throw periodError;
      if (teacherError) throw teacherError;
      group = { name: groupData.name, level: groupData.level, teacher_name: teacher?.full_name ?? null };
      teacherSignaturePath = await resolvePrivatePrintImage(teacher?.signature_path ?? null);

      const studentIds = (students ?? []).map((student) => student.id);
      if (studentIds.length) {
        const [{ data: cards, error: cardsError }, { data: attendance, error: attendanceError }] = await Promise.all([
          period
            ? supabase.from('report_cards').select('id, student_id, end_level, end_page').in('student_id', studentIds).eq('period_id', period.id)
            : Promise.resolve({ data: [], error: null }),
          period
            ? supabase.from('attendances').select('student_id, status').in('student_id', studentIds).gte('attendance_date', period.start_date).lte('attendance_date', period.end_date)
            : Promise.resolve({ data: [], error: null }),
        ]);
        if (cardsError) throw cardsError;
        if (attendanceError) throw attendanceError;

        const cardIds = (cards ?? []).map((card) => card.id);
        const { data: items, error: itemsError } = cardIds.length
          ? await supabase.from('report_card_items').select('report_card_id, scoring_type_snapshot, subject_name_snapshot, score_numeric').in('report_card_id', cardIds)
          : { data: [], error: null };
        if (itemsError) throw itemsError;

        const cardsByStudent = new Map((cards ?? []).map((card) => [card.student_id, card]));
        const itemsByCard = new Map<string, LegerRow['items']>();
        for (const item of items ?? []) {
          const cardItems = itemsByCard.get(item.report_card_id) ?? [];
          cardItems.push(item);
          itemsByCard.set(item.report_card_id, cardItems);
        }
        const attendanceByStudent = new Map<string, LegerRow['attendance_summary']>();
        for (const row of attendance ?? []) {
          const summary = attendanceByStudent.get(row.student_id) ?? { hadir: 0, sakit: 0, izin: 0, alfa: 0 };
          if (row.status in summary) summary[row.status as keyof typeof summary] += 1;
          attendanceByStudent.set(row.student_id, summary);
        }

        reports = (students ?? []).map((student) => {
          const card = cardsByStudent.get(student.id);
          const cardItems = card ? itemsByCard.get(card.id) ?? [] : [];
          const scores = cardItems
            .map((item) => item.score_numeric)
            .filter((score): score is number => typeof score === 'number');
          return {
            student_id: student.id,
            student_nis: student.nis,
            student_name: student.full_name,
            end_level: card?.end_level ?? groupData.level,
            end_page: card?.end_page ?? null,
            average_score: scores.length ? scores.reduce((total, score) => total + score, 0) / scores.length : null,
            attendance_summary: attendanceByStudent.get(student.id) ?? { hadir: 0, sakit: 0, izin: 0, alfa: 0 },
            items: cardItems,
          };
        });
      }
    }
  }

  reports.sort((a, b) => (b.average_score ?? -1) - (a.average_score ?? -1));
  const settings = await resolvePrintSettingsImages(await getPrintSettings());

  const subjectCols = Array.from(
    new Set(
      reports.flatMap((r) =>
        r.items
          .filter((i) => i.scoring_type_snapshot === 'numeric')
          .map((i) => i.subject_name_snapshot)
      )
    )
  ).slice(0, 8);

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <style>{`@media print { @page { size: A4 landscape; margin: 10mm; } }`}</style>
      <PrintToolbar title={`Leger Nilai — ${group?.name || 'Kelompok'}`} />

      <article className="print-sheet mx-auto my-6 w-full max-w-[277mm] rounded-xl border border-slate-200 bg-white p-6 shadow-md text-slate-900">
        <header className="mb-4 border-b-2 border-emerald-deep pb-3">
          <div className="mb-2 flex items-center justify-center gap-4">
            {settings.logo_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.logo_path} alt="Logo TPQ" loading="eager" className="h-14 w-14 shrink-0 object-contain" />
            )}
            <div className="text-center">
              <h1 className="font-serif text-xl font-bold text-emerald-deep">
                LEGER NILAI KELOMPOK — {settings.name}
              </h1>
              <p className="text-[10px] text-slate-600">
                {settings.address || ''}{settings.phone ? ` • ${settings.phone}` : ''}
              </p>
            </div>
          </div>
          <p className="text-center text-xs text-slate-600">
            Kelompok: <strong>{group?.name || '-'}</strong> (
            {group ? UMMI_LEVEL_LABEL[group.level] : '-'}) • Pengajar:{' '}
            <strong>{group?.teacher_name || '-'}</strong> • Semester Ganjil 2026/2027
          </p>
        </header>

        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-emerald-soft text-emerald-deep">
              <th className="border border-slate-300 px-2 py-1.5 text-center">Rank</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">NIS</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Nama Santri</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Jilid Akhir</th>
              {subjectCols.map((col) => (
                <th key={col} className="border border-slate-300 px-1.5 py-1.5 text-center">
                  {col.replace(/^QS\.\s*/, '').replace(/^Doa\s*/, 'Doa ')}
                </th>
              ))}
              <th className="border border-slate-300 px-2 py-1.5 text-center">Rata2</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">S/I/A</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r, idx) => (
              <tr key={r.student_id}>
                <td className="border border-slate-300 px-2 py-1 text-center font-mono">
                  {r.average_score !== null ? idx + 1 : '-'}
                </td>
                <td className="border border-slate-300 px-2 py-1 font-mono">{r.student_nis}</td>
                <td className="border border-slate-300 px-2 py-1 font-semibold">
                  {r.student_name}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center">
                  {r.end_level ? UMMI_LEVEL_LABEL[r.end_level] : '-'} ({r.end_page ?? '-'})
                </td>
                {subjectCols.map((col) => {
                  const found = r.items.find((i) => i.subject_name_snapshot === col);
                  return (
                    <td key={col} className="border border-slate-300 px-1.5 py-1 text-center font-mono">
                      {found?.score_numeric ?? '-'}
                    </td>
                  );
                })}
                <td className="border border-slate-300 px-2 py-1 text-center font-bold text-emerald-deep">
                  {r.average_score === null ? '-' : Math.round(r.average_score)}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center font-mono">
                  {r.attendance_summary.sakit}/{r.attendance_summary.izin}/{r.attendance_summary.alfa}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="avoid-break mt-8 grid grid-cols-2 gap-8 text-center text-xs">
          <div>
            <p>Mengetahui, Kepala / Koordinator TPQ</p>
            <div className="relative flex h-14 items-center justify-center">
              {settings.stamp_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.stamp_path} alt="Stempel" loading="eager" className="pointer-events-none absolute h-14 w-14 object-contain opacity-60" />
              )}
              {settings.headmaster_signature_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.headmaster_signature_path} alt="TTD Kepala" loading="eager" className="relative z-10 h-12 object-contain" />
              )}
            </div>
            <p className="mx-auto w-56 border-t border-slate-400 pt-1 font-semibold">
              {settings.headmaster_name || 'H. Sulaiman'}
            </p>
          </div>
          <div>
            <p>Ustadz/ah Pengajar Kelompok</p>
            <div className="flex h-14 items-center justify-center">
              {teacherSignaturePath && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={teacherSignaturePath} alt="TTD Guru" loading="eager" className="h-12 object-contain" />
              )}
            </div>
            <p className="mx-auto w-56 border-t border-slate-400 pt-1 font-semibold">
              {group?.teacher_name || '-'}
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}
