'use client';

import * as React from 'react';
import { CheckCircle2, FileCheck2, Plus, UserCheck, Upload } from 'lucide-react';
import { AccessCodeModal } from '@/components/ui/access-code-modal';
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
import { UMMI_LEVELS, UMMI_LEVEL_LABEL } from '@/lib/constants';
import { academicService, ppdbService } from '@/lib/services';
import { compressImageToDataUrl, formatDateID } from '@/lib/utils';
import type { Group, PpdbApplication, PpdbStatus, UmmiLevel } from '@/types/database';

const STATUS_BADGE: Record<PpdbStatus, { label: string; tone: 'info' | 'gold' | 'emerald' | 'danger' | 'neutral' }> = {
  baru: { label: 'Baru', tone: 'info' },
  verifikasi: { label: 'Verifikasi Berkas', tone: 'gold' },
  tes: { label: 'Tes Penempatan', tone: 'gold' },
  diterima: { label: 'Diterima / Aktif', tone: 'emerald' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
};

export default function AdminPpdbPage() {
  const [items, setItems] = React.useState<PpdbApplication[]>([]);
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    child_name: '',
    birth_date: '',
    gender: 'L' as 'L' | 'P',
    guardian_name: '',
    guardian_wa: '',
    address: '',
    attachment_path: '' as string | null,
  });

  const [reviewing, setReviewing] = React.useState<PpdbApplication | null>(null);
  const [reviewForm, setReviewForm] = React.useState({
    document_verified: false,
    placement_test_note: '',
    recommended_level: 'pra_tk' as UmmiLevel,
    assigned_group_id: '',
    status: 'tes' as PpdbStatus,
  });

  const [codeModal, setCodeModal] = React.useState({
    open: false,
    studentName: '',
    guardianName: '',
    guardianWa: '',
    code: '',
  });

  const loadData = React.useCallback(async () => {
    try {
      const [pRes, aRes] = await Promise.all([ppdbService.list(), academicService.list()]);
      setItems(pRes.applications);
      setGroups(aRes.groups);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data PPDB.');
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

  const handleAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const compressed = await compressImageToDataUrl(file, 1024, 0.72);
      setForm((p) => ({ ...p, attachment_path: compressed.dataUrl }));
      setNotice(`Berkas gambar dikompres otomatis (${compressed.originalKb} KB → ${compressed.compressedKb} KB).`);
    } else {
      setForm((p) => ({ ...p, attachment_path: `ppdb/${file.name}` }));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ppdbService.create(form);
      setCreateOpen(false);
      setForm({ child_name: '', birth_date: '', gender: 'L', guardian_name: '', guardian_wa: '', address: '', attachment_path: null });
      setNotice('Pendaftaran santri baru berhasil ditambahkan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan pendaftaran.');
    }
  };

  const openReview = (app: PpdbApplication) => {
    setReviewing(app);
    setReviewForm({
      document_verified: app.document_verified,
      placement_test_note: app.placement_test_note || '',
      recommended_level: app.recommended_level || 'pra_tk',
      assigned_group_id: app.assigned_group_id || groups[0]?.id || '',
      status: app.status,
    });
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    try {
      await ppdbService.update(reviewing.id, reviewForm);
      setReviewing(null);
      setNotice('Verifikasi berkas dan hasil tes penempatan tersimpan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pendaftaran.');
    }
  };

  const handleAcceptAndActivate = async (app: PpdbApplication) => {
    try {
      const res = await ppdbService.convertToStudent(app.id, app.assigned_group_id || undefined);
      setCodeModal({
        open: true,
        studentName: res.student.full_name,
        guardianName: res.student.guardian_name || '',
        guardianWa: res.student.guardian_wa || '',
        code: res.generatedCode,
      });
      setNotice(`${app.child_name} resmi diterima dengan NIS ${res.student.nis}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan santri.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pendaftaran Santri Baru (PPDB)"
        description="Verifikasi berkas, catat hasil tes penempatan jilid, lalu terima & aktifkan santri dengan kode unik 4 huruf otomatis."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Tambah Pendaftar
          </Button>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Calon Santri</th>
                  <th className="px-4 py-3">Wali (WA Dummy)</th>
                  <th className="px-4 py-3">Berkas</th>
                  <th className="px-4 py-3">Rekomendasi Jilid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {items.map((app) => {
                  const meta = STATUS_BADGE[app.status];
                  return (
                    <tr key={app.id} className="hover:bg-ivory/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-dark">{app.child_name}</p>
                        <p className="font-mono text-[11px] text-slate-muted">
                          {app.registration_no} • {formatDateID(app.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-slate-dark">{app.guardian_name}</p>
                        <p className="text-slate-muted">{app.guardian_wa}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {app.document_verified ? (
                          <Badge tone="emerald">
                            <FileCheck2 className="h-3 w-3" /> Terverifikasi
                          </Badge>
                        ) : (
                          <Badge tone="neutral">
                            {app.attachment_path ? 'Menunggu Cek' : 'Belum Upload'}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {app.recommended_level ? (
                          <p className="font-semibold text-emerald-deep">
                            {UMMI_LEVEL_LABEL[app.recommended_level]}
                          </p>
                        ) : (
                          <span className="text-slate-muted">Belum tes</span>
                        )}
                        {app.placement_test_note && (
                          <p className="line-clamp-1 text-[11px] text-slate-muted">
                            {app.placement_test_note}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {app.status !== 'diterima' && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => openReview(app)}>
                                Verifikasi / Tes
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleAcceptAndActivate(app)}
                              >
                                <UserCheck className="h-3.5 w-3.5" /> Terima &amp; Aktifkan
                              </Button>
                            </>
                          )}
                          {app.status === 'diterima' && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-status-success">
                              <CheckCircle2 className="h-4 w-4" /> Aktif
                            </span>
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

      {/* Modal Tambah Pendaftar */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Formulir Pendaftaran PPDB">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Nama Calon Santri</FieldLabel>
              <Input
                required
                value={form.child_name}
                onChange={(e) => setForm((p) => ({ ...p, child_name: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel>Tanggal Lahir</FieldLabel>
              <Input
                type="date"
                value={form.birth_date}
                onChange={(e) => setForm((p) => ({ ...p, birth_date: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel>Jenis Kelamin</FieldLabel>
              <Select
                value={form.gender}
                onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value as 'L' | 'P' }))}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </Select>
            </div>
            <div>
              <FieldLabel required>Nama Wali</FieldLabel>
              <Input
                required
                value={form.guardian_name}
                onChange={(e) => setForm((p) => ({ ...p, guardian_name: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel required>No. WA Wali (Dummy)</FieldLabel>
              <Input
                required
                value={form.guardian_wa}
                onChange={(e) => setForm((p) => ({ ...p, guardian_wa: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <FieldLabel>Alamat</FieldLabel>
            <Textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div>
            <FieldLabel>Unggah Berkas (Akta / KK fiktif — kompres otomatis)</FieldLabel>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-white px-3 text-xs font-semibold hover:bg-ivory">
              <Upload className="h-3.5 w-3.5" /> Pilih File Berkas
              <input type="file" className="hidden" onChange={handleAttachment} />
            </label>
            {form.attachment_path && (
              <p className="mt-1 text-xs text-status-success">Berkas siap disimpan.</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Pendaftar</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Verifikasi & Tes Penempatan */}
      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing ? `Verifikasi & Tes Penempatan — ${reviewing.child_name}` : ''}
      >
        {reviewing && (
          <form onSubmit={handleSaveReview} className="space-y-4">
            <label className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-ivory/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-emerald-deep"
                checked={reviewForm.document_verified}
                onChange={(e) =>
                  setReviewForm((p) => ({ ...p, document_verified: e.target.checked }))
                }
              />
              <span>Berkas pendaftaran sudah diverifikasi</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Rekomendasi Jilid</FieldLabel>
                <Select
                  value={reviewForm.recommended_level}
                  onChange={(e) =>
                    setReviewForm((p) => ({
                      ...p,
                      recommended_level: e.target.value as UmmiLevel,
                    }))
                  }
                >
                  {UMMI_LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel>Rencana Kelompok</FieldLabel>
                <Select
                  value={reviewForm.assigned_group_id}
                  onChange={(e) =>
                    setReviewForm((p) => ({ ...p, assigned_group_id: e.target.value }))
                  }
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel>Status PPDB</FieldLabel>
              <Select
                value={reviewForm.status}
                onChange={(e) =>
                  setReviewForm((p) => ({ ...p, status: e.target.value as PpdbStatus }))
                }
              >
                <option value="baru">Baru</option>
                <option value="verifikasi">Verifikasi Berkas</option>
                <option value="tes">Tes Penempatan</option>
                <option value="ditolak">Ditolak</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Catatan Hasil Tes Penempatan</FieldLabel>
              <Textarea
                rows={3}
                value={reviewForm.placement_test_note}
                onChange={(e) =>
                  setReviewForm((p) => ({ ...p, placement_test_note: e.target.value }))
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewing(null)}>
                Batal
              </Button>
              <Button type="submit">Simpan Hasil</Button>
            </div>
          </form>
        )}
      </Modal>

      <AccessCodeModal
        open={codeModal.open}
        onClose={() => setCodeModal((p) => ({ ...p, open: false }))}
        studentName={codeModal.studentName}
        guardianName={codeModal.guardianName}
        guardianWa={codeModal.guardianWa}
        code={codeModal.code}
        title="Santri Baru Aktif • Kode Unik 4 Huruf"
      />
    </div>
  );
}
