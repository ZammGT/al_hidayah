import 'server-only';
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import {
  generateUniqueAccessCode,
  hashAccessCode,
  normalizeAccessCode,
  verifyAccessCodeHash,
} from '@/lib/access-code';
import {
  DEMO_CURRENT_DATE,
  DEMO_CURRENT_MONTH,
  DEMO_CURRENT_YEAR,
  UMMI_LEVELS,
  UMMI_LEVEL_LABEL,
  USERNAME_REGEX,
} from '@/lib/constants';
import {
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_DEMO_CREDENTIALS,
  SEED_DOCUMENTS,
  SEED_GROUPS,
  SEED_PERIODS,
  SEED_PPDB,
  SEED_PROFILES,
  SEED_PROGRESS_LOGS,
  SEED_PROMOTIONS,
  SEED_SETTINGS,
  SEED_SUBJECTS,
  buildSeedAttendances,
  buildSeedInfaq,
  buildSeedReports,
  buildSeedStudents,
} from '@/lib/mock-data';
import { normalizeUsername, numericPredicate, safeId } from '@/lib/utils';
import type {
  AcademicPeriod,
  AdminDashboardStats,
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
  ReportCardDetail,
  ReportCardItem,
  SafeStudent,
  SessionUser,
  Student,
  TpqDocument,
  UmmiLevel,
  UserRole,
  WaliPortalData,
} from '@/types/database';

interface MockCredential {
  profileId: string;
  salt: string;
  hashHex: string;
}

interface MockDatabase {
  profiles: Profile[];
  credentials: MockCredential[];
  periods: AcademicPeriod[];
  groups: Group[];
  groupTeacherIds: Record<string, string[]>;
  students: Student[];
  subjects: MasterSubject[];
  attendances: Attendance[];
  progressLogs: DailyProgressLog[];
  promotions: LevelPromotion[];
  reportCards: ReportCard[];
  reportCardItems: ReportCardItem[];
  ppdbApplications: PpdbApplication[];
  infaqPayments: InfaqPayment[];
  documents: TpqDocument[];
  announcements: Announcement[];
  settings: InstitutionSettings;
  auditLogs: AuditLog[];
  receiptCounter: number;
  certCounter: number;
  nisCounter: number;
  ppdbCounter: number;
}

const g = globalThis as typeof globalThis & { __tpqMockDb?: MockDatabase };

function hashPassword(password: string, salt?: string): { salt: string; hashHex: string } {
  const actualSalt = salt || randomBytes(16).toString('hex');
  const hashHex = scryptSync(password, actualSalt, 32).toString('hex');
  return { salt: actualSalt, hashHex };
}

function verifyPassword(password: string, salt: string, storedHex: string): boolean {
  const derived = scryptSync(password, salt, 32);
  const stored = Buffer.from(storedHex, 'hex');
  return derived.length === stored.length && timingSafeEqual(derived, stored);
}

function getDb(): MockDatabase {
  if (!g.__tpqMockDb) {
    const reports = buildSeedReports();
    const credentials: MockCredential[] = SEED_DEMO_CREDENTIALS.map((item) => {
      const hashed = hashPassword(item.password);
      return { profileId: item.profileId, salt: hashed.salt, hashHex: hashed.hashHex };
    });

    g.__tpqMockDb = {
      profiles: structuredClone(SEED_PROFILES),
      credentials,
      periods: structuredClone(SEED_PERIODS),
      groups: structuredClone(SEED_GROUPS),
      groupTeacherIds: Object.fromEntries(SEED_GROUPS.map((group) => [group.id, group.teacher_id ? [group.teacher_id] : []])),
      students: buildSeedStudents((code) => hashAccessCode(code)),
      subjects: structuredClone(SEED_SUBJECTS),
      attendances: buildSeedAttendances(),
      progressLogs: structuredClone(SEED_PROGRESS_LOGS),
      promotions: structuredClone(SEED_PROMOTIONS),
      reportCards: reports.cards,
      reportCardItems: reports.items,
      ppdbApplications: structuredClone(SEED_PPDB),
      infaqPayments: buildSeedInfaq(),
      documents: structuredClone(SEED_DOCUMENTS),
      announcements: structuredClone(SEED_ANNOUNCEMENTS),
      settings: structuredClone(SEED_SETTINGS),
      auditLogs: structuredClone(SEED_AUDIT_LOGS),
      receiptCounter: 100,
      certCounter: 3,
      nisCounter: 25,
      ppdbCounter: 6,
    };
  }
  g.__tpqMockDb.groupTeacherIds ??= Object.fromEntries(
    g.__tpqMockDb.groups.map((group) => [group.id, group.teacher_id ? [group.teacher_id] : []])
  );
  return g.__tpqMockDb;
}

function getGroupTeacherIds(db: MockDatabase, group: Group): string[] {
  return [...new Set([...(db.groupTeacherIds[group.id] ?? []), ...(group.teacher_id ? [group.teacher_id] : [])])];
}

function addAudit(
  actor: SessionUser | null,
  action: string,
  targetTable: string,
  targetId: string | null,
  oldData: Record<string, unknown> | null,
  newData: Record<string, unknown> | null
) {
  const db = getDb();
  db.auditLogs.unshift({
    id: safeId('aud'),
    actor_id: actor?.id ?? null,
    actor_name: actor?.full_name ?? 'Sistem',
    action,
    target_table: targetTable,
    target_id: targetId,
    old_data: oldData,
    new_data: newData,
    created_at: new Date().toISOString(),
  });
}

function getActivePeriodInternal(db: MockDatabase): AcademicPeriod {
  return db.periods.find((p) => p.is_active) ?? db.periods[db.periods.length - 1];
}

function toSafeStudent(db: MockDatabase, stu: Student, dateStr = DEMO_CURRENT_DATE): SafeStudent {
  const grp = db.groups.find((gr) => gr.id === stu.group_id);
  const teacher = grp?.teacher_id ? db.profiles.find((p) => p.id === grp.teacher_id) : null;
  const readingLogs = db.progressLogs
    .filter((l) => l.student_id === stu.id && l.track_type === 'ummi_reading')
    .sort((a, b) => (a.log_date === b.log_date ? b.created_at.localeCompare(a.created_at) : b.log_date.localeCompare(a.log_date)));
  const todayAtt = db.attendances.find((a) => a.student_id === stu.id && a.attendance_date === dateStr);
  const todayLogs = db.progressLogs.filter((l) => l.student_id === stu.id && l.log_date === dateStr);

  let todaySummary: string | null = null;
  if (todayLogs.length > 0) {
    const read = todayLogs.find((l) => l.track_type === 'ummi_reading');
    if (read) {
      const lvl = read.level ? UMMI_LEVEL_LABEL[read.level] : '';
      todaySummary = `${lvl} • Hal ${read.page_start ?? '-'} → ${read.page_end ?? '-'} (${read.quality === 'lanjut' ? 'Lanjut' : 'Mengulang'})`;
    } else {
      todaySummary = `${todayLogs.length} setoran tercatat`;
    }
  }

  const rest: Omit<Student, 'access_code_hash'> = {
    id: stu.id,
    nis: stu.nis,
    full_name: stu.full_name,
    birth_date: stu.birth_date,
    gender: stu.gender,
    guardian_name: stu.guardian_name,
    guardian_wa: stu.guardian_wa,
    address: stu.address,
    group_id: stu.group_id,
    active_tracks: [...stu.active_tracks],
    status: stu.status,
    monthly_infaq_amount: stu.monthly_infaq_amount,
    access_code_active: stu.access_code_active,
    access_code_updated_at: stu.access_code_updated_at,
    created_at: stu.created_at,
  };

  return {
    ...rest,
    has_access_code: Boolean(stu.access_code_hash),
    group_name: grp?.name ?? null,
    group_level: grp?.level ?? null,
    teacher_name: teacher?.full_name ?? null,
    latest_level: readingLogs[0]?.level ?? grp?.level ?? 'jilid_1',
    latest_page: readingLogs[0]?.page_end ?? 1,
    today_attendance: todayAtt?.status ?? null,
    today_logs_count: todayLogs.length,
    today_summary: todaySummary,
  };
}

function getAttendanceSummaryInternal(db: MockDatabase, studentId: string, periodId: string) {
  const rows = db.attendances.filter((a) => a.student_id === studentId && a.period_id === periodId);
  const hadir = rows.filter((r) => r.status === 'hadir').length;
  const sakit = rows.filter((r) => r.status === 'sakit').length;
  const izin = rows.filter((r) => r.status === 'izin').length;
  const alfa = rows.filter((r) => r.status === 'alfa').length;
  const total = rows.length;
  return {
    hadir,
    sakit,
    izin,
    alfa,
    total,
    percentage: total > 0 ? Math.round((hadir / total) * 100) : 100,
  };
}

function computeAverage(items: ReportCardItem[]): number | null {
  const numeric = items.filter((i) => i.scoring_type_snapshot === 'numeric' && typeof i.score_numeric === 'number');
  if (numeric.length === 0) return null;
  const sum = numeric.reduce((acc, i) => acc + (i.score_numeric ?? 0), 0);
  return Number((sum / numeric.length).toFixed(1));
}

function ensureGroupAllowed(db: MockDatabase, user: SessionUser, groupId: string | null): boolean {
  if (user.role === 'admin') return true;
  if (!groupId) return false;
  const group = db.groups.find((gr) => gr.id === groupId);
  return Boolean(group && getGroupTeacherIds(db, group).includes(user.id));
}

