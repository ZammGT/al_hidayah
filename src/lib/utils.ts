import { MONTHS_ID } from '@/lib/constants';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK_DATA !== 'false';
}

export function isPpdbEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_PPDB === 'true';
}

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(dateStr: string | null | undefined, withTime = false): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  };
  return new Intl.DateTimeFormat('id-ID', options).format(d);
}

export function formatDateLongID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatMonthYear(month: number, year: number): string {
  return `${MONTHS_ID[month - 1] ?? month} ${year}`;
}

export function numericPredicate(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score)) return '-';
  if (score >= 90) return 'A (Mumtaz)';
  if (score >= 80) return 'B (Jayyid Jiddan)';
  if (score >= 70) return 'C (Jayyid)';
  if (score >= 60) return 'D (Maqbul)';
  return 'E (Perlu Bimbingan)';
}

export function shortPredicate(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score)) return '-';
  if (score >= 90) return 'Mumtaz';
  if (score >= 80) return 'Jayyid Jiddan';
  if (score >= 70) return 'Jayyid';
  if (score >= 60) return 'Maqbul';
  return 'Dhaif';
}

export function normalizeWaPhone(raw: string | null | undefined): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function buildWaLink(phone: string | null | undefined, message: string): string {
  const normalized = normalizeWaPhone(phone);
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildAccessCodeWaMessage(params: {
  studentName: string;
  guardianName?: string | null;
  code: string;
  siteUrl?: string;
}): string {
  const sapaan = params.guardianName ? `Bapak/Ibu ${params.guardianName}` : 'Bapak/Ibu Wali Santri';
  const url = params.siteUrl || '';
  return [
    `Assalamu'alaikum Warahmatullahi Wabarakatuh.`,
    `Yth. ${sapaan},`,
    ``,
    `Berikut Kode Unik 4 huruf untuk memantau perkembangan mengaji, hafalan, presensi, dan rapor Ananda *${params.studentName}* di TPQ ALHIDAYAH:`,
    ``,
    `Kode Akses: *${params.code}*`,
    url ? `Tautan Portal: ${url}/cek` : `Silakan buka menu Dashboard Wali Santri (/cek) lalu masukkan kode tersebut.`,
    ``,
    `Mohon simpan kode ini dengan baik. Jazakumullahu khairan.`,
    `— Admin TPQ ALHIDAYAH`,
  ].join('\n');
}

export function buildReportDeliveryWaMessage(params: {
  studentName: string;
  guardianName?: string | null;
  periodLabel: string;
  accessCodeHint?: string;
}): string {
  const sapaan = params.guardianName ? `Bapak/Ibu ${params.guardianName}` : 'Bapak/Ibu Wali Santri';
  return [
    `Assalamu'alaikum Warahmatullahi Wabarakatuh.`,
    `Yth. ${sapaan},`,
    ``,
    `Alhamdulillah, Laporan Hasil Belajar (Rapor) Ananda *${params.studentName}* untuk *${params.periodLabel}* di TPQ ALHIDAYAH telah selesai diverifikasi dan dikunci.`,
    params.accessCodeHint
      ? `Kode Unik Portal Wali: *${params.accessCodeHint}*`
      : `Bapak/Ibu dapat melihat rapor di Portal Wali Santri menggunakan Kode Unik 4 huruf yang telah diberikan.`,
    `File PDF rapor juga kami lampirkan melalui pesan ini.`,
    ``,
    `Jazakumullahu khairan atas perhatian dan kerja samanya.`,
    `— Koordinator TPQ ALHIDAYAH`,
  ].join('\n');
}

/** Kompres gambar di browser sebelum disimpan/diunggah (hemat kuota Storage Supabase Free) */
export async function compressImageToDataUrl(
  file: File,
  maxWidth = 960,
  quality = 0.78
): Promise<{ dataUrl: string; originalKb: number; compressedKb: number }> {
  const originalKb = Math.round(file.size / 1024);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), originalKb, compressedKb: originalKb });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputType, quality);
        const compressedKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        resolve({ dataUrl, originalKb, compressedKb });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function maskPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '-';
  const clean = phone.replace(/\s+/g, '');
  if (clean.length <= 6) return '••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

export function safeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.floor(Date.now() % 10000)}`;
}

export function getTodayISO(): string {
  // Gunakan tanggal lokal Indonesia saat demo sesuai PRD
  if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== 'false') {
    return '2026-12-23';
  }
  return new Date().toISOString().slice(0, 10);
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
