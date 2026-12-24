'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BookOpenCheck,
  ChevronLeft,
  ClipboardCheck,
  FileArchive,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  Settings,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { authService } from '@/lib/services';
import { cn, isPpdbEnabled } from '@/lib/utils';
import type { SessionUser } from '@/types/database';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const NAV_GROUPS: Array<{ title?: string; items: NavItem[] }> = [
  {
    items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard, matchExact: true }],
  },
  {
    title: 'Data Induk',
    items: [
      { label: 'Guru & Akun', href: '/admin/master/guru', icon: Users },
      { label: 'Santri & Kode', href: '/admin/master/santri', icon: GraduationCap },
      { label: 'Akademik Ummi', href: '/admin/master/akademik', icon: BookOpenCheck },
    ],
  },
  {
    title: 'Akademik & Laporan',
    items: [
      { label: 'Penilaian Rapor', href: '/admin/penilaian', icon: ClipboardCheck },
      { label: 'Kenaikan Jilid', href: '/admin/kenaikan-jilid', icon: Award },
      { label: 'Distribusi WA/ZIP', href: '/admin/distribusi', icon: Send },
    ],
  },
  {
    title: 'Administrasi',
    items: [
      { label: 'PPDB', href: '/admin/ppdb', icon: UserPlus },
      { label: 'Infaq / SPP', href: '/admin/infaq', icon: Wallet },
      { label: '17 Dokumen & Info', href: '/admin/dokumen', icon: FileText },
      { label: 'Pengaturan', href: '/admin/pengaturan', icon: Settings },
    ],
  },
];

export function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-emerald-900/15 px-4">
        <Link href="/admin" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-deep text-white font-serif font-bold text-sm shadow-sm">
            AH
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate font-serif text-sm font-bold text-emerald-deep">
                TPQ ALHIDAYAH
              </p>
              <p className="truncate text-[10px] font-medium text-slate-muted">
                Panel Koordinator
              </p>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-muted hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-slate-muted hover:bg-slate-100 lg:flex cursor-pointer"
          >
            <ChevronLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group, gIdx) => {
          const items = isPpdbEnabled()
            ? group.items
            : group.items.filter((item) => item.href !== '/admin/ppdb');
          if (!items.length) return null;
          return (
          <div key={gIdx}>
            {group.title && (!collapsed || isMobile) && (
              <p className="mb-2 px-2.5 text-[10px] font-bold tracking-wider text-slate-muted uppercase">
                {group.title}
              </p>
            )}
            <div className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-emerald-deep text-white shadow-sm'
                        : 'text-slate-dark hover:bg-emerald-soft hover:text-emerald-deep',
                      collapsed && !isMobile && 'justify-center px-2'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
          );
        })}
      </nav>

      <div className="border-t border-border-subtle p-3">
        {(!collapsed || isMobile) && (
          <div className="mb-2 rounded-xl bg-ivory px-3 py-2">
            <p className="truncate text-xs font-bold text-slate-dark">{user.full_name}</p>
            <p className="truncate font-mono text-[10px] text-slate-muted">@{user.username}</p>
          </div>
        )}
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-status-danger hover:bg-rose-50 transition-colors cursor-pointer',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-border-subtle bg-white transition-all duration-200',
          collapsed ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="h-full w-72 max-w-[85vw] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-all duration-200',
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border-subtle bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-white text-slate-dark lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-emerald-deep">
                Semester Ganjil 2026/2027
              </p>
              <p className="truncate text-[11px] text-slate-muted">
                Sistem Informasi Akademik Metode Ummi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {process.env.NEXT_PUBLIC_USE_MOCK_DATA !== 'false' && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-200 bg-gold-light px-2.5 py-0.5 text-[11px] font-semibold text-gold-accent">
                <FileArchive className="h-3 w-3" />
                Mode Mockup
              </span>
            )}
            <Link
              href="/admin/distribusi"
              className="hidden sm:inline-flex h-8 items-center rounded-lg border border-border-subtle bg-white px-3 text-xs font-semibold text-slate-dark hover:bg-emerald-soft hover:text-emerald-deep"
            >
              Cetak / Kirim
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
