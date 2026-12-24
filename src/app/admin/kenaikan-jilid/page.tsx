'use client';

import * as React from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Printer, RotateCcw } from 'lucide-react';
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
  Textarea,
} from '@/components/ui/primitives';
import { DEMO_CURRENT_DATE, UMMI_LEVEL_LABEL } from '@/lib/constants';
import { promotionService, teacherService } from '@/lib/services';
import { formatDateID } from '@/lib/utils';
import type { LevelPromotion, Profile } from '@/types/database';

export default function AdminKenaikanJilidPage() {
  const [items, setItems] = React.useState<LevelPromotion[]>([]);
  const [examiners, setExaminers] = React.useState<Profile[]>([]);
  const [filter, setFilter] = React.useState<'all' | 'pending' | 'passed' | 'retry'>('all');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [selected, setSelected] = React.useState<LevelPromotion | null>(null);
  const [decision, setDecision] = React.useState({
    status: 'passed' as 'passed' | 'retry',
    exam_date: DEMO_CURRENT_DATE,
    examiner_id: '',
    notes: '',
  });

  const loadData = React.useCallback(async () => {
    try {
      const [pRes, tRes] = await Promise.all([promotionService.list(), teacherService.list()]);
      setItems(pRes.promotions);
      setExaminers(tRes.teachers.filter((t) => t.is_examiner));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat antrean kenaikan jilid.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const openDecide = (pr: LevelPromotion, defaultStatus: 'passed' | 'retry') => {
    setSelected(pr);
    setDecision({
      status: defaultStatus,
      exam_date: DEMO_CURRENT_DATE,
      examiner_id: pr.examiner_id || examiners[0]?.id || '',
      notes: pr.notes || '',
    });
  };

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await promotionService.decide(selected.id, decision);
      setNotice(
        decision.status === 'passed'
          ? `Selamat! ${selected.student_name} disetujui naik jilid dan sertifikat telah diterbitkan.`
          : `Hasil tes ${selected.student_name} ditandai mengulang/bimbingan lanjutan.`
      );
      setSelected(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses keputusan.');
    }
  };

  const visible = items.filter((i) => filter === 'all' || i.status === filter);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kenaikan Jilid & Munaqosyah"
        description="Tinjau pengajuan tes kenaikan jilid dari Ustadz/ah, tetapkan penguji, dan terbitkan sertifikat."
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `Semua (${items.length})` },
          { key: 'pending', label: `Pending (${items.filter((i) => i.status === 'pending').length})` },
          { key: 'passed', label: `Lulus (${items.filter((i) => i.status === 'passed').length})` },
          { key: 'retry', label: `Mengulang (${items.filter((i) => i.status === 'retry').length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key as typeof filter)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === t.key
                ? 'border-emerald-deep bg-emerald-deep text-white'
                : 'border-border-subtle bg-white text-slate-dark hover:bg-emerald-soft'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kenaikan Tingkat</th>
                  <th className="px-4 py-3">Penguji &amp; Tanggal</th>
                  <th className="px-4 py-3">Status &amp; No. Sertifikat</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-muted">
                      Belum ada pengajuan kenaikan jilid untuk data santri yang tersimpan.
                    </td>
                  </tr>
                )}
                {visible.map((pr) => (
                  <tr key={pr.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-dark">{pr.student_name}</p>
                      <p className="text-xs text-slate-muted">
                        {pr.group_name} • {pr.student_nis}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs font-medium text-slate-muted">
                        {UMMI_LEVEL_LABEL[pr.from_level]}
                      </span>{' '}
                      →{' '}
                      <span className="text-xs font-bold text-emerald-deep">
                        {UMMI_LEVEL_LABEL[pr.to_level]}
                      </span>
                      {pr.notes && <p className="mt-0.5 text-[11px] text-slate-muted">{pr.notes}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-dark">{pr.examiner_name || '-'}</p>
                      <p className="text-slate-muted">
                        {pr.exam_date
                          ? `Tes: ${formatDateID(pr.exam_date)}`
                          : `Ajuan: ${formatDateID(pr.proposed_date)}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          pr.status === 'passed'
                            ? 'emerald'
                            : pr.status === 'retry'
                              ? 'danger'
                              : 'gold'
                        }
                      >
                        {pr.status === 'passed'
                          ? 'Lulus'
                          : pr.status === 'retry'
                            ? 'Mengulang'
                            : 'Menunggu Tes'}
                      </Badge>
                      {pr.certificate_number && (
                        <p className="mt-1 font-mono text-[10px] text-slate-muted">
                          {pr.certificate_number}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {pr.status === 'pending' ? (
                          <>
                            <Button size="sm" onClick={() => openDecide(pr, 'passed')}>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Luluskan
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openDecide(pr, 'retry')}
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Ulang
                            </Button>
                          </>
                        ) : pr.status === 'passed' ? (
                          <Link
                            href={`/cetak/sertifikat/${pr.id}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-300 bg-gold-light px-3 text-xs font-semibold text-gold-accent hover:bg-amber-100"
                          >
                            <Printer className="h-3.5 w-3.5" /> Cetak Sertifikat
                          </Link>
                        ) : (
                          <Button size="sm" variant="secondary" onClick={() => openDecide(pr, 'passed')}>
                            <Award className="h-3.5 w-3.5" /> Uji Ulang
                          </Button>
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
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `Keputusan Tes — ${selected.student_name}`
            : ''
        }
        size="md"
      >
        {selected && (
          <form onSubmit={handleSubmitDecision} className="space-y-4">
            <div className="rounded-xl bg-ivory p-3 text-xs">
              Kenaikan dari <strong>{UMMI_LEVEL_LABEL[selected.from_level]}</strong> menuju{' '}
              <strong className="text-emerald-deep">{UMMI_LEVEL_LABEL[selected.to_level]}</strong>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Hasil Tes</FieldLabel>
                <Select
                  value={decision.status}
                  onChange={(e) =>
                    setDecision((p) => ({ ...p, status: e.target.value as 'passed' | 'retry' }))
                  }
                >
                  <option value="passed">Lulus &amp; Terbitkan Sertifikat</option>
                  <option value="retry">Mengulang / Bimbingan</option>
                </Select>
              </div>
              <div>
                <FieldLabel>Tanggal Ujian</FieldLabel>
                <Input
                  type="date"
                  value={decision.exam_date}
                  onChange={(e) => setDecision((p) => ({ ...p, exam_date: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Penguji Munaqosyah</FieldLabel>
              <Select
                value={decision.examiner_id}
                onChange={(e) => setDecision((p) => ({ ...p, examiner_id: e.target.value }))}
              >
                {examiners.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.full_name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel>Catatan Penguji</FieldLabel>
              <Textarea
                rows={3}
                value={decision.notes}
                onChange={(e) => setDecision((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                Batal
              </Button>
              <Button type="submit">Simpan Keputusan</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
