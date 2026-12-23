export type UserRole = 'admin' | 'guru';
export type PortalRole = UserRole | 'wali';

export type UmmiLevel =
  | 'pra_tk'
  | 'jilid_1'
  | 'jilid_2'
  | 'jilid_3'
  | 'jilid_4'
  | 'jilid_5'
  | 'jilid_6'
  | 'alquran'
  | 'ghorib'
  | 'tajwid'
  | 'tahfidz';

export type ProgressTrack =
  | 'ummi_reading'
  | 'daily_prayer'
  | 'tahfidz'
  | 'worship_practice';

export type SubjectCategory =
  | 'ummi_reading'
  | 'tahfidz'
  | 'daily_prayer'
  | 'dinniyah'
  | 'worship_practice'
  | 'character';

export type ScoringType = 'numeric' | 'pass_fail' | 'predicate';
export type AttendanceStatus = 'hadir' | 'sakit' | 'izin' | 'alfa';
export type LogQuality = 'lanjut' | 'mengulang';
export type StudentStatus = 'aktif' | 'lulus' | 'keluar';
export type PromotionStatus = 'pending' | 'passed' | 'retry';
export type ReportStatus = 'draft' | 'submitted' | 'locked';
export type DeliveryStatus = 'belum_dikirim' | 'sudah_dikirim';
export type PpdbStatus = 'baru' | 'verifikasi' | 'tes' | 'diterima' | 'ditolak';
export type InfaqStatus = 'lunas' | 'belum_lunas';
export type TpqDocCategory =
  | 'profil'
  | 'organisasi'
  | 'sop'
  | 'formulir_kemenag'
  | 'undangan';
