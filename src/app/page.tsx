import Link from 'next/link';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="bg-islamic-pattern relative flex min-h-screen flex-col">
      <PublicNavbar variant="landing" />

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200/90 bg-gold-light/80 px-4 py-1.5 text-xs font-semibold tracking-wider text-gold-accent uppercase shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Metode Ummi &bull; Pendidikan Qur&apos;an</span>
          </div>

          <h1 className="font-serif text-4xl font-bold tracking-tight text-emerald-deep sm:text-6xl">
            TPQ ALHIDAYAH
          </h1>

          <div className="mx-auto my-5 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-amber-300/80" />
            <span className="h-2 w-2 rotate-45 bg-gold-accent/70" />
            <span className="h-px w-12 bg-amber-300/80" />
          </div>

          <p className="mx-auto max-w-lg text-base leading-relaxed text-slate-muted sm:text-lg">
            Membangun generasi Qur&apos;ani dengan pemantauan mengaji, hafalan, dan laporan
            perkembangan santri yang transparan.
          </p>

          <div className="mt-10 flex justify-center">
            <Link
              href="/cek"
              className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl bg-emerald-deep px-9 text-base font-semibold text-white shadow-md shadow-emerald-deep/15 transition-all hover:bg-emerald-main hover:shadow-lg hover:shadow-emerald-deep/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-main/50"
            >
              <span>Dashboard</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
