'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronRight, Lock } from 'lucide-react';
import { Badge, Card, LoadingSpinner, Select } from '@/components/ui/primitives';
import { academicService, reportService } from '@/lib/services';
import type { Group, ReportCardDetail } from '@/types/database';

export default function GuruRaporListPage() {
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [groupId, setGroupId] = React.useState('');
  const [reports, setReports] = React.useState<ReportCardDetail[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    academicService.list().then((res) => {
      setGroups(res.groups);
      if (res.groups[0]) setGroupId(res.groups[0].id);
    });
  }, []);

  React.useEffect(() => {
    if (!groupId) return;
    let active = true;
    reportService
      .list(groupId)
      .then((res) => {
        if (active) setReports(res.reports);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [groupId]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-dark">Pengisian Rapor Semester</h1>
        <p className="text-xs text-slate-muted">
          Rapor yang sudah dikunci Admin otomatis bersifat baca saja (read-only).
        </p>
      </div>

      <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </Select>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-2.5">
          {reports.map((r) => (
            <Link key={r.student_id} href={`/guru/rapor/${r.student_id}`} className="block">
              <Card className="p-3.5 hover:border-emerald-main transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-dark">{r.student_name}</p>
                    <p className="text-xs text-slate-muted">
                      Rata-rata:{' '}
                      <strong className="text-emerald-deep">
                        {r.average_score ?? '-'}
                      </strong>{' '}
                      • S:{r.attendance_summary.sakit} I:{r.attendance_summary.izin} A:{r.attendance_summary.alfa}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        r.id.startsWith('virtual_')
                          ? 'neutral'
                          : r.status === 'locked'
                            ? 'emerald'
                            : r.status === 'submitted'
                              ? 'info'
                              : 'gold'
                      }
                    >
                      {r.status === 'locked' && <Lock className="h-3 w-3" />}
                      {r.id.startsWith('virtual_')
                        ? 'Baru'
                        : r.status === 'locked'
                          ? 'Terkunci'
                          : r.status === 'submitted'
                            ? 'Terkirim'
                            : 'Draft'}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-slate-muted" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
