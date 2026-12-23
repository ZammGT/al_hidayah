'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  Home,
  LogOut,
  TableProperties,
} from 'lucide-react';
import { authService } from '@/lib/services';
import { cn } from '@/lib/utils';
import type { SessionUser } from '@/types/database';

const NAV_ITEMS = [
  { label: 'Beranda', href: '/guru', icon: Home, exact: true },
  { label: 'Presensi', href: '/guru/presensi', icon: ClipboardCheck },
  { label: 'Prestasi', href: '/guru/prestasi', icon: BookOpen },
  { label: 'Rapor', href: '/guru/rapor', icon: FileSpreadsheet },
  { label: 'Leger', href: '/guru/leger', icon: TableProperties },
];

export function GuruShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const shortName = user.full_name.replace(/^Ustadz(ah)?\s+/i, 'Ust. ');

  const handleLogout = async () => {
    await authService.logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory pb-20">
      <header className="no-print sticky top-0 z-20 border-b border-border-subtle bg-emerald-deep text-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <div className="min-w-0">
            <p className="truncate text-xs text-emerald-100">Assalamu&apos;alaikum,</p>
            <p className="truncate text-sm font-bold leading-tight">{shortName}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-3.5 py-4 sm:px-5">{children}</main>

      {/* Bottom Navigation Bar 5 menu inti */}
      <nav
        aria-label="Navigasi Guru"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-white/95 backdrop-blur-md shadow-[0_-2px_10px_rgba(15,23,42,0.05)]"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors',
                  active ? 'text-emerald-deep' : 'text-slate-muted hover:text-slate-dark'
                )}
              >
                <div
                  className={cn(
                    'flex h-7 w-11 items-center justify-center rounded-full transition-colors',
                    active && 'bg-emerald-soft'
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
