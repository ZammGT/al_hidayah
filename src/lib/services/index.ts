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
  TpqDocument,
  UmmiLevel,
  UserRole,
  WaliPortalData,
} from '@/types/database';

/**
 * Helper fetch tipis untuk Service / Repository Pattern di sisi client.
 * Semua akses data UI melewati `src/lib/services/*`, sehingga pergantian
 * NEXT_PUBLIC_USE_MOCK_DATA=true <-> false tidak mengubah komponen UI.
 */
async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((payload as { error?: string }).error || 'Terjadi kendala saat menghubungi server.');
  }
  return payload as T;
}

export const authService = {
  login: (username: string, password: string) =>
    apiFetch<{ user: SessionUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => apiFetch<{ user: SessionUser | null }>('/api/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<{ user: SessionUser }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export const waliService = {
  verify: (code: string, birthDate?: string) =>
    apiFetch<{ ok: boolean }>('/api/wali/verify', {
      method: 'POST',
      body: JSON.stringify({ code, birthDate }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/wali/logout', { method: 'POST' }),
  getPortalData: () => apiFetch<{ data: WaliPortalData }>('/api/wali/data'),
};

export const dashboardService = {
  getAdminStats: (periodId?: string) =>
    apiFetch<{ stats: AdminDashboardStats }>(
      `/api/data/dashboard${periodId ? `?periodId=${encodeURIComponent(periodId)}` : ''}`
    ),
};

export const teacherService = {
  list: () =>
    apiFetch<{ teachers: Array<Profile & { group_ids: string[]; group_names: string[] }> }>(
      '/api/data/teachers'
    ),
  create: (input: {
    username: string;
    full_name: string;
    role: UserRole;
    phone_wa?: string;
    is_examiner?: boolean;
    temp_password?: string;
    group_ids?: string[];
  }) =>
    apiFetch<{ profile: Profile; tempPassword: string }>('/api/data/teachers', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (
    id: string,
    input: Partial<{
      full_name: string;
      phone_wa: string | null;
      is_examiner: boolean;
      is_active: boolean;
      signature_path: string | null;
      group_ids: string[];
    }>
  ) =>
    apiFetch<{ profile: Profile }>(`/api/data/teachers`, {
      method: 'PATCH',
      body: JSON.stringify({ id, ...input }),
    }),
  resetPassword: (id: string) =>
    apiFetch<{ tempPassword: string }>(`/api/data/teachers`, {
      method: 'PUT',
      body: JSON.stringify({ id }),
    }),
  delete: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/data/teachers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export const studentService = {
  list: (params?: { groupId?: string; date?: string }) => {
    const qs = new URLSearchParams();
    if (params?.groupId) qs.set('groupId', params.groupId);
    if (params?.date) qs.set('date', params.date);
    const query = qs.toString();
    return apiFetch<{ students: SafeStudent[] }>(`/api/data/students${query ? `?${query}` : ''}`);
  },
  create: (input: {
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
  }) =>
    apiFetch<{ student: SafeStudent; generatedCode: string }>('/api/data/students', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (id: string, input: Record<string, unknown>) =>
    apiFetch<{ student: SafeStudent }>('/api/data/students', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...input }),
    }),
  resetCode: (id: string) =>
    apiFetch<{ student: SafeStudent; generatedCode: string }>('/api/data/students/access-code', {
      method: 'POST',
      body: JSON.stringify({ id, action: 'reset' }),
    }),
  toggleCode: (id: string, active: boolean) =>
    apiFetch<{ student: SafeStudent }>('/api/data/students/access-code', {
      method: 'POST',
      body: JSON.stringify({ id, action: active ? 'activate' : 'deactivate' }),
    }),
  delete: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/data/students?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export const academicService = {
  list: () =>
    apiFetch<{
      periods: AcademicPeriod[];
      groups: Array<Group & { teacher_name: string | null; student_count: number }>;
      subjects: MasterSubject[];
    }>('/api/data/academics'),
  createPeriod: (input: Omit<AcademicPeriod, 'id'>) =>
    apiFetch<{ period: AcademicPeriod }>('/api/data/academics', {
      method: 'POST',
      body: JSON.stringify({ entity: 'period', payload: input }),
    }),
  activatePeriod: (id: string) =>
    apiFetch<{ period: AcademicPeriod }>('/api/data/academics', {
      method: 'PATCH',
      body: JSON.stringify({ entity: 'period_activate', id }),
    }),
  saveGroup: (input: Partial<Group> & { name: string; level: UmmiLevel }) =>
    apiFetch<{ group: Group }>('/api/data/academics', {
      method: 'POST',
      body: JSON.stringify({ entity: 'group', payload: input }),
    }),
  saveSubject: (
    input: Partial<MasterSubject> & {
      name: string;
      category: MasterSubject['category'];
      scoring_type: MasterSubject['scoring_type'];
    }
  ) =>
    apiFetch<{ subject: MasterSubject }>('/api/data/academics', {
      method: 'POST',
      body: JSON.stringify({ entity: 'subject', payload: input }),
    }),
  delete: (entity: 'group' | 'subject' | 'period', id: string) =>
    apiFetch<{ ok: boolean }>('/api/data/academics', {
      method: 'DELETE',
      body: JSON.stringify({ entity, id }),
    }),
};

export const attendanceService = {
  list: (date: string, groupId?: string) => {
    const qs = new URLSearchParams({ date });
    if (groupId) qs.set('groupId', groupId);
    return apiFetch<{ attendances: Attendance[] }>(`/api/data/attendance?${qs.toString()}`);
  },
  saveBulk: (date: string, entries: Array<{ student_id: string; status: AttendanceStatus }>) =>
    apiFetch<{ attendances: Attendance[] }>('/api/data/attendance', {
      method: 'POST',
      body: JSON.stringify({ date, entries }),
    }),
};

export const progressService = {
  list: (params?: { studentId?: string; groupId?: string; date?: string }) => {
    const qs = new URLSearchParams();
    if (params?.studentId) qs.set('studentId', params.studentId);
    if (params?.groupId) qs.set('groupId', params.groupId);
    if (params?.date) qs.set('date', params.date);
    const q = qs.toString();
    return apiFetch<{ logs: DailyProgressLog[] }>(`/api/data/progress${q ? `?${q}` : ''}`);
  },
  saveModular: (input: {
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
  }) =>
    apiFetch<{ logs: DailyProgressLog[] }>('/api/data/progress', {
      method: 'POST',
      body: JSON.stringify({ mode: 'modular', ...input }),
    }),
  saveBatch: (input: {
    log_date: string;
    track_type: Exclude<ProgressTrack, 'ummi_reading'>;
    subject_id: string;
    verse_range?: string;
    entries: Array<{ student_id: string; quality: 'lanjut' | 'mengulang'; note?: string }>;
  }) =>
    apiFetch<{ logs: DailyProgressLog[] }>('/api/data/progress', {
      method: 'POST',
      body: JSON.stringify({ mode: 'batch', ...input }),
    }),
};

export const promotionService = {
  list: (status?: string) =>
    apiFetch<{ promotions: LevelPromotion[] }>(
      `/api/data/promotions${status ? `?status=${encodeURIComponent(status)}` : ''}`
    ),
  create: (input: { student_id: string; from_level: UmmiLevel; to_level: UmmiLevel; notes?: string }) =>
    apiFetch<{ promotion: LevelPromotion }>('/api/data/promotions', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  decide: (
    id: string,
    decision: { status: 'passed' | 'retry'; exam_date?: string; examiner_id?: string; notes?: string }
  ) =>
    apiFetch<{ promotion: LevelPromotion }>('/api/data/promotions', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...decision }),
    }),
};

export const reportService = {
  list: (groupId?: string, periodId?: string) => {
    const qs = new URLSearchParams();
    if (groupId) qs.set('groupId', groupId);
    if (periodId) qs.set('periodId', periodId);
    const q = qs.toString();
    return apiFetch<{ reports: ReportCardDetail[] }>(`/api/data/reports${q ? `?${q}` : ''}`);
  },
  getByStudent: (studentId: string, periodId?: string) => {
    const qs = new URLSearchParams({ studentId });
    if (periodId) qs.set('periodId', periodId);
    return apiFetch<{ report: ReportCardDetail }>(`/api/data/reports?${qs.toString()}`);
  },
  save: (input: {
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
  }) =>
    apiFetch<{ report: ReportCardDetail }>('/api/data/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  setLock: (studentIds: string[], lock: boolean, periodId?: string) =>
    apiFetch<{ updated: number }>('/api/data/reports', {
      method: 'PATCH',
      body: JSON.stringify({ action: 'lock', studentIds, lock, periodId }),
    }),
  markDelivered: (studentId: string, delivered: boolean) =>
    apiFetch<{ report: ReportCard | null }>('/api/data/reports', {
      method: 'PATCH',
      body: JSON.stringify({ action: 'delivery', studentId, delivered }),
    }),
};

export const ppdbService = {
  list: () => apiFetch<{ applications: PpdbApplication[] }>('/api/data/ppdb'),
  create: (input: Partial<PpdbApplication> & { child_name: string; guardian_name: string; guardian_wa: string }) =>
    apiFetch<{ application: PpdbApplication }>('/api/data/ppdb', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (id: string, input: Partial<PpdbApplication>) =>
    apiFetch<{ application: PpdbApplication }>('/api/data/ppdb', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...input }),
    }),
  convertToStudent: (id: string, groupId?: string) =>
    apiFetch<{ student: SafeStudent; generatedCode: string; ppdb: PpdbApplication }>('/api/data/ppdb', {
      method: 'PUT',
      body: JSON.stringify({ id, groupId }),
    }),
};

export const infaqService = {
  list: (month: number, year: number) =>
    apiFetch<{ payments: InfaqPayment[] }>(`/api/data/infaq?month=${month}&year=${year}`),
  update: (id: string, input: { status?: 'lunas' | 'belum_lunas'; amount?: number; note?: string }) =>
    apiFetch<{ payment: InfaqPayment }>('/api/data/infaq', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...input }),
    }),
  bulkSetAmount: (groupId: string, amount: number) =>
    apiFetch<{ updated: number }>('/api/data/infaq', {
      method: 'POST',
      body: JSON.stringify({ groupId, amount }),
    }),
};

export const documentService = {
  list: () => apiFetch<{ documents: TpqDocument[] }>('/api/data/documents'),
  update: (id: string, input: Partial<Pick<TpqDocument, 'title' | 'description' | 'file_path' | 'version_label'>>) =>
    apiFetch<{ document: TpqDocument }>('/api/data/documents', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...input }),
    }),
};

export const announcementService = {
  list: () => apiFetch<{ announcements: Announcement[] }>('/api/data/announcements'),
  save: (input: Partial<Announcement> & { title: string; body: string }) =>
    apiFetch<{ announcement: Announcement }>('/api/data/announcements', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  remove: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/data/announcements?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export const settingsService = {
  get: () => apiFetch<{ settings: InstitutionSettings; auditLogs: AuditLog[] }>('/api/data/settings'),
  update: (input: Partial<InstitutionSettings>) =>
    apiFetch<{ settings: InstitutionSettings }>('/api/data/settings', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  exportBackup: () => apiFetch<Record<string, unknown>>('/api/data/backup'),
};