// ============================================================================
// AUTHENTICATION
// ============================================================================
export function mockAuthenticateUser(usernameRaw: string, password: string): SessionUser | null {
  const db = getDb();
  const username = normalizeUsername(usernameRaw);
  if (!USERNAME_REGEX.test(username)) return null;
  const profile = db.profiles.find((p) => p.username === username && p.is_active);
  if (!profile) return null;
  const cred = db.credentials.find((c) => c.profileId === profile.id);
  if (!cred) return null;
  if (!verifyPassword(password, cred.salt, cred.hashHex)) return null;

  return {
    id: profile.id,
    username: profile.username,
    full_name: profile.full_name,
    role: profile.role,
    is_examiner: profile.is_examiner,
    must_change_password: profile.must_change_password,
  };
}

export function mockChangePassword(userId: string, currentPassword: string, newPassword: string): { ok: boolean; error?: string; user?: SessionUser } {
  const db = getDb();
  const profile = db.profiles.find((p) => p.id === userId && p.is_active);
  if (!profile) return { ok: false, error: 'Akun tidak ditemukan.' };
  const cred = db.credentials.find((c) => c.profileId === userId);
  if (!cred) return { ok: false, error: 'Kredensial tidak ditemukan.' };
  if (!verifyPassword(currentPassword, cred.salt, cred.hashHex)) {
    return { ok: false, error: 'Password saat ini tidak sesuai.' };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: 'Password baru minimal 8 karakter.' };
  }
  const hashed = hashPassword(newPassword);
  cred.salt = hashed.salt;
  cred.hashHex = hashed.hashHex;
  profile.must_change_password = false;
  const session: SessionUser = {
    id: profile.id,
    username: profile.username,
    full_name: profile.full_name,
    role: profile.role,
    is_examiner: profile.is_examiner,
    must_change_password: false,
  };
  addAudit(session, 'password_change', 'profiles', profile.id, null, { must_change_password: false });
  return { ok: true, user: session };
}

export function mockGetProfileById(id: string): SessionUser | null {
  const db = getDb();
  const profile = db.profiles.find((p) => p.id === id && p.is_active);
  if (!profile) return null;
  return {
    id: profile.id,
    username: profile.username,
    full_name: profile.full_name,
    role: profile.role,
    is_examiner: profile.is_examiner,
    must_change_password: profile.must_change_password,
  };
}

// ============================================================================
// WALI PORTAL (KODE UNIK 4 HURUF)
// ============================================================================
export function mockVerifyWaliCode(code: string, birthDate?: string): { ok: boolean; studentId?: string } {
  const db = getDb();
  const normalized = normalizeAccessCode(code);
  if (normalized.length !== 4) return { ok: false };

  const candidate = db.students.find((s) => {
    if (!s.access_code_active || !s.access_code_hash) return false;
    return verifyAccessCodeHash(normalized, s.access_code_hash);
  });

  if (!candidate) return { ok: false };

  const requireDob = process.env.REQUIRE_BIRTHDATE_CHECK === 'true' || db.settings.require_birthdate_check;
  if (requireDob) {
    if (!birthDate || candidate.birth_date !== birthDate) {
      return { ok: false };
    }
  }

  return { ok: true, studentId: candidate.id };
}

export function mockGetWaliPortalData(studentId: string): WaliPortalData | null {
  const db = getDb();
  const stu = db.students.find((s) => s.id === studentId && s.access_code_active);
  if (!stu) return null;

  const period = getActivePeriodInternal(db);
  const group = db.groups.find((gr) => gr.id === stu.group_id);
  const teacher = group?.teacher_id ? db.profiles.find((p) => p.id === group.teacher_id) : null;

  const enrichLog = (l: DailyProgressLog): DailyProgressLog => ({
    ...l,
    subject_name: l.subject_id ? db.subjects.find((sub) => sub.id === l.subject_id)?.name ?? null : null,
  });

  const allLogs = db.progressLogs
    .filter((l) => l.student_id === stu.id)
    .sort((a, b) => (a.log_date === b.log_date ? b.created_at.localeCompare(a.created_at) : b.log_date.localeCompare(a.log_date)))
    .map(enrichLog);

  const readingLogs = allLogs.filter((l) => l.track_type === 'ummi_reading');
  const prayerLogs = allLogs.filter((l) => l.track_type === 'daily_prayer');
  const tahfidzLogs = allLogs.filter((l) => l.track_type === 'tahfidz');
  const worshipLogs = allLogs.filter((l) => l.track_type === 'worship_practice');

  const currentInfaqRow = db.infaqPayments.find(
    (p) => p.student_id === stu.id && p.month === DEMO_CURRENT_MONTH && p.year === DEMO_CURRENT_YEAR
  );

  // HANYA rapor berstatus 'locked' yang tampil di /pantau
  const studentReports = db.reportCards.filter((rc) => rc.student_id === stu.id);
  const lockedReports = studentReports
    .filter((rc) => rc.status === 'locked')
    .map((rc) => {
      const rpPeriod = db.periods.find((p) => p.id === rc.period_id) ?? period;
      const items = db.reportCardItems.filter((i) => i.report_card_id === rc.id);
      const att = getAttendanceSummaryInternal(db, stu.id, rc.period_id);
      return {
        id: rc.id,
        period_id: rc.period_id,
        period_name: rpPeriod.name,
        period_semester: rpPeriod.semester,
        start_level: rc.start_level,
        start_page: rc.start_page,
        end_level: rc.end_level,
        end_page: rc.end_page,
        last_promotion_date: rc.last_promotion_date,
        teacher_note: rc.teacher_note,
        locked_at: rc.locked_at,
        attendance_summary: { hadir: att.hadir, sakit: att.sakit, izin: att.izin, alfa: att.alfa },
        items,
        average_score: computeAverage(items),
      };
    });

  const hasPendingReport = studentReports.some((rc) => rc.status !== 'locked') || studentReports.length === 0;

  const certificates = db.promotions
    .filter((pr) => pr.student_id === stu.id && pr.status === 'passed')
    .map((pr) => ({
      id: pr.id,
      from_level: pr.from_level,
      to_level: pr.to_level,
      exam_date: pr.exam_date,
      certificate_number: pr.certificate_number,
      certificate_issued_at: pr.certificate_issued_at,
    }));

  // Pembatasan data ketat: TANPA alamat, TANPA no WA, TANPA URL TTD/stempel
  return {
    student: {
      id: stu.id,
      nis: stu.nis,
      full_name: stu.full_name,
      gender: stu.gender,
      status: stu.status,
      active_tracks: [...stu.active_tracks],
      group_name: group?.name ?? 'Belum Ditempatkan',
      group_level: group?.level ?? 'pra_tk',
      teacher_name: teacher?.full_name ?? '-',
    },
    period: {
      id: period.id,
      name: period.name,
      semester: period.semester,
    },
    latestReading: readingLogs[0]
      ? {
          level: readingLogs[0].level ?? group?.level ?? 'jilid_1',
          page_start: readingLogs[0].page_start,
          page_end: readingLogs[0].page_end,
          quality: readingLogs[0].quality,
          log_date: readingLogs[0].log_date,
        }
      : null,
    latestPrayer: prayerLogs[0]
      ? {
          subject_name: prayerLogs[0].subject_name ?? 'Doa Harian',
          quality: prayerLogs[0].quality,
          log_date: prayerLogs[0].log_date,
        }
      : null,
    latestTahfidz: tahfidzLogs[0]
      ? {
          subject_name: tahfidzLogs[0].subject_name ?? 'Juz Amma',
          verse_range: tahfidzLogs[0].verse_range,
          quality: tahfidzLogs[0].quality,
          log_date: tahfidzLogs[0].log_date,
        }
      : null,
    attendanceSummary: getAttendanceSummaryInternal(db, stu.id, period.id),
    currentInfaq: currentInfaqRow
      ? {
          month: currentInfaqRow.month,
          year: currentInfaqRow.year,
          amount: currentInfaqRow.amount,
          status: currentInfaqRow.status,
          paid_at: currentInfaqRow.paid_at,
        }
      : null,
    readingLogs,
    prayerLogs,
    tahfidzLogs,
    worshipLogs,
    lockedReports,
    hasPendingReport,
    certificates,
  };
}

