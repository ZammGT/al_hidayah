import { redirect } from 'next/navigation';
import { PrintToolbar } from '@/components/print/print-toolbar';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import { mockGetPromotionById, mockGetSettings } from '@/lib/mock-store';
import { getAuthSession, getWaliSession } from '@/lib/session';
import { formatDateLongID } from '@/lib/utils';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';
import type { LevelPromotion } from '@/types/database';

export default async function CetakSertifikatPage({
  params,
}: {
  params: Promise<{ promoId: string }>;
}) {
  const { promoId } = await params;
  const auth = await getAuthSession();
  const wali = await getWaliSession();
  if (!auth && !wali) redirect('/login');

  let promo: (LevelPromotion & { guardian_name: string | null }) | null = null;
  if (isMockMode()) {
    promo = mockGetPromotionById(promoId);
  } else {
    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase
      .from('level_promotions')
      .select('*')
      .eq('id', promoId)
      .maybeSingle();
    if (error) throw error;
    if (row) {
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('full_name, nis, guardian_name, group_id')
        .eq('id', row.student_id)
        .maybeSingle();
      if (studentError) throw studentError;
      const [{ data: group, error: groupError }, { data: examiner, error: examinerError }] = await Promise.all([
        student?.group_id
          ? supabase.from('groups').select('name').eq('id', student.group_id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        row.examiner_id
          ? supabase.from('profiles').select('full_name').eq('id', row.examiner_id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (groupError) throw groupError;
      if (examinerError) throw examinerError;
      promo = {
        ...row,
        student_name: student?.full_name ?? null,
        student_nis: student?.nis ?? null,
        guardian_name: student?.guardian_name ?? null,
        group_name: group?.name ?? null,
        examiner_name: examiner?.full_name ?? null,
      };
    }
  }
  if (!promo) {
    return <div className="p-8 text-center text-sm">Sertifikat tidak ditemukan.</div>;
  }

  // Pastikan wali hanya bisa membuka sertifikat anaknya sendiri (tanpa ekspos gambar TTD/stempel)
  const isWaliView = !auth && Boolean(wali);
  if (isWaliView && promo.student_id !== wali?.studentId) {
    redirect('/pantau');
  }

  const settings = mockGetSettings();

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <style>{`@media print { @page { size: A4 landscape; margin: 10mm; } }`}</style>
      <PrintToolbar title={`Sertifikat — ${promo.student_name}`} />

      <article className="print-sheet mx-auto my-6 flex min-h-[180mm] w-full max-w-[277mm] flex-col justify-between rounded-xl border-8 border-double border-emerald-deep bg-white p-10 text-center shadow-lg relative overflow-hidden">
        <div className="pointer-events-none absolute inset-4 rounded-lg border border-amber-400/70" />

        <div className="relative z-10 space-y-2">
          <p className="text-xs font-bold tracking-[0.25em] text-gold-accent uppercase">
            {settings.letterhead_text || "TAMAN PENDIDIKAN AL-QUR'AN • METODE UMMI"}
          </p>
          <p className="text-sm font-bold text-emerald-deep">{settings.name}</p>
          <h1 className="pt-4 font-serif text-4xl font-bold tracking-wide text-emerald-deep sm:text-5xl">
            Sertifikat Kenaikan Jilid
          </h1>
          <p className="font-mono text-xs text-slate-600">
            Nomor: {promo.certificate_number || 'DRAFT / BELUM TERBIT'}
          </p>
        </div>

        <div className="relative z-10 my-8 space-y-4">
          <p className="text-sm text-slate-600">Diberikan dengan bangga dan penuh syukur kepada:</p>
          <p className="mx-auto inline-block border-b-2 border-gold-accent px-10 pb-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            {promo.student_name}
          </p>
          <p className="font-mono text-xs text-slate-500">NIS: {promo.student_nis || '-'}</p>

          <p className="mx-auto max-w-2xl pt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
            Telah mengikuti evaluasi / Munaqosyah Metode Ummi dan dinyatakan{' '}
            <strong className="text-emerald-deep">
              {promo.status === 'passed' ? 'LULUS' : 'DALAM EVALUASI'}
            </strong>{' '}
            kenaikan tingkat dari <strong>{UMMI_LEVEL_LABEL[promo.from_level]}</strong> menuju{' '}
            <strong className="text-emerald-deep">{UMMI_LEVEL_LABEL[promo.to_level]}</strong>.
          </p>
          {promo.notes && (
            <p className="mx-auto max-w-xl text-xs italic text-slate-500">&ldquo;{promo.notes}&rdquo;</p>
          )}
        </div>

        <div className="avoid-break relative z-10 grid grid-cols-2 gap-8 pt-4 text-xs">
          <div>
            <p className="text-slate-500">Penguji Munaqosyah</p>
            <div className="h-14" />
            <p className="mx-auto w-56 border-t border-slate-400 pt-1.5 font-bold text-slate-900">
              {promo.examiner_name || settings.headmaster_name || 'Tim Penguji Ummi'}
            </p>
          </div>
          <div className="relative">
            <p className="text-slate-500">
              Ditetapkan pada {formatDateLongID(promo.exam_date || promo.proposed_date)}
            </p>
            <div className="relative flex h-14 items-center justify-center">
              {!isWaliView && settings.stamp_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.stamp_path}
                  alt="Stempel"
                  className="pointer-events-none absolute h-16 w-16 opacity-60 object-contain"
                />
              )}
              {!isWaliView && settings.headmaster_signature_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.headmaster_signature_path}
                  alt="TTD Kepala"
                  className="h-12 object-contain"
                />
              )}
            </div>
            <p className="mx-auto w-56 border-t border-slate-400 pt-1.5 font-bold text-slate-900">
              {settings.headmaster_name || 'H. Sulaiman'}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
