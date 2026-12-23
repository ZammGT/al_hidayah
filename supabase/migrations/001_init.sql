-- ============================================================================
-- TPQ ALHIDAYAH (Metode Ummi) — Skema Database PostgreSQL Lengkap + RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profil Admin & Guru (terhubung ke Supabase Auth)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL CHECK (username ~ '^[a-z0-9._-]{3,32}$'),
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'guru')),
  phone_wa TEXT,
  is_examiner BOOLEAN NOT NULL DEFAULT false,
  signature_path TEXT,                 -- bucket: private-assets
  is_active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tahun Ajaran / Semester
CREATE TABLE IF NOT EXISTS academic_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,                  -- cth: "2026/2027"
  semester TEXT NOT NULL CHECK (semester IN ('ganjil', 'genap')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false
);

-- 3. Kelompok / Kelas Ummi
CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id UUID REFERENCES academic_periods(id),
  name TEXT NOT NULL,                  -- cth: "Jilid 1A"
  level TEXT NOT NULL CHECK (level IN (
    'pra_tk','jilid_1','jilid_2','jilid_3','jilid_4','jilid_5','jilid_6',
    'alquran','ghorib','tajwid','tahfidz'
  )),
  teacher_id UUID REFERENCES profiles(id),
  schedule_text TEXT,
  room_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Santri (+ Hash Kode Unik 4 Huruf & Preset Track Setoran)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nis TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  birth_date DATE,
  gender TEXT CHECK (gender IN ('L', 'P')),
  guardian_name TEXT,
  guardian_wa TEXT,
  address TEXT,
  group_id UUID REFERENCES groups(id),
  active_tracks TEXT[] NOT NULL DEFAULT ARRAY['ummi_reading'],
  -- nilai yang valid: 'ummi_reading', 'daily_prayer', 'tahfidz', 'worship_practice'
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'lulus', 'keluar')),
  monthly_infaq_amount INT NOT NULL DEFAULT 0,
  access_code_hash TEXT UNIQUE,        -- HMAC-SHA256(code, ACCESS_CODE_PEPPER)
  access_code_active BOOLEAN NOT NULL DEFAULT true,
  access_code_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Master Materi Dinamis
CREATE TABLE IF NOT EXISTS master_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN (
    'ummi_reading','tahfidz','daily_prayer','dinniyah','worship_practice','character'
  )),
  name TEXT NOT NULL,
  applicable_levels TEXT[],            -- NULL/kosong = semua tingkatan
  scoring_type TEXT NOT NULL CHECK (scoring_type IN ('numeric','pass_fail','predicate')),
  kkm INT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 6. Presensi Harian
CREATE TABLE IF NOT EXISTS attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES groups(id),
  period_id UUID NOT NULL REFERENCES academic_periods(id),
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'sakit', 'izin', 'alfa')),
  recorded_by UUID REFERENCES profiles(id),
  UNIQUE (student_id, attendance_date)
);

-- 7. Log Setoran Harian Modular
CREATE TABLE IF NOT EXISTS daily_progress_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  track_type TEXT NOT NULL CHECK (track_type IN (
    'ummi_reading','daily_prayer','tahfidz','worship_practice'
  )),
  level TEXT,
  page_start INT,
  page_end INT,
  subject_id UUID REFERENCES master_subjects(id),
  verse_range TEXT,
  quality TEXT NOT NULL CHECK (quality IN ('lanjut', 'mengulang')),
  note TEXT,
  recorded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Pengajuan Kenaikan Jilid / Munaqosyah
CREATE TABLE IF NOT EXISTS level_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  from_level TEXT NOT NULL,
  to_level TEXT NOT NULL,
  proposed_date DATE NOT NULL,
  exam_date DATE,
  examiner_id UUID REFERENCES profiles(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'retry')),
  certificate_number TEXT UNIQUE,
  certificate_issued_at TIMESTAMPTZ,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Rapor Semester & Snapshot Detail Nilai
