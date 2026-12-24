'use client';

import * as React from 'react';
import { KeyRound, Pencil, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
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
} from '@/components/ui/primitives';
import { academicService, teacherService } from '@/lib/services';
import { compressImageToDataUrl } from '@/lib/utils';
import type { Group, Profile, UserRole } from '@/types/database';

type TeacherRow = Profile & { group_ids: string[]; group_names: string[] };

export default function AdminGuruPage() {
  const [teachers, setTeachers] = React.useState<TeacherRow[]>([]);
  const [groups, setGroups] = React.useState<Array<Group & { student_count: number }>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TeacherRow | null>(null);
  const [form, setForm] = React.useState({
    username: '',
    full_name: '',
    role: 'guru' as UserRole,
    phone_wa: '',
    is_examiner: false,
    is_active: true,
    group_ids: [] as string[],
    signature_path: '' as string | null,
  });
  const [saving, setSaving] = React.useState(false);
  const [tempPwResult, setTempPwResult] = React.useState<{ username: string; password: string } | null>(null);

  // State untuk hapus akun
  const [deleteTarget, setDeleteTarget] = React.useState<TeacherRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [tRes, aRes] = await Promise.all([teacherService.list(), academicService.list()]);
      setTeachers(tRes.teachers);
      setGroups(aRes.groups);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data guru.');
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

  const openCreate = () => {
    setEditing(null);
    setForm({
      username: '',
      full_name: '',
      role: 'guru',
      phone_wa: '',
      is_examiner: false,
      is_active: true,
      group_ids: [],
      signature_path: null,
    });
    setModalOpen(true);
  };

  const openEdit = (row: TeacherRow) => {
    setEditing(row);
    setForm({
      username: row.username,
      full_name: row.full_name,
      role: row.role,
      phone_wa: row.phone_wa || '',
      is_examiner: row.is_examiner,
      is_active: row.is_active,
      group_ids: [...row.group_ids],
      signature_path: row.signature_path,
    });
    setModalOpen(true);
  };

  const toggleGroup = (gid: string) => {
    setForm((prev) => ({
      ...prev,
      group_ids: prev.group_ids.includes(gid)
        ? prev.group_ids.filter((id) => id !== gid)
        : [...prev.group_ids, gid],
    }));
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToDataUrl(file, 420, 0.8);
      setForm((prev) => ({ ...prev, signature_path: res.dataUrl }));
      setNotice(`TTD dikompres otomatis di browser (${res.originalKb} KB → ${res.compressedKb} KB).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengompres gambar.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await teacherService.update(editing.id, {
          full_name: form.full_name,
          phone_wa: form.phone_wa || null,
          is_examiner: form.is_examiner,
          is_active: editing.role === 'admin' ? true : form.is_active,
          group_ids: form.group_ids,
          signature_path: form.signature_path,
        });
        setNotice(`Data ${form.full_name} berhasil diperbarui.`);
      } else {
        const res = await teacherService.create({
          username: form.username,
          full_name: form.full_name,
          role: 'guru',
          phone_wa: form.phone_wa,
          is_examiner: form.is_examiner,
          group_ids: form.group_ids,
        });
        setTempPwResult({ username: res.profile.username, password: res.tempPassword });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data pengajar.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (row: TeacherRow) => {
    if (row.role === 'admin') return;
    try {
      const res = await teacherService.resetPassword(row.id);
      setTempPwResult({ username: row.username, password: res.tempPassword });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset password.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.role === 'admin') return;
    setDeleting(true);
    setError(null);
    try {
      await teacherService.delete(deleteTarget.id);
      setNotice(`Akun ${deleteTarget.full_name} berhasil dihapus.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus akun pengajar.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kelola Guru & Akun"
        description="Manajemen Ustadz/ah, akun username tanpa email, penugasan kelompok, penguji Munaqosyah, dan tanda tangan digital."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Guru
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
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Nama Pengajar</th>
                  <th className="px-4 py-3">Username &amp; Role</th>
                  <th className="px-4 py-3">Kelompok Ampuan</th>
                  <th className="px-4 py-3">Peran Uji &amp; TTD</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {teachers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-muted">
                      Belum ada akun guru. Tambahkan guru untuk membuat akun Supabase dan profil pengajar.
                    </td>
                  </tr>
                )}
                {teachers.map((row) => (
                  <tr key={row.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-dark">{row.full_name}</p>
                      <p className="text-xs text-slate-muted">{row.phone_wa || '-'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-semibold text-emerald-deep">
                        {row.username}
                      </p>
                      <Badge tone={row.role === 'admin' ? 'gold' : 'emerald'} className="mt-1">
                        {row.role === 'admin' ? 'Admin' : 'Guru'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      {row.group_names.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {row.group_names.map((gn) => (
                            <Badge key={gn} tone="neutral">
                              {gn}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-muted">Belum ditugaskan</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        {row.is_examiner && (
                          <Badge tone="info">
                            <ShieldCheck className="h-3 w-3" /> Penguji
                          </Badge>
                        )}
                        <span className="text-[11px] text-slate-muted">
                          {row.signature_path ? 'TTD tersimpan' : 'TTD belum diunggah'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={row.is_active ? 'emerald' : 'danger'}>
                        {row.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      {row.must_change_password && (
                        <p className="mt-1 text-[10px] font-medium text-gold-accent">
                          Wajib ganti PW
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {row.role !== 'admin' && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleResetPassword(row)}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Reset PW
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => setDeleteTarget(row)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Hapus
                            </Button>
                          </>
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

      {/* Modal Tambah/Edit Guru */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Pengajar — ${editing.full_name}` : 'Tambah Akun Guru'}
        subtitle="Password sementara otomatis dibuat dan wajib diganti saat login pertama."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Nama Lengkap</FieldLabel>
              <Input
                required
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                placeholder="cth: Ustadz Hasan"
              />
            </div>
            <div>
              <FieldLabel required>Username (tanpa spasi/email)</FieldLabel>
              <Input
                required
                disabled={Boolean(editing)}
                className="font-mono"
                value={form.username}
                onChange={(e) =>
                  setForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))
                }
                placeholder="cth: ustadz_hasan"
              />
            </div>
            <div>
              <FieldLabel>No. WhatsApp</FieldLabel>
              <Input
                value={form.phone_wa}
                onChange={(e) => setForm((p) => ({ ...p, phone_wa: e.target.value }))}
                placeholder="0812xxxxxxxx"
              />
            </div>
            {!editing ? (
              <div>
                <FieldLabel>Role Akun</FieldLabel>
                <Input disabled value="Ustadz/ah Pengajar (guru)" className="bg-ivory text-slate-muted" />
              </div>
            ) : (
              <div>
                <FieldLabel>Status Akun</FieldLabel>
                <Select
                  disabled={editing.role === 'admin'}
                  value={editing.role === 'admin' ? 'active' : form.is_active ? 'active' : 'inactive'}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_active: e.target.value === 'active' }))
                  }
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </Select>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-ivory/60 px-3.5 py-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-emerald-deep"
              checked={form.is_examiner}
              onChange={(e) => setForm((p) => ({ ...p, is_examiner: e.target.checked }))}
            />
            <span>Tetapkan juga sebagai Penguji Munaqosyah</span>
          </label>

          <div>
            <FieldLabel>Penugasan Kelompok Ummi (bisa lebih dari 1)</FieldLabel>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {groups.map((g) => (
                <label
                  key={g.id}
                  className="flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-xs font-medium cursor-pointer hover:bg-emerald-soft/50"
                >
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 accent-emerald-deep"
                    checked={form.group_ids.includes(g.id)}
                    onChange={() => toggleGroup(g.id)}
                  />
                  <span>{g.name}</span>
                </label>
              ))}
            </div>
          </div>

          {editing && (
            <div>
              <FieldLabel>Tanda Tangan Digital (Dummy / Uji Coba)</FieldLabel>
              <div className="flex items-center gap-3">
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-white px-3 text-xs font-semibold hover:bg-ivory">
                  <Upload className="h-3.5 w-3.5" />
                  Pilih Gambar TTD
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSignatureUpload}
                  />
                </label>
                {form.signature_path && (
                  <span className="text-xs text-status-success font-medium">
                    TTD siap digunakan pada rapor cetak
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Akun Pengajar"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-muted">
              Yakin ingin menghapus akun{' '}
              <span className="font-semibold text-slate-dark">{deleteTarget.full_name}</span> (
              <span className="font-mono text-xs text-emerald-deep">{deleteTarget.username}</span>
              )? Tindakan ini tidak bisa dibatalkan.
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

      {/* Modal Password Sementara */}
      <Modal
        open={Boolean(tempPwResult)}
        onClose={() => setTempPwResult(null)}
        title="Password Sementara Akun"
        size="sm"
      >
        {tempPwResult && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-muted">
              Berikan kredensial sementara berikut kepada pengajar. Akun akan diminta mengganti
              password saat login pertama.
            </p>
            <div className="rounded-xl border border-emerald-200 bg-emerald-soft p-4 font-mono text-sm">
              <p className="text-xs text-slate-muted">Username</p>
              <p className="font-bold text-emerald-deep text-base">{tempPwResult.username}</p>
              <p className="mt-2 text-xs text-slate-muted">Password Sementara</p>
              <p className="font-bold text-slate-dark text-lg">{tempPwResult.password}</p>
            </div>
            <Button className="w-full" onClick={() => setTempPwResult(null)}>
              Sudah Dicatat
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}