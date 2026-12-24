import { PrintToolbar } from '@/components/print/print-toolbar';
import { mockGetInfaqById, mockGetSettings } from '@/lib/mock-store';
import { requirePageUser } from '@/lib/route-auth';
import { formatDateLongID, formatMonthYear, formatRupiah } from '@/lib/utils';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export default async function CetakKuitansiPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  await requirePageUser({ allowRole: ['admin'] });
  const { paymentId } = await params;
  let payment;
  if (isMockMode()) {
    payment = mockGetInfaqById(paymentId);
  } else {
    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase
      .from('infaq_payments')
      .select('*')
      .eq('id', paymentId)
      .maybeSingle();
    if (error) throw error;
    if (row) {
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('full_name, nis, guardian_name, group_id')
        .eq('id', row.student_id)
        .maybeSingle();
      if (studentError) throw studentError;
      const { data: group, error: groupError } = student?.group_id
        ? await supabase.from('groups').select('name').eq('id', student.group_id).maybeSingle()
        : { data: null, error: null };
      if (groupError) throw groupError;
      payment = {
        ...row,
        student_name: student?.full_name ?? '-',
        student_nis: student?.nis ?? '-',
        guardian_name: student?.guardian_name ?? '-',
        group_name: group?.name ?? '-',
      };
    }
  }
  const settings = mockGetSettings();

  if (!payment) {
    return <div className="p-8 text-center text-sm">Data kuitansi tidak ditemukan.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <style>{`@media print { @page { size: A5 landscape; margin: 10mm; } }`}</style>
      <PrintToolbar title={`Kuitansi — ${payment.receipt_number || payment.student_name}`} />

      <article className="print-sheet mx-auto my-8 w-full max-w-[190mm] rounded-xl border-2 border-emerald-deep bg-white p-8 shadow-md text-slate-900">
        <header className="mb-5 flex items-center justify-between border-b-2 border-double border-emerald-deep pb-3">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-gold-accent uppercase">
              BUKTI PEMBAYARAN INFAQ / SPP
            </p>
            <h1 className="font-serif text-xl font-bold text-emerald-deep">{settings.name}</h1>
            <p className="text-[11px] text-slate-600">{settings.address}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase text-slate-500">Nomor Kuitansi</p>
            <p className="font-mono text-sm font-bold text-emerald-deep">
              {payment.receipt_number || 'BELUM LUNAS'}
            </p>
            <span className="mt-1 inline-block rounded-full border border-emerald-300 bg-emerald-soft px-2.5 py-0.5 text-[10px] font-bold text-status-success uppercase">
              {payment.status === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'}
            </span>
          </div>
        </header>

        <div className="space-y-2.5 text-sm">
          <div className="grid grid-cols-[160px_1fr] gap-2 border-b border-dashed border-slate-200 pb-2">
            <span className="text-slate-500">Telah diterima dari</span>
            <strong>{payment.guardian_name || `Wali dari ${payment.student_name}`}</strong>
          </div>
          <div className="grid grid-cols-[160px_1fr] gap-2 border-b border-dashed border-slate-200 pb-2">
            <span className="text-slate-500">Nama Santri / NIS</span>
            <strong>
              {payment.student_name} ({payment.student_nis}) — {payment.group_name}
            </strong>
          </div>
          <div className="grid grid-cols-[160px_1fr] gap-2 border-b border-dashed border-slate-200 pb-2">
            <span className="text-slate-500">Untuk Pembayaran</span>
            <span>Infaq / SPP Bulan {formatMonthYear(payment.month, payment.year)}</span>
          </div>
          <div className="grid grid-cols-[160px_1fr] gap-2 pt-2">
            <span className="text-slate-500 self-center">Sejumlah</span>
            <span className="inline-block rounded-xl border border-emerald-200 bg-emerald-soft px-4 py-2 font-mono text-lg font-bold text-emerald-deep">
              {formatRupiah(payment.amount)}
            </span>
          </div>
        </div>

        <footer className="avoid-break mt-8 flex items-end justify-between text-xs">
          <p className="text-slate-500">
            Catatan: {payment.note || 'Terima kasih atas dukungan infaq pendidikan Al-Qur\'an.'}
          </p>
          <div className="text-center w-52">
            <p className="text-slate-500">
              {payment.paid_at ? formatDateLongID(payment.paid_at) : '-'}
            </p>
            <p className="font-semibold">Bendahara / Admin TPQ</p>
            <div className="h-12" />
            <p className="border-t border-slate-400 pt-1 font-semibold">
              {settings.headmaster_name || 'H. Sulaiman'}
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}