// ============================================================================
// ADMIN DASHBOARD
// ============================================================================
export function mockGetAdminDashboard(periodId?: string): AdminDashboardStats {
  const db = getDb();
  const activePeriod =
    (periodId ? db.periods.find((p) => p.id === periodId) : null) ?? getActivePeriodInternal(db);
  const activeStudents = db.students.filter((s) => s.status === 'aktif');
  const teachers = db.profiles.filter((p) => p.role === 'guru' && p.is_active);
  const infaqCurrent = db.infaqPayments.filter(
    (p) => p.month === DEMO_CURRENT_MONTH && p.year === DEMO_CURRENT_YEAR
  );
  const paidRows = infaqCurrent.filter((p) => p.status === 'lunas');
  const infaqPaidAmount = paidRows.reduce((s, r) => s + r.amount, 0);
  const infaqTargetAmount = infaqCurrent.reduce((s, r) => s + r.amount, 0);

  const levelDistribution = UMMI_LEVELS.map((lvl) => ({
    level: lvl.value,
    label: lvl.shortLabel,
    count: activeStudents.filter((s) => {
      const grp = db.groups.find((gr) => gr.id === s.group_id);
      return grp?.level === lvl.value;
    }).length,
  }));

  const monthlyAttendance = [
    { month: 'Jul', hadir: 91, izin: 5, sakit: 2, alfa: 2, rate: 91 },
    { month: 'Agu', hadir: 93, izin: 4, sakit: 2, alfa: 1, rate: 93 },
    { month: 'Sep', hadir: 90, izin: 5, sakit: 3, alfa: 2, rate: 90 },
    { month: 'Okt', hadir: 94, izin: 3, sakit: 2, alfa: 1, rate: 94 },
    { month: 'Nov', hadir: 92, izin: 4, sakit: 3, alfa: 1, rate: 92 },
    { month: 'Des', hadir: 95, izin: 3, sakit: 1, alfa: 1, rate: 95 },
  ];

  const reportProgressByGroup = db.groups.map((grp) => {
    const grpStudents = activeStudents.filter((s) => s.group_id === grp.id);
    const teacher = db.profiles.find((p) => p.id === grp.teacher_id);
    let belum_mulai = 0;
    let draft = 0;
    let submitted = 0;
    let locked = 0;
    grpStudents.forEach((s) => {
      const rc = db.reportCards.find((r) => r.student_id === s.id && r.period_id === activePeriod.id);
      if (!rc) belum_mulai += 1;
      else if (rc.status === 'draft') draft += 1;
      else if (rc.status === 'submitted') submitted += 1;
      else locked += 1;
    });
    const total = grpStudents.length;
    const pct = total > 0 ? Math.round(((locked + submitted) / total) * 100) : 0;
    return {
      group_id: grp.id,
      group_name: grp.name,
      level: grp.level,
      teacher_name: teacher?.full_name ?? 'Belum ditugaskan',
      total_students: total,
      belum_mulai,
      draft,
      submitted,
      locked,
      completion_pct: pct,
    };
  });

  const pendingPromotions = mockListPromotions('pending');

  return {
    activePeriod,
    totalActiveStudents: activeStudents.length,
    totalTeachers: teachers.length,
    totalGroups: db.groups.length,
    infaqPaidCount: paidRows.length,
    infaqTotalCount: infaqCurrent.length,
    infaqPaidPercentage: infaqCurrent.length > 0 ? Math.round((paidRows.length / infaqCurrent.length) * 100) : 0,
    infaqPaidAmount,
    infaqTargetAmount,
    levelDistribution,
    monthlyAttendance,
    reportProgressByGroup,
    pendingPromotions,
    recentAnnouncements: db.announcements.filter((a) => a.is_active).slice(0, 3),
  };
}

// ============================================================================
// TEACHERS / PROFILES
// ============================================================================
export function mockListTeachers(): Array<Profile & { group_ids: string[]; group_names: string[] }> {
  const db = getDb();
  return db.profiles.map((p) => {
    const grps = db.groups.filter((gr) => getGroupTeacherIds(db, gr).includes(p.id));
    return {
      ...p,
      group_ids: grps.map((gr) => gr.id),
      group_names: grps.map((gr) => gr.name),
    };
  });
}

export function mockCreateTeacher(
  actor: SessionUser,
  input: {
    username: string;
    full_name: string;
    role: UserRole;
    phone_wa?: string;
    is_examiner?: boolean;
    temp_password?: string;
    group_ids?: string[];
  }
): { profile: Profile; tempPassword: string } {
  if (input.role === 'admin') {
    throw new Error('Akun Admin hanya dapat ditambahkan langsung melalui SQL/database.');
  }
  const db = getDb();
  const username = normalizeUsername(input.username);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error('Username harus 3–32 karakter huruf kecil, angka, titik, underscore, atau strip.');
  }
  if (db.profiles.some((p) => p.username === username)) {
    throw new Error('Username sudah digunakan.');
  }
  const tempPassword = input.temp_password?.trim() || `tpq-${randomBytes(3).toString('hex')}`;
  const profile: Profile = {
    id: safeId('prof'),
    username,
    full_name: input.full_name.trim(),
    role: input.role,
    phone_wa: input.phone_wa?.trim() || null,
    is_examiner: Boolean(input.is_examiner),
    signature_path: null,
    is_active: true,
    must_change_password: true,
    created_at: new Date().toISOString(),
  };
  db.profiles.push(profile);
  const hashed = hashPassword(tempPassword);
  db.credentials.push({ profileId: profile.id, salt: hashed.salt, hashHex: hashed.hashHex });
  if (input.group_ids?.length) {
    input.group_ids.forEach((gid) => {
      const grp = db.groups.find((gr) => gr.id === gid);
      if (grp) {
        db.groupTeacherIds[grp.id] = [...new Set([...getGroupTeacherIds(db, grp), profile.id])];
        grp.teacher_id ??= profile.id;
      }
    });
  }
  addAudit(actor, 'teacher_create', 'profiles', profile.id, null, { username, role: profile.role });
  return { profile, tempPassword };
}

export function mockUpdateTeacher(
  actor: SessionUser,
  id: string,
  input: Partial<{
    full_name: string;
    phone_wa: string | null;
    is_examiner: boolean;
    is_active: boolean;
    signature_path: string | null;
    group_ids: string[];
  }>
): Profile {
  const db = getDb();
  const profile = db.profiles.find((p) => p.id === id);
  if (!profile) throw new Error('Data pengajar tidak ditemukan.');
  if (profile.role === 'admin' && input.is_active === false) {
    throw new Error('Akun Admin tidak dapat dinonaktifkan.');
  }
  if (input.full_name !== undefined) profile.full_name = input.full_name.trim();
  if (input.phone_wa !== undefined) profile.phone_wa = input.phone_wa;
  if (input.is_examiner !== undefined) profile.is_examiner = input.is_examiner;
  if (input.is_active !== undefined) profile.is_active = input.is_active;
  if (input.signature_path !== undefined) profile.signature_path = input.signature_path;
  if (input.group_ids) {
    db.groups.forEach((gr) => {
      const assignedIds = new Set(getGroupTeacherIds(db, gr));
      if (!input.group_ids?.includes(gr.id)) assignedIds.delete(id);
      else assignedIds.add(id);
      db.groupTeacherIds[gr.id] = [...assignedIds];
      if (gr.teacher_id === id && !assignedIds.has(id)) gr.teacher_id = [...assignedIds][0] ?? null;
      if (!gr.teacher_id && input.group_ids?.includes(gr.id)) gr.teacher_id = id;
    });
  }
  addAudit(actor, 'teacher_update', 'profiles', id, null, { full_name: profile.full_name, is_active: profile.is_active });
  return profile;
}

export function mockResetTeacherPassword(actor: SessionUser, id: string): { tempPassword: string } {
  const db = getDb();
  const profile = db.profiles.find((p) => p.id === id);
  if (!profile) throw new Error('Data pengajar tidak ditemukan.');
  if (profile.role === 'admin') {
    throw new Error('Password akun Admin tidak dapat direset melalui dashboard.');
  }
  const tempPassword = `tpq-${randomBytes(3).toString('hex')}`;
  const hashed = hashPassword(tempPassword);
  const existing = db.credentials.find((c) => c.profileId === id);
  if (existing) {
    existing.salt = hashed.salt;
    existing.hashHex = hashed.hashHex;
  } else {
    db.credentials.push({ profileId: id, salt: hashed.salt, hashHex: hashed.hashHex });
  }
  profile.must_change_password = true;
  addAudit(actor, 'teacher_reset_password', 'profiles', id, null, { username: profile.username });
  return { tempPassword };
}
export function mockDeleteTeacher(actor: SessionUser, id: string): void {
  const db = getDb();
  if (actor.id === id) {
    throw new Error('Tidak dapat menghapus akun yang sedang digunakan.');
  }
  const idx = db.profiles.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Data pengajar tidak ditemukan.');

  const removed = db.profiles[idx];
  if (removed.role === 'admin') {
    throw new Error('Akun Admin tidak dapat dihapus melalui dashboard.');
  }
  db.profiles.splice(idx, 1);
  db.credentials = db.credentials.filter((c) => c.profileId !== id);

  db.groups.forEach((gr) => {
    const assignedIds = getGroupTeacherIds(db, gr).filter((teacherId) => teacherId !== id);
    db.groupTeacherIds[gr.id] = assignedIds;
    if (gr.teacher_id === id) gr.teacher_id = assignedIds[0] ?? null;
  });

  addAudit(
    actor,
    'teacher_delete',
    'profiles',
    id,
    { username: removed.username, full_name: removed.full_name },
    null
  );
}
// ============================================================================
// STUDENTS & ACCESS CODES
// ============================================================================
export function mockListStudents(user: SessionUser, groupId?: string, dateStr = DEMO_CURRENT_DATE): SafeStudent[] {
  const db = getDb();
  const allowedGroups =
    user.role === 'admin'
      ? null
      : new Set(db.groups.filter((gr) => getGroupTeacherIds(db, gr).includes(user.id)).map((gr) => gr.id));

  return db.students
    .filter((s) => {
      if (allowedGroups && (!s.group_id || !allowedGroups.has(s.group_id))) return false;
      if (groupId && s.group_id !== groupId) return false;
      return true;
    })
    .map((s) => toSafeStudent(db, s, dateStr));
}

