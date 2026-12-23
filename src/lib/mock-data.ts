import 'server-only';
import type {
  AcademicPeriod,
  Announcement,
  Attendance,
  AttendanceStatus,
  AuditLog,
  DailyProgressLog,
  Group,
  InfaqPayment,
  InstitutionSettings,
  LevelPromotion,
  MasterSubject,
  PpdbApplication,
  Profile,
  ProgressTrack,
  ReportCard,
  ReportCardItem,
  Student,
  TpqDocument,
  UmmiLevel,
} from '@/types/database';

export interface MockSeedStudentSpec {
  id: string;
  nis: string;
  full_name: string;
  birth_date: string;
  gender: 'L' | 'P';
  guardian_name: string;
  guardian_wa: string;
  address: string;
  group_id: string;
  active_tracks: ProgressTrack[];
  status: 'aktif' | 'lulus' | 'keluar';
  monthly_infaq_amount: number;
  demo_code: string; // Hanya untuk seed HMAC hash di mock-store
  start_level: UmmiLevel;
  start_page: number;
  end_level: UmmiLevel;
  end_page: number;
}

export const SEED_DEMO_CREDENTIALS = [
  { profileId: 'prof_admin', username: 'admin', password: 'demo-admin-123', label: 'Admin / Koordinator' },
  { profileId: 'prof_guru_ahmad', username: 'ustadz_ahmad', password: 'demo-guru-123', label: 'Ust. Ahmad (Jilid 1A & 2A)' },
  { profileId: 'prof_guru_siti', username: 'ustadzah_siti', password: 'demo-guru-123', label: 'Ustz. Siti (Pra-TK & Jilid 3A)' },
  { profileId: 'prof_guru_farhan', username: 'ustadz_farhan', password: 'demo-guru-123', label: 'Ust. Farhan (Jilid 4–6 & Penguji)' },
  { profileId: 'prof_guru_nadia', username: 'ustadzah_nadia', password: 'demo-guru-123', label: "Ustz. Nadia (Qur'an–Tahfidz)" },
];

export const SEED_PROFILES: Profile[] = [
  {
    id: 'prof_admin',
    username: 'admin',
    full_name: 'H. Sulaiman',
    role: 'admin',
    phone_wa: '081200000001',
    is_examiner: true,
    signature_path: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-07-01T08:00:00Z',
  },
  {
    id: 'prof_guru_ahmad',
    username: 'ustadz_ahmad',
    full_name: 'Ustadz Ahmad Fauzi',
    role: 'guru',
    phone_wa: '081200000002',
    is_examiner: false,
    signature_path: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-07-01T08:05:00Z',
  },
  {
    id: 'prof_guru_siti',
    username: 'ustadzah_siti',
    full_name: 'Ustadzah Siti Maryam',
    role: 'guru',
    phone_wa: '081200000003',
    is_examiner: false,
    signature_path: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-07-01T08:10:00Z',
  },
  {
    id: 'prof_guru_farhan',
    username: 'ustadz_farhan',
    full_name: 'Ustadz Farhan Hakim',
    role: 'guru',
    phone_wa: '081200000004',
    is_examiner: true,
    signature_path: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-07-01T08:15:00Z',
  },
  {
    id: 'prof_guru_nadia',
    username: 'ustadzah_nadia',
    full_name: 'Ustadzah Nadia Rahma',
    role: 'guru',
    phone_wa: '081200000005',
    is_examiner: true,
    signature_path: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-07-01T08:20:00Z',
  },
];

export const SEED_PERIODS: AcademicPeriod[] = [
  {
    id: 'per_2025_genap',
    name: '2025/2026',
    semester: 'genap',
    start_date: '2026-01-05',
    end_date: '2026-06-20',
    is_active: false,
  },
  {
    id: 'per_2026_ganjil',
    name: '2026/2027',
    semester: 'ganjil',
    start_date: '2026-07-13',
    end_date: '2026-12-23',
    is_active: true,
  },
];

export const SEED_GROUPS: Group[] = [
  {
    id: 'grp_pra_tk',
    period_id: 'per_2026_ganjil',
    name: 'Pra-TK A',
    level: 'pra_tk',
    teacher_id: 'prof_guru_siti',
    schedule_text: 'Senin–Jum\'at, 15.30–16.30',
    room_name: 'Ruang Melati 1',
    created_at: '2026-07-10T08:00:00Z',
  },
  {
    id: 'grp_jilid_1a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 1A',
    level: 'jilid_1',
    teacher_id: 'prof_guru_ahmad',
    schedule_text: 'Senin–Jum\'at, 15.30–17.00',
    room_name: 'Ruang Al-Ikhlas',
    created_at: '2026-07-10T08:05:00Z',
  },
  {
    id: 'grp_jilid_2a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 2A',
    level: 'jilid_2',
    teacher_id: 'prof_guru_ahmad',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Ruang An-Nur',
    created_at: '2026-07-10T08:10:00Z',
  },
  {
    id: 'grp_jilid_3a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 3A',
    level: 'jilid_3',
    teacher_id: 'prof_guru_siti',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Ruang Melati 2',
    created_at: '2026-07-10T08:15:00Z',
  },
  {
    id: 'grp_jilid_4a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 4A',
    level: 'jilid_4',
    teacher_id: 'prof_guru_farhan',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Ruang Ar-Rahman',
    created_at: '2026-07-10T08:20:00Z',
  },
  {
    id: 'grp_jilid_5a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 5A',
    level: 'jilid_5',
    teacher_id: 'prof_guru_farhan',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Ruang Al-Mulk',
    created_at: '2026-07-10T08:25:00Z',
  },
  {
    id: 'grp_jilid_6a',
    period_id: 'per_2026_ganjil',
    name: 'Jilid 6A',
    level: 'jilid_6',
    teacher_id: 'prof_guru_farhan',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Ruang Al-Kahfi',
    created_at: '2026-07-10T08:30:00Z',
  },
  {
    id: 'grp_alquran',
    period_id: 'per_2026_ganjil',
    name: "Al-Qur'an A",
    level: 'alquran',
    teacher_id: 'prof_guru_nadia',
    schedule_text: 'Senin–Jum\'at, 16.00–17.30',
    room_name: 'Aula Utama',
    created_at: '2026-07-10T08:35:00Z',
  },
  {
    id: 'grp_ghorib',
    period_id: 'per_2026_ganjil',
    name: 'Ghorib A',
    level: 'ghorib',
    teacher_id: 'prof_guru_nadia',
    schedule_text: 'Senin–Kamis, 16.00–17.30',
    room_name: 'Serambi Timur',
    created_at: '2026-07-10T08:40:00Z',
  },
  {
    id: 'grp_tajwid',
    period_id: 'per_2026_ganjil',
    name: 'Tajwid A',
    level: 'tajwid',
    teacher_id: 'prof_guru_nadia',
    schedule_text: 'Senin–Kamis, 16.00–17.30',
    room_name: 'Serambi Barat',
    created_at: '2026-07-10T08:45:00Z',
  },
  {
    id: 'grp_tahfidz',
    period_id: 'per_2026_ganjil',
    name: 'Tahfidz A',
    level: 'tahfidz',
    teacher_id: 'prof_guru_nadia',
    schedule_text: 'Senin–Jum\'at, 16.30–18.00',
    room_name: 'Musholla Atas',
    created_at: '2026-07-10T08:50:00Z',
  },
];

