import { PrintToolbar } from '@/components/print/print-toolbar';
import { SUBJECT_CATEGORY_LABEL, UMMI_LEVEL_LABEL } from '@/lib/constants';
import { getPrintSettings, resolvePrintSettingsImages, resolvePrivatePrintImage } from '@/lib/print-settings';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { requirePageUser } from '@/lib/route-auth';
import { formatDateLongID } from '@/lib/utils';
import type { SubjectCategory, UmmiLevel } from '@/types/database';

export default async function CetakRaporPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requirePageUser({ allowRole: ['admin', 'guru'] });
  const { studentId } = await params;
  const supabase = createSupabaseAdminClient();
  const settings = await resolvePrintSettingsImages(await getPrintSettings());

  // 1. Ambil data santri langsung dari Supabase
  const { data: stu, error: stuErr } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .single();

  if (stuErr || !stu) {
    return (
      <div className="mx-auto mt-20 max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-700">
        <h1 className="text-base font-bold text-slate-900">Rapor Tidak Ditemukan</h1>
        <p className="mt-2">
          Santri dengan ID <code>{studentId}</code> tidak ditemukan di database Supabase.
        </p>
      </div>
    );
  }

  // 2. Ambil data kelompok, guru, dan periode aktif dari Supabase
  const { data: grp } = stu.group_id
    ? await supabase.from('groups').select('*').eq('id', stu.group_id).single()
    : { data: null };

  const { data: teacher } = grp?.teacher_id
    ? await supabase
        .from('profiles')
        .select('full_name, signature_path')
        .eq('id', grp.teacher_id)
        .single()
    : { data: null };

const { data: period } = await supabase
    .from('academic_periods')
    .select('*')
    .eq('is_active', true)
    .maybeSingle();

  const { data: reportCard } = period?.id
    ? await supabase
        .from('report_cards')
        .select('*')
        .eq('student_id', studentId)
        .eq('period_id', period.id)
        .maybeSingle()
    : { data: null };
