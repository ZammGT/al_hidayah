'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, Printer, Settings2, Wallet } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import {
  Alert,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  LoadingSpinner,
  PageHeader,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { DEMO_CURRENT_MONTH, DEMO_CURRENT_YEAR, MONTHS_ID } from '@/lib/constants';
import { exportToExcel } from '@/lib/excel';
import { academicService, infaqService } from '@/lib/services';
import { formatDateID, formatMonthYear, formatRupiah } from '@/lib/utils';
import type { Group, InfaqPayment } from '@/types/database';

export default function AdminInfaqPage() {
  const [month, setMonth] = React.useState(DEMO_CURRENT_MONTH);
  const [year, setYear] = React.useState(DEMO_CURRENT_YEAR);
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'lunas' | 'belum_lunas'>('all');
  const [groupFilter, setGroupFilter] = React.useState('');
  const [payments, setPayments] = React.useState<InfaqPayment[]>([]);
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [bulkGroupId, setBulkGroupId] = React.useState('');
  const [bulkAmount, setBulkAmount] = React.useState(50000);

  const loadData = React.useCallback(async () => {
    try {
      const [iRes, aRes] = await Promise.all([
        infaqService.list(month, year),
        academicService.list(),
      ]);
      setPayments(iRes.payments);
      setGroups(aRes.groups);
      if (!bulkGroupId && aRes.groups[0]) setBulkGroupId(aRes.groups[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data infaq.');
    } finally {
      setLoading(false);
    }
  }, [month, year, bulkGroupId]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const filtered = payments.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (groupFilter && p.group_name !== groupFilter) return false;
    return true;
  });

  const paidRows = payments.filter((p) => p.status === 'lunas');
  const unpaidRows = payments.filter((p) => p.status === 'belum_lunas');
  const paidSum = paidRows.reduce((a, b) => a + b.amount, 0);
  const unpaidSum = unpaidRows.reduce((a, b) => a + b.amount, 0);

  const toggleStatus = async (p: InfaqPayment) => {
    const next = p.status === 'lunas' ? 'belum_lunas' : 'lunas';
    try {
      await infaqService.update(p.id, { status: next });
      setNotice(
        `Infaq ${p.student_name} (${formatMonthYear(month, year)}) ditandai ${
          next === 'lunas' ? 'Lunas + Kuitansi diterbitkan' : 'Belum Lunas'
        }.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pembayaran.');
    }
  };

  const handleBulkAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await infaqService.bulkSetAmount(bulkGroupId, Number(bulkAmount));
      setBulkOpen(false);
      setNotice(`Nominal infaq diperbarui untuk ${res.updated} santri pada kelompok terpilih.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui nominal massal.');
    }
  };

  const handleExport = () => {
    exportToExcel(
      `rekap-infaq-${year}-${String(month).padStart(2, '0')}.xlsx`,
      'Rekap_Infaq',
      filtered.map((p) => ({
        NIS: p.student_nis,
        'Nama Santri': p.student_name,
        Kelompok: p.group_name,
        Periode: formatMonthYear(p.month, p.year),
        Nominal: p.amount,
        Status: p.status === 'lunas' ? 'Lunas' : 'Belum Lunas',
        'No. Kuitansi': p.receipt_number || '-',
        'Tanggal Bayar': p.paid_at ? formatDateID(p.paid_at) : '-',
      }))
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Keuangan (Infaq / SPP)"
        description="Atur nominal infaq, catat pembayaran bulanan, cetak kuitansi bernomor otomatis, dan ekspor rekap tunggakan."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
              <Settings2 className="h-4 w-4" /> Atur Nominal Kelompok
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" /> Export Excel
            </Button>
          </>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label={`Terkumpul (${MONTHS_ID[month - 1]})`}
          value={formatRupiah(paidSum)}
          sublabel={`${paidRows.length} santri lunas`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Tunggakan Berjalan"
          value={formatRupiah(unpaidSum)}
          sublabel={`${unpaidRows.length} santri belum lunas`}
          icon={<Wallet className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Rasio Pembayaran"
          value={`${payments.length ? Math.round((paidRows.length / payments.length) * 100) : 0}%`}
          sublabel={`Dari ${payments.length} santri aktif`}
          icon={<Printer className="h-5 w-5" />}
          tone="gold"
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS_ID.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </Select>
          <Select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </Select>
          <Select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="">Semua Kelompok</option>
            {groups.map((g) => (
              <option key={g.id} value={g.name}>
                {g.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          >
            <option value="all">Semua Status</option>
            <option value="lunas">Lunas</option>
            <option value="belum_lunas">Belum Lunas</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kelompok</th>
                  <th className="px-4 py-3">Nominal</th>
                  <th className="px-4 py-3">Status &amp; Kuitansi</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-muted">
                      Belum ada data pembayaran untuk santri aktif pada periode ini.
                    </td>
                  </tr>
                )}
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-dark">{p.student_name}</p>
                      <p className="font-mono text-xs text-slate-muted">{p.student_nis}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">{p.group_name}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-dark">
                      {formatRupiah(p.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={p.status === 'lunas' ? 'emerald' : 'danger'}>
                        {p.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                      </Badge>
                      {p.receipt_number && (
                        <p className="mt-1 font-mono text-[10px] text-slate-muted">
                          {p.receipt_number} • {formatDateID(p.paid_at)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant={p.status === 'lunas' ? 'outline' : 'primary'}
                          onClick={() => toggleStatus(p)}
                        >
                          {p.status === 'lunas' ? 'Batalkan' : 'Tandai Lunas'}
                        </Button>
                        {p.status === 'lunas' && (
                          <Link
                            href={`/cetak/kuitansi/${p.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-white px-2.5 text-xs font-semibold hover:bg-ivory"
                          >
                            <Printer className="h-3.5 w-3.5" /> Kuitansi
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Atur Nominal Infaq Massal per Kelompok"
        size="sm"
      >
        <form onSubmit={handleBulkAmount} className="space-y-4">
          <div>
            <FieldLabel>Pilih Kelompok</FieldLabel>
            <Select value={bulkGroupId} onChange={(e) => setBulkGroupId(e.target.value)}>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Nominal Infaq Baru (Rp)</FieldLabel>
            <Input
              type="number"
              min={0}
              step={5000}
              value={bulkAmount}
              onChange={(e) => setBulkAmount(Number(e.target.value))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Terapkan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
