'use client';

import * as React from 'react';
import { Calendar, CheckCircle2, Layers, Plus, BookOpen, Trash2 } from 'lucide-react';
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
import {
  SUBJECT_CATEGORIES,
  SUBJECT_CATEGORY_LABEL,
  UMMI_LEVELS,
  UMMI_LEVEL_LABEL,
} from '@/lib/constants';
import { academicService, teacherService } from '@/lib/services';
import type {
  AcademicPeriod,
  Group,
  MasterSubject,
  Profile,
  ScoringType,
  SubjectCategory,
  UmmiLevel,
} from '@/types/database';

export default function AdminAkademikPage() {
  const [tab, setTab] = React.useState<'kelompok' | 'materi' | 'semester'>('kelompok');
  const [periods, setPeriods] = React.useState<AcademicPeriod[]>([]);
  const [groups, setGroups] = React.useState<Array<Group & { teacher_name: string | null; student_count: number }>>([]);
  const [subjects, setSubjects] = React.useState<MasterSubject[]>([]);
  const [teachers, setTeachers] = React.useState<Profile[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [subjectCatFilter, setSubjectCatFilter] = React.useState<string>('all');

  const [groupModal, setGroupModal] = React.useState(false);
  const [groupForm, setGroupForm] = React.useState({
    id: '' as string | undefined,
    name: '',
    level: 'jilid_1' as UmmiLevel,
    teacher_id: '',
    schedule_text: '',
    room_name: '',
  });

  const [subModal, setSubModal] = React.useState(false);
  const [subForm, setSubForm] = React.useState({
    id: '' as string | undefined,
    category: 'daily_prayer' as SubjectCategory,
    name: '',
    scoring_type: 'numeric' as ScoringType,
    kkm: 75,
    is_active: true,
  });

  const [perModal, setPerModal] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    entity: 'group' | 'subject' | 'period';
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [perForm, setPerForm] = React.useState({
    name: '2026/2027',
    semester: 'genap' as 'ganjil' | 'genap',
    start_date: '2027-01-04',
    end_date: '2027-06-25',
    is_active: false,
  });

  const loadData = React.useCallback(async () => {
    try {
      const [aRes, tRes] = await Promise.all([academicService.list(), teacherService.list()]);
      setPeriods(aRes.periods);
      setGroups(aRes.groups);
      setSubjects(aRes.subjects);
      setTeachers(tRes.teachers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data akademik.');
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

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await academicService.saveGroup({
        id: groupForm.id || undefined,
        name: groupForm.name,
        level: groupForm.level,
        teacher_id: groupForm.teacher_id || null,
        schedule_text: groupForm.schedule_text || null,
        room_name: groupForm.room_name || null,
      });
      setGroupModal(false);
      setNotice('Kelompok Ummi berhasil disimpan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kelompok.');
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await academicService.saveSubject({
        id: subForm.id || undefined,
        name: subForm.name,
        category: subForm.category,
        scoring_type: subForm.scoring_type,
        kkm: subForm.scoring_type === 'numeric' ? Number(subForm.kkm) : null,
        is_active: subForm.is_active,
      });
      setSubModal(false);
      setNotice('Master materi berhasil disimpan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan materi.');
    }
  };

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await academicService.createPeriod(perForm);
      setPerModal(false);
      setNotice('Tahun ajaran / semester baru ditambahkan.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan semester.');
    }
  };

  const handleActivatePeriod = async (id: string) => {
    try {
      await academicService.activatePeriod(id);
      setNotice('Semester aktif berhasil diganti.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan semester.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await academicService.delete(deleteTarget.entity, deleteTarget.id);
      setNotice(`${deleteTarget.name} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data akademik.');
    } finally {
      setDeleting(false);
    }
  };

  const visibleSubjects = subjects.filter(
    (s) => subjectCatFilter === 'all' || s.category === subjectCatFilter
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Akademik Metode Ummi"
        description="Atur tahun ajaran/semester, pembagian kelompok Ummi, dan master materi dinamis (Doa, Juz Amma, Dinniyah, Ghorib, KKM)."
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'kelompok', label: 'Kelompok Ummi', icon: Layers },
          { key: 'materi', label: 'Master Materi & KKM', icon: BookOpen },
          { key: 'semester', label: 'Tahun Ajaran / Semester', icon: Calendar },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-emerald-deep bg-emerald-deep text-white'
                  : 'border-border-subtle bg-white text-slate-dark hover:bg-emerald-soft'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'kelompok' ? (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-dark">Daftar Kelompok ({groups.length})</h2>
            <Button
              size="sm"
              onClick={() => {
                setGroupForm({ id: undefined, name: '', level: 'jilid_1', teacher_id: '', schedule_text: '', room_name: '' });
                setGroupModal(true);
              }}
            >
              <Plus className="h-4 w-4" /> Tambah Kelompok
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-border-subtle bg-ivory/40 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-dark">{g.name}</h3>
                    <Badge tone="emerald" className="mt-1">
                      {UMMI_LEVEL_LABEL[g.level]}
                    </Badge>
                  </div>
                  <Badge tone="neutral">{g.student_count} santri</Badge>
                </div>
                <p className="text-xs text-slate-muted">
                  Pengajar: <span className="font-semibold text-slate-dark">{g.teacher_name || '-'}</span>
                </p>
                <p className="text-xs text-slate-muted">
                  {g.schedule_text || '-'} • {g.room_name || '-'}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setGroupForm({
                        id: g.id,
                        name: g.name,
                        level: g.level,
                        teacher_id: g.teacher_id || '',
                        schedule_text: g.schedule_text || '',
                        room_name: g.room_name || '',
                      });
                      setGroupModal(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleteTarget({ entity: 'group', id: g.id, name: g.name })}
                    title="Hapus kelompok"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : tab === 'materi' ? (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                className="w-64"
                value={subjectCatFilter}
                onChange={(e) => setSubjectCatFilter(e.target.value)}
              >
                <option value="all">Semua Kategori ({subjects.length})</option>
                {SUBJECT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setSubForm({ id: undefined, category: 'daily_prayer', name: '', scoring_type: 'numeric', kkm: 75, is_active: true });
                setSubModal(true);
              }}
            >
              <Plus className="h-4 w-4" /> Tambah Materi
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-3 py-2.5">Nama Materi</th>
                  <th className="px-3 py-2.5">Kategori</th>
                  <th className="px-3 py-2.5">Tipe Nilai</th>
                  <th className="px-3 py-2.5">KKM</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {visibleSubjects.map((s) => (
                  <tr key={s.id} className="hover:bg-ivory/40">
                    <td className="px-3 py-2.5 font-semibold text-slate-dark">{s.name}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-muted">
                      {SUBJECT_CATEGORY_LABEL[s.category]}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {s.scoring_type === 'numeric'
                        ? 'Angka (0–100)'
                        : s.scoring_type === 'pass_fail'
                          ? 'Lulus / Belum'
                          : 'Predikat'}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs">{s.kkm ?? '-'}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={s.is_active ? 'emerald' : 'danger'}>
                        {s.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSubForm({
                            id: s.id,
                            category: s.category,
                            name: s.name,
                            scoring_type: s.scoring_type,
                            kkm: s.kkm ?? 75,
                            is_active: s.is_active,
                          });
                          setSubModal(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeleteTarget({ entity: 'subject', id: s.id, name: s.name })}
                        title="Hapus materi"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Hapus
                      </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-dark">Tahun Ajaran / Semester</h2>
            <Button size="sm" onClick={() => setPerModal(true)}>
              <Plus className="h-4 w-4" /> Tambah Semester
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {periods.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl border p-4 ${
                  p.is_active ? 'border-emerald-main bg-emerald-soft/50' : 'border-border-subtle bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-dark">
                      {p.name} — Semester {p.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                    </p>
                    <p className="text-xs text-slate-muted">
                      {p.start_date} s/d {p.end_date}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.is_active ? (
                      <Badge tone="emerald">
                        <CheckCircle2 className="h-3 w-3" /> Aktif
                      </Badge>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => handleActivatePeriod(p.id)}>
                        Aktifkan
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget({ entity: 'period', id: p.id, name: `${p.name} (${p.semester})` })}
                      title="Hapus semester"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modal Kelompok */}
      <Modal open={groupModal} onClose={() => setGroupModal(false)} title="Simpan Kelompok Ummi">
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div>
            <FieldLabel required>Nama Kelompok</FieldLabel>
            <Input
              required
              value={groupForm.name}
              onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="cth: Jilid 1B"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Tingkatan Ummi</FieldLabel>
              <Select
                value={groupForm.level}
                onChange={(e) => setGroupForm((p) => ({ ...p, level: e.target.value as UmmiLevel }))}
              >
                {UMMI_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel>Guru Pengajar</FieldLabel>
              <Select
                value={groupForm.teacher_id}
                onChange={(e) => setGroupForm((p) => ({ ...p, teacher_id: e.target.value }))}
              >
                <option value="">— Belum Ditugaskan —</option>
                {teachers
                  .filter((t) => t.role === 'guru' || t.is_active)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Jadwal</FieldLabel>
              <Input
                value={groupForm.schedule_text}
                onChange={(e) => setGroupForm((p) => ({ ...p, schedule_text: e.target.value }))}
                placeholder="Senin–Jum'at, 15.30–17.00"
              />
            </div>
            <div>
              <FieldLabel>Ruangan</FieldLabel>
              <Input
                value={groupForm.room_name}
                onChange={(e) => setGroupForm((p) => ({ ...p, room_name: e.target.value }))}
                placeholder="Ruang Al-Ikhlas"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGroupModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Materi */}
      <Modal open={subModal} onClose={() => setSubModal(false)} title="Simpan Master Materi">
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div>
            <FieldLabel required>Kategori</FieldLabel>
            <Select
              value={subForm.category}
              onChange={(e) =>
                setSubForm((p) => ({ ...p, category: e.target.value as SubjectCategory }))
              }
            >
              {SUBJECT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Nama Materi (Doa / Surat / Pelajaran)</FieldLabel>
            <Input
              required
              value={subForm.name}
              onChange={(e) => setSubForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="cth: Khat / Kaligrafi Dasar atau QS. At-Takatsur"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Tipe Skor</FieldLabel>
              <Select
                value={subForm.scoring_type}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, scoring_type: e.target.value as ScoringType }))
                }
              >
                <option value="numeric">Angka (0–100)</option>
                <option value="pass_fail">Lulus / Belum Lulus</option>
                <option value="predicate">Predikat</option>
              </Select>
            </div>
            {subForm.scoring_type === 'numeric' && (
              <div>
                <FieldLabel>Batas KKM</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={subForm.kkm}
                  onChange={(e) => setSubForm((p) => ({ ...p, kkm: Number(e.target.value) }))}
                />
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-emerald-deep"
              checked={subForm.is_active}
              onChange={(e) => setSubForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            Aktif digunakan di dropdown setoran &amp; rapor
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSubModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Semester */}
      <Modal open={perModal} onClose={() => setPerModal(false)} title="Tambah Tahun Ajaran / Semester">
        <form onSubmit={handleSavePeriod} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Tahun Ajaran</FieldLabel>
              <Input
                required
                value={perForm.name}
                onChange={(e) => setPerForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel required>Semester</FieldLabel>
              <Select
                value={perForm.semester}
                onChange={(e) =>
                  setPerForm((p) => ({ ...p, semester: e.target.value as 'ganjil' | 'genap' }))
                }
              >
                <option value="ganjil">Ganjil</option>
                <option value="genap">Genap</option>
              </Select>
            </div>
            <div>
              <FieldLabel required>Tanggal Mulai</FieldLabel>
              <Input
                type="date"
                required
                value={perForm.start_date}
                onChange={(e) => setPerForm((p) => ({ ...p, start_date: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel required>Tanggal Selesai</FieldLabel>
              <Input
                type="date"
                required
                value={perForm.end_date}
                onChange={(e) => setPerForm((p) => ({ ...p, end_date: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPerModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Data Akademik"
        subtitle="Data yang masih digunakan santri atau riwayat akademik tidak dapat dihapus."
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-dark">
              Yakin ingin menghapus <span className="font-semibold">{deleteTarget.name}</span>?
            </p>
            {error && <Alert tone="danger">{error}</Alert>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                Batal
              </Button>
              <Button
                type="button"
                className="bg-red-600 hover:bg-red-700"
                loading={deleting}
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4" /> Hapus
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