const { data: itemsData } = reportCard?.id
    ? await supabase
        .from('report_card_items') // sesuaikan jika nama tabel nilaimu berbeda
        .select('*')
        .eq('report_card_id', reportCard.id)
    : { data: [] };
  const teacherSignaturePath = await resolvePrivatePrintImage(teacher?.signature_path ?? null);

  const numericScores = (itemsData ?? [])
    .map((it) => it.score_numeric)
    .filter((val): val is number => typeof val === 'number');

  const calculatedAvg =
    numericScores.length > 0
      ? Math.round((numericScores.reduce((a, b) => a + b, 0) / numericScores.length) * 10) / 10
      : null;
  // 3. Susun objek report agar cocok dengan tampilan JSX di bawahnya
  const report = {
    student_name: stu.full_name as string,
    student_nis: stu.nis as string,
    guardian_name: (stu.guardian_name ?? null) as string | null,
    group_name: (grp?.name ?? '-') as string,
    teacher_name: (teacher?.full_name ?? '-') as string,
    teacher_signature_path: teacherSignaturePath,
    period_name: (period?.name ?? '2026/2027') as string,
    period_semester: (period?.semester ?? 'ganjil') as string,
    start_level: (grp?.level ?? 'jilid_1') as UmmiLevel,
    start_page: 1 as number | null,
    end_level: (grp?.level ?? 'jilid_1') as UmmiLevel,
    end_page: 1 as number | null,
    last_promotion_date: null as string | null,
    teacher_note: (reportCard?.teacher_note ?? '') as string,
    status: (reportCard?.status ?? 'draft') as string,
    attendance_summary: {
      hadir: Number(reportCard?.hadir ?? 0),
      sakit: Number(reportCard?.sakit ?? 0),
      izin: Number(reportCard?.izin ?? 0),
      alfa: Number(reportCard?.alfa ?? 0),
    },
   average_score: calculatedAvg,
    items: (itemsData ?? []) as Array<{
      id: string;
      category_snapshot: SubjectCategory;
      subject_name_snapshot: string;
      scoring_type_snapshot: string;
      kkm_snapshot: number | null;
      score_numeric: number | null;
      score_predicate: string | null;
      pass_status: string | null;
    }>,
  };

  const categories: SubjectCategory[] = [
    'ummi_reading',
    'tahfidz',
    'daily_prayer',
    'dinniyah',
    'worship_practice',
    'character',
  ];

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <style>{`@media print { @page { size: A4 portrait; margin: 10mm; } }`}</style>
      <PrintToolbar title={`Rapor TPQ — ${report.student_name}`} />

      <article className="print-sheet mx-auto my-6 w-full max-w-[210mm] rounded-xl border border-slate-200 bg-white p-8 shadow-md text-slate-900">
        {/* Kop Surat */}
        <header className="mb-5 flex items-center gap-4 border-b-4 border-double border-emerald-deep pb-4">
          {settings.logo_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logo_path} alt="Logo TPQ" loading="eager" className="h-16 w-16 shrink-0 object-contain" />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-emerald-deep bg-emerald-soft font-serif text-xl font-bold text-emerald-deep">
              AH
            </div>
          )}
          <div className="flex-1 text-center">
            {settings.letterhead_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.letterhead_path} alt="Kop surat TPQ" loading="eager" className="mx-auto mb-1 max-h-20 max-w-full object-contain" />
            ) : (
              <p className="text-[11px] font-semibold text-gold-accent uppercase">
                {settings.letterhead_text || "TAMAN PENDIDIKAN AL-QUR'AN • METODE UMMI"}
              </p>
            )}
            <p className="text-[11px] font-semibold tracking-wider text-gold-accent uppercase">
              {settings.letterhead_text || "TAMAN PENDIDIKAN AL-QUR'AN • METODE UMMI"}
            </p>
            <h1 className="font-serif text-2xl font-bold tracking-wide text-emerald-deep">
              {settings.name}
            </h1>
            <p className="text-[11px] text-slate-600">
              {settings.address} {settings.phone ? `• Telp/WA: ${settings.phone}` : ''}
            </p>
          </div>
          <div className="hidden h-16 w-16 sm:block" />
        </header>

        <div className="mb-4 text-center">
          <h2 className="text-base font-bold uppercase tracking-wider text-slate-900">
            Laporan Hasil Belajar Santri (Rapor)
          </h2>
          <p className="text-xs text-slate-600">
            Semester {report.period_semester === 'ganjil' ? 'Ganjil' : 'Genap'} Tahun Ajaran{' '}
            {report.period_name}
          </p>
        </div>

        {/* Identitas */}
        <section className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border border-slate-200 bg-ivory/60 px-4 py-3 text-xs">
          <p className="break-words">
            <span className="inline-block w-28 text-slate-500">Nama Santri</span>:{' '}
            <strong>{report.student_name}</strong>
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Kelompok Ummi</span>:{' '}
            <strong>{report.group_name}</strong>
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">NIS</span>:{' '}
            <span className="font-mono font-semibold">{report.student_nis}</span>
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Posisi Awal</span>:{' '}
            {report.start_level ? UMMI_LEVEL_LABEL[report.start_level] : '-'} (Hal{' '}
            {report.start_page ?? '-'})
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Wali Santri</span>:{' '}
            {report.guardian_name || '-'}
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Posisi Akhir</span>:{' '}
            <strong>
              {report.end_level ? UMMI_LEVEL_LABEL[report.end_level] : '-'} (Hal{' '}
              {report.end_page ?? '-'})
            </strong>
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Ustadz/ah</span>:{' '}
            {report.teacher_name}
          </p>
          <p>
            <span className="inline-block w-28 text-slate-500">Naik Jilid Terakhir</span>:{' '}
            {report.last_promotion_date ? formatDateLongID(report.last_promotion_date) : '-'}
          </p>
        </section>

        {/* Tabel Nilai per Kategori */}
        <section className="space-y-3">
          {categories.map((cat) => {
            const items = report.items.filter((i) => i.category_snapshot === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat} className="avoid-break">
                <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-emerald-deep">
                  {SUBJECT_CATEGORY_LABEL[cat]}
                </h3>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-emerald-soft text-emerald-deep">
                      <th className="w-8 border border-slate-300 px-2 py-1.5 text-center">No</th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                        Aspek / Materi
                      </th>
                      <th className="w-16 border border-slate-300 px-2 py-1.5 text-center">KKM</th>
                      <th className="w-24 border border-slate-300 px-2 py-1.5 text-center">
                        Nilai / Hasil
                      </th>
                      <th className="w-36 border border-slate-300 px-2.5 py-1.5 text-left">
                        Predikat / Ket.
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it, idx) => {
                      const ket =
                        it.scoring_type_snapshot === 'numeric'
                          ? `${it.score_predicate || '-'}${
                              it.kkm_snapshot !== null && it.score_numeric !== null
                                ? it.score_numeric >= it.kkm_snapshot
                                  ? ' (Tuntas)'
                                  : ' (Belum Tuntas)'
                                : ''
                            }`
                          : it.scoring_type_snapshot === 'pass_fail'
                            ? it.pass_status === 'lulus'
                              ? 'Lulus'
                              : 'Belum Lulus'
                            : it.score_predicate || '-';
                      return (
                        <tr key={it.id}>
                          <td className="border border-slate-300 px-2 py-1 text-center">{idx + 1}</td>
                          <td className="border border-slate-300 px-2.5 py-1">
                            {it.subject_name_snapshot}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 text-center font-mono">
                            {it.kkm_snapshot ?? '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                            {it.scoring_type_snapshot === 'numeric'
                              ? it.score_numeric ?? '-'
                              : it.scoring_type_snapshot === 'pass_fail'
                                ? it.pass_status === 'lulus'
                                  ? 'Lulus'
                                  : 'Belum'
                                : it.score_predicate || '-'}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1 text-[11px]">{ket}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </section>

        {/* Ketidakhadiran & Rata-rata */}
        <section className="avoid-break mt-4 grid grid-cols-2 gap-4 text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th colSpan={2} className="border border-slate-300 px-2.5 py-1 text-left">
                  Rekap Ketidakhadiran
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 px-2.5 py-1">Sakit</td>
                <td className="border border-slate-300 px-2.5 py-1 text-center font-semibold">
                  {report.attendance_summary.sakit} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-2.5 py-1">Izin</td>
                <td className="border border-slate-300 px-2.5 py-1 text-center font-semibold">
                  {report.attendance_summary.izin} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-2.5 py-1">Alfa (Tanpa Keterangan)</td>
                <td className="border border-slate-300 px-2.5 py-1 text-center font-semibold">
                  {report.attendance_summary.alfa} hari
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-col justify-center rounded-lg border border-slate-300 bg-emerald-soft/40 p-3 text-center">
            <p className="text-[11px] font-medium text-slate-600">Rata-rata Nilai Angka</p>
            <p className="mt-1 text-2xl font-bold text-emerald-deep">
              {report.average_score === null ? '-' : Math.round(report.average_score)}
            </p>
            <p className="text-[10px] text-slate-500">
              Status Rapor: {report.status === 'locked' ? 'Resmi / Terkunci' : report.status}
            </p>
          </div>
        </section>

        {/* Catatan Pengajar */}
        <section className="avoid-break mt-4 rounded-lg border border-slate-300 bg-ivory/60 px-4 py-3 text-xs">
          <p className="font-bold text-emerald-deep">Catatan Ustadz/ah / Wali Kelompok:</p>
          <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-800">
            {report.teacher_note || 'Alhamdulillah, terus tingkatkan semangat belajar Al-Qur\'an.'}
          </p>
        </section>

        {/* Blok Tanda Tangan */}
        <footer className="avoid-break mt-8 grid grid-cols-3 gap-4 text-center text-xs">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Orang Tua / Wali Santri</p>
            <div className="h-16" />
            <p className="border-t border-slate-400 pt-1 font-semibold">
              {report.guardian_name || '( ........................ )'}
            </p>
          </div>

          <div className="relative">
            <p>Kota Demo, 23 Desember 2026</p>
            <p className="font-semibold">Kepala / Koordinator TPQ</p>
            <div className="relative flex h-16 items-center justify-center">
              {settings.stamp_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.stamp_path}
                  alt="Stempel"
                  loading="eager"
                  className="pointer-events-none absolute h-16 w-16 object-contain opacity-60"
                />
              )}
              {settings.headmaster_signature_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.headmaster_signature_path}
                  alt="TTD Kepala"
                  loading="eager"
                  className="h-12 object-contain"
                />
              ) : (
                <span className="text-[10px] italic text-slate-300">(TTD Demo)</span>
              )}
            </div>
            <p className="border-t border-slate-400 pt-1 font-semibold">
              {settings.headmaster_name || 'H. Sulaiman'}
            </p>
          </div>

          <div>
            <p>&nbsp;</p>
            <p className="font-semibold">Ustadz/ah Pengajar</p>
            <div className="flex h-16 items-center justify-center">
              {report.teacher_signature_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={report.teacher_signature_path}
                  alt="TTD Guru"
                  loading="eager"
                  className="h-12 object-contain"
                />
              ) : (
                <span className="text-[10px] italic text-slate-300">(TTD Demo)</span>
              )}
            </div>
            <p className="border-t border-slate-400 pt-1 font-semibold">{report.teacher_name}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