export async function mockCreateStudent(
  actor: SessionUser,
  input: {
    nis?: string;
    full_name: string;
    birth_date?: string | null;
    gender: 'L' | 'P';
    guardian_name?: string | null;
    guardian_wa?: string | null;
    address?: string | null;
    group_id?: string | null;
    active_tracks?: ProgressTrack[];
    monthly_infaq_amount?: number;
  }
): Promise<{ student: SafeStudent; generatedCode: string }> {
  const db = getDb();
  const nis = input.nis?.trim() || `2026-${String(db.nisCounter++).padStart(3, '0')}`;
  if (db.students.some((s) => s.nis === nis)) {
    throw new Error(`NIS "${nis}" sudah terdaftar.`);
  }
  const { code, hash } = await generateUniqueAccessCode(async (h) =>
    db.students.some((s) => s.access_code_hash === h)
  );
  const student: Student = {
    id: safeId('stu'),
    nis,
    full_name: input.full_name.trim(),
    birth_date: input.birth_date || null,
    gender: input.gender,
    guardian_name: input.guardian_name?.trim() || null,
    guardian_wa: input.guardian_wa?.trim() || null,
    address: input.address?.trim() || null,
    group_id: input.group_id || null,
    active_tracks:
      input.active_tracks && input.active_tracks.length > 0
        ? [...input.active_tracks]
        : ['ummi_reading'],
    status: 'aktif',
    monthly_infaq_amount: input.monthly_infaq_amount ?? 50000,
    access_code_hash: hash,
    access_code_active: true,
    access_code_updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };
  db.students.unshift(student);
  db.infaqPayments.push({
    id: safeId('inf'),
    student_id: student.id,
    month: DEMO_CURRENT_MONTH,
    year: DEMO_CURRENT_YEAR,
    amount: student.monthly_infaq_amount,
    status: 'belum_lunas',
    paid_at: null,
    receipt_number: null,
    recorded_by: null,
    note: null,
  });
  addAudit(actor, 'student_create', 'students', student.id, null, { nis: student.nis, full_name: student.full_name });
  return { student: toSafeStudent(db, student), generatedCode: code };
}

export function mockUpdateStudent(
  actor: SessionUser,
  id: string,
  input: Partial<{
    full_name: string;
    birth_date: string | null;
    gender: 'L' | 'P';
    guardian_name: string | null;
    guardian_wa: string | null;
    address: string | null;
    group_id: string | null;
    active_tracks: ProgressTrack[];
    status: 'aktif' | 'lulus' | 'keluar';
    monthly_infaq_amount: number;
  }>
): SafeStudent {
  const db = getDb();
  const stu = db.students.find((s) => s.id === id);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  if (input.full_name !== undefined) stu.full_name = input.full_name.trim();
  if (input.birth_date !== undefined) stu.birth_date = input.birth_date || null;
  if (input.gender !== undefined) stu.gender = input.gender;
  if (input.guardian_name !== undefined) stu.guardian_name = input.guardian_name?.trim() || null;
  if (input.guardian_wa !== undefined) stu.guardian_wa = input.guardian_wa?.trim() || null;
  if (input.address !== undefined) stu.address = input.address?.trim() || null;
  if (input.group_id !== undefined) stu.group_id = input.group_id || null;
  if (input.active_tracks && input.active_tracks.length > 0) stu.active_tracks = [...input.active_tracks];
  if (input.status !== undefined) stu.status = input.status;
  if (input.monthly_infaq_amount !== undefined) stu.monthly_infaq_amount = input.monthly_infaq_amount;
  addAudit(actor, 'student_update', 'students', id, null, { full_name: stu.full_name, group_id: stu.group_id });
  return toSafeStudent(db, stu);
}

export async function mockResetStudentAccessCode(
  actor: SessionUser,
  id: string
): Promise<{ student: SafeStudent; generatedCode: string }> {
  const db = getDb();
  const stu = db.students.find((s) => s.id === id);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  const { code, hash } = await generateUniqueAccessCode(async (h) =>
    db.students.some((s) => s.id !== id && s.access_code_hash === h)
  );
  stu.access_code_hash = hash;
  stu.access_code_active = true;
  stu.access_code_updated_at = new Date().toISOString();
  addAudit(actor, 'code_reset', 'students', id, null, { nis: stu.nis, access_code_active: true });
  return { student: toSafeStudent(db, stu), generatedCode: code };
}

export function mockToggleStudentAccessCode(actor: SessionUser, id: string, active: boolean): SafeStudent {
  const db = getDb();
  const stu = db.students.find((s) => s.id === id);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  const old = stu.access_code_active;
  stu.access_code_active = active;
  stu.access_code_updated_at = new Date().toISOString();
  addAudit(actor, active ? 'code_activate' : 'code_deactivate', 'students', id, { access_code_active: old }, { access_code_active: active });
  return toSafeStudent(db, stu);
}
export function mockDeleteStudent(actor: SessionUser, id: string): void {
  const db = getDb();
  const idx = db.students.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('Santri tidak ditemukan.');

  const removed = db.students[idx];
  if (removed.access_code_active) {
    throw new Error('Nonaktifkan kode akses santri terlebih dahulu sebelum menghapus.');
  }

  db.students.splice(idx, 1);

  // Bersihkan data terkait santri
  const removedReportIds = new Set(
    db.reportCards.filter((r) => r.student_id === id).map((r) => r.id)
  );
  db.reportCards = db.reportCards.filter((r) => r.student_id !== id);
  db.reportCardItems = db.reportCardItems.filter((i) => !removedReportIds.has(i.report_card_id));
  db.attendances = db.attendances.filter((a) => a.student_id !== id);
  db.progressLogs = db.progressLogs.filter((l) => l.student_id !== id);
  db.promotions = db.promotions.filter((p) => p.student_id !== id);
  db.infaqPayments = db.infaqPayments.filter((p) => p.student_id !== id);

  addAudit(
    actor,
    'student_delete',
    'students',
    id,
    { nis: removed.nis, full_name: removed.full_name },
    null
  );
}
// ============================================================================
// ACADEMICS: PERIODS, GROUPS, MASTER SUBJECTS
// ============================================================================
export function mockListPeriods(): AcademicPeriod[] {
  return [...getDb().periods];
}

export function mockCreatePeriod(
  actor: SessionUser,
  input: Omit<AcademicPeriod, 'id'>
): AcademicPeriod {
  const db = getDb();
  if (input.is_active) db.periods.forEach((p) => { p.is_active = false; });
  const period: AcademicPeriod = { ...input, id: safeId('per') };
  db.periods.push(period);
  addAudit(actor, 'period_create', 'academic_periods', period.id, null, { name: period.name, semester: period.semester });
  return period;
}

export function mockActivatePeriod(actor: SessionUser, id: string): AcademicPeriod {
  const db = getDb();
  const target = db.periods.find((p) => p.id === id);
  if (!target) throw new Error('Semester tidak ditemukan.');
  db.periods.forEach((p) => { p.is_active = p.id === id; });
  addAudit(actor, 'period_activate', 'academic_periods', id, null, { name: target.name, semester: target.semester });
  return target;
}

export function mockListGroups(user?: SessionUser): Array<Group & { teacher_name: string | null; student_count: number }> {
  const db = getDb();
  return db.groups
    .filter((gr) => (!user || user.role === 'admin' ? true : getGroupTeacherIds(db, gr).includes(user.id)))
    .map((gr) => ({
      ...gr,
      teacher_name: getGroupTeacherIds(db, gr)
        .map((teacherId) => db.profiles.find((profile) => profile.id === teacherId)?.full_name)
        .filter((name): name is string => Boolean(name))
        .join(', ') || null,
      student_count: db.students.filter((s) => s.group_id === gr.id && s.status === 'aktif').length,
    }));
}

export function mockUpsertGroup(
  actor: SessionUser,
  input: Partial<Group> & { name: string; level: UmmiLevel }
): Group {
  const db = getDb();
  if (input.id) {
    const existing = db.groups.find((gr) => gr.id === input.id);
    if (!existing) throw new Error('Kelompok tidak ditemukan.');
    existing.name = input.name.trim();
    existing.level = input.level;
    if (input.teacher_id !== undefined) {
      if (input.teacher_id) {
        db.groupTeacherIds[existing.id] = [...new Set([...getGroupTeacherIds(db, existing), input.teacher_id])];
        existing.teacher_id ??= input.teacher_id;
      } else if (existing.teacher_id) {
        const others = getGroupTeacherIds(db, existing).filter((teacherId) => teacherId !== existing.teacher_id);
        db.groupTeacherIds[existing.id] = others;
        existing.teacher_id = others[0] ?? null;
      }
    }
    existing.schedule_text = input.schedule_text ?? existing.schedule_text;
    existing.room_name = input.room_name ?? existing.room_name;
    addAudit(actor, 'group_update', 'groups', existing.id, null, { name: existing.name });
    return existing;
  }
  const period = getActivePeriodInternal(db);
  const group: Group = {
    id: safeId('grp'),
    period_id: input.period_id || period.id,
    name: input.name.trim(),
    level: input.level,
    teacher_id: input.teacher_id || null,
    schedule_text: input.schedule_text || null,
    room_name: input.room_name || null,
    created_at: new Date().toISOString(),
  };
  db.groups.push(group);
  db.groupTeacherIds[group.id] = group.teacher_id ? [group.teacher_id] : [];
  addAudit(actor, 'group_create', 'groups', group.id, null, { name: group.name, level: group.level });
  return group;
}