export const SEED_SUBJECTS: MasterSubject[] = [
  // Bacaan Ummi
  { id: 'sub_ummi_kelancaran', category: 'ummi_reading', name: 'Kelancaran Membaca', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 1, is_active: true },
  { id: 'sub_ummi_makhraj', category: 'ummi_reading', name: 'Makharijul Huruf', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 2, is_active: true },
  { id: 'sub_ummi_tajwid', category: 'ummi_reading', name: 'Penerapan Tajwid', applicable_levels: ['jilid_4', 'jilid_5', 'jilid_6', 'alquran', 'ghorib', 'tajwid', 'tahfidz'], scoring_type: 'numeric', kkm: 75, sort_order: 3, is_active: true },
  { id: 'sub_ummi_ghorib', category: 'ummi_reading', name: 'Bacaan Ghorib', applicable_levels: ['alquran', 'ghorib', 'tajwid', 'tahfidz'], scoring_type: 'numeric', kkm: 75, sort_order: 4, is_active: true },

  // Hafalan / Tahfidz (Juz Amma)
  { id: 'sub_sur_annas', category: 'tahfidz', name: 'QS. An-Nas', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 1, is_active: true },
  { id: 'sub_sur_alfalaq', category: 'tahfidz', name: 'QS. Al-Falaq', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 2, is_active: true },
  { id: 'sub_sur_alikhlas', category: 'tahfidz', name: 'QS. Al-Ikhlas', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 3, is_active: true },
  { id: 'sub_sur_allahab', category: 'tahfidz', name: 'QS. Al-Lahab', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 4, is_active: true },
  { id: 'sub_sur_annasir', category: 'tahfidz', name: 'QS. An-Nasr', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 5, is_active: true },
  { id: 'sub_sur_alkafirun', category: 'tahfidz', name: 'QS. Al-Kafirun', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 6, is_active: true },
  { id: 'sub_sur_alkautsar', category: 'tahfidz', name: 'QS. Al-Kautsar', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 7, is_active: true },
  { id: 'sub_sur_almaun', category: 'tahfidz', name: "QS. Al-Ma'un", applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 8, is_active: true },
  { id: 'sub_sur_quraisy', category: 'tahfidz', name: 'QS. Quraisy', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 9, is_active: true },
  { id: 'sub_sur_alfil', category: 'tahfidz', name: 'QS. Al-Fil', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 10, is_active: true },
  { id: 'sub_sur_alhumazah', category: 'tahfidz', name: 'QS. Al-Humazah', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 11, is_active: true },
  { id: 'sub_sur_alasr', category: 'tahfidz', name: 'QS. Al-Asr', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 12, is_active: true },

  // Doa Harian
  { id: 'sub_doa_tidur', category: 'daily_prayer', name: 'Doa Sebelum Tidur', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 1, is_active: true },
  { id: 'sub_doa_bangun', category: 'daily_prayer', name: 'Doa Bangun Tidur', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 2, is_active: true },
  { id: 'sub_doa_masuk_masjid', category: 'daily_prayer', name: 'Doa Masuk Masjid', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 3, is_active: true },
  { id: 'sub_doa_keluar_masjid', category: 'daily_prayer', name: 'Doa Keluar Masjid', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 4, is_active: true },
  { id: 'sub_doa_sebelum_makan', category: 'daily_prayer', name: 'Doa Sebelum Makan', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 5, is_active: true },
  { id: 'sub_doa_sesudah_makan', category: 'daily_prayer', name: 'Doa Sesudah Makan', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 6, is_active: true },
  { id: 'sub_doa_ortu', category: 'daily_prayer', name: 'Doa Kedua Orang Tua', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 7, is_active: true },
  { id: 'sub_doa_belajar', category: 'daily_prayer', name: 'Doa Sebelum Belajar', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 8, is_active: true },
  { id: 'sub_doa_keluar_rumah', category: 'daily_prayer', name: 'Doa Keluar Rumah', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 9, is_active: true },
  { id: 'sub_doa_masuk_km', category: 'daily_prayer', name: 'Doa Masuk Kamar Mandi', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 10, is_active: true },
  { id: 'sub_doa_keluar_km', category: 'daily_prayer', name: 'Doa Keluar Kamar Mandi', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 11, is_active: true },
  { id: 'sub_doa_bercermin', category: 'daily_prayer', name: 'Doa Bercermin', applicable_levels: null, scoring_type: 'numeric', kkm: 75, sort_order: 12, is_active: true },

  // Materi Pelajaran / Dinniyah
  { id: 'sub_din_tajwid', category: 'dinniyah', name: 'Ilmu Tajwid', applicable_levels: null, scoring_type: 'numeric', kkm: 70, sort_order: 1, is_active: true },
  { id: 'sub_din_fiqih', category: 'dinniyah', name: 'Fiqih Ibadah', applicable_levels: null, scoring_type: 'numeric', kkm: 70, sort_order: 2, is_active: true },
  { id: 'sub_din_aqidah', category: 'dinniyah', name: 'Aqidah Akhlak', applicable_levels: null, scoring_type: 'numeric', kkm: 70, sort_order: 3, is_active: true },
  { id: 'sub_din_imla', category: 'dinniyah', name: "Menulis Arab (Imla')", applicable_levels: null, scoring_type: 'numeric', kkm: 70, sort_order: 4, is_active: true },
  { id: 'sub_din_sejarah', category: 'dinniyah', name: 'Sejarah Nabi (Sirah)', applicable_levels: null, scoring_type: 'numeric', kkm: 70, sort_order: 5, is_active: true },

  // Praktik Ibadah
  { id: 'sub_ibd_wudhu', category: 'worship_practice', name: 'Praktik Wudhu', applicable_levels: null, scoring_type: 'pass_fail', kkm: null, sort_order: 1, is_active: true },
  { id: 'sub_ibd_gerak_salat', category: 'worship_practice', name: 'Gerakan Salat', applicable_levels: null, scoring_type: 'pass_fail', kkm: null, sort_order: 2, is_active: true },
  { id: 'sub_ibd_baca_salat', category: 'worship_practice', name: 'Bacaan Salat', applicable_levels: null, scoring_type: 'pass_fail', kkm: null, sort_order: 3, is_active: true },
  { id: 'sub_ibd_adzan', category: 'worship_practice', name: 'Adzan & Iqamah', applicable_levels: null, scoring_type: 'pass_fail', kkm: null, sort_order: 4, is_active: true },

  // Akhlak & Kepribadian
  { id: 'sub_akh_disiplin', category: 'character', name: 'Kedisiplinan', applicable_levels: null, scoring_type: 'predicate', kkm: null, sort_order: 1, is_active: true },
  { id: 'sub_akh_rapi', category: 'character', name: 'Kerapian & Kebersihan', applicable_levels: null, scoring_type: 'predicate', kkm: null, sort_order: 2, is_active: true },
  { id: 'sub_akh_adab', category: 'character', name: 'Sopan Santun & Adab', applicable_levels: null, scoring_type: 'predicate', kkm: null, sort_order: 3, is_active: true },
];

