'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Lock, Printer, Save, Send } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  LoadingSpinner,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import {
  CHARACTER_PREDICATES,
  SUBJECT_CATEGORIES,
  UMMI_LEVELS,
  UMMI_LEVEL_LABEL,
} from '@/lib/constants';
import { reportService } from '@/lib/services';
import { numericPredicate } from '@/lib/utils';
import type { ReportCardDetail, ReportCardItem, UmmiLevel } from '@/types/database';

export default function GuruRaporDetailPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params.studentId;

  const [report, setReport] = React.useState<ReportCardDetail | null>(null);
  const [items, setItems] = React.useState<ReportCardItem[]>([]);
  const [startLevel, setStartLevel] = React.useState<UmmiLevel>('jilid_1');
  const [startPage, setStartPage] = React.useState(1);
  const [endLevel, setEndLevel] = React.useState<UmmiLevel>('jilid_1');
  const [endPage, setEndPage] = React.useState(1);
  const [teacherNote, setTeacherNote] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const res = await reportService.getByStudent(studentId);
      setReport(res.report);
      setItems(res.report.items.map((i) => ({ ...i })));
      setStartLevel(res.report.start_level || res.report.group_level);
      setStartPage(res.report.start_page ?? 1);
      setEndLevel(res.report.end_level || res.report.group_level);
      setEndPage(res.report.end_page ?? 1);
      setTeacherNote(res.report.teacher_note || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat rapor santri.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  if (loading) return <LoadingSpinner />;
  if (!report) return <Alert tone="danger">{error || 'Rapor tidak ditemukan.'}</Alert>;

  const isLocked = report.status === 'locked';

  const handleSave = async (status: 'draft' | 'submitted') => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await reportService.save({
        student_id: report.student_id,
        period_id: report.period_id,
        start_level: startLevel,
        start_page: Number(startPage),
        end_level: endLevel,
        end_page: Number(endPage),
        last_promotion_date: report.last_promotion_date,
        teacher_note: teacherNote,
        status,
        items: items.map((i) => ({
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
      setReport(res.report);
      setNotice(
        status === 'submitted'
          ? 'Rapor berhasil dikirim ke Admin untuk divalidasi & dikunci.'
          : 'Draft rapor berhasil disimpan.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan rapor.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/guru/rapor"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-muted hover:text-emerald-deep"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Daftar Rapor
        </Link>
        <Link
          href={`/cetak/rapor/${report.student_id}`}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-white px-2.5 text-xs font-semibold hover:bg-emerald-soft"
        >
          <Printer className="h-3.5 w-3.5" /> Pratinjau A4
        </Link>
      </div>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-base font-bold text-slate-dark">{report.student_name}</h1>
            <p className="text-xs text-slate-muted">
              {report.group_name} • {report.student_nis} • S:{report.attendance_summary.sakit} I:
              {report.attendance_summary.izin} A:{report.attendance_summary.alfa}
            </p>
          </div>
          <Badge tone={isLocked ? 'emerald' : report.status === 'submitted' ? 'info' : 'gold'}>
            {isLocked && <Lock className="h-3 w-3" />}
            {isLocked ? 'Terkunci' : report.status === 'submitted' ? 'Terkirim' : 'Draft'}
          </Badge>
        </div>
      </Card>

      {isLocked && (
        <Alert tone="gold" className="text-xs">
          Rapor ini telah dikunci oleh Admin/Koordinator sehingga hanya dapat dibaca. Hubungi Admin
          bila perlu revisi.
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      {/* Posisi Awal & Akhir Semester */}
      <Card className="p-4 space-y-3">
        <p className="text-xs font-bold uppercase text-emerald-deep">
          Capaian Jilid / Halaman Semester
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Jilid Awal</FieldLabel>
            <Select
              disabled={isLocked}
              value={startLevel}
              onChange={(e) => setStartLevel(e.target.value as UmmiLevel)}
            >
              {UMMI_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Halaman Awal</FieldLabel>
            <Input
              type="number"
              disabled={isLocked}
              value={startPage}
              onChange={(e) => setStartPage(Number(e.target.value))}
            />
          </div>
          <div>
            <FieldLabel>Jilid Akhir</FieldLabel>
            <Select
              disabled={isLocked}
              value={endLevel}
              onChange={(e) => setEndLevel(e.target.value as UmmiLevel)}
            >
              {UMMI_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Halaman Akhir</FieldLabel>
            <Input
              type="number"
              disabled={isLocked}
              value={endPage}
              onChange={(e) => setEndPage(Number(e.target.value))}
            />
          </div>
        </div>
        {report.last_promotion_date && (
          <p className="text-xs text-slate-muted">
            Kenaikan jilid terakhir: {report.last_promotion_date} ({UMMI_LEVEL_LABEL[endLevel]})
          </p>
        )}
      </Card>

      {/* Nilai per Kategori */}
      {SUBJECT_CATEGORIES.map((cat) => {
        const groupItems = items
          .map((it, idx) => ({ it, idx }))
          .filter((x) => x.it.category_snapshot === cat.value);
        if (groupItems.length === 0) return null;
        return (
          <Card key={cat.value} className="p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-deep">
              {cat.label}
            </h2>
            <div className="space-y-2.5">
              {groupItems.map(({ it, idx }) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between gap-3 border-b border-border-subtle/70 pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-dark">
                      {it.subject_name_snapshot}
                    </p>
                    {it.kkm_snapshot !== null && (
                      <p className="text-[10px] text-slate-muted">
                        KKM: {it.kkm_snapshot}{' '}
                        {it.score_numeric !== null &&
                          (it.score_numeric >= it.kkm_snapshot ? '• Tuntas' : '• Belum Tuntas')}
                      </p>
                    )}
                  </div>
                  {it.scoring_type_snapshot === 'numeric' ? (
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      disabled={isLocked}
                      className="w-20 text-center font-mono text-xs py-1.5"
                      value={it.score_numeric ?? ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = {
                          ...it,
                          score_numeric: e.target.value === '' ? null : Number(e.target.value),
                        };
                        setItems(next);
                      }}
                    />
                  ) : it.scoring_type_snapshot === 'pass_fail' ? (
                    <Select
                      disabled={isLocked}
                      className="w-32 text-xs py-1.5"
                      value={it.pass_status || 'lulus'}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = {
                          ...it,
                          pass_status: e.target.value as 'lulus' | 'belum_lulus',
                        };
                        setItems(next);
                      }}
                    >
                      <option value="lulus">Lulus</option>
                      <option value="belum_lulus">Belum Lulus</option>
                    </Select>
                  ) : (
                    <Select
                      disabled={isLocked}
                      className="w-32 text-xs py-1.5"
                      value={it.score_predicate || 'Baik'}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...it, score_predicate: e.target.value };
                        setItems(next);
                      }}
                    >
                      {CHARACTER_PREDICATES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      {/* Catatan Pengajar */}
      <Card className="p-4 space-y-2">
        <FieldLabel>Catatan Pengajar / Wali Kelompok</FieldLabel>
        <Textarea
          rows={3}
          disabled={isLocked}
          placeholder="Tulis pesan evaluasi dan motivasi untuk wali & santri..."
          value={teacherNote}
          onChange={(e) => setTeacherNote(e.target.value)}
        />
      </Card>

      {!isLocked && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" size="lg" loading={saving} onClick={() => handleSave('draft')}>
            <Save className="h-4 w-4" /> Simpan Draft
          </Button>
          <Button size="lg" loading={saving} onClick={() => handleSave('submitted')}>
            <Send className="h-4 w-4" /> Kirim ke Admin
          </Button>
        </div>
      )}
    </div>
  );
}
