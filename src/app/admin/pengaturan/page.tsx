'use client';

import * as React from 'react';
import {
  DatabaseBackup,
  FileSpreadsheet,
  History,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  LoadingSpinner,
  PageHeader,
  Textarea,
} from '@/components/ui/primitives';
import { exportBackupJson, exportToExcel } from '@/lib/excel';
import { settingsService } from '@/lib/services';
import { compressImageToDataUrl, formatDateID } from '@/lib/utils';
import type { AuditLog, InstitutionSettings } from '@/types/database';

export default function AdminPengaturanPage() {
  const [settings, setSettings] = React.useState<InstitutionSettings | null>(null);
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [backingUp, setBackingUp] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const res = await settingsService.get();
      setSettings(res.settings);
      setAuditLogs(res.auditLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengaturan.');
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

  const handleUploadAsset = async (
    field: 'logo_path' | 'letterhead_path' | 'headmaster_signature_path' | 'stamp_path',
    label: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    try {
      const res = await compressImageToDataUrl(file, field === 'letterhead_path' ? 1200 : 480, 0.8);
      setSettings({ ...settings, [field]: res.dataUrl });
      setNotice(`${label} dikompres otomatis (${res.originalKb} KB → ${res.compressedKb} KB).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await settingsService.update(settings);
      setSettings(res.settings);
      setNotice('Pengaturan lembaga berhasil disimpan dan diterapkan pada dokumen cetak.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackupJson = async () => {
    setBackingUp(true);
    try {
      const payload = await settingsService.exportBackup();
      exportBackupJson(`backup-tpq-alhidayah-${new Date().toISOString().slice(0, 10)}.json`, payload);
      setNotice('Backup manual JSON berhasil diunduh.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor backup.');
    } finally {
      setBackingUp(false);
    }
  };

  const handleBackupExcel = async () => {
    setBackingUp(true);
    try {
      const payload = (await settingsService.exportBackup()) as {
        tables?: { students?: Array<Record<string, unknown>> };
      };
      const rows = payload.tables?.students || [];
      exportToExcel('backup-santri-tpq-alhidayah.xlsx', 'Backup_Santri', rows);
      setNotice('Backup ringkas Excel (santri) berhasil diunduh.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor backup Excel.');
    } finally {
      setBackingUp(false);
    }
  };

  if (loading || !settings) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Lembaga, Backup & Audit Log"
        description="Atur identitas kop surat, logo, TTD kepala TPQ, stempel (otomatis dikompres di browser), backup manual Free Tier, dan riwayat audit."
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <Alert tone="gold" className="text-xs">
        <strong>Keamanan Uji Coba:</strong> Selama tahap mockup/demo, jangan mengunggah tanda tangan
        asli atau stempel resmi lembaga. Gunakan gambar contoh fiktif.
      </Alert>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-slate-dark">Identitas &amp; Kop Dokumen</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel required>Nama Lembaga</FieldLabel>
                <Input
                  required
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel>Nama Kepala TPQ / Koordinator</FieldLabel>
                <Input
                  value={settings.headmaster_name || ''}
                  onChange={(e) => setSettings({ ...settings, headmaster_name: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel>No. Telepon / WA Lembaga</FieldLabel>
                <Input
                  value={settings.phone || ''}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel>Sub-Judul Kop Surat</FieldLabel>
                <Input
                  value={settings.letterhead_text || ''}
                  onChange={(e) => setSettings({ ...settings, letterhead_text: e.target.value })}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Alamat Lengkap</FieldLabel>
              <Textarea
                rows={2}
                value={settings.address || ''}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { key: 'logo_path' as const, label: 'Logo TPQ' },
                { key: 'letterhead_path' as const, label: 'Kop Surat' },
                { key: 'headmaster_signature_path' as const, label: 'TTD Kepala' },
                { key: 'stamp_path' as const, label: 'Stempel' },
              ].map((asset) => (
                <div
                  key={asset.key}
                  className="rounded-xl border border-dashed border-border-subtle bg-ivory/50 p-3 text-center"
                >
                  <p className="mb-2 text-xs font-semibold text-slate-dark">{asset.label}</p>
                  <p className="mb-2 text-[10px] text-slate-muted">
                    {settings[asset.key] ? 'Tersimpan' : 'Default SVG'}
                  </p>
                  <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-white px-2.5 text-[11px] font-semibold hover:bg-emerald-soft">
                    <Upload className="h-3 w-3" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadAsset(asset.key, asset.label, e)}
                    />
                  </label>
                </div>
              ))}
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-ivory/60 p-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-emerald-deep"
                checked={settings.require_birthdate_check}
                onChange={(e) =>
                  setSettings({ ...settings, require_birthdate_check: e.target.checked })
                }
              />
              <div>
                <p className="font-semibold text-slate-dark flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-deep" />
                  Aktifkan Verifikasi Tanggal Lahir di /cek (Lapis Kedua)
                </p>
                <p className="mt-0.5 text-slate-muted">
                  Jika aktif, wali santri wajib memasukkan kode 4 huruf sekaligus tanggal lahir anak.
                </p>
              </div>
            </label>

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" /> Simpan Pengaturan
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <DatabaseBackup className="h-5 w-5 text-emerald-deep" />
            <h2 className="text-base font-bold text-slate-dark">Backup Data Manual</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-muted">
            Paket Supabase Free Tier tidak menyediakan backup otomatis. Unduh cadangan data secara
            berkala agar arsip lembaga tetap aman.
          </p>
          <div className="space-y-2.5">
            <Button className="w-full" loading={backingUp} onClick={handleBackupJson}>
              <DatabaseBackup className="h-4 w-4" /> Export Backup Lengkap (JSON)
            </Button>
            <Button
              variant="outline"
              className="w-full"
              loading={backingUp}
              onClick={handleBackupExcel}
            >
              <FileSpreadsheet className="h-4 w-4" /> Export Data Santri (Excel)
            </Button>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-soft/60 p-3 text-[11px] text-emerald-deep">
            <strong>Info Free Tier:</strong> Jika database Supabase dijeda otomatis setelah 7 hari
            nonaktif, aplikasi akan menampilkan pesan ramah agar admin mengaktifkan kembali proyek.
          </div>
        </Card>
      </div>

      {/* Audit Log */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border-subtle px-5 py-4">
          <History className="h-5 w-5 text-emerald-deep" />
          <h2 className="text-base font-bold text-slate-dark">Audit Log Aktivitas Penting</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-border-subtle bg-ivory/80 font-semibold text-slate-muted uppercase">
              <tr>
                <th className="px-4 py-2.5">Waktu</th>
                <th className="px-4 py-2.5">Pelaku</th>
                <th className="px-4 py-2.5">Aksi</th>
                <th className="px-4 py-2.5">Tabel / Target</th>
                <th className="px-4 py-2.5">Ringkasan Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-muted">
                    {formatDateID(log.created_at, true)}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-dark">
                    {log.actor_name || '-'}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={log.action.includes('override') || log.action.includes('unlock') ? 'gold' : 'emerald'}>
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-muted">
                    {log.target_table}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-muted max-w-xs truncate">
                    {log.new_data ? JSON.stringify(log.new_data) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
