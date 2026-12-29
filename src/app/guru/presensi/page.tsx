'use client';

import * as React from 'react';
import { Save } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  LoadingSpinner,
  Select,
} from '@/components/ui/primitives';
import { academicService, attendanceService, studentService } from '@/lib/services';
import { cn, formatDateID, getLocalDateString } from '@/lib/utils';
import type { AttendanceStatus, Group, SafeStudent } from '@/types/database';

export default function GuruPresensiPage() {
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [groupId, setGroupId] = React.useState('');
  const [today, setToday] = React.useState('');
  const [students, setStudents] = React.useState<SafeStudent[]>([]);
  const [statuses, setStatuses] = React.useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setToday(getLocalDateString());
    academicService.list().then((res) => {
      setGroups(res.groups);
      if (res.groups[0]) setGroupId(res.groups[0].id);
    });
  }, []);

  const loadGroup = React.useCallback(async () => {
    if (!groupId || !today) return;
    try {
      const [sRes, aRes] = await Promise.all([
        studentService.list({ groupId, date: today }),
        attendanceService.list(today, groupId),
      ]);
      setStudents(sRes.students);
      const map: Record<string, AttendanceStatus> = {};
      sRes.students.forEach((s) => {
        const existing = aRes.attendances.find((a) => a.student_id === s.id);
        map[s.id] = existing?.status || 'hadir';
      });
      setStatuses(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat presensi.');
    } finally {
      setLoading(false);
    }
  }, [groupId, today]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadGroup();
    });
    return () => {
      active = false;
    };
  }, [loadGroup]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await attendanceService.saveBulk(
        today || getLocalDateString(),
        students.map((s) => ({
          student_id: s.id,
          status: statuses[s.id] || 'hadir',
        }))
      );
      setNotice('Presensi harian kelompok berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan presensi.');
    } finally {
      setSaving(false);
    }
  };

  const setAllHadir = () => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      next[s.id] = 'hadir';
    });
    setStatuses(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-dark">Presensi Harian</h1>
          <p className="text-xs text-slate-muted">{formatDateID(today)}</p>
        </div>
        <Button size="sm" variant="outline" onClick={setAllHadir}>
          Semua Hadir
        </Button>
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
      ) : (
        <div className="space-y-2.5">
          {students.map((s) => (
            <Card key={s.id} className="p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-dark">{s.full_name}</p>
                  <p className="font-mono text-[11px] text-slate-muted">{s.nis}</p>
                </div>
                <div className="grid grid-cols-4 gap-1.5 shrink-0">
                  {(
                    [
                      { k: 'hadir', l: 'H' },
                      { k: 'sakit', l: 'S' },
                      { k: 'izin', l: 'I' },
                      { k: 'alfa', l: 'A' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => setStatuses((p) => ({ ...p, [s.id]: opt.k }))}
                      className={cn(
                        'h-9 w-9 rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                        statuses[s.id] === opt.k
                          ? opt.k === 'hadir'
                            ? 'border-emerald-deep bg-emerald-deep text-white'
                            : opt.k === 'sakit'
                              ? 'border-status-info bg-status-info text-white'
                              : opt.k === 'izin'
                                ? 'border-gold-accent bg-gold-accent text-white'
                                : 'border-status-danger bg-status-danger text-white'
                          : 'border-border-subtle bg-white text-slate-muted'
                      )}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          ))}

          <Button size="lg" className="w-full" loading={saving} onClick={handleSave}>
            <Save className="h-4 w-4" /> Simpan Presensi
          </Button>
        </div>
      )}
    </div>
  );
}