export const SEED_STUDENTS: MockSeedStudentSpec[] = [
  { id: 'stu_01', nis: '2026-001', full_name: 'Ahmad Fathan', birth_date: '2018-04-12', gender: 'L', guardian_name: 'Bpk. Ridwan Saleh', guardian_wa: '081211110001', address: 'Jl. Melati No. 5, Sukamaju', group_id: 'grp_jilid_1a', active_tracks: ['ummi_reading', 'daily_prayer', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'KMRZ', start_level: 'pra_tk', start_page: 28, end_level: 'jilid_1', end_page: 14 },
  { id: 'stu_02', nis: '2026-002', full_name: 'Aisyah Rahma', birth_date: '2018-09-21', gender: 'P', guardian_name: 'Ibu Dewi Kartika', guardian_wa: '081211110002', address: 'Jl. Kenanga No. 8, Sukamaju', group_id: 'grp_jilid_1a', active_tracks: ['ummi_reading'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'BWTP', start_level: 'jilid_1', start_page: 2, end_level: 'jilid_1', end_page: 11 },
  { id: 'stu_03', nis: '2026-003', full_name: 'Raka Pratama', birth_date: '2018-02-15', gender: 'L', guardian_name: 'Bpk. Hendra Wijaya', guardian_wa: '081211110003', address: 'Jl. Mawar No. 14, Harapan Baru', group_id: 'grp_jilid_1a', active_tracks: ['ummi_reading', 'daily_prayer'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'CFHN', start_level: 'jilid_1', start_page: 1, end_level: 'jilid_1', end_page: 9 },
  { id: 'stu_04', nis: '2026-004', full_name: 'Zahra Nabila Putri', birth_date: '2018-07-03', gender: 'P', guardian_name: 'Ibu Laila Hasanah', guardian_wa: '081211110004', address: 'Jl. Anggrek No. 2, Sukamaju', group_id: 'grp_jilid_1a', active_tracks: ['ummi_reading', 'daily_prayer', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'DGJL', start_level: 'jilid_1', start_page: 4, end_level: 'jilid_1', end_page: 18 },
  { id: 'stu_05', nis: '2026-005', full_name: 'Naufal Hakim', birth_date: '2017-11-18', gender: 'L', guardian_name: 'Bpk. Agus Santoso', guardian_wa: '081211110005', address: 'Jl. Dahlia No. 9, Sukamaju', group_id: 'grp_jilid_1a', active_tracks: ['ummi_reading', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'EHPQ', start_level: 'jilid_1', start_page: 10, end_level: 'jilid_1', end_page: 38 },

  { id: 'stu_06', nis: '2026-006', full_name: 'Salsabila Azzahra', birth_date: '2017-05-22', gender: 'P', guardian_name: 'Bpk. Faisal Akbar', guardian_wa: '081211110006', address: 'Jl. Teratai No. 11, Sukamaju', group_id: 'grp_jilid_2a', active_tracks: ['ummi_reading', 'daily_prayer', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'FNSV', start_level: 'jilid_2', start_page: 3, end_level: 'jilid_2', end_page: 22 },
  { id: 'stu_07', nis: '2026-007', full_name: 'Fadhil Ramadhan', birth_date: '2017-08-30', gender: 'L', guardian_name: 'Ibu Nurul Aini', guardian_wa: '081211110007', address: 'Jl. Flamboyan No. 7, Harapan Baru', group_id: 'grp_jilid_2a', active_tracks: ['ummi_reading', 'daily_prayer'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'GXYZ', start_level: 'jilid_2', start_page: 8, end_level: 'jilid_2', end_page: 39 },
  { id: 'stu_08', nis: '2026-008', full_name: 'Khansa Maulida', birth_date: '2017-03-14', gender: 'P', guardian_name: 'Bpk. Yusuf Maulana', guardian_wa: '081211110008', address: 'Jl. Cempaka No. 3, Sukamaju', group_id: 'grp_jilid_2a', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'HJKT', start_level: 'jilid_1', start_page: 30, end_level: 'jilid_2', end_page: 16 },

  { id: 'stu_09', nis: '2026-009', full_name: 'Arkan Al-Fatih', birth_date: '2020-01-25', gender: 'L', guardian_name: 'Ibu Ratna Sari', guardian_wa: '081211110009', address: 'Jl. Melati No. 19, Sukamaju', group_id: 'grp_pra_tk', active_tracks: ['ummi_reading', 'daily_prayer'], status: 'aktif', monthly_infaq_amount: 45000, demo_code: 'JLMP', start_level: 'pra_tk', start_page: 1, end_level: 'pra_tk', end_page: 12 },
  { id: 'stu_10', nis: '2026-010', full_name: 'Mikayla Putri', birth_date: '2020-06-11', gender: 'P', guardian_name: 'Bpk. Dedi Kurniawan', guardian_wa: '081211110010', address: 'Jl. Kenanga No. 16, Sukamaju', group_id: 'grp_pra_tk', active_tracks: ['ummi_reading'], status: 'aktif', monthly_infaq_amount: 45000, demo_code: 'LPQR', start_level: 'pra_tk', start_page: 3, end_level: 'pra_tk', end_page: 15 },

  { id: 'stu_11', nis: '2026-011', full_name: 'Bima Sakti Nugraha', birth_date: '2016-10-08', gender: 'L', guardian_name: 'Bpk. Bambang Irawan', guardian_wa: '081211110011', address: 'Jl. Kamboja No. 4, Harapan Baru', group_id: 'grp_jilid_3a', active_tracks: ['ummi_reading', 'daily_prayer', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'MNST', start_level: 'jilid_3', start_page: 5, end_level: 'jilid_3', end_page: 26 },
  { id: 'stu_12', nis: '2026-012', full_name: 'Hana Sofiya', birth_date: '2016-12-19', gender: 'P', guardian_name: 'Ibu Wulan Dari', guardian_wa: '081211110012', address: 'Jl. Anggrek No. 21, Sukamaju', group_id: 'grp_jilid_3a', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 50000, demo_code: 'NTVW', start_level: 'jilid_3', start_page: 12, end_level: 'jilid_3', end_page: 40 },

  { id: 'stu_13', nis: '2026-013', full_name: 'Daffa Al-Hafidz', birth_date: '2016-03-07', gender: 'L', guardian_name: 'Bpk. Arif Rahman', guardian_wa: '081211110013', address: 'Jl. Dahlia No. 13, Sukamaju', group_id: 'grp_jilid_4a', active_tracks: ['ummi_reading', 'tahfidz', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 55000, demo_code: 'PRXY', start_level: 'jilid_4', start_page: 4, end_level: 'jilid_4', end_page: 25 },
  { id: 'stu_14', nis: '2026-014', full_name: 'Nadia Safira', birth_date: '2015-09-14', gender: 'P', guardian_name: 'Ibu Fitri Handayani', guardian_wa: '081211110014', address: 'Jl. Mawar No. 6, Harapan Baru', group_id: 'grp_jilid_4a', active_tracks: ['ummi_reading', 'daily_prayer', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 55000, demo_code: 'QABC', start_level: 'jilid_4', start_page: 10, end_level: 'jilid_4', end_page: 33 },

  { id: 'stu_15', nis: '2026-015', full_name: 'Ilham Kurnia', birth_date: '2015-04-28', gender: 'L', guardian_name: 'Bpk. Joko Susilo', guardian_wa: '081211110015', address: 'Jl. Teratai No. 15, Sukamaju', group_id: 'grp_jilid_5a', active_tracks: ['ummi_reading', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 55000, demo_code: 'RDEF', start_level: 'jilid_5', start_page: 6, end_level: 'jilid_5', end_page: 29 },
  { id: 'stu_16', nis: '2026-016', full_name: 'Syifa Khairunnisa', birth_date: '2015-07-02', gender: 'P', guardian_name: 'Ibu Lina Marlina', guardian_wa: '081211110016', address: 'Jl. Cempaka No. 12, Sukamaju', group_id: 'grp_jilid_5a', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 55000, demo_code: 'SGHJ', start_level: 'jilid_5', start_page: 1, end_level: 'jilid_5', end_page: 19 },

  { id: 'stu_17', nis: '2026-017', full_name: 'Rayyan Zulfikar', birth_date: '2014-11-05', gender: 'L', guardian_name: 'Bpk. Taufik Hidayat', guardian_wa: '081211110017', address: 'Jl. Flamboyan No. 20, Harapan Baru', group_id: 'grp_jilid_6a', active_tracks: ['ummi_reading', 'tahfidz', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 60000, demo_code: 'TKLM', start_level: 'jilid_6', start_page: 11, end_level: 'jilid_6', end_page: 37 },
  { id: 'stu_18', nis: '2026-018', full_name: 'Maryam Aliyah', birth_date: '2014-08-17', gender: 'P', guardian_name: 'Ibu Aminah Zahra', guardian_wa: '081211110018', address: 'Jl. Kenanga No. 24, Sukamaju', group_id: 'grp_jilid_6a', active_tracks: ['ummi_reading', 'daily_prayer'], status: 'aktif', monthly_infaq_amount: 60000, demo_code: 'UNPQ', start_level: 'jilid_6', start_page: 3, end_level: 'jilid_6', end_page: 28 },

  { id: 'stu_19', nis: '2026-019', full_name: 'Hafizh Abdurrahman', birth_date: '2014-02-09', gender: 'L', guardian_name: 'Bpk. Surya Dharma', guardian_wa: '081211110019', address: 'Jl. Melati No. 31, Sukamaju', group_id: 'grp_alquran', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 65000, demo_code: 'VRST', start_level: 'alquran', start_page: 12, end_level: 'alquran', end_page: 54 },
  { id: 'stu_20', nis: '2026-020', full_name: 'Qonita Humaira', birth_date: '2013-12-13', gender: 'P', guardian_name: 'Ibu Sri Rahayu', guardian_wa: '081211110020', address: 'Jl. Mawar No. 28, Harapan Baru', group_id: 'grp_alquran', active_tracks: ['ummi_reading', 'tahfidz', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 65000, demo_code: 'WUVX', start_level: 'alquran', start_page: 20, end_level: 'alquran', end_page: 68 },

  { id: 'stu_21', nis: '2026-021', full_name: 'Zaidan Al-Farizi', birth_date: '2013-06-23', gender: 'L', guardian_name: 'Bpk. Iman Santoso', guardian_wa: '081211110021', address: 'Jl. Kamboja No. 17, Harapan Baru', group_id: 'grp_ghorib', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 65000, demo_code: 'XYZA', start_level: 'ghorib', start_page: 4, end_level: 'ghorib', end_page: 22 },
  { id: 'stu_22', nis: '2026-022', full_name: 'Latifah Nurul Husna', birth_date: '2013-04-04', gender: 'P', guardian_name: 'Ibu Halimah', guardian_wa: '081211110022', address: 'Jl. Anggrek No. 10, Sukamaju', group_id: 'grp_tajwid', active_tracks: ['ummi_reading', 'tahfidz', 'worship_practice'], status: 'aktif', monthly_infaq_amount: 65000, demo_code: 'YBDF', start_level: 'tajwid', start_page: 8, end_level: 'tajwid', end_page: 29 },

  { id: 'stu_23', nis: '2026-023', full_name: 'Farid Muzakki', birth_date: '2012-10-16', gender: 'L', guardian_name: 'Bpk. Wahyu Utama', guardian_wa: '081211110023', address: 'Jl. Dahlia No. 25, Sukamaju', group_id: 'grp_tahfidz', active_tracks: ['ummi_reading', 'tahfidz'], status: 'aktif', monthly_infaq_amount: 70000, demo_code: 'ZCGH', start_level: 'tahfidz', start_page: 1, end_level: 'tahfidz', end_page: 14 },
  { id: 'stu_24', nis: '2026-024', full_name: 'Almira Yasmin', birth_date: '2012-07-29', gender: 'P', guardian_name: 'Ibu Rina Kusuma', guardian_wa: '081211110024', address: 'Jl. Teratai No. 9, Sukamaju', group_id: 'grp_tahfidz', active_tracks: ['ummi_reading', 'tahfidz', 'daily_prayer'], status: 'aktif', monthly_infaq_amount: 70000, demo_code: 'AKNW', start_level: 'tahfidz', start_page: 3, end_level: 'tahfidz', end_page: 19 },
];

export function buildSeedStudents(hashFn: (code: string) => string): Student[] {
  return SEED_STUDENTS.map((s) => ({
    id: s.id,
    nis: s.nis,
    full_name: s.full_name,
    birth_date: s.birth_date,
    gender: s.gender,
    guardian_name: s.guardian_name,
    guardian_wa: s.guardian_wa,
    address: s.address,
    group_id: s.group_id,
    active_tracks: [...s.active_tracks],
    status: s.status,
    monthly_infaq_amount: s.monthly_infaq_amount,
    access_code_hash: hashFn(s.demo_code),
    access_code_active: true,
    access_code_updated_at: '2026-07-13T08:00:00Z',
    created_at: '2026-07-13T08:00:00Z',
  }));
}

export function buildSeedAttendances(): Attendance[] {
  const result: Attendance[] = [];
  const dates: string[] = [];
  // 22 hari efektif belajar terakhir hingga 2026-12-23 (skip Sabtu & Minggu)
  const end = new Date('2026-12-23T00:00:00Z');
  for (let i = 0; dates.length < 22 && i < 40; i++) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    const day = d.getUTCDay();
    if (day === 0 || day === 6) continue;
    dates.push(d.toISOString().slice(0, 10));
  }
  dates.reverse();

  const groupTeacher: Record<string, string> = {};
  SEED_GROUPS.forEach((g) => {
    groupTeacher[g.id] = g.teacher_id || 'prof_admin';
  });

  SEED_STUDENTS.forEach((stu, sIdx) => {
    dates.forEach((date, dIdx) => {
      // Kosongkan presensi hari ini untuk beberapa santri agar demo guru tampak natural
      if (date === '2026-12-23' && (stu.id === 'stu_03' || stu.id === 'stu_04' || stu.id === 'stu_08')) {
        return;
      }
      const mod = (sIdx * 7 + dIdx * 3) % 23;
      let status: AttendanceStatus = 'hadir';
      if (stu.id === 'stu_01') {
        status = dIdx === 6 ? 'izin' : dIdx === 14 ? 'sakit' : 'hadir';
      } else if (mod === 5) {
        status = 'izin';
      } else if (mod === 11) {
        status = 'sakit';
      } else if (mod === 19) {
        status = 'alfa';
      }
      result.push({
        id: `att_${stu.id}_${date}`,
        student_id: stu.id,
        group_id: stu.group_id,
        period_id: 'per_2026_ganjil',
        attendance_date: date,
        status,
        recorded_by: groupTeacher[stu.group_id],
      });
    });
  });

  return result;
}

export const SEED_PROGRESS_LOGS: DailyProgressLog[] = [
  // Ahmad Fathan (KMRZ) — lengkap bacaan + doa + Juz Amma
  { id: 'log_01', student_id: 'stu_01', log_date: '2026-12-23', track_type: 'ummi_reading', level: 'jilid_1', page_start: 12, page_end: 14, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Lancar, makhraj huruf sudah rapi dan stabil.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T09:10:00Z' },
  { id: 'log_02', student_id: 'stu_01', log_date: '2026-12-23', track_type: 'daily_prayer', level: null, page_start: null, page_end: null, subject_id: 'sub_doa_tidur', verse_range: null, quality: 'lanjut', note: 'Hafal dengan adab membaca yang baik.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T09:12:00Z' },
  { id: 'log_03', student_id: 'stu_01', log_date: '2026-12-23', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_alikhlas', verse_range: '1-4', quality: 'lanjut', note: 'Tartil dan mantap, lanjut ke QS. Al-Falaq.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T09:15:00Z' },
  { id: 'log_04', student_id: 'stu_01', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_1', page_start: 11, page_end: 12, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Bagus, teruskan latihan di rumah.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:10:00Z' },
  { id: 'log_05', student_id: 'stu_01', log_date: '2026-12-22', track_type: 'daily_prayer', level: null, page_start: null, page_end: null, subject_id: 'sub_doa_masuk_masjid', verse_range: null, quality: 'lanjut', note: 'Setoran klasikal bersama.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:20:00Z' },
  { id: 'log_06', student_id: 'stu_01', log_date: '2026-12-21', track_type: 'ummi_reading', level: 'jilid_1', page_start: 10, page_end: 11, subject_id: null, verse_range: null, quality: 'mengulang', note: 'Perlu membedakan panjang-pendek harakat.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T09:10:00Z' },
  { id: 'log_07', student_id: 'stu_01', log_date: '2026-12-21', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_annas', verse_range: '1-6', quality: 'lanjut', note: 'Lancar penuh 6 ayat.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T09:20:00Z' },
  { id: 'log_08', student_id: 'stu_01', log_date: '2026-12-18', track_type: 'daily_prayer', level: null, page_start: null, page_end: null, subject_id: 'sub_doa_sebelum_makan', verse_range: null, quality: 'lanjut', note: 'Hafal dengan lancar.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-18T09:10:00Z' },
  { id: 'log_09', student_id: 'stu_01', log_date: '2026-12-17', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_alfalaq', verse_range: '1-5', quality: 'mengulang', note: 'Ayat 3 perlu diulang pelan.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-17T09:10:00Z' },
  { id: 'log_10', student_id: 'stu_01', log_date: '2026-12-16', track_type: 'ummi_reading', level: 'jilid_1', page_start: 8, page_end: 10, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Sangat bersemangat mengikuti sorogan.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-16T09:10:00Z' },

  // Aisyah Rahma (BWTP) — bacaan saja
  { id: 'log_11', student_id: 'stu_02', log_date: '2026-12-23', track_type: 'ummi_reading', level: 'jilid_1', page_start: 9, page_end: 11, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Bacaan tenang dan jelas.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T09:25:00Z' },
  { id: 'log_12', student_id: 'stu_02', log_date: '2026-12-21', track_type: 'ummi_reading', level: 'jilid_1', page_start: 8, page_end: 9, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Lanjut ke halaman berikutnya.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T09:25:00Z' },
  { id: 'log_13', student_id: 'stu_02', log_date: '2026-12-18', track_type: 'ummi_reading', level: 'jilid_1', page_start: 6, page_end: 8, subject_id: null, verse_range: null, quality: 'mengulang', note: 'Perhatikan pengucapan huruf ha dan kho.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-18T09:25:00Z' },

  // Santri Jilid 1A & 2A lainnya
  { id: 'log_14', student_id: 'stu_03', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_1', page_start: 7, page_end: 9, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Mulai lancar membaca bersambung.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:30:00Z' },
  { id: 'log_15', student_id: 'stu_03', log_date: '2026-12-22', track_type: 'daily_prayer', level: null, page_start: null, page_end: null, subject_id: 'sub_doa_belajar', verse_range: null, quality: 'lanjut', note: 'Suara lantang dan jelas.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:32:00Z' },
  { id: 'log_16', student_id: 'stu_04', log_date: '2026-12-21', track_type: 'ummi_reading', level: 'jilid_1', page_start: 16, page_end: 18, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Bagus sekali.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T09:40:00Z' },
  { id: 'log_17', student_id: 'stu_04', log_date: '2026-12-21', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_alkautsar', verse_range: '1-3', quality: 'lanjut', note: 'Lancar 3 ayat.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T09:45:00Z' },
  { id: 'log_18', student_id: 'stu_05', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_1', page_start: 36, page_end: 38, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Siap persiapan tes kenaikan Jilid 2.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:50:00Z' },
  { id: 'log_19', student_id: 'stu_05', log_date: '2026-12-22', track_type: 'worship_practice', level: null, page_start: null, page_end: null, subject_id: 'sub_ibd_wudhu', verse_range: null, quality: 'lanjut', note: 'Urutan wudhu tertib.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T09:55:00Z' },

  { id: 'log_20', student_id: 'stu_06', log_date: '2026-12-23', track_type: 'ummi_reading', level: 'jilid_2', page_start: 20, page_end: 22, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Tanwin sudah tepat.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T10:10:00Z' },
  { id: 'log_21', student_id: 'stu_06', log_date: '2026-12-23', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_annasir', verse_range: '1-3', quality: 'lanjut', note: 'Lancar.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-23T10:12:00Z' },
  { id: 'log_22', student_id: 'stu_07', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_2', page_start: 37, page_end: 39, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Diajukan naik Jilid 3.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-22T10:20:00Z' },
  { id: 'log_23', student_id: 'stu_08', log_date: '2026-12-21', track_type: 'ummi_reading', level: 'jilid_2', page_start: 14, page_end: 16, subject_id: null, verse_range: null, quality: 'mengulang', note: 'Latihan lagi bacaan kasrah tanwin.', recorded_by: 'prof_guru_ahmad', created_at: '2026-12-21T10:30:00Z' },

  // Kelompok lain
  { id: 'log_24', student_id: 'stu_09', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'pra_tk', page_start: 10, page_end: 12, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Mengenal huruf hijaiyah dengan baik.', recorded_by: 'prof_guru_siti', created_at: '2026-12-22T09:00:00Z' },
  { id: 'log_25', student_id: 'stu_10', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'pra_tk', page_start: 13, page_end: 15, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Ceria dan fokus.', recorded_by: 'prof_guru_siti', created_at: '2026-12-22T09:15:00Z' },
  { id: 'log_26', student_id: 'stu_11', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_3', page_start: 24, page_end: 26, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Mad thabi\'i stabil.', recorded_by: 'prof_guru_siti', created_at: '2026-12-22T10:00:00Z' },
  { id: 'log_27', student_id: 'stu_12', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_3', page_start: 38, page_end: 40, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Siap tes naik Jilid 4.', recorded_by: 'prof_guru_siti', created_at: '2026-12-22T10:15:00Z' },
  { id: 'log_28', student_id: 'stu_13', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_4', page_start: 23, page_end: 25, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Bacaan sukun & tasydid rapi.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T10:00:00Z' },
  { id: 'log_29', student_id: 'stu_14', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_4', page_start: 31, page_end: 33, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Lancar.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T10:20:00Z' },
  { id: 'log_30', student_id: 'stu_15', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_5', page_start: 27, page_end: 29, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Dengung ikhfa konsisten.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T10:40:00Z' },
  { id: 'log_31', student_id: 'stu_16', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_5', page_start: 17, page_end: 19, subject_id: null, verse_range: null, quality: 'mengulang', note: 'Perhatikan waqaf akhir ayat.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T10:50:00Z' },
  { id: 'log_32', student_id: 'stu_17', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_6', page_start: 35, page_end: 37, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Qalqalah kubra bagus.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T11:00:00Z' },
  { id: 'log_33', student_id: 'stu_18', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'jilid_6', page_start: 26, page_end: 28, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Tartil.', recorded_by: 'prof_guru_farhan', created_at: '2026-12-22T11:15:00Z' },
  { id: 'log_34', student_id: 'stu_19', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'alquran', page_start: 52, page_end: 54, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Juz 3 lancar.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:00:00Z' },
  { id: 'log_35', student_id: 'stu_20', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'alquran', page_start: 66, page_end: 68, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Siap lanjut Ghorib.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:10:00Z' },
  { id: 'log_36', student_id: 'stu_21', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'ghorib', page_start: 20, page_end: 22, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Imalah dan isymam tepat.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:20:00Z' },
  { id: 'log_37', student_id: 'stu_22', log_date: '2026-12-22', track_type: 'ummi_reading', level: 'tajwid', page_start: 27, page_end: 29, subject_id: null, verse_range: null, quality: 'lanjut', note: 'Penguasaan hukum nun sukun sangat baik.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:30:00Z' },
  { id: 'log_38', student_id: 'stu_23', log_date: '2026-12-22', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_alhumazah', verse_range: '1-9', quality: 'lanjut', note: 'Muraja\'ah juz 30 lancar.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:40:00Z' },
  { id: 'log_39', student_id: 'stu_24', log_date: '2026-12-22', track_type: 'tahfidz', level: null, page_start: null, page_end: null, subject_id: 'sub_sur_alfil', verse_range: '1-5', quality: 'lanjut', note: 'Hafalan kuat dan makhraj terjaga.', recorded_by: 'prof_guru_nadia', created_at: '2026-12-22T11:50:00Z' },
];

export const SEED_PROMOTIONS: LevelPromotion[] = [
  {
    id: 'promo_01',
    student_id: 'stu_05',
    from_level: 'jilid_1',
    to_level: 'jilid_2',
    proposed_date: '2026-12-20',
    exam_date: null,
    examiner_id: 'prof_guru_farhan',
    status: 'pending',
    certificate_number: null,
    certificate_issued_at: null,
    notes: 'Telah menuntaskan halaman 38 dengan lancar, siap tes kenaikan.',
    created_by: 'prof_guru_ahmad',
    created_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 'promo_02',
    student_id: 'stu_07',
    from_level: 'jilid_2',
    to_level: 'jilid_3',
    proposed_date: '2026-12-21',
    exam_date: null,
    examiner_id: 'prof_guru_farhan',
    status: 'pending',
    certificate_number: null,
    certificate_issued_at: null,
    notes: 'Bacaan mad dan tanwin konsisten, rekomendasi naik Jilid 3.',
    created_by: 'prof_guru_ahmad',
    created_at: '2026-12-21T10:00:00Z',
  },
  {
    id: 'promo_03',
    student_id: 'stu_12',
    from_level: 'jilid_3',
    to_level: 'jilid_4',
    proposed_date: '2026-12-22',
    exam_date: null,
    examiner_id: 'prof_guru_nadia',
    status: 'pending',
    certificate_number: null,
    certificate_issued_at: null,
    notes: 'Menyelesaikan seluruh halaman Jilid 3 dengan hasil baik.',
    created_by: 'prof_guru_siti',
    created_at: '2026-12-22T10:00:00Z',
  },
  {
    id: 'promo_04',
    student_id: 'stu_01',
    from_level: 'pra_tk',
    to_level: 'jilid_1',
    proposed_date: '2026-09-10',
    exam_date: '2026-09-15',
    examiner_id: 'prof_admin',
    status: 'passed',
    certificate_number: 'SERT/TPQ-AH/2026/001',
    certificate_issued_at: '2026-09-16T08:00:00Z',
    notes: 'Lulus dengan predikat Mumtaz (Sangat Baik). Menguasai huruf hijaiyah berharakat.',
    created_by: 'prof_guru_ahmad',
    created_at: '2026-09-10T08:00:00Z',
  },
  {
    id: 'promo_05',
    student_id: 'stu_08',
    from_level: 'jilid_1',
    to_level: 'jilid_2',
    proposed_date: '2026-10-05',
    exam_date: '2026-10-12',
    examiner_id: 'prof_guru_farhan',
    status: 'passed',
    certificate_number: 'SERT/TPQ-AH/2026/002',
    certificate_issued_at: '2026-10-13T08:00:00Z',
    notes: 'Lulus dengan predikat Jayyid Jiddan.',
    created_by: 'prof_guru_ahmad',
    created_at: '2026-10-05T08:00:00Z',
  },
];

function makeReportItems(
  reportId: string,
  baseScore: number,
  level: UmmiLevel
): ReportCardItem[] {
  const clamp = (n: number) => Math.min(98, Math.max(68, Math.round(n)));
  const pred = (s: number) => (s >= 90 ? 'Mumtaz' : s >= 80 ? 'Jayyid Jiddan' : s >= 70 ? 'Jayyid' : 'Maqbul');
  const items: ReportCardItem[] = [
    { id: `${reportId}_i1`, report_card_id: reportId, subject_id: 'sub_ummi_kelancaran', category_snapshot: 'ummi_reading', subject_name_snapshot: 'Kelancaran Membaca', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore + 2), score_predicate: pred(clamp(baseScore + 2)), pass_status: null },
    { id: `${reportId}_i2`, report_card_id: reportId, subject_id: 'sub_ummi_makhraj', category_snapshot: 'ummi_reading', subject_name_snapshot: 'Makharijul Huruf', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore), score_predicate: pred(clamp(baseScore)), pass_status: null },
    { id: `${reportId}_i3`, report_card_id: reportId, subject_id: 'sub_sur_alikhlas', category_snapshot: 'tahfidz', subject_name_snapshot: 'QS. Al-Ikhlas', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore + 4), score_predicate: pred(clamp(baseScore + 4)), pass_status: null },
    { id: `${reportId}_i4`, report_card_id: reportId, subject_id: 'sub_sur_annas', category_snapshot: 'tahfidz', subject_name_snapshot: 'QS. An-Nas', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore + 1), score_predicate: pred(clamp(baseScore + 1)), pass_status: null },
    { id: `${reportId}_i5`, report_card_id: reportId, subject_id: 'sub_doa_tidur', category_snapshot: 'daily_prayer', subject_name_snapshot: 'Doa Sebelum Tidur', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore + 3), score_predicate: pred(clamp(baseScore + 3)), pass_status: null },
    { id: `${reportId}_i6`, report_card_id: reportId, subject_id: 'sub_doa_ortu', category_snapshot: 'daily_prayer', subject_name_snapshot: 'Doa Kedua Orang Tua', scoring_type_snapshot: 'numeric', kkm_snapshot: 75, score_numeric: clamp(baseScore + 1), score_predicate: pred(clamp(baseScore + 1)), pass_status: null },
    { id: `${reportId}_i7`, report_card_id: reportId, subject_id: 'sub_din_tajwid', category_snapshot: 'dinniyah', subject_name_snapshot: 'Ilmu Tajwid', scoring_type_snapshot: 'numeric', kkm_snapshot: 70, score_numeric: clamp(baseScore - 2), score_predicate: pred(clamp(baseScore - 2)), pass_status: null },
    { id: `${reportId}_i8`, report_card_id: reportId, subject_id: 'sub_din_fiqih', category_snapshot: 'dinniyah', subject_name_snapshot: 'Fiqih Ibadah', scoring_type_snapshot: 'numeric', kkm_snapshot: 70, score_numeric: clamp(baseScore), score_predicate: pred(clamp(baseScore)), pass_status: null },
    { id: `${reportId}_i9`, report_card_id: reportId, subject_id: 'sub_din_aqidah', category_snapshot: 'dinniyah', subject_name_snapshot: 'Aqidah Akhlak', scoring_type_snapshot: 'numeric', kkm_snapshot: 70, score_numeric: clamp(baseScore + 2), score_predicate: pred(clamp(baseScore + 2)), pass_status: null },
    { id: `${reportId}_i10`, report_card_id: reportId, subject_id: 'sub_din_imla', category_snapshot: 'dinniyah', subject_name_snapshot: "Menulis Arab (Imla')", scoring_type_snapshot: 'numeric', kkm_snapshot: 70, score_numeric: clamp(baseScore - 4), score_predicate: pred(clamp(baseScore - 4)), pass_status: null },
    { id: `${reportId}_i11`, report_card_id: reportId, subject_id: 'sub_din_sejarah', category_snapshot: 'dinniyah', subject_name_snapshot: 'Sejarah Nabi (Sirah)', scoring_type_snapshot: 'numeric', kkm_snapshot: 70, score_numeric: clamp(baseScore + 1), score_predicate: pred(clamp(baseScore + 1)), pass_status: null },
    { id: `${reportId}_i12`, report_card_id: reportId, subject_id: 'sub_ibd_wudhu', category_snapshot: 'worship_practice', subject_name_snapshot: 'Praktik Wudhu', scoring_type_snapshot: 'pass_fail', kkm_snapshot: null, score_numeric: null, score_predicate: null, pass_status: 'lulus' },
    { id: `${reportId}_i13`, report_card_id: reportId, subject_id: 'sub_ibd_gerak_salat', category_snapshot: 'worship_practice', subject_name_snapshot: 'Gerakan Salat', scoring_type_snapshot: 'pass_fail', kkm_snapshot: null, score_numeric: null, score_predicate: null, pass_status: 'lulus' },
    { id: `${reportId}_i14`, report_card_id: reportId, subject_id: 'sub_ibd_baca_salat', category_snapshot: 'worship_practice', subject_name_snapshot: 'Bacaan Salat', scoring_type_snapshot: 'pass_fail', kkm_snapshot: null, score_numeric: null, score_predicate: null, pass_status: baseScore >= 82 ? 'lulus' : 'belum_lulus' },
    { id: `${reportId}_i15`, report_card_id: reportId, subject_id: 'sub_ibd_adzan', category_snapshot: 'worship_practice', subject_name_snapshot: 'Adzan & Iqamah', scoring_type_snapshot: 'pass_fail', kkm_snapshot: null, score_numeric: null, score_predicate: null, pass_status: 'lulus' },
    { id: `${reportId}_i16`, report_card_id: reportId, subject_id: 'sub_akh_disiplin', category_snapshot: 'character', subject_name_snapshot: 'Kedisiplinan', scoring_type_snapshot: 'predicate', kkm_snapshot: null, score_numeric: null, score_predicate: baseScore >= 86 ? 'Sangat Baik' : 'Baik', pass_status: null },
    { id: `${reportId}_i17`, report_card_id: reportId, subject_id: 'sub_akh_rapi', category_snapshot: 'character', subject_name_snapshot: 'Kerapian & Kebersihan', scoring_type_snapshot: 'predicate', kkm_snapshot: null, score_numeric: null, score_predicate: 'Baik', pass_status: null },
    { id: `${reportId}_i18`, report_card_id: reportId, subject_id: 'sub_akh_adab', category_snapshot: 'character', subject_name_snapshot: 'Sopan Santun & Adab', scoring_type_snapshot: 'predicate', kkm_snapshot: null, score_numeric: null, score_predicate: baseScore >= 85 ? 'Sangat Baik' : 'Baik', pass_status: null },
  ];
  if (['jilid_4', 'jilid_5', 'jilid_6', 'alquran', 'ghorib', 'tajwid', 'tahfidz'].includes(level)) {
    items.splice(2, 0, {
      id: `${reportId}_i19`,
      report_card_id: reportId,
      subject_id: 'sub_ummi_tajwid',
      category_snapshot: 'ummi_reading',
      subject_name_snapshot: 'Penerapan Tajwid',
      scoring_type_snapshot: 'numeric',
      kkm_snapshot: 75,
      score_numeric: clamp(baseScore - 1),
      score_predicate: pred(clamp(baseScore - 1)),
      pass_status: null,
    });
  }
  return items;
}

export function buildSeedReports(): { cards: ReportCard[]; items: ReportCardItem[] } {
  const cards: ReportCard[] = [];
  const items: ReportCardItem[] = [];

  const statusPlan: Record<string, 'locked' | 'submitted' | 'draft'> = {
    stu_01: 'locked',     // KMRZ -> locked!
    stu_02: 'draft',      // BWTP -> draft! (hidden on /pantau)
    stu_03: 'submitted',
    stu_04: 'locked',
    stu_05: 'submitted',
    stu_06: 'locked',
    stu_07: 'submitted',
    stu_08: 'draft',
    stu_09: 'locked',
    stu_10: 'draft',
    stu_11: 'submitted',
    stu_12: 'locked',
    stu_13: 'locked',
    stu_14: 'submitted',
    stu_15: 'locked',
    stu_17: 'locked',
    stu_19: 'locked',
    stu_20: 'locked',
    stu_21: 'locked',
    stu_22: 'submitted',
    stu_23: 'locked',
    stu_24: 'locked',
  };

  SEED_STUDENTS.forEach((stu, idx) => {
    const status = statusPlan[stu.id];
    if (!status) return;
    const rcId = `rc_${stu.id}_2026_ganjil`;
    const baseScore = 80 + ((idx * 5) % 14);
    cards.push({
      id: rcId,
      student_id: stu.id,
      group_id: stu.group_id,
      period_id: 'per_2026_ganjil',
      start_level: stu.start_level,
      start_page: stu.start_page,
      end_level: stu.end_level,
      end_page: stu.end_page,
      last_promotion_date: stu.id === 'stu_01' ? '2026-09-15' : stu.id === 'stu_08' ? '2026-10-12' : null,
      teacher_note:
        stu.id === 'stu_01'
          ? 'Alhamdulillah, Ananda Ahmad Fathan menunjukkan semangat belajar yang sangat baik sepanjang semester ini. Setelah naik dari Pra-TK ke Jilid 1, bacaan huruf dan harakatnya semakin mantap serta rajin menyetorkan hafalan doa harian dan surat pendek. Mohon orang tua terus mendampingi muraja\'ah 10–15 menit setiap hari di rumah agar keberkahan dan kelancarannya semakin meningkat.'
          : 'Alhamdulillah, perkembangan mengaji Ananda terus meningkat dengan baik. Pertahankan kedisiplinan hadir dan semangat mengulang bacaan di rumah bersama orang tua.',
      status,
      delivery_status: stu.id === 'stu_01' || stu.id === 'stu_06' ? 'sudah_dikirim' : 'belum_dikirim',
      delivered_at: stu.id === 'stu_01' || stu.id === 'stu_06' ? '2026-12-23T07:30:00Z' : null,
      locked_by: status === 'locked' ? 'prof_admin' : null,
      locked_at: status === 'locked' ? '2026-12-22T15:00:00Z' : null,
      updated_at: '2026-12-22T15:00:00Z',
    });
    items.push(...makeReportItems(rcId, baseScore, stu.end_level));
  });

  return { cards, items };
}

export const SEED_PPDB: PpdbApplication[] = [
  { id: 'ppdb_01', registration_no: 'PPDB-2026-001', child_name: 'Firas Al-Ghifari', birth_date: '2019-05-12', gender: 'L', guardian_name: 'Bpk. Kurnia Sandi', guardian_wa: '081222220001', address: 'Jl. Melati Barat No. 4', attachment_path: 'ppdb/akta_firas.pdf', document_verified: true, placement_test_note: 'Sudah mengenal sebagian huruf hijaiyah berharakat fathah.', recommended_level: 'pra_tk', assigned_group_id: 'grp_pra_tk', status: 'tes', converted_student_id: null, created_at: '2026-12-18T08:00:00Z' },
  { id: 'ppdb_02', registration_no: 'PPDB-2026-002', child_name: 'Nayla Az-Zahra', birth_date: '2018-03-20', gender: 'P', guardian_name: 'Ibu Mega Puspita', guardian_wa: '081222220002', address: 'Jl. Kenanga Timur No. 11', attachment_path: 'ppdb/kk_nayla.pdf', document_verified: true, placement_test_note: 'Lancar Pra-TK, direkomendasikan mulai Jilid 1.', recommended_level: 'jilid_1', assigned_group_id: 'grp_jilid_1a', status: 'verifikasi', converted_student_id: null, created_at: '2026-12-19T09:15:00Z' },
  { id: 'ppdb_03', registration_no: 'PPDB-2026-003', child_name: 'Haziq Mu\'tasim', birth_date: '2017-08-14', gender: 'L', guardian_name: 'Bpk. Reza Pahlevi', guardian_wa: '081222220003', address: 'Jl. Mawar Blok C2', attachment_path: null, document_verified: false, placement_test_note: null, recommended_level: null, assigned_group_id: null, status: 'baru', converted_student_id: null, created_at: '2026-12-20T10:30:00Z' },
  { id: 'ppdb_04', registration_no: 'PPDB-2026-004', child_name: 'Afifah Ramadhani', birth_date: '2016-11-02', gender: 'P', guardian_name: 'Ibu Dian Permata', guardian_wa: '081222220004', address: 'Jl. Anggrek No. 18', attachment_path: 'ppdb/berkas_afifah.pdf', document_verified: true, placement_test_note: 'Bacaan bersambung baik, cocok masuk Jilid 2.', recommended_level: 'jilid_2', assigned_group_id: 'grp_jilid_2a', status: 'tes', converted_student_id: null, created_at: '2026-12-21T13:00:00Z' },
  { id: 'ppdb_05', registration_no: 'PPDB-2026-005', child_name: 'Zaki Mubarak', birth_date: '2019-01-09', gender: 'L', guardian_name: 'Bpk. Agung Prasetyo', guardian_wa: '081222220005', address: 'Jl. Dahlia No. 2', attachment_path: 'ppdb/akta_zaki.pdf', document_verified: false, placement_test_note: null, recommended_level: null, assigned_group_id: null, status: 'baru', converted_student_id: null, created_at: '2026-12-22T14:20:00Z' },
];

export function buildSeedInfaq(): InfaqPayment[] {
  const rows: InfaqPayment[] = [];
  let seq = 1;
  // Bulan November 2026 & Desember 2026
  [11, 12].forEach((month) => {
    SEED_STUDENTS.forEach((stu, idx) => {
      const isPaid =
        stu.id === 'stu_01'
          ? true
          : month === 11
            ? idx % 7 !== 0
            : idx % 5 !== 0; // ~80% lunas di Desember 2026
      const receiptNo = isPaid
        ? `KWT/2026/${String(month).padStart(2, '0')}/${String(seq++).padStart(4, '0')}`
        : null;
      rows.push({
        id: `inf_${stu.id}_2026_${month}`,
        student_id: stu.id,
        month,
        year: 2026,
        amount: stu.monthly_infaq_amount,
        status: isPaid ? 'lunas' : 'belum_lunas',
        paid_at: isPaid ? `2026-${String(month).padStart(2, '0')}-${String(5 + (idx % 12)).padStart(2, '0')}T09:00:00Z` : null,
        receipt_number: receiptNo,
        recorded_by: isPaid ? 'prof_admin' : null,
        note: isPaid ? 'Pembayaran infaq bulanan (data fiktif).' : null,
      });
    });
  });
  return rows;
}

export const SEED_DOCUMENTS: TpqDocument[] = [
  { id: 'doc_01', doc_number: 1, category: 'profil', title: 'Profil Lengkap TPQ ALHIDAYAH', description: 'Sejarah, visi misi, kurikulum Metode Ummi, sarana prasarana, dan data capaian lembaga.', file_path: null, version_label: 'v1.2', updated_by: 'prof_admin', updated_at: '2026-08-01T08:00:00Z' },
  { id: 'doc_02', doc_number: 2, category: 'profil', title: 'Profil Singkat TPQ ALHIDAYAH', description: 'Ringkasan 1–2 halaman untuk brosur wali santri, proposal, dan perkenalan lembaga.', file_path: null, version_label: 'v1.1', updated_by: 'prof_admin', updated_at: '2026-08-01T08:00:00Z' },
  { id: 'doc_03', doc_number: 3, category: 'organisasi', title: 'Struktur Organisasi & Jobdesk', description: 'Bagan kepengurusan yayasan, kepala TPQ, koordinator Ummi, ustadz/ah, dan tata usaha.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-02T08:00:00Z' },
  { id: 'doc_04', doc_number: 4, category: 'sop', title: 'SOP Pendaftaran Santri Baru (PPDB)', description: 'Alur registrasi, verifikasi berkas, tes penempatan jilid, dan penerbitan kode unik wali.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-03T08:00:00Z' },
  { id: 'doc_05', doc_number: 5, category: 'sop', title: 'SOP Pembelajaran Metode Ummi', description: 'Tahapan pembukaan, appersepsi, penanaman konsep, pemahaman, latihan, dan penutup.', file_path: null, version_label: 'v1.3', updated_by: 'prof_admin', updated_at: '2026-08-03T08:00:00Z' },
  { id: 'doc_06', doc_number: 6, category: 'sop', title: 'SOP Presensi & Kedisiplinan', description: 'Prosedur pencatatan hadir/sakit/izin/alfa serta tindak lanjut ketidakhadiran beruntun.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-03T08:00:00Z' },
  { id: 'doc_07', doc_number: 7, category: 'sop', title: 'SOP Evaluasi & Munaqosyah', description: 'Standar penilaian tengah/akhir semester dan mekanisme pengujian Munaqosyah.', file_path: null, version_label: 'v1.1', updated_by: 'prof_admin', updated_at: '2026-08-04T08:00:00Z' },
  { id: 'doc_08', doc_number: 8, category: 'sop', title: 'SOP Kenaikan Jilid', description: 'Kriteria pengajuan tes naik jilid oleh pengajar, verifikasi penguji, dan penerbitan sertifikat.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-04T08:00:00Z' },
  { id: 'doc_09', doc_number: 9, category: 'sop', title: 'SOP Keuangan & Infaq/SPP', description: 'Penetapan nominal, pencatatan pembayaran, penerbitan kuitansi bernomor, dan rekap bulanan.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-05T08:00:00Z' },
  { id: 'doc_10', doc_number: 10, category: 'sop', title: 'SOP SDM & Pembinaan Pengajar', description: 'Rekrutmen ustadz/ah, sertifikasi guru Ummi, jadwal mengajar, dan evaluasi berkala.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-05T08:00:00Z' },
  { id: 'doc_11', doc_number: 11, category: 'sop', title: 'SOP Pengarsipan & Backup Data', description: 'Tata kelola arsip digital, penamaan dokumen, retensi rapor, dan backup berkala.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-06T08:00:00Z' },
  { id: 'doc_12', doc_number: 12, category: 'sop', title: 'SOP Hubungan Wali Santri', description: 'Etika komunikasi, distribusi rapor, serta penanganan masukan dan konsultasi orang tua.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-06T08:00:00Z' },
  { id: 'doc_13', doc_number: 13, category: 'sop', title: 'SOP Pengajuan Izin Operasional Kemenag', description: 'Panduan kelengkapan berkas, verifikasi lapangan, dan perpanjangan izin operasional TPQ.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-07T08:00:00Z' },
  { id: 'doc_14', doc_number: 14, category: 'formulir_kemenag', title: 'Formulir Kemenag — Pendataan Lembaga', description: 'Template data identitas lembaga, NPSN/NSPP, alamat, dan status tanah/gedung TPQ.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-10T08:00:00Z' },
  { id: 'doc_15', doc_number: 15, category: 'formulir_kemenag', title: 'Formulir Kemenag — Pendataan Pengajar', description: 'Format rekap biodata, pendidikan terakhir, sertifikasi Ummi, dan beban mengajar.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-10T08:00:00Z' },
  { id: 'doc_16', doc_number: 16, category: 'formulir_kemenag', title: 'Formulir Kemenag — Pendataan Santri', description: 'Format rekap NIS, nama, tanggal lahir, jenis kelamin, dan data wali untuk pelaporan.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-08-10T08:00:00Z' },
  { id: 'doc_17', doc_number: 17, category: 'undangan', title: 'Template Undangan Rapat Rutin', description: 'Format surat undangan rapat koordinasi bulanan pengajar dan evaluasi pembelajaran.', file_path: null, version_label: 'v1.0', updated_by: 'prof_admin', updated_at: '2026-12-15T08:00:00Z' },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_01',
    title: 'Rapat Koordinasi & Evaluasi Semester Ganjil',
    body: 'Mohon seluruh Ustadz/ah hadir pada Sabtu, 26 Desember 2026 pukul 16.00 WIB di Aula Utama untuk finalisasi nilai rapor dan persiapan pembagian laporan kepada wali santri.',
    event_date: '2026-12-26T09:00:00Z',
    target_role: 'guru',
    is_active: true,
    created_by: 'prof_admin',
    created_at: '2026-12-20T08:00:00Z',
  },
  {
    id: 'ann_02',
    title: 'Pengumpulan Pengajuan Kenaikan Jilid',
    body: 'Batas akhir pengajuan tes kenaikan jilid periode Desember adalah Kamis pukul 17.30 WIB melalui aplikasi Guru.',
    event_date: '2026-12-24T10:30:00Z',
    target_role: 'all',
    is_active: true,
    created_by: 'prof_admin',
    created_at: '2026-12-21T08:00:00Z',
  },
];

export const SEED_SETTINGS: InstitutionSettings = {
  id: 1,
  name: 'TPQ ALHIDAYAH',
  address: 'Jl. Melati No. 12, Kel. Sukamaju, Kec. Harapan Baru, Kota Demo',
  phone: '0812-0000-0001',
  letterhead_text: 'YAYASAN PENDIDIKAN AL-HIDAYAH • TAMAN PENDIDIKAN AL-QUR\'AN (METODE UMMI)',
  logo_path: null,
  letterhead_path: null,
  headmaster_name: 'H. Sulaiman',
  headmaster_signature_path: null,
  stamp_path: null,
  require_birthdate_check: false,
  updated_at: '2026-12-20T08:00:00Z',
};

export const SEED_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud_01',
    actor_id: 'prof_admin',
    actor_name: 'H. Sulaiman',
    action: 'report_lock',
    target_table: 'report_cards',
    target_id: 'rc_stu_01_2026_ganjil',
    old_data: { status: 'submitted' },
    new_data: { status: 'locked' },
    created_at: '2026-12-22T15:00:00Z',
  },
  {
    id: 'aud_02',
    actor_id: 'prof_admin',
    actor_name: 'H. Sulaiman',
    action: 'infaq_paid',
    target_table: 'infaq_payments',
    target_id: 'inf_stu_01_2026_12',
    old_data: { status: 'belum_lunas' },
    new_data: { status: 'lunas', amount: 50000 },
    created_at: '2026-12-05T09:00:00Z',
  },
];
