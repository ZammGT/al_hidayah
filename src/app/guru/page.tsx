'use client';

import * as React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Megaphone,
  Search,
} from 'lucide-react';
import { ModularProgressSheet } from '@/components/guru/modular-progress-sheet';
import {
  Alert,
  Badge,
  Card,
  Input,
  LoadingSpinner,
} from '@/components/ui/primitives';
import { PROGRESS_TRACK_TAG, UMMI_LEVEL_LABEL } from '@/lib/constants';
import {
  academicService,
  announcementService,
  studentService,
} from '@/lib/services';
import { cn, getLocalDateString } from '@/lib/utils';
import type {
  Announcement,
  Group,
  MasterSubject,
  SafeStudent,
} from '@/types/database';

export default function GuruDashboardPage() {
  const [groups, setGroups] = React.useState<Array<Group & { student_count: number }>>([]);
  const [students, setStudents] = React.useState<SafeStudent[]>([]);
  const [subjects, setSubjects] = React.useState<MasterSubject[]>([]);
  const [announcements, setAnnouncements] = React.useState<Announcement[]>([]);
  const [activeGroupId, setActiveGroupId] = React.useState<string>('all');
  const [search, setSearch] = React.useState('');
  const [selectedStudent, setSelectedStudent] = React.useState<SafeStudent | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [aRes, sRes, annRes] = await Promise.all([
        academicService.list(),
        studentService.list({ date: getLocalDateString() }),
        announcementService.list(),
      ]);
      setGroups(aRes.groups);
      setSubjects(aRes.subjects);
      setStudents(sRes.students);
      setAnnouncements(annRes.announcements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kelompok.');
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
      if (activeGroupId !== 'all' && s.group_id !== activeGroupId) return false;
      if (search && !s.full_name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [students, activeGroupId, search]);

  const hadirCount = filtered.filter((s) => s.today_attendance === 'hadir').length;
  const doneCount = filtered.filter((s) => (s.today_logs_count ?? 0) > 0).length;

  return (
    <div className="space-y-4">
      {/* Pengumuman dari Admin */}
      {announcements[0] && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-gold-light/70 px-3.5 py-2.5 text-xs text-amber-950">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-gold-accent" />
          <div className="min-w-0">
            <p className="font-bold">{announcements[0].title}</p>
            <p className="mt-0.5 line-clamp-2 text-amber-900/80">{announcements[0].body}</p>
          </div>
        </div>
      )}

      {/* Tab Kelompok Horizontal */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
        <button
          type="button"
          onClick={() => setActiveGroupId('all')}
          className={cn(
            'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
            activeGroupId === 'all'
              ? 'border-emerald-deep bg-emerald-deep text-white'
              : 'border-border-subtle bg-white text-slate-dark'
          )}
        >
          Semua ({students.length})
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setActiveGroupId(g.id)}
            className={cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
              activeGroupId === g.id
                ? 'border-emerald-deep bg-emerald-deep text-white'
                : 'border-border-subtle bg-white text-slate-dark'
            )}
          >
            {g.name} ({students.filter((s) => s.group_id === g.id).length})
          </button>
        ))}
      </div>

      {/* Ringkasan Hadir & Sudah Simak */}
      <div className="grid grid-cols-2 gap-2.5">
        <Card className="px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-muted">Hadir</span>
          <span className="text-sm font-bold text-emerald-deep">
            {hadirCount}/{filtered.length}
          </span>
        </Card>
        <Card className="px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-muted">Sudah Simak</span>
          <span className="text-sm font-bold text-gold-accent">{doneCount}</span>
        </Card>
      </div>

      {/* Pencarian */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
        <Input
          placeholder="Cari nama santri..."
          className="pl-10 bg-white"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      {/* Kartu Santri */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((stu) => {
            const isDone = (stu.today_logs_count ?? 0) > 0;
            const extraTracks = stu.active_tracks.filter((t) => t !== 'ummi_reading');
            return (
              <button
                key={stu.id}
                type="button"
                onClick={() => setSelectedStudent(stu)}
                className="w-full rounded-2xl border border-border-subtle bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-emerald-main active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-dark">{stu.full_name}</p>
                    <p className="mt-0.5 text-xs text-slate-muted">
                      {isDone && stu.today_summary
                        ? stu.today_summary
                        : `${stu.latest_level ? UMMI_LEVEL_LABEL[stu.latest_level] : '-'} • Hal ${stu.latest_page ?? 1}`}
                    </p>
                  </div>
                  {isDone ? (
                    <Badge tone="emerald">
                      <CheckCircle2 className="h-3 w-3" /> Selesai
                    </Badge>
                  ) : stu.today_attendance === 'hadir' ? (
                    <Badge tone="info">Hadir</Badge>
                  ) : (
                    <Badge tone="gold">Belum Isi</Badge>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {extraTracks.map((tr) => (
                      <span
                        key={tr}
                        className="rounded-md bg-gold-light/80 px-2 py-0.5 text-[10px] font-bold text-gold-accent"
                      >
                        {PROGRESS_TRACK_TAG[tr]}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-deep">
                    {isDone ? 'Ubah' : 'Isi'}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <ModularProgressSheet
        student={selectedStudent}
        subjects={subjects}
        onClose={() => setSelectedStudent(null)}
        onSaved={(msg) => {
          setNotice(msg);
          loadData();
        }}
      />
    </div>
  );
}
