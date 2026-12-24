'use client';

import * as React from 'react';
import {
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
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
import { PROGRESS_TRACKS, PROGRESS_TRACK_TAG, UMMI_LEVEL_LABEL } from '@/lib/constants';
import {
  downloadStudentTemplate,
  exportToExcel,
  parseStudentExcel,
  type ImportedStudentRow,
} from '@/lib/excel';
import { academicService, studentService } from '@/lib/services';
import { formatRupiah } from '@/lib/utils';
import type { Group, ProgressTrack, SafeStudent } from '@/types/database';

export default function AdminSantriPage() {
  const [students, setStudents] = React.useState<SafeStudent[]>([]);
  const [groups, setGroups] = React.useState<Array<Group & { student_count: number }>>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState('');
  const [filterGroup, setFilterGroup] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Modal Tambah/Edit (TANPA input manual kode unik!)
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SafeStudent | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    nis: '',
    full_name: '',
    birth_date: '',
    gender: 'L' as 'L' | 'P',
    guardian_name: '',
    guardian_wa: '',
    address: '',
    group_id: '',
    active_tracks: ['ummi_reading'] as ProgressTrack[],
    monthly_infaq_amount: 50000,
    status: 'aktif' as 'aktif' | 'lulus' | 'keluar',
  });

  // Modal Sukses Kode Unik 4 Huruf
  const [codeModal, setCodeModal] = React.useState<{
    open: boolean;
    studentName: string;
    guardianName?: string | null;
    guardianWa?: string | null;
    code: string;
    title: string;
  }>({ open: false, studentName: '', code: '', title: '' });

  // Import Excel Preview
  const [importOpen, setImportOpen] = React.useState(false);
  const [importPreview, setImportPreview] = React.useState<ImportedStudentRow[]>([]);
  const [importing, setImporting] = React.useState(false);

  // State untuk hapus santri
  const [deleteTarget, setDeleteTarget] = React.useState<SafeStudent | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [sRes, aRes] = await Promise.all([studentService.list(), academicService.list()]);
      setStudents(sRes.students);
      setGroups(aRes.groups);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data santri.');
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

  const filtered = React.useMemo(() => {
    return students.filter((s) => {
      if (filterGroup && s.group_id !== filterGroup) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          s.full_name.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          (s.guardian_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, search, filterGroup]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nis: '',
      full_name: '',
      birth_date: '',
      gender: 'L',
      guardian_name: '',
      guardian_wa: '',
      address: '',
      group_id: groups[0]?.id || '',
      active_tracks: ['ummi_reading', 'daily_prayer'],
      monthly_infaq_amount: 50000,
      status: 'aktif',
    });
    setFormOpen(true);
  };

  const openEdit = (s: SafeStudent) => {
    setEditing(s);
    setForm({
      nis: s.nis,
      full_name: s.full_name,
      birth_date: s.birth_date || '',
      gender: s.gender,
      guardian_name: s.guardian_name || '',
      guardian_wa: s.guardian_wa || '',
      address: s.address || '',
      group_id: s.group_id || '',
      active_tracks: [...s.active_tracks],
      monthly_infaq_amount: s.monthly_infaq_amount,
      status: s.status,
    });
    setFormOpen(true);
  };

  const toggleTrack = (t: ProgressTrack) => {
    setForm((prev) => {
      const exists = prev.active_tracks.includes(t);
      if (exists && prev.active_tracks.length === 1) return prev;
      return {
        ...prev,
        active_tracks: exists
          ? prev.active_tracks.filter((x) => x !== t)
          : [...prev.active_tracks, t],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && !form.group_id) {
      setError('Belum ada kelompok Ummi di database. Buat kelompok terlebih dahulu di Master Akademik.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await studentService.update(editing.id, form);
        setNotice(`Biodata ${form.full_name} berhasil diperbarui.`);
        setFormOpen(false);
      } else {
        const res = await studentService.create({
          nis: form.nis || undefined,
          full_name: form.full_name,
          birth_date: form.birth_date || null,
          gender: form.gender,
          guardian_name: form.guardian_name || null,
          guardian_wa: form.guardian_wa || null,
          address: form.address || null,
          group_id: form.group_id || null,
          active_tracks: form.active_tracks,
          monthly_infaq_amount: Number(form.monthly_infaq_amount) || 50000,
        });
        setFormOpen(false);
        setCodeModal({
          open: true,
          studentName: res.student.full_name,
          guardianName: res.student.guardian_name,
          guardianWa: res.student.guardian_wa,
          code: res.generatedCode,
          title: 'Santri Tersimpan • Kode Unik 4 Huruf',
        });
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data santri.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetCode = async (s: SafeStudent) => {
    try {
      const res = await studentService.resetCode(s.id);
      setCodeModal({
        open: true,
        studentName: res.student.full_name,
        guardianName: res.student.guardian_name,
        guardianWa: res.student.guardian_wa,
        code: res.generatedCode,
        title: 'Kode Unik Berhasil Direset',
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset kode.');
    }
  };

  const handleToggleCode = async (s: SafeStudent) => {
    try {
      await studentService.toggleCode(s.id, !s.access_code_active);
      setNotice(
        `Kode akses ${s.full_name} berhasil ${!s.access_code_active ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status kode.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await studentService.delete(deleteTarget.id);
      setNotice(`Data santri ${deleteTarget.full_name} berhasil dihapus.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data santri.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleExport = () => {
    exportToExcel(
      'data-santri-tpq-alhidayah.xlsx',
      'Santri',
      filtered.map((s) => ({
        NIS: s.nis,
        'Nama Lengkap': s.full_name,
        'L/P': s.gender,
        'Tanggal Lahir': s.birth_date || '',
        Kelompok: s.group_name || '-',
        Tingkatan: s.group_level ? UMMI_LEVEL_LABEL[s.group_level] : '-',
        'Program Aktif': s.active_tracks.join(', '),
        'Nama Wali': s.guardian_name || '',
        'WA Wali': s.guardian_wa || '',
        Infaq: s.monthly_infaq_amount,
        Status: s.status,
        'Status Kode Unik': s.access_code_active ? 'Aktif' : 'Nonaktif',
      }))
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseStudentExcel(
        file,
        new Set(students.map((s) => s.nis)),
        groups.map((g) => g.name)
      );
      setImportPreview(rows);
      setImportOpen(true);
    } catch {
      setError('File Excel tidak dapat dibaca. Gunakan template baku.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    const validRows = importPreview.filter((r) => r.errors.length === 0);
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      let created = 0;
      for (const row of validRows) {
        const grp = groups.find(
          (g) => g.name.toLowerCase() === row.group_name.toLowerCase()
        );
        await studentService.create({
          nis: row.nis,
          full_name: row.full_name,
          gender: row.gender,
          birth_date: row.birth_date || null,
          guardian_name: row.guardian_name || null,
          guardian_wa: row.guardian_wa || null,
          address: row.address || null,
          group_id: grp?.id || groups[0]?.id || null,
          active_tracks: row.active_tracks,
          monthly_infaq_amount: row.monthly_infaq_amount,
        });
        created += 1;
      }
      setNotice(`${created} santri berhasil diimpor beserta kode unik 4 huruf otomatis.`);
      setImportOpen(false);
      setImportPreview([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sebagian data gagal diimpor.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kelola Santri & Kode Unik"
        description="Kode unik 4 huruf acak (tanpa I/O) dibuat otomatis saat santri baru disimpan."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadStudentTemplate(groups.map((g) => g.name))}>
              <FileSpreadsheet className="h-4 w-4" />
              Template Excel
            </Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 text-xs font-semibold text-slate-dark hover:bg-ivory">
              <Upload className="h-3.5 w-3.5" />
              Import Excel
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImportFile} />
            </label>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Santri
            </Button>
          </>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
            <Input
              placeholder="Cari nama santri, NIS, atau nama wali..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-56"
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
          >
            <option value="">Semua Kelompok</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.student_count})
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kelompok / Posisi</th>
                  <th className="px-4 py-3">Program Aktif</th>
                  <th className="px-4 py-3">Wali &amp; Infaq</th>
                  <th className="px-4 py-3">Kode Unik</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-dark">{s.full_name}</p>
                      <p className="font-mono text-xs text-slate-muted">
                        {s.nis} • {s.gender}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-dark">{s.group_name || '-'}</p>
                      <p className="text-xs text-slate-muted">
                        {s.latest_level ? UMMI_LEVEL_LABEL[s.latest_level] : '-'} • Hal {s.latest_page ?? 1}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {s.active_tracks.map((tr) => (
                          <Badge key={tr} tone={tr === 'ummi_reading' ? 'emerald' : 'gold'}>
                            {PROGRESS_TRACK_TAG[tr]}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-slate-dark">{s.guardian_name || '-'}</p>
                      <p className="text-[11px] text-slate-muted">
                        {formatRupiah(s.monthly_infaq_amount)}/bln
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={s.access_code_active ? 'emerald' : 'danger'}>
                        {s.access_code_active ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldBan className="h-3 w-3" />
                        )}
                        {s.access_code_active ? 'Kode Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          title="Reset & buat ulang kode unik 4 huruf"
                          onClick={() => handleResetCode(s)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reset Kode
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleCode(s)}
                          title={s.access_code_active ? 'Nonaktifkan kode' : 'Aktifkan kode'}
                        >
                          {s.access_code_active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                        {!s.access_code_active && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setDeleteTarget(s)}
                            title="Hapus santri"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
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

      {/* Form Tambah / Edit Santri — TANPA field input kode unik manual */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Santri — ${editing.full_name}` : 'Tambah Santri Baru'}
        subtitle={
          editing
            ? 'Perbarui biodata dan preset program setoran aktif.'
            : 'Kode unik 4 huruf akan dibuat otomatis oleh sistem saat data disimpan.'
        }
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Nama Lengkap Santri</FieldLabel>
              <Input
                required
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                placeholder="cth: Abdullah Azzam"
              />
            </div>
            <div>
              <FieldLabel>NIS (otomatis jika dikosongkan)</FieldLabel>
              <Input
                disabled={Boolean(editing)}
                className="font-mono"
                value={form.nis}
                onChange={(e) => setForm((p) => ({ ...p, nis: e.target.value }))}
                placeholder="2026-xxx"
              />
            </div>
            <div>
              <FieldLabel required>Jenis Kelamin</FieldLabel>
              <Select
                value={form.gender}
                onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value as 'L' | 'P' }))}
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </Select>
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
              <FieldLabel>Nama Orang Tua / Wali</FieldLabel>
              <Input
                value={form.guardian_name}
                onChange={(e) => setForm((p) => ({ ...p, guardian_name: e.target.value }))}
                placeholder="Bpk. / Ibu ..."
              />
            </div>
            <div>
              <FieldLabel>Nomor WhatsApp Wali (Dummy)</FieldLabel>
              <Input
                value={form.guardian_wa}
                onChange={(e) => setForm((p) => ({ ...p, guardian_wa: e.target.value }))}
                placeholder="0812xxxxxxxx"
              />
            </div>
            <div>
              <FieldLabel required>Kelompok Ummi</FieldLabel>
              <Select
                value={form.group_id}
                required={!editing}
                disabled={!groups.length}
                onChange={(e) => setForm((p) => ({ ...p, group_id: e.target.value }))}
              >
                {!groups.length && <option value="">Belum ada kelompok Ummi</option>}
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({UMMI_LEVEL_LABEL[g.level]})
                  </option>
                ))}
              </Select>
              {!groups.length && (
                <a href="/admin/master/akademik" className="mt-1 inline-block text-xs font-semibold text-emerald-deep hover:underline">
                  Buat kelompok Ummi terlebih dahulu
                </a>
              )}
            </div>
            <div>
              <FieldLabel>Nominal Infaq Bulanan (Rp)</FieldLabel>
              <Input
                type="number"
                min={0}
                step={5000}
                value={form.monthly_infaq_amount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, monthly_infaq_amount: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div>
            <FieldLabel>Alamat Rumah</FieldLabel>
            <Textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="Alamat fiktif..."
            />
          </div>

          <div>
            <FieldLabel>Preset Program Setoran Aktif (active_tracks)</FieldLabel>
            <p className="mb-2 text-xs text-slate-muted">
              Menentukan chip setoran yang otomatis menyala saat Ustadz/ah membuka kartu santri.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PROGRESS_TRACKS.map((tr) => (
                <label
                  key={tr.value}
                  className="flex items-center gap-2.5 rounded-xl border border-border-subtle px-3 py-2.5 text-xs font-semibold cursor-pointer hover:bg-emerald-soft/50"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-emerald-deep"
                    checked={form.active_tracks.includes(tr.value)}
                    onChange={() => toggleTrack(tr.value)}
                  />
                  <span>{tr.label}</span>
                  <span className="ml-auto text-[10px] text-slate-muted">{tr.tag}</span>
                </label>
              ))}
            </div>
          </div>

          {editing && (
            <div>
              <FieldLabel>Status Santri</FieldLabel>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as 'aktif' | 'lulus' | 'keluar' }))
                }
              >
                <option value="aktif">Aktif</option>
                <option value="lulus">Lulus</option>
                <option value="keluar">Keluar</option>
              </Select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Simpan Perubahan' : 'Simpan & Buat Kode Unik'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Preview Import Excel */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Pratinjau Import Excel Santri"
        subtitle="Periksa validasi sebelum data disimpan dan kode unik 4 huruf dibuat otomatis."
        size="xl"
      >
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full text-left text-xs">
              <thead className="bg-ivory">
                <tr>
                  <th className="px-3 py-2">NIS</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Kelompok</th>
                  <th className="px-3 py-2">Program</th>
                  <th className="px-3 py-2">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {importPreview.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-mono">{r.nis}</td>
                    <td className="px-3 py-2 font-semibold">{r.full_name}</td>
                    <td className="px-3 py-2">{r.group_name}</td>
                    <td className="px-3 py-2">{r.active_tracks.join(', ')}</td>
                    <td className="px-3 py-2">
                      {r.errors.length === 0 ? (
                        <Badge tone="emerald">Valid</Badge>
                      ) : (
                        <span className="text-status-danger">{r.errors.join('; ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Batal
            </Button>
            <Button
              loading={importing}
              disabled={importPreview.filter((r) => r.errors.length === 0).length === 0}
              onClick={handleConfirmImport}
            >
              Import {importPreview.filter((r) => r.errors.length === 0).length} Santri Valid
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Hapus Santri */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Data Santri"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-muted">
              Yakin ingin menghapus santri{' '}
              <span className="font-semibold text-slate-dark">{deleteTarget.full_name}</span> (
              <span className="font-mono text-xs">{deleteTarget.nis}</span>)? Semua riwayat
              absensi, setoran, infaq, dan rapor terkait juga akan ikut dihapus.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                className="bg-red-600 text-white hover:bg-red-700"
                loading={deleting}
                onClick={handleConfirmDelete}
              >
                Ya, Hapus
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <AccessCodeModal
        open={codeModal.open}
        onClose={() => setCodeModal((p) => ({ ...p, open: false }))}
        studentName={codeModal.studentName}
        guardianName={codeModal.guardianName}
        guardianWa={codeModal.guardianWa}
        code={codeModal.code}
        title={codeModal.title}
      />
    </div>
  );
}