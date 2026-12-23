import Link from 'next/link';
import {
  ArrowRight,
  BookOpenCheck,
  ChartNoAxesCombined,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { ProfileCarousel } from '@/components/public/profile-carousel';

const highlights = [
  {
    icon: BookOpenCheck,
    title: 'Belajar Terarah',
    description: 'Pembelajaran mengaji mengikuti perkembangan jilid santri.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Perkembangan Terpantau',
    description: 'Presensi, prestasi, rapor, dan kenaikan jilid terdokumentasi.',
  },
  {
    icon: HeartHandshake,
    title: 'Kolaborasi Wali Santri',
    description: 'Wali dapat memantau perkembangan santri dengan mudah.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-ivory">
      <section className="bg-islamic-pattern relative min-h-[680px] border-b border-emerald-deep/5">
        <PublicNavbar variant="landing" />

        <main className="mx-auto flex min-h-[610px] max-w-6xl items-center px-5 pb-16 pt-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200/90 bg-gold-light/80 px-4 py-1.5 text-xs font-semibold tracking-wider text-gold-accent uppercase shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Metode Ummi &bull; Pendidikan Qur&apos;an</span>
            </div>

            <h1 className="font-serif text-5xl font-bold tracking-tight text-emerald-deep sm:text-6xl lg:text-7xl">
              TPQ ALHIDAYAH
            </h1>

            <div className="mx-auto my-5 flex items-center justify-center gap-3">
              <span className="h-px w-12 bg-amber-300/80" />
              <span className="h-2 w-2 rotate-45 bg-gold-accent/70" />
              <span className="h-px w-12 bg-amber-300/80" />
            </div>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-muted sm:text-lg">
              Membimbing generasi Qur&apos;ani melalui pembelajaran yang terarah, akrab, dan terukur untuk membangun akhlak serta kecintaan pada Al-Qur&apos;an.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/cek"
                className="group inline-flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-deep px-8 text-base font-semibold text-white shadow-md shadow-emerald-deep/15 transition-all hover:bg-emerald-main hover:shadow-lg hover:shadow-emerald-deep/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-main/50 sm:w-auto"
              >
                <span>Pantau Perkembangan</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-13 w-full items-center justify-center rounded-2xl border border-emerald-deep/15 bg-white/80 px-8 text-base font-semibold text-emerald-deep shadow-sm transition-all hover:border-emerald-deep/30 hover:bg-white sm:w-auto"
              >
                Masuk Pengelola
              </Link>
            </div>
          </div>
        </main>
      </section>

      <section className="bg-islamic-pattern py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-8">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-gold-accent">
              <span className="h-px w-8 bg-gold-accent/70" />
              Kegiatan Kami
            </div>
            <h2 className="font-serif text-3xl font-bold leading-tight text-emerald-deep sm:text-4xl">
              Belajar Al-Qur&apos;an dengan suasana hangat dan penuh semangat
            </h2>
            <p className="mt-5 leading-7 text-slate-muted">
              Setiap aktivitas dirancang untuk membantu santri berkembang dari segi bacaan, hafalan, karakter, dan kemandirian dalam belajar.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-deep/10 bg-emerald-soft/70 p-4">
                <UsersRound className="mb-3 h-5 w-5 text-emerald-main" />
                <p className="text-2xl font-bold text-emerald-deep">Terarah</p>
                <p className="mt-1 text-xs text-slate-muted">Pembimbingan santri</p>
              </div>
              <div className="rounded-2xl border border-amber-900/10 bg-gold-light/60 p-4">
                <ShieldCheck className="mb-3 h-5 w-5 text-gold-accent" />
                <p className="text-2xl font-bold text-emerald-deep">Terukur</p>
                <p className="mt-1 text-xs text-slate-muted">Perkembangan tercatat</p>
              </div>
            </div>
          </div>

          <ProfileCarousel />
        </div>
      </section>

      <section className="border-y border-emerald-deep/5 bg-emerald-deep py-20 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-sans text-sm font-bold tracking-[0.18em] text-amber-200 uppercase">Mengapa TPQ Alhidayah</p>
            <h2 className="mt-3 font-serif text-3xl font-bold leading-tight text-balance sm:text-4xl">Belajar, Berkembang, dan Berakhlak Mulia</h2>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-[1.75rem] border border-white/10 bg-white/[0.07] p-6 backdrop-blur-sm sm:p-7">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-light text-gold-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-6 font-serif text-xl font-bold">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-emerald-soft/75">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-islamic-pattern py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-7 rounded-[2rem] border border-emerald-deep/10 bg-white/90 px-6 py-10 text-center shadow-[0_20px_60px_-40px_rgba(6,95,70,0.45)] sm:px-10 lg:flex-row lg:text-left">
            <div>
              <p className="font-sans text-sm font-bold text-gold-accent">Mari Bergabung</p>
              <h2 className="mt-2 font-serif text-3xl font-bold leading-tight text-balance text-emerald-deep sm:text-4xl">Tumbuh Bersama Al-Qur&apos;an di TPQ Alhidayah</h2>
            </div>
            <Link
              href="https://wa.me/628000000000?text=Assalamualaikum%20Admin%20TPQ%20Alhidayah.%20Saya%20ingin%20mendaftarkan%20anak%20saya%20di%20TPQ%20Alhidayah."
              className="group inline-flex h-13 shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-emerald-deep px-8 text-base font-semibold text-white shadow-md transition hover:bg-emerald-main"
            >
              Daftar Sekarang
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border-subtle bg-white py-4 text-center text-xs text-slate-muted">
        <p>&copy; 2026 TPQ Al-Hidayah. All rights reserved.</p>
        <p className="mt-1">
          Dikembangkan oleh{' '}
          <a
            href="https://github.com/zammgt"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-deep hover:underline"
          >
            Azam
          </a>{' '}
          &amp;{' '}
          <a
            href="https://github.com/username2"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-deep hover:underline"
          >
            Firda
          </a>
        </p>
      </footer>
    </div>
  );
}
