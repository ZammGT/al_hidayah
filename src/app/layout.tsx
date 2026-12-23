import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  weight: ['400', '500', '600', '700', '800'],
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  weight: ['600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'TPQ ALHIDAYAH — Sistem Informasi Akademik & Administrasi (Metode Ummi)',
  description:
    'Aplikasi terpadu pengelolaan santri, presensi, buku prestasi modular, rapor Metode Ummi, kenaikan jilid, keuangan infaq, dan portal pantau wali santri TPQ ALHIDAYAH.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TPQ Al-Hidayah',
  },
};

export const viewport: Viewport = {
  themeColor: '#065F46',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${playfair.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-ivory text-slate-dark font-sans selection:bg-emerald-soft selection:text-emerald-deep">
        {children}
      </body>
    </html>
  );
}