CREATE TABLE IF NOT EXISTS report_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES groups(id),
  period_id UUID NOT NULL REFERENCES academic_periods(id),
  start_level TEXT,
  start_page INT,
  end_level TEXT,
  end_page INT,
  last_promotion_date DATE,
  teacher_note TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'locked')),
  delivery_status TEXT NOT NULL DEFAULT 'belum_dikirim' CHECK (delivery_status IN ('belum_dikirim', 'sudah_dikirim')),
  delivered_at TIMESTAMPTZ,
  locked_by UUID REFERENCES profiles(id),
  locked_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, period_id)
);

CREATE TABLE IF NOT EXISTS report_card_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_card_id UUID NOT NULL REFERENCES report_cards(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES master_subjects(id),
  category_snapshot TEXT NOT NULL,
  subject_name_snapshot TEXT NOT NULL,
  scoring_type_snapshot TEXT NOT NULL,
  kkm_snapshot INT,
  score_numeric NUMERIC(5,2),
  score_predicate TEXT,
  pass_status TEXT CHECK (pass_status IN ('lulus', 'belum_lulus'))
);

-- 10. Pendaftaran Santri Baru (PPDB)
CREATE TABLE IF NOT EXISTS ppdb_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_no TEXT UNIQUE NOT NULL,
  child_name TEXT NOT NULL,
  birth_date DATE,
  gender TEXT CHECK (gender IN ('L', 'P')),
  guardian_name TEXT NOT NULL,
  guardian_wa TEXT NOT NULL,
  address TEXT,
  attachment_path TEXT,                -- bucket: private-assets
  document_verified BOOLEAN NOT NULL DEFAULT false,
  placement_test_note TEXT,
  recommended_level TEXT,
  assigned_group_id UUID REFERENCES groups(id),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'verifikasi', 'tes', 'diterima', 'ditolak')),
  converted_student_id UUID REFERENCES students(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Keuangan (Infaq / SPP)
CREATE TABLE IF NOT EXISTS infaq_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  month SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year SMALLINT NOT NULL,
  amount INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'belum_lunas' CHECK (status IN ('lunas', 'belum_lunas')),
  paid_at TIMESTAMPTZ,
  receipt_number TEXT UNIQUE,
  recorded_by UUID REFERENCES profiles(id),
  note TEXT,
  UNIQUE (student_id, month, year)
);