export function mockDeleteGroup(actor: SessionUser, id: string): void {
  const db = getDb();
  const group = db.groups.find((item) => item.id === id);
  if (!group) throw new Error('Kelompok tidak ditemukan.');
  if (
    db.students.some((student) => student.group_id === id) ||
    db.attendances.some((attendance) => attendance.group_id === id) ||
    db.reportCards.some((report) => report.group_id === id) ||
    db.ppdbApplications.some((application) => application.assigned_group_id === id)
  ) {
    throw new Error('Kelompok tidak dapat dihapus karena masih terhubung dengan santri atau riwayat akademik.');
  }
  db.groups = db.groups.filter((item) => item.id !== id);
  addAudit(actor, 'group_delete', 'groups', id, { name: group.name }, null);
}

export function mockListSubjects(includeInactive = false): MasterSubject[] {
  const db = getDb();
  return db.subjects
    .filter((s) => includeInactive || s.is_active)
    .sort((a, b) => a.category.localeCompare(b.category) || a.sort_order - b.sort_order);
}

export function mockUpsertSubject(
  actor: SessionUser,
  input: Partial<MasterSubject> & { name: string; category: MasterSubject['category']; scoring_type: MasterSubject['scoring_type'] }
): MasterSubject {
  const db = getDb();
  if (input.id) {
    const existing = db.subjects.find((s) => s.id === input.id);
    if (!existing) throw new Error('Materi tidak ditemukan.');
    existing.name = input.name.trim();
    existing.category = input.category;
    existing.scoring_type = input.scoring_type;
    existing.kkm = input.kkm !== undefined ? input.kkm : existing.kkm;
    existing.applicable_levels = input.applicable_levels !== undefined ? input.applicable_levels : existing.applicable_levels;
    existing.sort_order = input.sort_order ?? existing.sort_order;
    existing.is_active = input.is_active ?? existing.is_active;
    addAudit(actor, 'subject_update', 'master_subjects', existing.id, null, { name: existing.name });
    return existing;
  }
  const subject: MasterSubject = {
    id: safeId('sub'),
    category: input.category,
    name: input.name.trim(),
    applicable_levels: input.applicable_levels || null,
    scoring_type: input.scoring_type,
    kkm: input.kkm ?? (input.scoring_type === 'numeric' ? 75 : null),
    sort_order: input.sort_order ?? db.subjects.length + 1,
    is_active: true,
  };
  db.subjects.push(subject);
  addAudit(actor, 'subject_create', 'master_subjects', subject.id, null, { name: subject.name, category: subject.category });
  return subject;
}

export function mockDeleteSubject(actor: SessionUser, id: string): void {
  const db = getDb();
  const subject = db.subjects.find((item) => item.id === id);
  if (!subject) throw new Error('Materi tidak ditemukan.');
  if (
    db.reportCardItems.some((item) => item.subject_id === id) ||
    db.progressLogs.some((log) => log.subject_id === id)
  ) {
    throw new Error('Materi tidak dapat dihapus karena sudah digunakan pada progres atau rapor. Nonaktifkan materi jika tidak ingin dipakai lagi.');
  }
  db.subjects = db.subjects.filter((item) => item.id !== id);
  addAudit(actor, 'subject_delete', 'master_subjects', id, { name: subject.name }, null);
}

export function mockDeletePeriod(actor: SessionUser, id: string): void {
  const db = getDb();
  const period = db.periods.find((item) => item.id === id);
  if (!period) throw new Error('Semester tidak ditemukan.');
  if (period.is_active) throw new Error('Semester aktif tidak dapat dihapus. Aktifkan semester lain terlebih dahulu.');
  if (
    db.groups.some((group) => group.period_id === id) ||
    db.attendances.some((attendance) => attendance.period_id === id) ||
    db.reportCards.some((report) => report.period_id === id)
  ) {
    throw new Error('Semester tidak dapat dihapus karena masih memiliki kelompok atau riwayat akademik.');
  }
  db.periods = db.periods.filter((item) => item.id !== id);
  addAudit(actor, 'period_delete', 'academic_periods', id, { name: period.name, semester: period.semester }, null);
}

// ============================================================================
// ATTENDANCE & PROGRESS LOGS
// ============================================================================
export function mockListAttendances(user: SessionUser, groupId: string | undefined, dateStr: string): Attendance[] {
  const db = getDb();
  return db.attendances.filter((a) => {
    if (!ensureGroupAllowed(db, user, a.group_id)) return false;
    if (groupId && a.group_id !== groupId) return false;
    return a.attendance_date === dateStr;
  });
}

export function mockSaveBulkAttendance(
  actor: SessionUser,
  dateStr: string,
  entries: Array<{ student_id: string; status: AttendanceStatus }>
): Attendance[] {
  const db = getDb();
  const period = getActivePeriodInternal(db);
  const saved: Attendance[] = [];
  entries.forEach(({ student_id, status }) => {
    const stu = db.students.find((s) => s.id === student_id);
    if (!stu || !stu.group_id) return;
    if (!ensureGroupAllowed(db, actor, stu.group_id)) {
      throw new Error('Tidak memiliki akses ke kelompok santri ini.');
    }
    const existing = db.attendances.find((a) => a.student_id === student_id && a.attendance_date === dateStr);
    if (existing) {
      existing.status = status;
      existing.recorded_by = actor.id;
      saved.push(existing);
    } else {
      const row: Attendance = {
        id: safeId('att'),
        student_id,
        group_id: stu.group_id,
        period_id: period.id,
        attendance_date: dateStr,
        status,
        recorded_by: actor.id,
      };
      db.attendances.push(row);
      saved.push(row);
    }
  });
  return saved;
}

export function mockListProgressLogs(user: SessionUser, filter?: { student_id?: string; group_id?: string; date?: string }): DailyProgressLog[] {
  const db = getDb();
  return db.progressLogs
    .filter((l) => {
      const stu = db.students.find((s) => s.id === l.student_id);
      if (!stu) return false;
      if (!ensureGroupAllowed(db, user, stu.group_id)) return false;
      if (filter?.student_id && l.student_id !== filter.student_id) return false;
      if (filter?.group_id && stu.group_id !== filter.group_id) return false;
      if (filter?.date && l.log_date !== filter.date) return false;
      return true;
    })
    .sort((a, b) => (a.log_date === b.log_date ? b.created_at.localeCompare(a.created_at) : b.log_date.localeCompare(a.log_date)))
    .map((l) => ({
      ...l,
      student_name: db.students.find((s) => s.id === l.student_id)?.full_name ?? null,
      subject_name: l.subject_id ? db.subjects.find((sub) => sub.id === l.subject_id)?.name ?? null : null,
      recorder_name: l.recorded_by ? db.profiles.find((p) => p.id === l.recorded_by)?.full_name ?? null : null,
    }));
}

export function mockSaveModularProgress(
  actor: SessionUser,
  input: {
    student_id: string;
    log_date: string;
    attendance?: AttendanceStatus;
    note?: string;
    tracks: Array<{
      track_type: ProgressTrack;
      level?: UmmiLevel;
      page_start?: number;
      page_end?: number;
      subject_id?: string;
      verse_range?: string;
      quality: 'lanjut' | 'mengulang';
    }>;
  }
): { logs: DailyProgressLog[] } {
  const db = getDb();
  const stu = db.students.find((s) => s.id === input.student_id);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  if (!ensureGroupAllowed(db, actor, stu.group_id)) {
    throw new Error('Tidak memiliki akses ke kelompok santri ini.');
  }
  if (input.attendance && stu.group_id) {
    mockSaveBulkAttendance(actor, input.log_date, [{ student_id: stu.id, status: input.attendance }]);
  }
  const created: DailyProgressLog[] = [];
  input.tracks.forEach((tr) => {
    const row: DailyProgressLog = {
      id: safeId('log'),
      student_id: stu.id,
      log_date: input.log_date,
      track_type: tr.track_type,
      level: tr.track_type === 'ummi_reading' ? tr.level ?? 'jilid_1' : null,
      page_start: tr.track_type === 'ummi_reading' ? tr.page_start ?? null : null,
      page_end: tr.track_type === 'ummi_reading' ? tr.page_end ?? null : null,
      subject_id: tr.track_type !== 'ummi_reading' ? tr.subject_id ?? null : null,
      verse_range: tr.track_type === 'tahfidz' ? tr.verse_range ?? null : null,
      quality: tr.quality,
      note: input.note?.trim() || null,
      recorded_by: actor.id,
      created_at: new Date().toISOString(),
    };
    db.progressLogs.unshift(row);
    created.push(row);
  });
  return { logs: created };
}

export function mockSaveBatchProgress(
  actor: SessionUser,
  input: {
    log_date: string;
    track_type: Exclude<ProgressTrack, 'ummi_reading'>;
    subject_id: string;
    verse_range?: string;
    entries: Array<{ student_id: string; quality: 'lanjut' | 'mengulang'; note?: string }>;
  }
): DailyProgressLog[] {
  const db = getDb();
  const created: DailyProgressLog[] = [];
  input.entries.forEach((entry) => {
    const stu = db.students.find((s) => s.id === entry.student_id);
    if (!stu) return;
    if (!ensureGroupAllowed(db, actor, stu.group_id)) {
      throw new Error('Tidak memiliki akses ke kelompok santri ini.');
    }
    const row: DailyProgressLog = {
      id: safeId('log'),
      student_id: stu.id,
      log_date: input.log_date,
      track_type: input.track_type,
      level: null,
      page_start: null,
      page_end: null,
      subject_id: input.subject_id,
      verse_range: input.track_type === 'tahfidz' ? input.verse_range || null : null,
      quality: entry.quality,
      note: entry.note?.trim() || 'Setoran klasikal bersama.',
      recorded_by: actor.id,
      created_at: new Date().toISOString(),
    };
    db.progressLogs.unshift(row);
    created.push(row);
  });
  return created;
}

