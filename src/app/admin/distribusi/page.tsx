'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  FileArchive,
  Printer,
  Send,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  Select,
} from '@/components/ui/primitives';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import { academicService, reportService, settingsService } from '@/lib/services';
import { buildReportDeliveryWaMessage, buildWaLink, formatDateID } from '@/lib/utils';
import { buildPrintableHtmlDocument, downloadZipBundle, escapeHtml } from '@/lib/zip';
import type { Group, InstitutionSettings, ReportCardDetail } from '@/types/database';

export default function AdminDistribusiPage() {
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [groupFilter, setGroupFilter] = React.useState('');
  const [reports, setReports] = React.useState<ReportCardDetail[]>([]);
  const [settings, setSettings] = React.useState<InstitutionSettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [zipping, setZipping] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [aRes, rRes, sRes] = await Promise.all([
        academicService.list(),
        reportService.list(groupFilter || undefined),
        settingsService.get(),
      ]);
      setGroups(aRes.groups);
      setReports(rRes.reports);
      setSettings(sRes.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data distribusi.');
    } finally {
      setLoading(false);
    }
  }, [groupFilter]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleToggleDelivered = async (r: ReportCardDetail) => {
    if (r.id.startsWith('virtual_')) return;
    const next = r.delivery_status !== 'sudah_dikirim';
    try {
      await reportService.markDelivered(r.student_id, next);
      setNotice(`Status pengiriman ${r.student_name} ditandai ${next ? 'Sudah Dikirim' : 'Belum Dikirim'}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pengiriman.');
    }
  };

  const handleDownloadZip = async () => {
    const targets = reports.filter((r) => !r.id.startsWith('virtual_'));
    if (targets.length === 0) {
      setError('Belum ada rapor tersimpan pada filter ini.');
      return;
    }
    setZipping(true);
    try {
      const entries = targets.map((r) => {
        const rowsHtml = r.items
          .map(
            (i) => `<tr>
              <td>${escapeHtml(i.subject_name_snapshot)}</td>
              <td class="num">${escapeHtml(i.kkm_snapshot ?? '-')}</td>
              <td class="num">${escapeHtml(
                i.scoring_type_snapshot === 'numeric'
                  ? i.score_numeric ?? '-'
                  : i.scoring_type_snapshot === 'pass_fail'
                    ? i.pass_status === 'lulus'
                      ? 'Lulus'
                      : 'Belum Lulus'
                    : i.score_predicate ?? '-'
              )}</td>
              <td>${escapeHtml(i.score_predicate ?? (i.pass_status === 'lulus' ? 'Lulus' : '-'))}</td>
            </tr>`
          )
          .join('');
        const body = `
          <div class="header">
            <h1>${escapeHtml(settings?.name || 'TPQ ALHIDAYAH')}</h1>
            <p>${escapeHtml(settings?.letterhead_text || 'METODE UMMI')}</p>
            <p>${escapeHtml(settings?.address || '')}</p>
          </div>
          <div class="meta">
            <div><strong>Nama Santri:</strong> ${escapeHtml(r.student_name)}</div>
            <div><strong>Semester:</strong> ${escapeHtml(r.period_semester === 'ganjil' ? 'Ganjil' : 'Genap')} ${escapeHtml(r.period_name)}</div>
            <div><strong>NIS:</strong> ${escapeHtml(r.student_nis)}</div>
            <div><strong>Kelompok:</strong> ${escapeHtml(r.group_name)}</div>
            <div><strong>Jilid Awal:</strong> ${escapeHtml(r.start_level ? UMMI_LEVEL_LABEL[r.start_level] : '-')} Hal ${escapeHtml(r.start_page ?? '-')}</div>
            <div><strong>Jilid Akhir:</strong> ${escapeHtml(r.end_level ? UMMI_LEVEL_LABEL[r.end_level] : '-')} Hal ${escapeHtml(r.end_page ?? '-')}</div>
          </div>
          <table>
            <thead><tr><th>Aspek / Materi</th><th class="num">KKM</th><th class="num">Nilai</th><th>Predikat</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="note"><strong>Catatan Pengajar:</strong><br/>${escapeHtml(r.teacher_note || '-')}</div>
          <p><strong>Ketidakhadiran:</strong> Sakit ${r.attendance_summary.sakit} • Izin ${r.attendance_summary.izin} • Alfa ${r.attendance_summary.alfa}</p>
          <div class="sigs">
            <div class="sig-box"><p>Orang Tua / Wali</p><div class="sig-line">${escapeHtml(r.guardian_name || '..................')}</div></div>
            <div class="sig-box"><p>Ustadz/ah Pengajar</p><div class="sig-line">${escapeHtml(r.teacher_name)}</div></div>
            <div class="sig-box"><p>Kepala TPQ</p><div class="sig-line">${escapeHtml(settings?.headmaster_name || 'H. Sulaiman')}</div></div>
          </div>
        `;
        const safeName = r.student_name.replace(/[^a-zA-Z0-9]+/g, '_');
        return {
          filename: `Rapor_${r.student_nis}_${safeName}.html`,
          content: buildPrintableHtmlDocument(`Rapor ${r.student_name}`, body, false),
        };
      });

      const grpLabel = groupFilter
        ? groups.find((g) => g.id === groupFilter)?.name.replace(/\s+/g, '_') || 'kelompok'
        : 'semua-kelompok';
      await downloadZipBundle(`rapor-${grpLabel}-ganjil-2026.zip`, entries);
      setNotice(`Berhasil mengemas ${entries.length} dokumen rapor siap-cetak ke dalam arsip ZIP (client-side).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat arsip ZIP.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Distribusi Rapor (PDF / ZIP / WhatsApp)"
        description="Ekspor massal rapor ke arsip ZIP di browser (hemat CPU server), lacak status pengiriman, dan buka shortcut pesan WhatsApp."
        actions={
          <>
            <Select
              className="w-52"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
            >
              <option value="">Semua Kelompok</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
            <Button loading={zipping} onClick={handleDownloadZip}>
              <FileArchive className="h-4 w-4" />
              Download Massal ZIP
            </Button>
          </>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <Alert tone="gold" className="text-xs">
        <strong>Tips Distribusi:</strong> Tombol <em>Kirim WA</em> membuka draf pesan otomatis via{' '}
        <span className="font-mono">wa.me</span> ke nomor wali santri (fiktif di mode mockup). Admin
        cukup melampirkan file PDF hasil cetak rapor.
      </Alert>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kelompok</th>
                  <th className="px-4 py-3">Status Rapor</th>
                  <th className="px-4 py-3">Status Kirim</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-muted">
                      Belum ada santri aktif atau kelompok pada database untuk didistribusikan.
                    </td>
                  </tr>
                )}
                {reports.map((r) => {
                  const waHref = buildWaLink(
                    r.guardian_wa,
                    buildReportDeliveryWaMessage({
                      studentName: r.student_name,
                      guardianName: r.guardian_name,
                      periodLabel: `Semester ${r.period_semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${r.period_name}`,
                    })
                  );
                  return (
                    <tr key={r.student_id} className="hover:bg-ivory/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-dark">{r.student_name}</p>
                        <p className="text-xs text-slate-muted">
                          Wali: {r.guardian_name || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">{r.group_name}</td>
                      <td className="px-4 py-3.5">
                        <Badge
                          tone={
                            r.id.startsWith('virtual_')
                              ? 'neutral'
                              : r.status === 'locked'
                                ? 'emerald'
                                : r.status === 'submitted'
                                  ? 'info'
                                  : 'gold'
                          }
                        >
                          {r.id.startsWith('virtual_')
                            ? 'Belum Diisi'
                            : r.status === 'locked'
                              ? 'Terkunci'
                              : r.status === 'submitted'
                                ? 'Terkirim ke Admin'
                                : 'Draft'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        {r.delivery_status === 'sudah_dikirim' ? (
                          <div>
                            <Badge tone="emerald">
                              <CheckCircle2 className="h-3 w-3" /> Sudah Dikirim
                            </Badge>
                            <p className="mt-0.5 text-[10px] text-slate-muted">
                              {formatDateID(r.delivered_at)}
                            </p>
                          </div>
                        ) : (
                          <Badge tone="gold">Belum Dikirim</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/cetak/rapor/${r.student_id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-white px-2.5 text-xs font-semibold hover:bg-ivory"
                          >
                            <Printer className="h-3.5 w-3.5" /> PDF
                          </Link>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-deep px-2.5 text-xs font-semibold text-white hover:bg-emerald-main"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Kirim WA
                          </a>
                          {!r.id.startsWith('virtual_') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleDelivered(r)}
                            >
                              <Send className="h-3.5 w-3.5" />
                              {r.delivery_status === 'sudah_dikirim' ? 'Batalkan' : 'Tandai'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