-- 12. Pusat 17 Dokumen Paket TPQ
CREATE TABLE IF NOT EXISTS tpq_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_number SMALLINT UNIQUE NOT NULL CHECK (doc_number BETWEEN 1 AND 17),
  category TEXT NOT NULL CHECK (category IN ('profil','organisasi','sop','formulir_kemenag','undangan')),
  title TEXT NOT NULL,
  description TEXT,
  file_path TEXT,                      -- bucket: private-assets
  version_label TEXT NOT NULL DEFAULT 'v1.0',
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Pengumuman & Undangan Rapat Rutin
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  event_date TIMESTAMPTZ,
  target_role TEXT NOT NULL DEFAULT 'guru' CHECK (target_role IN ('all', 'guru', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Pengaturan Lembaga (Singleton)
CREATE TABLE IF NOT EXISTS institution_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'TPQ ALHIDAYAH',
  address TEXT,
  phone TEXT,
  letterhead_text TEXT,
  logo_path TEXT,                      -- bucket: public-assets
  letterhead_path TEXT,                -- bucket: public-assets
  headmaster_name TEXT,
  headmaster_signature_path TEXT,      -- bucket: private-assets
  stamp_path TEXT,                     -- bucket: private-assets
  require_birthdate_check BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Indeks Pendukung Performa
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_groups_teacher ON groups(teacher_id);
CREATE INDEX IF NOT EXISTS idx_students_group ON students(group_id);
CREATE INDEX IF NOT EXISTS idx_attendances_group_date ON attendances(group_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_progress_student_date ON daily_progress_logs(student_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_report_cards_group_period ON report_cards(group_id, period_id);
CREATE INDEX IF NOT EXISTS idx_report_items_card ON report_card_items(report_card_id);
CREATE INDEX IF NOT EXISTS idx_infaq_period ON infaq_payments(year, month, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- ============================================================================
-- Helper Security Functions
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_guru()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'guru'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.teaches_group(target_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = target_group_id
      AND g.teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.teaches_student(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.groups g ON g.id = s.group_id
    WHERE s.id = target_student_id
      AND g.teacher_id = auth.uid()
  );
$$;

-- ============================================================================
-- Aktifkan RLS di Seluruh 15 Tabel
-- ============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_progress_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE level_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_card_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ppdb_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE infaq_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tpq_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE institution_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Policies: profiles
-- ============================================================================
CREATE POLICY "profiles_admin_all" ON profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_self_read" ON profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_self_update_password_flag" ON profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

-- ============================================================================
-- Policies: academic_periods
-- ============================================================================
CREATE POLICY "periods_admin_all" ON academic_periods
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "periods_guru_read" ON academic_periods
  FOR SELECT TO authenticated
  USING (public.is_active_guru());

-- ============================================================================
-- Policies: groups
-- ============================================================================
CREATE POLICY "groups_admin_all" ON groups
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "groups_guru_read_own" ON groups
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND teacher_id = auth.uid());

-- ============================================================================
-- Policies: students (Tidak ada policy anon/public)
-- ============================================================================
CREATE POLICY "students_admin_all" ON students
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "students_guru_read_own" ON students
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND public.teaches_group(group_id));

-- ============================================================================
-- Policies: master_subjects
-- ============================================================================
CREATE POLICY "subjects_admin_all" ON master_subjects
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "subjects_guru_read" ON master_subjects
  FOR SELECT TO authenticated
  USING (public.is_active_guru());

-- ============================================================================
-- Policies: attendances
-- ============================================================================
CREATE POLICY "attendances_admin_all" ON attendances
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "attendances_guru_select_own" ON attendances
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND public.teaches_group(group_id));

CREATE POLICY "attendances_guru_insert_own" ON attendances
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_guru() AND public.teaches_group(group_id));

CREATE POLICY "attendances_guru_update_own" ON attendances
  FOR UPDATE TO authenticated
  USING (public.is_active_guru() AND public.teaches_group(group_id))
  WITH CHECK (public.is_active_guru() AND public.teaches_group(group_id));

-- ============================================================================
-- Policies: daily_progress_logs
-- ============================================================================
CREATE POLICY "progress_admin_all" ON daily_progress_logs
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "progress_guru_select_own" ON daily_progress_logs
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND public.teaches_student(student_id));

CREATE POLICY "progress_guru_insert_own" ON daily_progress_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_guru() AND public.teaches_student(student_id));

CREATE POLICY "progress_guru_update_own" ON daily_progress_logs
  FOR UPDATE TO authenticated
  USING (public.is_active_guru() AND public.teaches_student(student_id))
  WITH CHECK (public.is_active_guru() AND public.teaches_student(student_id));

-- ============================================================================
-- Policies: level_promotions
-- ============================================================================
CREATE POLICY "promotions_admin_all" ON level_promotions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "promotions_guru_select_own" ON level_promotions
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND public.teaches_student(student_id));

CREATE POLICY "promotions_guru_insert_own" ON level_promotions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_guru()
    AND public.teaches_student(student_id)
    AND status = 'pending'
  );

-- ============================================================================
-- Policies: report_cards (Guru DILARANG mengubah baris berstatus 'locked')
-- ============================================================================
CREATE POLICY "reports_admin_all" ON report_cards
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "reports_guru_select_own" ON report_cards
  FOR SELECT TO authenticated
  USING (public.is_active_guru() AND public.teaches_group(group_id));

CREATE POLICY "reports_guru_insert_own" ON report_cards
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_guru()
    AND public.teaches_group(group_id)
    AND status IN ('draft', 'submitted')
  );

