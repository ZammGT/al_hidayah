'use client';

import * as React from 'react';
import { Award, Check, History, Users } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  LoadingSpinner,
  Select,
} from '@/components/ui/primitives';
import {
  PROGRESS_TRACK_LABEL,
  UMMI_LEVEL_LABEL,
} from '@/lib/constants';
import {
  academicService,
  progressService,
  promotionService,
  studentService,
} from '@/lib/services';
import { cn, formatDateID, getLocalDateString } from '@/lib/utils';
import type {
  DailyProgressLog,
  Group,
  LevelPromotion,
  MasterSubject,
  SafeStudent,
} from '@/types/database';

export default function GuruPrestasiPage() {
  const [tab, setTab] = React.useState<'klasikal' | 'riwayat'>('klasikal');
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [subjects, setSubjects] = React.useState<MasterSubject[]>([]);
  const [groupId, setGroupId] = React.useState('');
  const [students, setStudents] = React.useState<SafeStudent[]>([]);
  const [logs, setLogs] = React.useState<DailyProgressLog[]>([]);
  const [promotions, setPromotions] = React.useState<LevelPromotion[]>([]);

  // Mode Klasikal state
  const [trackType, setTrackType] = React.useState<'daily_prayer' | 'tahfidz' | 'worship_practice'>('daily_prayer');
  const [subjectId, setSubjectId] = React.useState('');
  const [verseRange, setVerseRange] = React.useState('');
  const [choices, setChoices] = React.useState<Record<string, 'lanjut' | 'mengulang' | 'skip'>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const trackSubjects = React.useMemo(
    () => subjects.filter((s) => s.category === trackType && s.is_active),
    [subjects, trackType]
  );

  React.useEffect(() => {
    academicService.list().then((res) => {
      setGroups(res.groups);
      setSubjects(res.subjects);
      if (res.groups[0]) setGroupId(res.groups[0].id);
    });
  }, []);

  const effectiveSubjectId = trackSubjects.some((s) => s.id === subjectId)
    ? subjectId
    : trackSubjects[0]?.id || '';

  const loadData = React.useCallback(async () => {
    if (!groupId) return;
    try {
      const [sRes, lRes, pRes] = await Promise.all([
        studentService.list({ groupId }),
        progressService.list({ groupId }),
        promotionService.list(),
      ]);
      setStudents(sRes.students);
      setLogs(lRes.logs);
      setPromotions(pRes.promotions);
      const init: Record<string, 'lanjut' | 'mengulang' | 'skip'> = {};
      sRes.students.forEach((s) => {
        init[s.id] = 'lanjut';
      });
      setChoices(init);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat setoran.');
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

  const handleSaveBatch = async () => {
    const entries = students
      .filter((s) => choices[s.id] && choices[s.id] !== 'skip')
      .map((s) => ({
        student_id: s.id,
        quality: choices[s.id] as 'lanjut' | 'mengulang',
      }));
    if (!effectiveSubjectId || entries.length === 0) {
      setError('Pilih materi dan minimal 1 santri.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await progressService.saveBatch({
        log_date: getLocalDateString(),
        track_type: trackType,
        subject_id: effectiveSubjectId,
        verse_range: trackType === 'tahfidz' ? verseRange || undefined : undefined,
        entries,
      });
      setNotice(`Setoran klasikal berhasil disimpan untuk ${entries.length} santri sekaligus.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan setoran klasikal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('klasikal')}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer',
            tab === 'klasikal'
              ? 'border-emerald-deep bg-emerald-deep text-white'
              : 'border-border-subtle bg-white text-slate-dark'
          )}
        >
          <Users className="h-4 w-4" /> Setoran Klasikal
        </button>
        <button
          type="button"
          onClick={() => setTab('riwayat')}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer',
            tab === 'riwayat'
              ? 'border-emerald-deep bg-emerald-deep text-white'
              : 'border-border-subtle bg-white text-slate-dark'
          )}
        >
          <History className="h-4 w-4" /> Riwayat &amp; Ajuan
        </button>
      </div>

      <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </Select>

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'klasikal' ? (
        <div className="space-y-3">
          <Card className="p-4 space-y-3">
            <div>
              <FieldLabel>Jenis Setoran Serentak</FieldLabel>
              <Select
                value={trackType}
                onChange={(e) =>
                  setTrackType(e.target.value as 'daily_prayer' | 'tahfidz' | 'worship_practice')
                }
              >
                <option value="daily_prayer">Hafalan Doa Harian</option>
                <option value="tahfidz">Hafalan Juz Amma (Tahfidz)</option>
                <option value="worship_practice">Praktik Ibadah</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Materi / Surat / Doa</FieldLabel>
              <Select value={effectiveSubjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {trackSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            {trackType === 'tahfidz' && (
              <div>
                <FieldLabel>Ayat (opsional)</FieldLabel>
                <Input
                  placeholder="cth: 1-6"
                  value={verseRange}
                  onChange={(e) => setVerseRange(e.target.value)}
                />
              </div>
            )}
          </Card>

          <div className="space-y-2">
            {students.map((s) => (
              <Card key={s.id} className="p-3 flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-slate-dark">{s.full_name}</p>
                <div className="flex gap-1.5 shrink-0">
                  {(
                    [
                      { k: 'lanjut', l: 'Lanjut' },
                      { k: 'mengulang', l: 'Ulang' },
                      { k: 'skip', l: 'Lewati' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => setChoices((p) => ({ ...p, [s.id]: opt.k }))}
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer',
                        choices[s.id] === opt.k
                          ? opt.k === 'lanjut'
                            ? 'border-status-success bg-emerald-soft text-status-success'
                            : opt.k === 'mengulang'
                              ? 'border-status-danger bg-rose-50 text-status-danger'
                              : 'border-slate-300 bg-slate-200 text-slate-dark'
                          : 'border-border-subtle bg-white text-slate-muted'
                      )}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <Button size="lg" className="w-full" loading={saving} onClick={handleSaveBatch}>
            <Check className="h-4 w-4" /> Simpan Setoran Klasikal
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {promotions.length > 0 && (
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-dark">
                <Award className="h-4 w-4 text-gold-accent" />
                Pengajuan Kenaikan Jilid Kelompok Saya
              </div>
              {promotions.map((pr) => (
                <div
                  key={pr.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-ivory p-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-dark">{pr.student_name}</p>
                    <p className="text-slate-muted">
                      {UMMI_LEVEL_LABEL[pr.from_level]} → {UMMI_LEVEL_LABEL[pr.to_level]}
                    </p>
                  </div>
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
                        ? 'Ulang'
                        : 'Pending'}
                  </Badge>
                </div>
              ))}
            </Card>
          )}

          <div className="space-y-2">
            {logs.slice(0, 25).map((l) => (
              <Card key={l.id} className="p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-dark">{l.student_name}</span>
                  <Badge tone={l.quality === 'lanjut' ? 'emerald' : 'danger'}>
                    {l.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                  </Badge>
                </div>
                <p className="text-slate-muted">
                  {PROGRESS_TRACK_LABEL[l.track_type]} •{' '}
                  {l.track_type === 'ummi_reading'
                    ? `${l.level ? UMMI_LEVEL_LABEL[l.level] : '-'} Hal ${l.page_start}–${l.page_end}`
                    : `${l.subject_name || '-'}${l.verse_range ? ` (${l.verse_range})` : ''}`}
                </p>
                <p className="text-[11px] text-slate-muted">{formatDateID(l.log_date)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
