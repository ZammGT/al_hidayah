'use client';

import * as React from 'react';
import { Award, Check } from 'lucide-react';
import { BottomSheet } from '@/components/ui/modal';
import {
  Alert,
  Button,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import {
  NEXT_LEVEL_MAP,
  PROGRESS_TRACKS,
  UMMI_LEVELS,
  UMMI_LEVEL_LABEL,
} from '@/lib/constants';
import { progressService, promotionService } from '@/lib/services';
import { cn, formatDateID, getLocalDateString } from '@/lib/utils';
import type {
  AttendanceStatus,
  MasterSubject,
  ProgressTrack,
  SafeStudent,
  UmmiLevel,
} from '@/types/database';

interface ModularProgressSheetProps {
  student: SafeStudent | null;
  subjects: MasterSubject[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function QualityPills({
  value,
  onChange,
}: {
  value: 'lanjut' | 'mengulang';
  onChange: (v: 'lanjut' | 'mengulang') => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => onChange('lanjut')}
        className={cn(
          'rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer',
          value === 'lanjut'
            ? 'border-status-success bg-emerald-soft text-status-success'
            : 'border-border-subtle bg-white text-slate-muted'
        )}
      >
        Lanjut
      </button>
      <button
        type="button"
        onClick={() => onChange('mengulang')}
        className={cn(
          'rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer',
          value === 'mengulang'
            ? 'border-status-danger bg-rose-50 text-status-danger'
            : 'border-border-subtle bg-white text-slate-muted'
        )}
      >
        Mengulang
      </button>
    </div>
  );
}

export function ModularProgressSheet({
  student,
  subjects,
  onClose,
  onSaved,
}: ModularProgressSheetProps) {
  if (!student) return null;
  return (
    <ModularProgressSheetInner
      key={student.id}
      student={student}
      subjects={subjects}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ModularProgressSheetInner({
  student,
  subjects,
  onClose,
  onSaved,
}: {
  student: SafeStudent;
  subjects: MasterSubject[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [today, setToday] = React.useState('');
  const prayerSubjects = React.useMemo(
    () => subjects.filter((s) => s.category === 'daily_prayer' && s.is_active),
    [subjects]
  );
  const tahfidzSubjects = React.useMemo(
    () => subjects.filter((s) => s.category === 'tahfidz' && s.is_active),
    [subjects]
  );
  const worshipSubjects = React.useMemo(
    () => subjects.filter((s) => s.category === 'worship_practice' && s.is_active),
    [subjects]
  );

  const [attendance, setAttendance] = React.useState<AttendanceStatus>(
    student.today_attendance || 'hadir'
  );
  const [activeTracks, setActiveTracks] = React.useState<ProgressTrack[]>(
    student.active_tracks.length > 0 ? [...student.active_tracks] : ['ummi_reading']
  );

  // Bacaan Ummi
  const [level, setLevel] = React.useState<UmmiLevel>(
    student.latest_level || student.group_level || 'jilid_1'
  );
  const [pageStart, setPageStart] = React.useState(student.latest_page || 1);
  const [pageEnd, setPageEnd] = React.useState((student.latest_page || 1) + 1);
  const [readQuality, setReadQuality] = React.useState<'lanjut' | 'mengulang'>('lanjut');

  // Doa Harian
  const [prayerId, setPrayerId] = React.useState(prayerSubjects[0]?.id || '');
  const [prayerQuality, setPrayerQuality] = React.useState<'lanjut' | 'mengulang'>('lanjut');

  // Tahfidz / Juz Amma
  const [tahfidzId, setTahfidzId] = React.useState(tahfidzSubjects[0]?.id || '');
  const [verseRange, setVerseRange] = React.useState('');
  const [tahfidzQuality, setTahfidzQuality] = React.useState<'lanjut' | 'mengulang'>('lanjut');

  // Praktik Ibadah
  const [worshipId, setWorshipId] = React.useState(worshipSubjects[0]?.id || '');
  const [worshipQuality, setWorshipQuality] = React.useState<'lanjut' | 'mengulang'>('lanjut');

  const [note, setNote] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [promoting, setPromoting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setToday(getLocalDateString());
  }, []);

  const toggleTrack = (tr: ProgressTrack) => {
    setActiveTracks((prev) =>
      prev.includes(tr) ? prev.filter((x) => x !== tr) : [...prev, tr]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTracks.length === 0) {
      setError('Aktifkan minimal 1 jenis setoran.');
      return;
    }
    if (activeTracks.includes('daily_prayer') && !prayerId) {
      setError('Materi Hafalan Doa Harian belum tersedia. Hubungi Admin.');
      return;
    }
    if (activeTracks.includes('tahfidz') && !tahfidzId) {
      setError('Materi Hafalan Juz Amma belum tersedia. Hubungi Admin.');
      return;
    }
    if (activeTracks.includes('worship_practice') && !worshipId) {
      setError('Materi Praktik Ibadah belum tersedia. Hubungi Admin.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const tracks = activeTracks.map((tr) => {
        if (tr === 'ummi_reading') {
          return {
            track_type: tr,
            level,
            page_start: Number(pageStart),
            page_end: Number(pageEnd),
            quality: readQuality,
          };
        }
        if (tr === 'daily_prayer') {
          return {
            track_type: tr,
            subject_id: prayerId,
            quality: prayerQuality,
          };
        }
        if (tr === 'tahfidz') {
          return {
            track_type: tr,
            subject_id: tahfidzId,
            verse_range: verseRange || undefined,
            quality: tahfidzQuality,
          };
        }
        return {
          track_type: tr,
          subject_id: worshipId,
          quality: worshipQuality,
        };
      });

      await progressService.saveModular({
        student_id: student.id,
        log_date: today || getLocalDateString(),
        attendance,
        note,
        tracks,
      });
      onSaved(`Setoran ${student.full_name} berhasil disimpan (${tracks.length} track).`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan setoran.');
    } finally {
      setSaving(false);
    }
  };

  const handleProposePromotion = async () => {
    const nextLvl = NEXT_LEVEL_MAP[level];
    if (nextLvl === level) {
      setError('Santri sudah berada di tingkat tertinggi (Tahfidz).');
      return;
    }
    setPromoting(true);
    setError(null);
    try {
      await promotionService.create({
        student_id: student.id,
        from_level: level,
        to_level: nextLvl,
        notes: `Diajukan dari buku prestasi setelah menyelesaikan halaman ${pageEnd}.`,
      });
      onSaved(
        `Pengajuan tes kenaikan jilid ${student.full_name} (${UMMI_LEVEL_LABEL[level]} → ${UMMI_LEVEL_LABEL[nextLvl]}) terkirim ke Admin.`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengajukan kenaikan jilid.');
    } finally {
      setPromoting(false);
    }
  };

  return (
    <BottomSheet
      open={Boolean(student)}
      onClose={onClose}
      title={`Input Setoran • ${student.full_name}`}
      subtitle={`Tanggal: ${formatDateID(today)} • ${student.group_name || ''}`}
    >
      <form onSubmit={handleSave} className="space-y-4">
        {/* Presensi Cepat */}
        <div>
          <FieldLabel>Presensi Hari Ini</FieldLabel>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { key: 'hadir', label: 'Hadir', code: 'H' },
                { key: 'sakit', label: 'Sakit', code: 'S' },
                { key: 'izin', label: 'Izin', code: 'I' },
                { key: 'alfa', label: 'Alfa', code: 'A' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setAttendance(opt.key)}
                className={cn(
                  'rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer',
                  attendance === opt.key
                    ? opt.key === 'hadir'
                      ? 'border-emerald-main bg-emerald-deep text-white'
                      : opt.key === 'sakit'
                        ? 'border-sky-600 bg-status-info text-white'
                        : opt.key === 'izin'
                          ? 'border-amber-600 bg-gold-accent text-white'
                          : 'border-rose-700 bg-status-danger text-white'
                    : 'border-border-subtle bg-white text-slate-muted'
                )}
              >
                {opt.code} • {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toggle Jenis Setoran Modular */}
        <div>
          <FieldLabel>Pilih Setoran Hari Ini</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {PROGRESS_TRACKS.map((tr) => {
              const active = activeTracks.includes(tr.value);
              return (
                <button
                  key={tr.value}
                  type="button"
                  onClick={() => toggleTrack(tr.value)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'border-emerald-deep bg-emerald-soft text-emerald-deep'
                      : 'border-border-subtle bg-white text-slate-muted'
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  {tr.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 1. Bacaan Ummi */}
        {activeTracks.includes('ummi_reading') && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-soft/35 p-3.5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-deep">
              1. Bacaan Ummi
            </p>
            <Select
              value={level}
              onChange={(e) => setLevel(e.target.value as UmmiLevel)}
            >
              {UMMI_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <FieldLabel>Hal Awal</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  value={pageStart}
                  onChange={(e) => setPageStart(Number(e.target.value))}
                />
              </div>
              <div className="flex-1">
                <FieldLabel>Hal Akhir</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  value={pageEnd}
                  onChange={(e) => setPageEnd(Number(e.target.value))}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-10 shrink-0"
                onClick={() => setPageEnd((p) => p + 1)}
              >
                +1
              </Button>
            </div>
            <QualityPills value={readQuality} onChange={setReadQuality} />
          </div>
        )}

        {/* 2. Hafalan Doa Harian */}
        {activeTracks.includes('daily_prayer') && (
          <div className="rounded-2xl border border-amber-200 bg-gold-light/35 p-3.5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-gold-accent">
              2. Hafalan Doa Harian
            </p>
            <Select value={prayerId} onChange={(e) => setPrayerId(e.target.value)}>
              {prayerSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <QualityPills value={prayerQuality} onChange={setPrayerQuality} />
          </div>
        )}

        {/* 3. Hafalan Juz Amma (Tahfidz) */}
        {activeTracks.includes('tahfidz') && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-status-info">
              3. Hafalan Juz Amma (Tahfidz)
            </p>
            <Select value={tahfidzId} onChange={(e) => setTahfidzId(e.target.value)}>
              {tahfidzSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Rentang ayat (opsional), cth: 1-4"
              value={verseRange}
              onChange={(e) => setVerseRange(e.target.value)}
            />
            <QualityPills value={tahfidzQuality} onChange={setTahfidzQuality} />
          </div>
        )}

        {/* 4. Praktik Ibadah */}
        {activeTracks.includes('worship_practice') && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-dark">
              4. Praktik Ibadah
            </p>
            <Select value={worshipId} onChange={(e) => setWorshipId(e.target.value)}>
              {worshipSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <QualityPills value={worshipQuality} onChange={setWorshipQuality} />
          </div>
        )}

        <div>
          <FieldLabel>Catatan Singkat (Opsional)</FieldLabel>
          <Textarea
            rows={2}
            placeholder="cth: Lancar, makhraj sudah rapi."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && <Alert tone="danger">{error}</Alert>}

        <Button type="submit" size="lg" className="w-full" loading={saving}>
          Simpan Setoran
        </Button>

        {level !== 'tahfidz' && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-full"
            loading={promoting}
            onClick={handleProposePromotion}
          >
            <Award className="h-4 w-4 text-gold-accent" />
            Ajukan Tes Kenaikan ke {UMMI_LEVEL_LABEL[NEXT_LEVEL_MAP[level]]}
          </Button>
        )}
      </form>
    </BottomSheet>
  );
}
