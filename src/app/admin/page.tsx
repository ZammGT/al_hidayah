'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  GraduationCap,
  Megaphone,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Card,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from '@/components/ui/primitives';
import { AttendanceTrendChart, LevelDistributionChart } from '@/components/charts/admin-charts';
import { UMMI_LEVEL_LABEL } from '@/lib/constants';
import { dashboardService } from '@/lib/services';
import { formatDateID, formatRupiah } from '@/lib/utils';
import type { AdminDashboardStats } from '@/types/database';

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<AdminDashboardStats | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    dashboardService
      .getAdminStats()
      .then((res) => setStats(res.stats))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.'));
  }, []);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!stats) return <LoadingSpinner label="Memuat ringkasan TPQ ALHIDAYAH..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Ringkasan"
        description={`Semester ${stats.activePeriod.semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${stats.activePeriod.name}`}
        actions={
          <Link
            href="/admin/master/santri"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-deep px-4 text-sm font-semibold text-white hover:bg-emerald-main"
          >
            <GraduationCap className="h-4 w-4" />
            Kelola Santri
          </Link>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Santri Aktif"
          value={stats.totalActiveStudents}
          sublabel="Data santri aktif"
          icon={<GraduationCap className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Ustadz/ah Pengajar"
          value={stats.totalTeachers}
          sublabel="Termasuk penguji Munaqosyah"
          icon={<Users className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label="Kelompok Ummi"
          value={stats.totalGroups}
          sublabel="Aktif semester berjalan"
          icon={<BookOpenCheck className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label={`Infaq ${new Date().toLocaleDateString('id-ID', { month: 'long' })} Lunas`}
          value={`${stats.infaqPaidPercentage}%`}
          sublabel={`${stats.infaqPaidCount}/${stats.infaqTotalCount} • ${formatRupiah(stats.infaqPaidAmount)}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="gold"
        />
      </div>

      {/* Bar Chart: Distribusi Santri per Tingkatan Ummi */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-dark">
              Santri Aktif per Tingkatan Ummi
            </h2>
            <p className="text-xs text-slate-muted">
              Distribusi dari Pra-TK, Jilid 1–6, Al-Qur&apos;an, Ghorib, Tajwid, hingga Tahfidz
            </p>
          </div>
          <Badge tone="emerald">{stats.totalActiveStudents} santri</Badge>
        </div>
        <LevelDistributionChart data={stats.levelDistribution} />
      </Card>

      {/* Grid: Attendance + Report Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-dark">Tren Kehadiran Bulanan</h2>
            <p className="text-xs text-slate-muted">
              Persentase hadir enam bulan terakhir, {stats.activePeriod.name}
            </p>
          </div>
          <AttendanceTrendChart data={stats.monthlyAttendance} />
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-dark">Progres Input Rapor</h2>
              <p className="text-xs text-slate-muted">
                Status Belum Mulai, Draft, Terkirim, dan Terkunci
              </p>
            </div>
            <Link
              href="/admin/penilaian"
              className="text-xs font-semibold text-emerald-deep hover:underline inline-flex items-center gap-1"
            >
              Detail <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
            {stats.reportProgressByGroup.map((grp) => (
              <div key={grp.group_id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-dark">{grp.group_name}</span>
                  <span className="text-slate-muted">
                    {grp.locked} kunci • {grp.submitted} kirim • {grp.draft} draft ({grp.completion_pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-main transition-all"
                    style={{ width: `${grp.completion_pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Antrean Kenaikan Jilid + Pengumuman */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-gold-accent" />
              <h2 className="text-base font-bold text-slate-dark">
                Antrean Kenaikan Jilid / Munaqosyah
              </h2>
              <Badge tone="gold">{stats.pendingPromotions.length} Pending</Badge>
            </div>
            <Link
              href="/admin/kenaikan-jilid"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Kelola Semua
            </Link>
          </div>

          {stats.pendingPromotions.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-muted">
              Tidak ada pengajuan kenaikan jilid yang menunggu.
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {stats.pendingPromotions.map((pr) => (
                <div
                  key={pr.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-dark">{pr.student_name}</p>
                    <p className="text-xs text-slate-muted">
                      {UMMI_LEVEL_LABEL[pr.from_level]} →{' '}
                      <span className="font-semibold text-emerald-deep">
                        {UMMI_LEVEL_LABEL[pr.to_level]}
                      </span>{' '}
                      • Pengajuan {formatDateID(pr.proposed_date)}
                    </p>
                  </div>
                  <Link
                    href="/admin/kenaikan-jilid"
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-soft px-3 text-xs font-semibold text-emerald-deep hover:bg-emerald-100"
                  >
                    Tinjau Tes
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-emerald-deep" />
              <h2 className="text-base font-bold text-slate-dark">Pengumuman Aktif</h2>
            </div>
            <Link
              href="/admin/dokumen"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Atur
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recentAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="rounded-xl border border-border-subtle bg-ivory/70 p-3 text-xs"
              >
                <p className="font-bold text-slate-dark">{ann.title}</p>
                <p className="mt-1 line-clamp-2 text-slate-muted">{ann.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
