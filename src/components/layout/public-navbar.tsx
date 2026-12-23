import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface PublicNavbarProps {
  /** 'landing' = HANYA 1 tombol Login di kanan atas sesuai aturan ketat PRD */
  variant: 'landing' | 'cek' | 'login';
}

export function PublicNavbar({ variant }: PublicNavbarProps) {
  return (
    <header className="relative z-10 w-full">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {variant === 'landing' ? (
          <div aria-hidden="true" />
        ) : (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-muted transition-colors hover:bg-white/80 hover:text-emerald-deep"
          >
            <ArrowLeft className="h-4 w-4" />
            {variant === 'login' ? 'Kembali ke Beranda' : 'Kembali'}
          </Link>
        )}

        {variant !== 'landing' && variant !== 'login' ? (
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-emerald-deep/20 bg-white/90 px-5 text-sm font-semibold text-emerald-deep shadow-sm transition-all hover:border-emerald-deep hover:bg-emerald-deep hover:text-white"
          >
            Login
          </Link>
        ) : (
          <div aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