export type AnnouncementTarget = 'all' | 'guru' | 'admin';
export type Gender = 'L' | 'P';

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  phone_wa: string | null;
  is_examiner: boolean;
  signature_path: string | null;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export interface AcademicPeriod {
  id: string;
  name: string;
  semester: 'ganjil' | 'genap';
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export interface Group {
  id: string;
  period_id: string;
  name: string;
  level: UmmiLevel;
  teacher_id: string | null;
  schedule_text: string | null;
  room_name: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  nis: string;
  full_name: string;
  birth_date: string | null;
  gender: Gender;
  guardian_name: string | null;
  guardian_wa: string | null;
  address: string | null;
  group_id: string | null;
  active_tracks: ProgressTrack[];
  status: StudentStatus;
  monthly_infaq_amount: number;
  access_code_hash: string | null;
  access_code_active: boolean;
  access_code_updated_at: string;
  created_at: string;
}

/** Student DTO aman untuk UI Admin/Guru (tanpa ekspos hash kode unik) */
export type SafeStudent = Omit<Student, 'access_code_hash'> & {
  has_access_code: boolean;
  group_name?: string | null;
  group_level?: UmmiLevel | null;
  teacher_name?: string | null;
  latest_level?: UmmiLevel | null;
  latest_page?: number | null;
  today_attendance?: AttendanceStatus | null;
  today_logs_count?: number;
  today_summary?: string | null;
};

export interface MasterSubject {
  id: string;
  category: SubjectCategory;
  name: string;
  applicable_levels: UmmiLevel[] | null;
  scoring_type: ScoringType;
  kkm: number | null;
  sort_order: number;
  is_active: boolean;
}

export interface Attendance {
  id: string;
  student_id: string;
  group_id: string;
  period_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  recorded_by: string | null;
}

export interface DailyProgressLog {
  id: string;
  student_id: string;
  log_date: string;
  track_type: ProgressTrack;
  level: UmmiLevel | null;
  page_start: number | null;
  page_end: number | null;
  subject_id: string | null;
  verse_range: string | null;
  quality: LogQuality;
  note: string | null;
  recorded_by: string | null;
  created_at: string;
  subject_name?: string | null;
  student_name?: string | null;
  recorder_name?: string | null;
}

export interface LevelPromotion {
  id: string;
  student_id: string;
  from_level: UmmiLevel;
  to_level: UmmiLevel;
  proposed_date: string;
  exam_date: string | null;
  examiner_id: string | null;
  status: PromotionStatus;
  certificate_number: string | null;
  certificate_issued_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  student_name?: string | null;
  student_nis?: string | null;
  group_name?: string | null;
  examiner_name?: string | null;
}

export interface ReportCardItem {
  id: string;
  report_card_id: string;
  subject_id: string | null;
  category_snapshot: SubjectCategory;
  subject_name_snapshot: string;
  scoring_type_snapshot: ScoringType;
  kkm_snapshot: number | null;
  score_numeric: number | null;
  score_predicate: string | null;
  pass_status: 'lulus' | 'belum_lulus' | null;
}

export interface ReportCard {
  id: string;
  student_id: string;
  group_id: string;
  period_id: string;
  start_level: UmmiLevel | null;
  start_page: number | null;
  end_level: UmmiLevel | null;
  end_page: number | null;
  last_promotion_date: string | null;
  teacher_note: string | null;
  status: ReportStatus;
  delivery_status: DeliveryStatus;
  delivered_at: string | null;
  locked_by: string | null;
  locked_at: string | null;
  updated_at: string;
  items?: ReportCardItem[];
}

export interface ReportCardDetail extends ReportCard {
  student_name: string;
  student_nis: string;
  student_gender: Gender;
  guardian_name: string | null;
  guardian_wa: string | null;
  group_name: string;
  group_level: UmmiLevel;
  teacher_name: string;
  teacher_signature_path: string | null;
  period_name: string;
  period_semester: 'ganjil' | 'genap';
  attendance_summary: {
    hadir: number;
    sakit: number;
    izin: number;
    alfa: number;
  };
  average_score: number | null;
  items: ReportCardItem[];
}

export interface PpdbApplication {
  id: string;
  registration_no: string;
  child_name: string;
  birth_date: string | null;
  gender: Gender;
  guardian_name: string;
  guardian_wa: string;
  address: string | null;
  attachment_path: string | null;
  document_verified: boolean;
  placement_test_note: string | null;
  recommended_level: UmmiLevel | null;
  assigned_group_id: string | null;
  status: PpdbStatus;
  converted_student_id: string | null;
  created_at: string;
}

export interface InfaqPayment {
  id: string;
  student_id: string;
  month: number;
  year: number;
  amount: number;
  status: InfaqStatus;
  paid_at: string | null;
  receipt_number: string | null;
  recorded_by: string | null;
  note: string | null;
  student_name?: string | null;
  student_nis?: string | null;
  group_name?: string | null;
  guardian_name?: string | null;
  guardian_wa?: string | null;
}

export interface TpqDocument {
  id: string;
  doc_number: number;
  category: TpqDocCategory;
  title: string;
  description: string | null;
  file_path: string | null;
  version_label: string;
  updated_by: string | null;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  event_date: string | null;
  target_role: AnnouncementTarget;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface InstitutionSettings {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  letterhead_text: string | null;
  logo_path: string | null;
  letterhead_path: string | null;
  headmaster_name: string | null;
  headmaster_signature_path: string | null;
  stamp_path: string | null;
  require_birthdate_check: boolean;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name?: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

/** Payload publik aman untuk portal Wali Santri (/pantau) */
export interface WaliPortalData {
  student: {
    id: string;
    nis: string;
    full_name: string;
    gender: Gender;
    status: StudentStatus;
    active_tracks: ProgressTrack[];
    group_name: string;
    group_level: UmmiLevel;
    teacher_name: string;
  };
  period: {
    id: string;
    name: string;
    semester: 'ganjil' | 'genap';
  };
  latestReading: {
    level: UmmiLevel;
    page_start: number | null;
    page_end: number | null;
    quality: LogQuality;
    log_date: string;
  } | null;
  latestPrayer: {
    subject_name: string;
    quality: LogQuality;
    log_date: string;
  } | null;
  latestTahfidz: {
    subject_name: string;
    verse_range: string | null;
    quality: LogQuality;
    log_date: string;
  } | null;
  attendanceSummary: {
    hadir: number;
    sakit: number;
    izin: number;
    alfa: number;
    total: number;
    percentage: number;
  };
  currentInfaq: {
    month: number;
    year: number;
    amount: number;
    status: InfaqStatus;
    paid_at: string | null;
  } | null;
  readingLogs: DailyProgressLog[];
  prayerLogs: DailyProgressLog[];
  tahfidzLogs: DailyProgressLog[];
  worshipLogs: DailyProgressLog[];
  lockedReports: Array<{
    id: string;
    period_id: string;
    period_name: string;
    period_semester: 'ganjil' | 'genap';
    start_level: UmmiLevel | null;
    start_page: number | null;
    end_level: UmmiLevel | null;
    end_page: number | null;
    last_promotion_date: string | null;
    teacher_note: string | null;
    locked_at: string | null;
    attendance_summary: { hadir: number; sakit: number; izin: number; alfa: number };
    items: ReportCardItem[];
    average_score: number | null;
  }>;
  hasPendingReport: boolean;
  certificates: Array<{
    id: string;
    from_level: UmmiLevel;
    to_level: UmmiLevel;
    exam_date: string | null;
    certificate_number: string | null;
    certificate_issued_at: string | null;
  }>;
}

export interface SessionUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  is_examiner: boolean;
  must_change_password: boolean;
}

export interface AdminDashboardStats {
  activePeriod: AcademicPeriod;
  totalActiveStudents: number;
  totalTeachers: number;
  totalGroups: number;
  infaqPaidCount: number;
  infaqTotalCount: number;
  infaqPaidPercentage: number;
  infaqPaidAmount: number;
  infaqTargetAmount: number;
  levelDistribution: Array<{ level: UmmiLevel; label: string; count: number }>;
  monthlyAttendance: Array<{ month: string; hadir: number; izin: number; sakit: number; alfa: number; rate: number }>;
  reportProgressByGroup: Array<{
    group_id: string;
    group_name: string;
    level: UmmiLevel;
    teacher_name: string;
    total_students: number;
    belum_mulai: number;
    draft: number;
    submitted: number;
    locked: number;
    completion_pct: number;
  }>;
  pendingPromotions: LevelPromotion[];
  recentAnnouncements: Announcement[];
}
