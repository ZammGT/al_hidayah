'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  FileText,
  LogOut,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Badge, Card, EmptyState } from '@/components/ui/primitives';
import {
  SUBJECT_CATEGORY_LABEL,
  UMMI_LEVEL_LABEL,
} from '@/lib/constants';
import { waliService } from '@/lib/services';
import {
  cn,
  formatDateID,
  formatMonthYear,
  formatRupiah,
} from '@/lib/utils';
import type { SubjectCategory, WaliPortalData } from '@/types/database';

type TabKey = 'ringkasan' | 'bacaan' | 'hafalan' | 'rapor' | 'sertifikat';

export function WaliPortalClient({ data }: { data: WaliPortalData }) {
  const router = useRouter();
  const [tab, setTab] = React.useState<TabKey>('ringkasan');
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await waliService.logout();
      router.push('/cek');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'ringkasan', label: 'Ringkasan' },
    { key: 'bacaan', label: 'Buku Prestasi' },
    { key: 'hafalan', label: 'Doa & Juz 30' },
    { key: 'rapor', label: 'Rapor' },
    { key: 'sertifikat', label: 'Sertifikat' },
  ];

  const reportCategories: SubjectCategory[] = [
    'ummi_reading',
    'tahfidz',
    'daily_prayer',
    'dinniyah',
    'worship_practice',
    'character',
  ];

  return (
    <div className="min-h-screen bg-ivory">
      {/* Header */}
      <header className="border-b border-border-subtle bg-emerald-deep text-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 font-serif text-sm font-bold">
              AH
            </div>
            <div>
              <p className="font-serif text-sm font-bold tracking-wide">TPQ ALHIDAYAH</p>
              <p className="text-[10px] text-emerald-100">Portal Wali Santri (Baca Saja)</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-semibold text-white hover:bg-white/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Identitas Santri Ringkas */}
        <Card className="p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-dark">{data.student.full_name}</h1>
                <Badge tone="emerald">
                  {data.student.status === 'aktif' ? 'Aktif' : data.student.status}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-muted">
                NIS: <span className="font-mono font-semibold">{data.student.nis}</span> •{' '}
                Kelompok: <strong>{data.student.group_name}</strong> • {data.student.teacher_name}
              </p>
              <p className="text-xs text-slate-muted">
                Semester {data.period.semester === 'ganjil' ? 'Ganjil' : 'Genap'} {data.period.name}
              </p>
            </div>
          </div>
        </Card>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-muted">
              <BookOpen className="h-4 w-4 text-emerald-deep" />
              Jilid Saat Ini
            </div>
            <p className="mt-1.5 text-lg font-bold text-emerald-deep">
              {data.latestReading
                ? `${UMMI_LEVEL_LABEL[data.latestReading.level]} (Hal ${data.latestReading.page_end ?? '-'})`
                : UMMI_LEVEL_LABEL[data.student.group_level]}
            </p>
            <p className="text-[11px] text-slate-muted">
              {data.latestReading
                ? `Terakhir: ${formatDateID(data.latestReading.log_date)}`
                : 'Belum ada log bacaan'}
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-muted">
              <CalendarCheck2 className="h-4 w-4 text-status-info" />
              Kehadiran Semester
            </div>
            <p className="mt-1.5 text-lg font-bold text-slate-dark">
              {data.attendanceSummary.percentage}% Hadir
            </p>
            <p className="text-[11px] text-slate-muted">
              Sakit {data.attendanceSummary.sakit} • Izin {data.attendanceSummary.izin} • Alfa{' '}
              {data.attendanceSummary.alfa}
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-muted">
              <Wallet className="h-4 w-4 text-gold-accent" />
              Infaq Bulan Ini
            </div>
            {data.currentInfaq ? (
              <>
                <div className="mt-1.5 flex items-center gap-2">
                  <Badge tone={data.currentInfaq.status === 'lunas' ? 'emerald' : 'danger'}>
                    {data.currentInfaq.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-muted">
                  {formatMonthYear(data.currentInfaq.month, data.currentInfaq.year)} •{' '}
                  {formatRupiah(data.currentInfaq.amount)}
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-sm text-slate-muted">-</p>
            )}
          </Card>
        </div>

        {/* Navigation Tabs */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'shrink-0 rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer',
                tab === t.key
                  ? 'border-emerald-deep bg-emerald-deep text-white'
                  : 'border-border-subtle bg-white text-slate-dark hover:bg-emerald-soft'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'ringkasan' && (
          <Card className="p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-dark">Progres Terpisah (Modular)</h2>
            <div className="space-y-3">
              <div className="flex flex-col gap-1 rounded-xl border border-emerald-200 bg-emerald-soft/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-emerald-deep">Bacaan Ummi</p>
                  <p className="text-sm font-semibold text-slate-dark">
                    {data.latestReading
                      ? `${UMMI_LEVEL_LABEL[data.latestReading.level]} • Hal ${data.latestReading.page_start ?? '-'}–${data.latestReading.page_end ?? '-'}`
                      : 'Belum ada catatan bacaan'}
                  </p>
                </div>
                {data.latestReading && (
                  <Badge tone={data.latestReading.quality === 'lanjut' ? 'emerald' : 'danger'}>
                    {data.latestReading.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                  </Badge>
                )}
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-gold-light/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-gold-accent">Doa Harian</p>
                  <p className="text-sm font-semibold text-slate-dark">
                    {data.latestPrayer
                      ? data.latestPrayer.subject_name
                      : 'Belum ada setoran doa harian'}
                  </p>
                </div>
                {data.latestPrayer && (
                  <Badge tone={data.latestPrayer.quality === 'lanjut' ? 'emerald' : 'danger'}>
                    {data.latestPrayer.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                  </Badge>
                )}
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-status-info">Hafalan Juz Amma</p>
                  <p className="text-sm font-semibold text-slate-dark">
                    {data.latestTahfidz
                      ? `${data.latestTahfidz.subject_name}${data.latestTahfidz.verse_range ? ` (${data.latestTahfidz.verse_range})` : ''}`
                      : 'Belum ada setoran Juz Amma'}
                  </p>
                </div>
                {data.latestTahfidz && (
                  <Badge tone={data.latestTahfidz.quality === 'lanjut' ? 'emerald' : 'danger'}>
                    {data.latestTahfidz.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        )}

        {tab === 'bacaan' && (
          <Card className="p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-dark">Riwayat Buku Prestasi Bacaan Ummi</h2>
            {data.readingLogs.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="Belum ada riwayat bacaan"
                description="Setoran bacaan harian akan muncul di sini setelah dicatat oleh Ustadz/ah."
              />
            ) : (
              <div className="divide-y divide-border-subtle">
                {data.readingLogs.map((l) => (
                  <div key={l.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-dark">
                        {l.level ? UMMI_LEVEL_LABEL[l.level] : '-'} • Halaman {l.page_start ?? '-'}–
                        {l.page_end ?? '-'}
                      </p>
                      {l.note && <p className="mt-0.5 text-xs text-slate-muted">{l.note}</p>}
                      <p className="mt-0.5 text-[11px] text-slate-muted">
                        {formatDateID(l.log_date)}
                      </p>
                    </div>
                    <Badge tone={l.quality === 'lanjut' ? 'emerald' : 'danger'}>
                      {l.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === 'hafalan' && (
          <div className="space-y-4">
            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-gold-accent" />
                <h2 className="text-base font-bold text-slate-dark">Hafalan Doa Harian</h2>
              </div>
              {data.prayerLogs.length === 0 ? (
                <p className="text-xs text-slate-muted">Belum ada setoran doa harian tercatat.</p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {data.prayerLogs.map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold text-slate-dark">{l.subject_name}</p>
                        <p className="text-[11px] text-slate-muted">
                          {formatDateID(l.log_date)} {l.note ? `• ${l.note}` : ''}
                        </p>
                      </div>
                      <Badge tone={l.quality === 'lanjut' ? 'emerald' : 'danger'}>
                        {l.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-status-info" />
                <h2 className="text-base font-bold text-slate-dark">Hafalan Juz Amma (Tahfidz)</h2>
              </div>
              {data.tahfidzLogs.length === 0 ? (
                <p className="text-xs text-slate-muted">Belum ada setoran surat Juz Amma tercatat.</p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {data.tahfidzLogs.map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold text-slate-dark">
                          {l.subject_name}{' '}
                          {l.verse_range && (
                            <span className="text-xs font-normal text-slate-muted">
                              (Ayat {l.verse_range})
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-muted">
                          {formatDateID(l.log_date)} {l.note ? `• ${l.note}` : ''}
                        </p>
                      </div>
                      <Badge tone={l.quality === 'lanjut' ? 'emerald' : 'danger'}>
                        {l.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {tab === 'rapor' && (
          <div className="space-y-4">
            {data.lockedReports.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="Rapor sedang disiapkan oleh pengajar & koordinator"
                description="Rapor semester hanya akan ditampilkan setelah selesai diverifikasi dan dikunci oleh Admin TPQ."
              />
            ) : (
              data.lockedReports.map((rc) => (
                <Card key={rc.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-dark">
                        Rapor Semester {rc.period_semester === 'ganjil' ? 'Ganjil' : 'Genap'}{' '}
                        {rc.period_name}
                      </h2>
                      <p className="text-xs text-slate-muted">
                        Capaian: {rc.start_level ? UMMI_LEVEL_LABEL[rc.start_level] : '-'} Hal{' '}
                        {rc.start_page ?? '-'} → {rc.end_level ? UMMI_LEVEL_LABEL[rc.end_level] : '-'}{' '}
                        Hal {rc.end_page ?? '-'}
                      </p>
                    </div>
                    <Badge tone="emerald">Resmi &amp; Terkunci</Badge>
                  </div>

                  {reportCategories.map((cat) => {
                    const catItems = rc.items.filter((i) => i.category_snapshot === cat);
                    if (catItems.length === 0) return null;
                    return (
                      <div key={cat} className="space-y-1.5">
                        <h3 className="text-xs font-bold uppercase text-emerald-deep">
                          {SUBJECT_CATEGORY_LABEL[cat]}
                        </h3>
                        <div className="overflow-x-auto rounded-xl border border-border-subtle">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-ivory">
                              <tr>
                                <th className="px-3 py-2">Materi</th>
                                <th className="px-3 py-2 text-center">KKM</th>
                                <th className="px-3 py-2 text-center">Nilai / Status</th>
                                <th className="px-3 py-2">Predikat</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-subtle">
                              {catItems.map((it) => (
                                <tr key={it.id}>
                                  <td className="px-3 py-2 font-medium text-slate-dark">
                                    {it.subject_name_snapshot}
                                  </td>
                                  <td className="px-3 py-2 text-center font-mono text-slate-muted">
                                    {it.kkm_snapshot ?? '-'}
                                  </td>
                                  <td className="px-3 py-2 text-center font-bold text-emerald-deep">
                                    {it.scoring_type_snapshot === 'numeric'
                                      ? it.score_numeric ?? '-'
                                      : it.scoring_type_snapshot === 'pass_fail'
                                        ? it.pass_status === 'lulus'
                                          ? 'Lulus'
                                          : 'Belum Lulus'
                                        : it.score_predicate ?? '-'}
                                  </td>
                                  <td className="px-3 py-2 text-slate-muted">
                                    {it.score_predicate ?? (it.pass_status === 'lulus' ? 'Lulus' : '-')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}

                  <div className="rounded-xl border border-border-subtle bg-ivory p-3.5 text-xs">
                    <p className="font-bold text-slate-dark">Catatan Pengajar</p>
                    <p className="mt-1 leading-relaxed text-slate-muted">{rc.teacher_note || '-'}</p>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {tab === 'sertifikat' && (
          <div className="space-y-3">
            {data.certificates.length === 0 ? (
              <EmptyState
                icon={<Award className="h-5 w-5" />}
                title="Belum ada sertifikat terbit"
                description="Sertifikat kenaikan jilid / lulus Munaqosyah akan tampil di sini setelah disetujui."
              />
            ) : (
              data.certificates.map((cert) => (
                <Card key={cert.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-light text-gold-accent">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-dark">
                        Sertifikat Kenaikan {UMMI_LEVEL_LABEL[cert.from_level]} →{' '}
                        {UMMI_LEVEL_LABEL[cert.to_level]}
                      </p>
                      <p className="font-mono text-xs text-slate-muted">
                        No: {cert.certificate_number || '-'}
                      </p>
                      <p className="text-[11px] text-slate-muted">
                        Tanggal Ujian: {formatDateID(cert.exam_date)}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/cetak/sertifikat/${cert.id}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-gold-light px-3.5 text-xs font-semibold text-gold-accent hover:bg-amber-100"
                  >
                    Lihat Sertifikat
                  </Link>
                </Card>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
