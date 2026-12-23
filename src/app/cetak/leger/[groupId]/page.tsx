import { PrintToolbar } from '@/components/print/print-toolbar';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import {
  mockGetSettings,
  mockListGroups,
  mockListReports,
} from '@/lib/mock-store';
import { requirePageUser } from '@/lib/route-auth';

export default async function CetakLegerPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const user = await requirePageUser({ allowRole: ['admin', 'guru'] });
  const { groupId } = await params;
  const groups = mockListGroups(user);
  const group = groups.find((g) => g.id === groupId);
  const reports = mockListReports(user, groupId).sort(
    (a, b) => (b.average_score ?? -1) - (a.average_score ?? -1)
  );
  const settings = mockGetSettings();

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
        <header className="mb-4 border-b-2 border-emerald-deep pb-3 text-center">
          <h1 className="font-serif text-xl font-bold text-emerald-deep">
            LEGER NILAI KELOMPOK — {settings.name}
          </h1>
          <p className="text-xs text-slate-600">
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
                  {r.average_score ?? '-'}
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
            <div className="h-14" />
            <p className="mx-auto w-56 border-t border-slate-400 pt-1 font-semibold">
              {settings.headmaster_name || 'H. Sulaiman'}
            </p>
          </div>
          <div>
            <p>Ustadz/ah Pengajar Kelompok</p>
            <div className="h-14" />
            <p className="mx-auto w-56 border-t border-slate-400 pt-1 font-semibold">
              {group?.teacher_name || '-'}
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}
