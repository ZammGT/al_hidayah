'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, Printer, Unlock } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  Select,
} from '@/components/ui/primitives';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import { dashboardService, reportService } from '@/lib/services';
import type { AdminDashboardStats, ReportCardDetail } from '@/types/database';

export default function AdminPenilaianPage() {
  const [stats, setStats] = React.useState<AdminDashboardStats | null>(null);
  const [reports, setReports] = React.useState<ReportCardDetail[]>([]);
  const [groupFilter, setGroupFilter] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [sRes, rRes] = await Promise.all([
        dashboardService.getAdminStats(),
        reportService.list(groupFilter || undefined),
      ]);
      setStats(sRes.stats);
      setReports(rRes.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat progres penilaian.');
    } finally {
      setLoading(false);
    }
  }, [groupFilter]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleBulkLock = async (studentIds: string[], lock: boolean, label: string) => {
    try {
      const res = await reportService.setLock(studentIds, lock);
      setNotice(
        `${res.updated} rapor pada ${label} berhasil ${lock ? 'dikunci (Lock)' : 'dibuka kembali (Unlock)'} dan dicatat di audit log.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status kunci rapor.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Penilaian & Validasi Rapor"
        description="Pantau progres input rapor per kelompok, lakukan bantu input/ambil alih nilai, serta Lock/Unlock rapor (tercatat di Audit Log)."
        actions={
          <Select
            className="w-56"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="">Semua Kelompok</option>
            {stats?.reportProgressByGroup.map((g) => (
              <option key={g.group_id} value={g.group_id}>
                {g.group_name}
              </option>
            ))}
          </Select>
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {stats?.reportProgressByGroup
              .filter((g) => !groupFilter || g.group_id === groupFilter)
              .map((grp) => {
                const grpStudentIds = reports
                  .filter((r) => r.group_id === grp.group_id && !r.id.startsWith('virtual_'))
                  .map((r) => r.student_id);
                return (
                  <Card key={grp.group_id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-dark">{grp.group_name}</h3>
                        <p className="text-xs text-slate-muted">
                          {UMMI_LEVEL_LABEL[grp.level]} • {grp.teacher_name}
                        </p>
                      </div>
                      <Badge tone="emerald">{grp.completion_pct}%</Badge>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-main"
                        style={{ width: `${grp.completion_pct}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
                      <div className="rounded-lg bg-slate-50 py-1.5">
                        <p className="font-bold text-slate-dark">{grp.belum_mulai}</p>
                        <p className="text-slate-muted">Kosong</p>
                      </div>
                      <div className="rounded-lg bg-gold-light/60 py-1.5">
                        <p className="font-bold text-gold-accent">{grp.draft}</p>
                        <p className="text-amber-800/80">Draft</p>
                      </div>
                      <div className="rounded-lg bg-sky-50 py-1.5">
                        <p className="font-bold text-status-info">{grp.submitted}</p>
                        <p className="text-sky-800/80">Kirim</p>
                      </div>
                      <div className="rounded-lg bg-emerald-soft py-1.5">
                        <p className="font-bold text-emerald-deep">{grp.locked}</p>
                        <p className="text-emerald-800/80">Kunci</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Link
                        href={`/admin/penilaian/${grp.group_id}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-deep px-3 text-xs font-semibold text-white hover:bg-emerald-main"
                      >
                        Bantu Input <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/cetak/leger/${grp.group_id}`}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border-subtle bg-white px-2.5 text-xs font-semibold hover:bg-ivory"
                      >
                        <Printer className="h-3.5 w-3.5" /> Leger
                      </Link>
                    </div>
                    {grpStudentIds.length > 0 && (
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() => handleBulkLock(grpStudentIds, true, grp.group_name)}
                        >
                          <Lock className="h-3 w-3" /> Lock Massal
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleBulkLock(grpStudentIds, false, grp.group_name)}
                        >
                          <Unlock className="h-3 w-3" /> Unlock
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })}
          </div>
        </>
      )}
    </div>
  );
}
