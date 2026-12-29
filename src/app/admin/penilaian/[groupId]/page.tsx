'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  FileSpreadsheet,
  Lock,
  Printer,
  Save,
  Unlock,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  Textarea,
} from '@/components/ui/primitives';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import { downloadScoreTemplate, normalizeScoreHeader, parseScoreExcel, type ImportedScoreRow } from '@/lib/excel';
import { academicService, reportService, studentService } from '@/lib/services';
import { numericPredicate } from '@/lib/utils';
import type { Group, MasterSubject, ReportCardDetail, ReportCardItem } from '@/types/database';

export default function AdminPenilaianGroupPage() {
  const params = useParams<{ groupId: string }>();
  const groupId = params.groupId;

  const [group, setGroup] = React.useState<Group | null>(null);
  const [masterSubjects, setMasterSubjects] = React.useState<MasterSubject[]>([]);
  const [reports, setReports] = React.useState<ReportCardDetail[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Modal Bantu Input per santri
  const [editing, setEditing] = React.useState<ReportCardDetail | null>(null);
  const [editItems, setEditItems] = React.useState<ReportCardItem[]>([]);
  const [editNote, setEditNote] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  // Import Excel nilai
  const [importRows, setImportRows] = React.useState<ImportedScoreRow[]>([]);
  const [importOpen, setImportOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [aRes, rRes] = await Promise.all([
        academicService.list(),
        reportService.list(groupId),
      ]);
      setGroup(aRes.groups.find((g) => g.id === groupId) || null);
      setMasterSubjects(aRes.subjects);
      setReports(rRes.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat nilai kelompok.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const numericSubjectNames = React.useMemo(() => {
    const names = new Set(
      masterSubjects
        .filter((subject) =>
          subject.is_active &&
          subject.scoring_type === 'numeric' &&
          (!subject.applicable_levels?.length || !group || subject.applicable_levels.includes(group.level))
        )
        .map((subject) => subject.name)
    );
    reports.forEach((r) =>
      r.items
        .filter((i) => i.scoring_type_snapshot === 'numeric')
        .forEach((i) => names.add(i.subject_name_snapshot))
    );
    if (names.size === 0) {
      ['Kelancaran Membaca', 'Makharijul Huruf', 'QS. Al-Ikhlas', 'Doa Sebelum Tidur', 'Ilmu Tajwid', 'Fiqih Ibadah'].forEach((n) => names.add(n));
    }
    return Array.from(names);
  }, [reports, masterSubjects, group]);

  const openEditor = async (studentId: string) => {
    try {
      const res = await reportService.getByStudent(studentId);
      setEditing(res.report);
      setEditItems(res.report.items.map((i) => ({ ...i })));
      setEditNote(res.report.teacher_note || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka rapor santri.');
    }
  };

  const handleSaveOverride = async (nextStatus?: 'draft' | 'submitted' | 'locked') => {
    if (!editing) return;
    setSaving(true);
    try {
      await reportService.save({
        student_id: editing.student_id,
        period_id: editing.period_id,
        start_level: editing.start_level,
        start_page: editing.start_page,
        end_level: editing.end_level,
        end_page: editing.end_page,
        last_promotion_date: editing.last_promotion_date,
        teacher_note: editNote,
        status: nextStatus ?? editing.status,
        items: editItems.map((i) => ({
          subject_id: i.subject_id,
          category_snapshot: i.category_snapshot,
          subject_name_snapshot: i.subject_name_snapshot,
          scoring_type_snapshot: i.scoring_type_snapshot,
          kkm_snapshot: i.kkm_snapshot,
          score_numeric: i.score_numeric,
          score_predicate:
            i.scoring_type_snapshot === 'numeric' && i.score_numeric !== null
              ? numericPredicate(i.score_numeric)
              : i.score_predicate,
          pass_status: i.pass_status,
        })),
      });
      setNotice(`Nilai rapor ${editing.student_name} berhasil disimpan oleh Admin (tercatat di Audit Log).`);
      setEditing(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan nilai.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (r: ReportCardDetail) => {
    const lock = r.status !== 'locked';
    try {
      await reportService.setLock([r.student_id], lock);
      setNotice(`Rapor ${r.student_name} ${lock ? 'dikunci' : 'dibuka kembali'}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status kunci.');
    }
  };

  const handleImportScores = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { students } = await studentService.list();
      const groupNameByNis = new Map(
        students.map((student) => [student.nis, student.group_name || 'Tanpa kelompok'])
      );
      const parsed = await parseScoreExcel(
        file,
        numericSubjectNames,
        new Set(reports.map((report) => report.student_nis)),
        { groupName: group?.name, groupNameByNis }
      );
      setImportRows(parsed);
      setImportOpen(true);
    } catch {
      setError('Gagal membaca file Excel nilai.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImportScores = async () => {
    let updated = 0;
    const failedRows: string[] = [];
    setSaving(true);
    setError(null);
    try {
      for (const row of importRows.filter((item) => item.errors.length === 0)) {
        const target = reports.find((report) => report.student_nis === row.nis);
        if (!target) {
          failedRows.push(`${row.nis}: santri tidak ditemukan`);
          continue;
        }
        try {
          const detail = await reportService.getByStudent(target.student_id);
          const rowScoresByName = new Map(
            Object.entries(row.scores).map(([name, value]) => [normalizeScoreHeader(name), Number(value)])
          );
          let matchedScores = 0;
          const nextItems = detail.report.items.map((item) => {
            const value = rowScoresByName.get(normalizeScoreHeader(item.subject_name_snapshot));
            if (value !== undefined && item.scoring_type_snapshot === 'numeric') {
              matchedScores += 1;
              const score = value;
              return {
                ...item,
                score_numeric: score,
                score_predicate: numericPredicate(score),
              };
            }
            return item;
          });
          if (matchedScores !== rowScoresByName.size) {
            failedRows.push(`${row.nis}: ${rowScoresByName.size - matchedScores} kolom nilai tidak cocok dengan mapel rapor`);
            continue;
          }
          await reportService.save({
            student_id: detail.report.student_id,
            period_id: detail.report.period_id,
            start_level: detail.report.start_level,
            start_page: detail.report.start_page,
            end_level: detail.report.end_level,
            end_page: detail.report.end_page,
            last_promotion_date: detail.report.last_promotion_date,
            teacher_note: detail.report.teacher_note,
            status: detail.report.status,
            items: nextItems,
          });
          updated += 1;
        } catch (err) {
          failedRows.push(`${row.nis}: ${err instanceof Error ? err.message : 'gagal menyimpan'}`);
        }
      }
      setImportOpen(false);
      setNotice(`${updated} santri berhasil diimpor${failedRows.length ? `, ${failedRows.length} gagal` : ''}.`);
      if (failedRows.length) setError(failedRows.slice(0, 3).join(' • '));
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const ranked = React.useMemo(() => {
    return [...reports].sort((a, b) => (b.average_score ?? -1) - (a.average_score ?? -1));
  }, [reports]);

  return (
    <div className="space-y-5">
      <div className="no-print">
        <Link
          href="/admin/penilaian"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-muted hover:text-emerald-deep"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Ringkasan Penilaian
        </Link>
        <PageHeader
          title={`Ambil Alih & Leger — ${group?.name || 'Kelompok'}`}
          description={
            group
              ? `Tingkat ${UMMI_LEVEL_LABEL[group.level]} • Setiap perubahan oleh Admin tercatat otomatis di Audit Log.`
              : undefined
          }
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadScoreTemplate(
                    group?.name || 'kelompok',
                    reports.map((r) => ({ nis: r.student_nis, full_name: r.student_name })),
                    numericSubjectNames
                  )
                }
              >
                <FileSpreadsheet className="h-4 w-4" /> Template Nilai
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 text-xs font-semibold hover:bg-ivory">
                <Upload className="h-3.5 w-3.5" /> Import Nilai Excel
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleImportScores}
                />
              </label>
              <Link
                href={`/cetak/leger/${groupId}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-deep px-3 text-xs font-semibold text-white hover:bg-emerald-main"
              >
                <Printer className="h-3.5 w-3.5" /> Cetak Leger A4
              </Link>
            </>
          }
        />
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-ivory/80 text-xs font-semibold text-slate-muted uppercase">
                <tr>
                  <th className="px-4 py-3 text-center w-14">Rank</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Progres Jilid</th>
                  <th className="px-4 py-3 text-center">S / I / A</th>
                  <th className="px-4 py-3 text-center">Rata-rata</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {ranked.map((r, idx) => (
                  <tr key={r.student_id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3 text-center font-mono text-xs font-bold text-slate-muted">
                      {r.average_score !== null ? `#${idx + 1}` : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-dark">{r.student_name}</p>
                      <p className="font-mono text-xs text-slate-muted">{r.student_nis}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-muted">
                      {r.start_level ? UMMI_LEVEL_LABEL[r.start_level] : '-'} Hal {r.start_page ?? '-'} →{' '}
                      {r.end_level ? UMMI_LEVEL_LABEL[r.end_level] : '-'} Hal {r.end_page ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs">
                      {r.attendance_summary.sakit} / {r.attendance_summary.izin} / {r.attendance_summary.alfa}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-deep">
                      {r.average_score !== null ? Math.round(r.average_score) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          r.status === 'locked'
                            ? 'emerald'
                            : r.status === 'submitted'
                              ? 'info'
                              : 'gold'
                        }
                      >
                        {r.status === 'locked'
                          ? 'Terkunci'
                          : r.status === 'submitted'
                            ? 'Terkirim'
                            : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEditor(r.student_id)}>
                          Edit Nilai
                        </Button>
                        {!r.id.startsWith('virtual_') && (
                          <Button
                            size="sm"
                            variant={r.status === 'locked' ? 'outline' : 'secondary'}
                            onClick={() => handleToggleLock(r)}
                          >
                            {r.status === 'locked' ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" /> Unlock
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" /> Lock
                              </>
                            )}
                          </Button>
                        )}
                        <Link
                          href={`/cetak/rapor/${r.student_id}`}
                          className="inline-flex h-8 items-center justify-center rounded-lg border border-border-subtle bg-white px-2 text-xs hover:bg-ivory"
                          title="Cetak Rapor A4"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal Bantu Input / Override Nilai */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Bantu Input Rapor — ${editing.student_name}` : ''}
        subtitle="Perubahan oleh Admin tercatat otomatis di audit_logs."
        size="xl"
      >
        {editing && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-border-subtle">
              <table className="w-full text-left text-xs">
                <thead className="bg-ivory">
                  <tr>
                    <th className="px-3 py-2">Aspek / Materi</th>
                    <th className="px-3 py-2">KKM</th>
                    <th className="px-3 py-2 w-40">Nilai / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {editItems.map((it, idx) => (
                    <tr key={it.id}>
                      <td className="px-3 py-2 font-medium text-slate-dark">
                        {it.subject_name_snapshot}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-muted">
                        {it.kkm_snapshot ?? '-'}
                      </td>
                      <td className="px-3 py-2">
                        {it.scoring_type_snapshot === 'numeric' ? (
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="w-24 rounded-lg border border-border-subtle px-2 py-1 text-xs font-mono"
                            value={it.score_numeric ?? ''}
                            onChange={(e) => {
                              const next = [...editItems];
                              const v = e.target.value === '' ? null : Number(e.target.value);
                              next[idx] = { ...it, score_numeric: v };
                              setEditItems(next);
                            }}
                          />
                        ) : it.scoring_type_snapshot === 'pass_fail' ? (
                          <select
                            className="rounded-lg border border-border-subtle px-2 py-1 text-xs"
                            value={it.pass_status || 'lulus'}
                            onChange={(e) => {
                              const next = [...editItems];
                              next[idx] = { ...it, pass_status: e.target.value as 'lulus' | 'belum_lulus' };
                              setEditItems(next);
                            }}
                          >
                            <option value="lulus">Lulus</option>
                            <option value="belum_lulus">Belum Lulus</option>
                          </select>
                        ) : (
                          <select
                            className="rounded-lg border border-border-subtle px-2 py-1 text-xs"
                            value={it.score_predicate || 'Baik'}
                            onChange={(e) => {
                              const next = [...editItems];
                              next[idx] = { ...it, score_predicate: e.target.value };
                              setEditItems(next);
                            }}
                          >
                            <option value="Sangat Baik">Sangat Baik</option>
                            <option value="Baik">Baik</option>
                            <option value="Cukup">Cukup</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Catatan Pengajar / Koordinator</label>
              <Textarea
                rows={3}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                Batal
              </Button>
              <Button variant="secondary" loading={saving} onClick={() => handleSaveOverride()}>
                <Save className="h-4 w-4" /> Simpan Perubahan
              </Button>
              <Button loading={saving} onClick={() => handleSaveOverride('locked')}>
                <Lock className="h-4 w-4" /> Simpan &amp; Kunci (Lock)
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Preview Import Nilai */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Pratinjau Import Nilai Excel"
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full text-left text-xs">
              <thead className="bg-ivory">
                <tr>
                  <th className="px-3 py-2">NIS</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Jumlah Kolom Skor</th>
                  <th className="px-3 py-2">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {importRows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-mono">{r.nis}</td>
                    <td className="px-3 py-2">{r.student_name}</td>
                    <td className="px-3 py-2">{Object.keys(r.scores).length}</td>
                    <td className="px-3 py-2">
                      {r.errors.length === 0 ? (
                        <Badge tone="emerald">Valid</Badge>
                      ) : (
                        <span className="text-status-danger">{r.errors.join(', ')}</span>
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
              loading={saving}
              disabled={!importRows.some((row) => row.errors.length === 0)}
              onClick={handleConfirmImportScores}
            >
              Terapkan Nilai Valid
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