// ============================================================================
// LEVEL PROMOTIONS & CERTIFICATES
// ============================================================================
export function mockListPromotions(status?: string, user?: SessionUser): LevelPromotion[] {
  const db = getDb();
  return db.promotions
    .filter((pr) => {
      if (status && pr.status !== status) return false;
      if (user && user.role === 'guru') {
        const stu = db.students.find((s) => s.id === pr.student_id);
        if (!stu || !ensureGroupAllowed(db, user, stu.group_id)) return false;
      }
      return true;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((pr) => {
      const stu = db.students.find((s) => s.id === pr.student_id);
      const grp = stu?.group_id ? db.groups.find((gr) => gr.id === stu.group_id) : null;
      const ex = pr.examiner_id ? db.profiles.find((p) => p.id === pr.examiner_id) : null;
      return {
        ...pr,
        student_name: stu?.full_name ?? null,
        student_nis: stu?.nis ?? null,
        group_name: grp?.name ?? null,
        examiner_name: ex?.full_name ?? null,
      };
    });
}

export function mockGetPromotionById(id: string): (LevelPromotion & { guardian_name: string | null }) | null {
  const db = getDb();
  const pr = db.promotions.find((p) => p.id === id);
  if (!pr) return null;
  const stu = db.students.find((s) => s.id === pr.student_id);
  const grp = stu?.group_id ? db.groups.find((gr) => gr.id === stu.group_id) : null;
  const ex = pr.examiner_id ? db.profiles.find((p) => p.id === pr.examiner_id) : null;
  return {
    ...pr,
    student_name: stu?.full_name ?? null,
    student_nis: stu?.nis ?? null,
    guardian_name: stu?.guardian_name ?? null,
    group_name: grp?.name ?? null,
    examiner_name: ex?.full_name ?? null,
  };
}

export function mockCreatePromotion(
  actor: SessionUser,
  input: { student_id: string; from_level: UmmiLevel; to_level: UmmiLevel; notes?: string }
): LevelPromotion {
  const db = getDb();
  const stu = db.students.find((s) => s.id === input.student_id);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  if (!ensureGroupAllowed(db, actor, stu.group_id)) {
    throw new Error('Tidak memiliki akses ke santri ini.');
  }
  const pr: LevelPromotion = {
    id: safeId('promo'),
    student_id: stu.id,
    from_level: input.from_level,
    to_level: input.to_level,
    proposed_date: DEMO_CURRENT_DATE,
    exam_date: null,
    examiner_id: db.profiles.find((p) => p.is_examiner)?.id ?? null,
    status: 'pending',
    certificate_number: null,
    certificate_issued_at: null,
    notes: input.notes?.trim() || null,
    created_by: actor.id,
    created_at: new Date().toISOString(),
  };
  db.promotions.unshift(pr);
  addAudit(actor, 'promotion_create', 'level_promotions', pr.id, null, { student: stu.full_name, to_level: pr.to_level });
  return pr;
}

export function mockDecidePromotion(
  actor: SessionUser,
  id: string,
  decision: { status: 'passed' | 'retry'; exam_date?: string; examiner_id?: string; notes?: string }
): LevelPromotion {
  const db = getDb();
  const pr = db.promotions.find((p) => p.id === id);
  if (!pr) throw new Error('Pengajuan tidak ditemukan.');
  const oldStatus = pr.status;
  pr.status = decision.status;
  pr.exam_date = decision.exam_date || DEMO_CURRENT_DATE;
  if (decision.examiner_id) pr.examiner_id = decision.examiner_id;
  if (decision.notes !== undefined) pr.notes = decision.notes;
  if (decision.status === 'passed') {
    if (!pr.certificate_number) {
      pr.certificate_number = `SERT/TPQ-AH/2026/${String(db.certCounter++).padStart(3, '0')}`;
      pr.certificate_issued_at = new Date().toISOString();
    }
    const targetGroup = db.groups.find((gr) => gr.level === pr.to_level);
    const stu = db.students.find((s) => s.id === pr.student_id);
    if (stu && targetGroup) {
      // Catat pembaruan tanggal kenaikan di rapor aktif jika ada
      const period = getActivePeriodInternal(db);
      const rc = db.reportCards.find((r) => r.student_id === stu.id && r.period_id === period.id);
      if (rc) rc.last_promotion_date = pr.exam_date;
    }
  }
  addAudit(actor, decision.status === 'passed' ? 'promotion_approve' : 'promotion_retry', 'level_promotions', id, { status: oldStatus }, { status: pr.status, certificate_number: pr.certificate_number });
  return pr;
}

// ============================================================================
// REPORT CARDS & LEGER
// ============================================================================
function buildReportDetail(db: MockDatabase, rc: ReportCard): ReportCardDetail {
  const stu = db.students.find((s) => s.id === rc.student_id)!;
  const grp = db.groups.find((gr) => gr.id === rc.group_id)!;
  const teacher = db.profiles.find((p) => p.id === grp?.teacher_id);
  const period = db.periods.find((p) => p.id === rc.period_id) ?? getActivePeriodInternal(db);
  const items = db.reportCardItems.filter((i) => i.report_card_id === rc.id);
  const att = getAttendanceSummaryInternal(db, rc.student_id, rc.period_id);
  return {
    ...rc,
    student_name: stu?.full_name ?? '-',
    student_nis: stu?.nis ?? '-',
    student_gender: stu?.gender ?? 'L',
    guardian_name: stu?.guardian_name ?? null,
    guardian_wa: stu?.guardian_wa ?? null,
    group_name: grp?.name ?? '-',
    group_level: grp?.level ?? 'jilid_1',
    teacher_name: teacher?.full_name ?? '-',
    teacher_signature_path: teacher?.signature_path ?? null,
    period_name: period.name,
    period_semester: period.semester,
    attendance_summary: { hadir: att.hadir, sakit: att.sakit, izin: att.izin, alfa: att.alfa },
    average_score: computeAverage(items),
    items,
  };
}

export function mockListReports(user: SessionUser, groupId?: string, periodId?: string): ReportCardDetail[] {
  const db = getDb();
  const activePeriodId = periodId || getActivePeriodInternal(db).id;
  const students = mockListStudents(user, groupId);
  return students.map((stu) => {
    const existing = db.reportCards.find((r) => r.student_id === stu.id && r.period_id === activePeriodId);
    if (existing) return buildReportDetail(db, existing);
    const grp = db.groups.find((gr) => gr.id === stu.group_id);
    const teacher = grp?.teacher_id ? db.profiles.find((p) => p.id === grp.teacher_id) : null;
    const period = db.periods.find((p) => p.id === activePeriodId) ?? getActivePeriodInternal(db);
    const att = getAttendanceSummaryInternal(db, stu.id, activePeriodId);
    return {
      id: `virtual_${stu.id}`,
      student_id: stu.id,
      group_id: stu.group_id ?? '',
      period_id: activePeriodId,
      start_level: stu.latest_level ?? grp?.level ?? 'jilid_1',
      start_page: 1,
      end_level: stu.latest_level ?? grp?.level ?? 'jilid_1',
      end_page: stu.latest_page ?? 1,
      last_promotion_date: null,
      teacher_note: '',
      status: 'draft',
      delivery_status: 'belum_dikirim',
      delivered_at: null,
      locked_by: null,
      locked_at: null,
      updated_at: '',
      student_name: stu.full_name,
      student_nis: stu.nis,
      student_gender: stu.gender,
      guardian_name: stu.guardian_name,
      guardian_wa: stu.guardian_wa,
      group_name: grp?.name ?? '-',
      group_level: grp?.level ?? 'jilid_1',
      teacher_name: teacher?.full_name ?? '-',
      teacher_signature_path: teacher?.signature_path ?? null,
      period_name: period.name,
      period_semester: period.semester,
      attendance_summary: { hadir: att.hadir, sakit: att.sakit, izin: att.izin, alfa: att.alfa },
      average_score: null,
      items: [],
    };
  });
}

export function mockGetReportForStudent(user: SessionUser, studentId: string, periodId?: string): ReportCardDetail {
  const db = getDb();
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) throw new Error('Santri tidak ditemukan.');
  if (!ensureGroupAllowed(db, user, stu.group_id)) {
    throw new Error('Tidak memiliki akses ke rapor santri ini.');
  }
  const activePeriodId = periodId || getActivePeriodInternal(db).id;
  const existing = db.reportCards.find((r) => r.student_id === studentId && r.period_id === activePeriodId);
  if (existing) return buildReportDetail(db, existing);

  const grp = db.groups.find((gr) => gr.id === stu.group_id);
  const teacher = grp?.teacher_id ? db.profiles.find((p) => p.id === grp.teacher_id) : null;
  const period = db.periods.find((p) => p.id === activePeriodId) ?? getActivePeriodInternal(db);
  const att = getAttendanceSummaryInternal(db, stu.id, activePeriodId);
  const readLogs = db.progressLogs
    .filter((l) => l.student_id === stu.id && l.track_type === 'ummi_reading')
    .sort((a, b) => a.log_date.localeCompare(b.log_date));
  const defaultItems: ReportCardItem[] = db.subjects
    .filter((sub) => {
      if (!sub.is_active) return false;
      if (sub.applicable_levels && grp && !sub.applicable_levels.includes(grp.level)) return false;
      if (sub.category === 'tahfidz' && sub.sort_order > 3) return false;
      if (sub.category === 'daily_prayer' && sub.sort_order > 3) return false;
      return true;
    })
    .map((sub) => ({
      id: safeId('rci'),
      report_card_id: `virtual_${stu.id}`,
      subject_id: sub.id,
      category_snapshot: sub.category,
      subject_name_snapshot: sub.name,
      scoring_type_snapshot: sub.scoring_type,
      kkm_snapshot: sub.kkm,
      score_numeric: sub.scoring_type === 'numeric' ? null : null,
      score_predicate: sub.scoring_type === 'predicate' ? 'Baik' : null,
      pass_status: sub.scoring_type === 'pass_fail' ? 'lulus' : null,
    }));

  return {
    id: `virtual_${stu.id}`,
    student_id: stu.id,
    group_id: stu.group_id ?? '',
    period_id: activePeriodId,
    start_level: readLogs[0]?.level ?? grp?.level ?? 'jilid_1',
    start_page: readLogs[0]?.page_start ?? 1,
    end_level: readLogs[readLogs.length - 1]?.level ?? grp?.level ?? 'jilid_1',
    end_page: readLogs[readLogs.length - 1]?.page_end ?? 1,
    last_promotion_date: null,
    teacher_note: '',
    status: 'draft',
    delivery_status: 'belum_dikirim',
    delivered_at: null,
    locked_by: null,
    locked_at: null,
    updated_at: new Date().toISOString(),
    student_name: stu.full_name,
    student_nis: stu.nis,
    student_gender: stu.gender,
    guardian_name: stu.guardian_name,
    guardian_wa: stu.guardian_wa,
    group_name: grp?.name ?? '-',
    group_level: grp?.level ?? 'jilid_1',
    teacher_name: teacher?.full_name ?? '-',
    teacher_signature_path: teacher?.signature_path ?? null,
    period_name: period.name,
    period_semester: period.semester,
    attendance_summary: { hadir: att.hadir, sakit: att.sakit, izin: att.izin, alfa: att.alfa },
    average_score: null,
    items: defaultItems,
  };
}

export function mockSaveReportCard(
  actor: SessionUser,
  input: {
    student_id: string;
    period_id?: string;
    start_level?: UmmiLevel | null;
    start_page?: number | null;
    end_level?: UmmiLevel | null;
    end_page?: number | null;
    last_promotion_date?: string | null;
    teacher_note?: string | null;
    status?: 'draft' | 'submitted' | 'locked';
    items: Array<{
      subject_id: string | null;
      category_snapshot: ReportCardItem['category_snapshot'];
      subject_name_snapshot: string;
      scoring_type_snapshot: ReportCardItem['scoring_type_snapshot'];
      kkm_snapshot: number | null;
      score_numeric: number | null;
      score_predicate: string | null;
      pass_status: 'lulus' | 'belum_lulus' | null;
    }>;
  }
): ReportCardDetail {
  const db = getDb();
  const stu = db.students.find((s) => s.id === input.student_id);
  if (!stu || !stu.group_id) throw new Error('Santri atau kelompok tidak ditemukan.');
  if (!ensureGroupAllowed(db, actor, stu.group_id)) {
    throw new Error('Tidak memiliki akses ke rapor santri ini.');
  }
  const periodId = input.period_id || getActivePeriodInternal(db).id;
  let rc = db.reportCards.find((r) => r.student_id === stu.id && r.period_id === periodId);

  if (rc && rc.status === 'locked' && actor.role === 'guru') {
    throw new Error('Rapor sudah dikunci oleh Admin dan tidak dapat diubah oleh Guru.');
  }

  const nextStatus =
    actor.role === 'guru'
      ? input.status === 'submitted'
        ? 'submitted'
        : 'draft'
      : input.status ?? rc?.status ?? 'draft';

  const isOverride = actor.role === 'admin';
  const oldSnapshot = rc ? { status: rc.status, teacher_note: rc.teacher_note } : null;

  if (!rc) {
    rc = {
      id: safeId('rc'),
      student_id: stu.id,
      group_id: stu.group_id,
      period_id: periodId,
      start_level: input.start_level ?? null,
      start_page: input.start_page ?? null,
      end_level: input.end_level ?? null,
      end_page: input.end_page ?? null,
      last_promotion_date: input.last_promotion_date ?? null,
      teacher_note: input.teacher_note ?? null,
      status: nextStatus,
      delivery_status: 'belum_dikirim',
      delivered_at: null,
      locked_by: nextStatus === 'locked' ? actor.id : null,
      locked_at: nextStatus === 'locked' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    db.reportCards.push(rc);
  } else {
    rc.start_level = input.start_level !== undefined ? input.start_level : rc.start_level;
    rc.start_page = input.start_page !== undefined ? input.start_page : rc.start_page;
    rc.end_level = input.end_level !== undefined ? input.end_level : rc.end_level;
    rc.end_page = input.end_page !== undefined ? input.end_page : rc.end_page;
    rc.last_promotion_date = input.last_promotion_date !== undefined ? input.last_promotion_date : rc.last_promotion_date;
    rc.teacher_note = input.teacher_note !== undefined ? input.teacher_note : rc.teacher_note;
    rc.status = nextStatus;
    if (nextStatus === 'locked') {
      rc.locked_by = actor.id;
      rc.locked_at = new Date().toISOString();
    }
    rc.updated_at = new Date().toISOString();
  }

  db.reportCardItems = db.reportCardItems.filter((i) => i.report_card_id !== rc.id);
  input.items.forEach((it) => {
    const predicate =
      it.scoring_type_snapshot === 'numeric' && typeof it.score_numeric === 'number'
        ? it.score_predicate || numericPredicate(it.score_numeric)
        : it.score_predicate;
    db.reportCardItems.push({
      id: safeId('rci'),
      report_card_id: rc.id,
      subject_id: it.subject_id,
      category_snapshot: it.category_snapshot,
      subject_name_snapshot: it.subject_name_snapshot,
      scoring_type_snapshot: it.scoring_type_snapshot,
      kkm_snapshot: it.kkm_snapshot,
      score_numeric: it.score_numeric,
      score_predicate: predicate,
      pass_status: it.pass_status,
    });
  });

  if (isOverride) {
    addAudit(actor, 'report_override', 'report_cards', rc.id, oldSnapshot, { status: rc.status, student: stu.full_name });
  }
  return buildReportDetail(db, rc);
}

export function mockSetReportLockStatus(
  actor: SessionUser,
  studentIds: string[],
  lock: boolean,
  periodId?: string
): { updated: number } {
  const db = getDb();
  const activePeriodId = periodId || getActivePeriodInternal(db).id;
  let updated = 0;
  studentIds.forEach((sid) => {
    const rc = db.reportCards.find((r) => r.student_id === sid && r.period_id === activePeriodId);
    if (!rc) return;
    const oldStatus = rc.status;
    rc.status = lock ? 'locked' : 'submitted';
    rc.locked_by = lock ? actor.id : null;
    rc.locked_at = lock ? new Date().toISOString() : null;
    rc.updated_at = new Date().toISOString();
    addAudit(actor, lock ? 'report_lock' : 'report_unlock', 'report_cards', rc.id, { status: oldStatus }, { status: rc.status });
    updated += 1;
  });
  return { updated };
}

export function mockMarkReportDelivered(actor: SessionUser, studentId: string, delivered: boolean): ReportCard | null {
  const db = getDb();
  const period = getActivePeriodInternal(db);
  const rc = db.reportCards.find((r) => r.student_id === studentId && r.period_id === period.id);
  if (!rc) return null;
  rc.delivery_status = delivered ? 'sudah_dikirim' : 'belum_dikirim';
  rc.delivered_at = delivered ? new Date().toISOString() : null;
  addAudit(actor, 'report_delivery_toggle', 'report_cards', rc.id, null, { delivery_status: rc.delivery_status });
  return rc;
}

// ============================================================================
// PPDB
// ============================================================================
export function mockListPpdb(): PpdbApplication[] {
  return [...getDb().ppdbApplications].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function mockCreatePpdb(actor: SessionUser, input: Partial<PpdbApplication> & { child_name: string; guardian_name: string; guardian_wa: string }): PpdbApplication {
  const db = getDb();
  const app: PpdbApplication = {
    id: safeId('ppdb'),
    registration_no: `PPDB-2026-${String(db.ppdbCounter++).padStart(3, '0')}`,
    child_name: input.child_name.trim(),
    birth_date: input.birth_date || null,
    gender: input.gender || 'L',
    guardian_name: input.guardian_name.trim(),
    guardian_wa: input.guardian_wa.trim(),
    address: input.address?.trim() || null,
    attachment_path: input.attachment_path || null,
    document_verified: Boolean(input.document_verified),
    placement_test_note: input.placement_test_note || null,
    recommended_level: input.recommended_level || null,
    assigned_group_id: input.assigned_group_id || null,
    status: input.status || 'baru',
    converted_student_id: null,
    created_at: new Date().toISOString(),
  };
  db.ppdbApplications.unshift(app);
  addAudit(actor, 'ppdb_create', 'ppdb_applications', app.id, null, { registration_no: app.registration_no, child_name: app.child_name });
  return app;
}

export function mockUpdatePpdb(actor: SessionUser, id: string, input: Partial<PpdbApplication>): PpdbApplication {
  const db = getDb();
  const app = db.ppdbApplications.find((p) => p.id === id);
  if (!app) throw new Error('Data PPDB tidak ditemukan.');
  Object.assign(app, input);
  addAudit(actor, 'ppdb_update', 'ppdb_applications', id, null, { status: app.status });
  return app;
}

export async function mockConvertPpdbToStudent(
  actor: SessionUser,
  id: string,
  groupId?: string
): Promise<{ student: SafeStudent; generatedCode: string; ppdb: PpdbApplication }> {
  const db = getDb();
  const app = db.ppdbApplications.find((p) => p.id === id);
  if (!app) throw new Error('Pendaftaran tidak ditemukan.');
  if (app.converted_student_id) throw new Error('Pendaftar ini sudah diaktifkan menjadi santri.');
  const targetGroup =
    groupId ||
    app.assigned_group_id ||
    db.groups.find((gr) => gr.level === (app.recommended_level || 'pra_tk'))?.id ||
    db.groups[0]?.id;

  const { student, generatedCode } = await mockCreateStudent(actor, {
    full_name: app.child_name,
    birth_date: app.birth_date,
    gender: app.gender,
    guardian_name: app.guardian_name,
    guardian_wa: app.guardian_wa,
    address: app.address,
    group_id: targetGroup,
    active_tracks: ['ummi_reading', 'daily_prayer'],
    monthly_infaq_amount: 50000,
  });

  app.status = 'diterima';
  app.assigned_group_id = targetGroup || null;
  app.converted_student_id = student.id;
  addAudit(actor, 'ppdb_convert', 'ppdb_applications', id, null, { converted_student_id: student.id, nis: student.nis });
  return { student, generatedCode, ppdb: app };
}

// ============================================================================
// INFAQ / KEUANGAN
// ============================================================================
export function mockListInfaq(month: number, year: number): InfaqPayment[] {
  const db = getDb();
  return db.students
    .filter((s) => s.status === 'aktif')
    .map((stu) => {
      let row = db.infaqPayments.find((p) => p.student_id === stu.id && p.month === month && p.year === year);
      if (!row) {
        row = {
          id: safeId('inf'),
          student_id: stu.id,
          month,
          year,
          amount: stu.monthly_infaq_amount,
          status: 'belum_lunas',
          paid_at: null,
          receipt_number: null,
          recorded_by: null,
          note: null,
        };
        db.infaqPayments.push(row);
      }
      const grp = stu.group_id ? db.groups.find((gr) => gr.id === stu.group_id) : null;
      return {
        ...row,
        student_name: stu.full_name,
        student_nis: stu.nis,
        group_name: grp?.name ?? '-',
        guardian_name: stu.guardian_name,
        guardian_wa: stu.guardian_wa,
      };
    });
}

export function mockGetInfaqById(id: string): InfaqPayment | null {
  const db = getDb();
  const row = db.infaqPayments.find((p) => p.id === id);
  if (!row) return null;
  const stu = db.students.find((s) => s.id === row.student_id);
  const grp = stu?.group_id ? db.groups.find((gr) => gr.id === stu.group_id) : null;
  return {
    ...row,
    student_name: stu?.full_name ?? '-',
    student_nis: stu?.nis ?? '-',
    group_name: grp?.name ?? '-',
    guardian_name: stu?.guardian_name ?? '-',
    guardian_wa: stu?.guardian_wa ?? '-',
  };
}

export function mockUpdateInfaq(
  actor: SessionUser,
  id: string,
  input: { status?: 'lunas' | 'belum_lunas'; amount?: number; note?: string }
): InfaqPayment {
  const db = getDb();
  const row = db.infaqPayments.find((p) => p.id === id);
  if (!row) throw new Error('Catatan infaq tidak ditemukan.');
  const old = { status: row.status, amount: row.amount };
  if (input.amount !== undefined) row.amount = input.amount;
  if (input.note !== undefined) row.note = input.note;
  if (input.status) {
    row.status = input.status;
    if (input.status === 'lunas') {
      row.paid_at = new Date().toISOString();
      row.recorded_by = actor.id;
      if (!row.receipt_number) {
        row.receipt_number = `KWT/${row.year}/${String(row.month).padStart(2, '0')}/${String(db.receiptCounter++).padStart(4, '0')}`;
      }
    } else {
      row.paid_at = null;
      row.receipt_number = null;
    }
  }
  addAudit(actor, row.status === 'lunas' ? 'infaq_paid' : 'infaq_unpaid', 'infaq_payments', id, old, { status: row.status, amount: row.amount });
  return row;
}

export function mockBulkSetGroupInfaq(actor: SessionUser, groupId: string, amount: number): { updated: number } {
  const db = getDb();
  let updated = 0;
  db.students
    .filter((s) => s.group_id === groupId && s.status === 'aktif')
    .forEach((s) => {
      s.monthly_infaq_amount = amount;
      const cur = db.infaqPayments.find((p) => p.student_id === s.id && p.month === DEMO_CURRENT_MONTH && p.year === DEMO_CURRENT_YEAR && p.status === 'belum_lunas');
      if (cur) cur.amount = amount;
      updated += 1;
    });
  addAudit(actor, 'infaq_bulk_amount', 'groups', groupId, null, { amount, updated });
  return { updated };
}

// ============================================================================
// 17 DOCUMENTS, ANNOUNCEMENTS, SETTINGS, AUDIT LOG, BACKUP
// ============================================================================
export function mockListDocuments(): TpqDocument[] {
  return [...getDb().documents].sort((a, b) => a.doc_number - b.doc_number);
}

export function mockUpdateDocument(actor: SessionUser, id: string, input: Partial<Pick<TpqDocument, 'title' | 'description' | 'file_path' | 'version_label'>>): TpqDocument {
  const db = getDb();
  const doc = db.documents.find((d) => d.id === id);
  if (!doc) throw new Error('Dokumen tidak ditemukan.');
  if (input.title !== undefined) doc.title = input.title.trim();
  if (input.description !== undefined) doc.description = input.description;
  if (input.file_path !== undefined) doc.file_path = input.file_path;
  if (input.version_label !== undefined) doc.version_label = input.version_label;
  doc.updated_by = actor.id;
  doc.updated_at = new Date().toISOString();
  addAudit(actor, 'document_update', 'tpq_documents', id, null, { doc_number: doc.doc_number, version_label: doc.version_label });
  return doc;
}

export function mockListAnnouncements(role?: UserRole): Announcement[] {
  const db = getDb();
  return db.announcements
    .filter((a) => (!role || role === 'admin' ? true : a.is_active && (a.target_role === 'all' || a.target_role === role)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function mockUpsertAnnouncement(
  actor: SessionUser,
  input: Partial<Announcement> & { title: string; body: string }
): Announcement {
  const db = getDb();
  if (input.id) {
    const existing = db.announcements.find((a) => a.id === input.id);
    if (!existing) throw new Error('Pengumuman tidak ditemukan.');
    Object.assign(existing, {
      title: input.title.trim(),
      body: input.body.trim(),
      event_date: input.event_date ?? existing.event_date,
      target_role: input.target_role ?? existing.target_role,
      is_active: input.is_active ?? existing.is_active,
    });
    return existing;
  }
  const row: Announcement = {
    id: safeId('ann'),
    title: input.title.trim(),
    body: input.body.trim(),
    event_date: input.event_date || null,
    target_role: input.target_role || 'guru',
    is_active: true,
    created_by: actor.id,
    created_at: new Date().toISOString(),
  };
  db.announcements.unshift(row);
  addAudit(actor, 'announcement_create', 'announcements', row.id, null, { title: row.title });
  return row;
}

export function mockDeleteAnnouncement(actor: SessionUser, id: string): void {
  const db = getDb();
  db.announcements = db.announcements.filter((a) => a.id !== id);
  addAudit(actor, 'announcement_delete', 'announcements', id, null, null);
}

export function mockGetSettings(): InstitutionSettings {
  return { ...getDb().settings };
}

export function mockUpdateSettings(actor: SessionUser, input: Partial<InstitutionSettings>): InstitutionSettings {
  const db = getDb();
  db.settings = {
    ...db.settings,
    ...input,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  addAudit(actor, 'settings_update', 'institution_settings', '1', null, { name: db.settings.name });
  return { ...db.settings };
}

export function mockListAuditLogs(limit = 100): AuditLog[] {
  return getDb().auditLogs.slice(0, limit);
}

export function mockExportFullBackup() {
  const db = getDb();
  return {
    exported_at: new Date().toISOString(),
    institution: db.settings.name,
    version: '1.0-mockup',
    tables: {
      profiles: db.profiles,
      academic_periods: db.periods,
      groups: db.groups,
      students: db.students.map((s) => ({ ...s, access_code_hash: '[REDACTED_HMAC]' })),
      master_subjects: db.subjects,
      attendances: db.attendances,
      daily_progress_logs: db.progressLogs,
      level_promotions: db.promotions,
      report_cards: db.reportCards,
      report_card_items: db.reportCardItems,
      ppdb_applications: db.ppdbApplications,
      infaq_payments: db.infaqPayments,
      tpq_documents: db.documents,
      announcements: db.announcements,
      institution_settings: db.settings,
      audit_logs: db.auditLogs,
    },
  };
}
