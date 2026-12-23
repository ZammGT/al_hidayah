'use client';

import * as React from 'react';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import { Badge, Card, LoadingSpinner, Select } from '@/components/ui/primitives';
import { academicService, reportService } from '@/lib/services';
import type { Group, ReportCardDetail } from '@/types/database';

export default function GuruLegerPage() {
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

  const ranked = [...reports].sort((a, b) => (b.average_score ?? -1) - (a.average_score ?? -1));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-dark">Leger Nilai Kelompok</h1>
          <p className="text-xs text-slate-muted">Peringkat sementara &amp; pratinjau cetak.</p>
        </div>
        {groupId && (
          <Link
            href={`/cetak/leger/${groupId}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-deep px-3 text-xs font-semibold text-white hover:bg-emerald-main"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak
          </Link>
        )}
      </div>

      <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </Select>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-border-subtle bg-ivory">
                <tr>
                  <th className="px-3 py-2.5 text-center">Rank</th>
                  <th className="px-3 py-2.5">Santri</th>
                  <th className="px-3 py-2.5 text-center">Rata-rata</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Rapor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {ranked.map((r, idx) => (
                  <tr key={r.student_id}>
                    <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-muted">
                      {r.average_score !== null ? `#${idx + 1}` : '-'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-dark">
                      {r.student_name}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-emerald-deep">
                      {r.average_score ?? '-'}
                    </td>
                    <td className="px-3 py-2.5">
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
                          ? 'Kunci'
                          : r.status === 'submitted'
                            ? 'Kirim'
                            : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        href={`/cetak/rapor/${r.student_id}`}
                        className="font-semibold text-emerald-deep hover:underline"
                      >
                        Pratinjau
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
