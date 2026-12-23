import type {
  AttendanceStatus,
  ProgressTrack,
  SubjectCategory,
  TpqDocCategory,
  UmmiLevel,
} from '@/types/database';

export const UMMI_LEVELS: Array<{ value: UmmiLevel; label: string; shortLabel: string }> = [
  { value: 'pra_tk', label: 'Pra-TK', shortLabel: 'Pra-TK' },
  { value: 'jilid_1', label: 'Jilid 1', shortLabel: 'Jilid 1' },
  { value: 'jilid_2', label: 'Jilid 2', shortLabel: 'Jilid 2' },
  { value: 'jilid_3', label: 'Jilid 3', shortLabel: 'Jilid 3' },
  { value: 'jilid_4', label: 'Jilid 4', shortLabel: 'Jilid 4' },
  { value: 'jilid_5', label: 'Jilid 5', shortLabel: 'Jilid 5' },
  { value: 'jilid_6', label: 'Jilid 6', shortLabel: 'Jilid 6' },
  { value: 'alquran', label: "Al-Qur'an", shortLabel: "Qur'an" },
  { value: 'ghorib', label: 'Ghorib', shortLabel: 'Ghorib' },
  { value: 'tajwid', label: 'Tajwid', shortLabel: 'Tajwid' },
  { value: 'tahfidz', label: 'Tahfidz', shortLabel: 'Tahfidz' },
];

export const UMMI_LEVEL_LABEL: Record<UmmiLevel, string> = UMMI_LEVELS.reduce(
  (acc, item) => {
    acc[item.value] = item.label;
    return acc;
  },
  {} as Record<UmmiLevel, string>
);

export const PROGRESS_TRACKS: Array<{
  value: ProgressTrack;
  label: string;
  tag: string;
  shortLabel: string;
}> = [
  { value: 'ummi_reading', label: 'Bacaan Ummi', tag: 'Bacaan', shortLabel: 'Bacaan' },
  { value: 'daily_prayer', label: 'Hafalan Doa Harian', tag: '+Doa', shortLabel: 'Doa' },
  { value: 'tahfidz', label: 'Hafalan Juz Amma (Tahfidz)', tag: '+Juz 30', shortLabel: 'Juz Amma' },
  { value: 'worship_practice', label: 'Praktik Ibadah', tag: '+Ibadah', shortLabel: 'Ibadah' },
];

export const PROGRESS_TRACK_LABEL: Record<ProgressTrack, string> = PROGRESS_TRACKS.reduce(
  (acc, item) => {
    acc[item.value] = item.label;
    return acc;
  },
  {} as Record<ProgressTrack, string>
);

export const PROGRESS_TRACK_TAG: Record<ProgressTrack, string> = PROGRESS_TRACKS.reduce(
  (acc, item) => {
    acc[item.value] = item.tag;
    return acc;
  },
  {} as Record<ProgressTrack, string>
);

export const SUBJECT_CATEGORIES: Array<{ value: SubjectCategory; label: string }> = [
  { value: 'ummi_reading', label: "Kemampuan Membaca Al-Qur'an (Ummi)" },
  { value: 'tahfidz', label: 'Hafalan / Tahfidz (Surat Pendek)' },
  { value: 'daily_prayer', label: 'Hafalan Doa Harian' },
  { value: 'dinniyah', label: 'Materi Pelajaran / Dinniyah' },
  { value: 'worship_practice', label: 'Praktik Ibadah' },
  { value: 'character', label: 'Akhlak & Kepribadian' },
];

export const SUBJECT_CATEGORY_LABEL: Record<SubjectCategory, string> = SUBJECT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.value] = item.label;
    return acc;
  },
  {} as Record<SubjectCategory, string>
);

export const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; short: string; colorClass: string }
> = {
  hadir: { label: 'Hadir', short: 'H', colorClass: 'bg-emerald-soft text-status-success border-emerald-200' },
  sakit: { label: 'Sakit', short: 'S', colorClass: 'bg-sky-50 text-status-info border-sky-200' },
  izin: { label: 'Izin', short: 'I', colorClass: 'bg-gold-light text-status-warning border-amber-200' },
  alfa: { label: 'Alfa', short: 'A', colorClass: 'bg-rose-50 text-status-danger border-rose-200' },
};

export const DOC_CATEGORY_LABEL: Record<TpqDocCategory, string> = {
  profil: 'Profil Lembaga',
  organisasi: 'Struktur & Jobdesk',
  sop: 'SOP Operasional',
  formulir_kemenag: 'Formulir Kemenag',
  undangan: 'Undangan Rapat',
};

export const CHARACTER_PREDICATES = ['Sangat Baik', 'Baik', 'Cukup'] as const;

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const ACCESS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

export const NEXT_LEVEL_MAP: Record<UmmiLevel, UmmiLevel> = {
  pra_tk: 'jilid_1',
  jilid_1: 'jilid_2',
  jilid_2: 'jilid_3',
  jilid_3: 'jilid_4',
  jilid_4: 'jilid_5',
  jilid_5: 'jilid_6',
  jilid_6: 'alquran',
  alquran: 'ghorib',
  ghorib: 'tajwid',
  tajwid: 'tahfidz',
  tahfidz: 'tahfidz',
};

export const DEMO_CURRENT_DATE = '2026-12-23';
export const DEMO_CURRENT_MONTH = 12;
export const DEMO_CURRENT_YEAR = 2026;

export const AUTH_COOKIE_NAME = 'tpq_auth_session';
export const WALI_COOKIE_NAME = 'tpq_wali_session';