CREATE POLICY "reports_guru_update_unlocked" ON report_cards
  FOR UPDATE TO authenticated
  USING (
    public.is_active_guru()
    AND public.teaches_group(group_id)
    AND status <> 'locked'
  )
  WITH CHECK (
    public.is_active_guru()
    AND public.teaches_group(group_id)
    AND status IN ('draft', 'submitted')
  );

-- ============================================================================
-- Policies: report_card_items (Ikut terkunci bila parent report_card 'locked')
-- ============================================================================
CREATE POLICY "report_items_admin_all" ON report_card_items
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "report_items_guru_select_own" ON report_card_items
  FOR SELECT TO authenticated
  USING (
    public.is_active_guru() AND EXISTS (
      SELECT 1 FROM report_cards rc
      WHERE rc.id = report_card_items.report_card_id
        AND public.teaches_group(rc.group_id)
    )
  );

CREATE POLICY "report_items_guru_insert_unlocked" ON report_card_items
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_guru() AND EXISTS (
      SELECT 1 FROM report_cards rc
      WHERE rc.id = report_card_items.report_card_id
        AND public.teaches_group(rc.group_id)
        AND rc.status <> 'locked'
    )
  );

CREATE POLICY "report_items_guru_update_unlocked" ON report_card_items
  FOR UPDATE TO authenticated
  USING (
    public.is_active_guru() AND EXISTS (
      SELECT 1 FROM report_cards rc
      WHERE rc.id = report_card_items.report_card_id
        AND public.teaches_group(rc.group_id)
        AND rc.status <> 'locked'
    )
  )
  WITH CHECK (
    public.is_active_guru() AND EXISTS (
      SELECT 1 FROM report_cards rc
      WHERE rc.id = report_card_items.report_card_id
        AND public.teaches_group(rc.group_id)
        AND rc.status <> 'locked'
    )
  );

-- ============================================================================
-- Policies: ppdb_applications, infaq_payments, tpq_documents, audit_logs (Admin only)
-- ============================================================================
CREATE POLICY "ppdb_admin_all" ON ppdb_applications
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "infaq_admin_all" ON infaq_payments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "docs_admin_all" ON tpq_documents
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "audit_admin_read_insert" ON audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "audit_admin_insert" ON audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- ============================================================================
-- Policies: announcements
-- ============================================================================
CREATE POLICY "announcements_admin_all" ON announcements
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "announcements_guru_read" ON announcements
  FOR SELECT TO authenticated
  USING (
    public.is_active_guru()
    AND is_active = true
    AND target_role IN ('all', 'guru')
  );

-- ============================================================================
-- Policies: institution_settings
-- ============================================================================
CREATE POLICY "settings_admin_all" ON institution_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "settings_guru_read" ON institution_settings
  FOR SELECT TO authenticated
  USING (public.is_active_guru());

-- ============================================================================
-- Seed default singleton settings row
-- ============================================================================
INSERT INTO institution_settings (id, name, address, phone, letterhead_text, headmaster_name)
VALUES (
  1,
  'TPQ ALHIDAYAH',
  'Jl. Melati No. 12, Kel. Sukamaju, Kec. Harapan Baru',
  '0812-0000-0001',
  'YAYASAN PENDIDIKAN AL-HIDAYAH • TAMAN PENDIDIKAN AL-QUR''AN (METODE UMMI)',
  'H. Sulaiman'
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Catatan Storage Buckets (jalankan via Dashboard atau SQL Storage API):
-- 1. Bucket `public-assets`  (public = true):  logo TPQ & kop surat
-- 2. Bucket `private-assets` (public = false): TTD guru, TTD kepala TPQ, stempel,
--    berkas PPDB, dan 17 dokumen Paket TPQ (akses via signed URL berdurasi singkat).
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('public-assets', 'public-assets', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('private-assets', 'private-assets', false)
ON CONFLICT (id) DO NOTHING;
