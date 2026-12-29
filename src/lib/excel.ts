'use client';

import * as XLSX from 'xlsx';
import type { ProgressTrack, UmmiLevel } from '@/types/database';
import { PROGRESS_TRACKS, UMMI_LEVEL_LABEL } from '@/lib/constants';

export interface ImportedStudentRow {
  nis: string;
  full_name: string;
  gender: 'L' | 'P';
  birth_date: string;
  guardian_name: string;
  guardian_wa: string;
  address: string;
  group_name: string;
  active_tracks: ProgressTrack[];
  monthly_infaq_amount: number;
  errors: string[];
}

export interface ImportedScoreRow {
  nis: string;
  student_name?: string;
  scores: Record<string, number | string>;
  errors: string[];
}

export function normalizeScoreHeader(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('id-ID')
    .replace(/[^a-z0-9]/g, '');
}

function parseStudentBirthDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  return String(value ?? '').trim();
}

function parseInfaqAmount(value: unknown): number | null {
  if (value === undefined || value === null || String(value).trim() === '') return 50000;
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : null;
  const digits = String(value).replace(/[^\d]/g, '');
  return digits ? Number(digits) : null;
}

export function exportToExcel(
  filename: string,
  sheetName: string,
  rows: Array<Record<string, unknown>>
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function downloadStudentTemplate(groupNames: string[]): void {
  const sample = [
    {
      NIS: '2026-101',
      'Nama Lengkap': 'Contoh Santri Satu',
      'L/P': 'L',
      'Tanggal Lahir (YYYY-MM-DD)': '2018-05-10',
      'Nama Wali': 'Bpk. Fulan',
      'No WA Wali': '081200009999',
      Alamat: 'Jl. Contoh No. 1',
      Kelompok: groupNames[0] || 'Jilid 1A',
      'Program Aktif (pisahkan koma)': 'ummi_reading,daily_prayer,tahfidz',
      'Nominal Infaq': 50000,
    },
  ];
  const guide = [
    { Kolom: 'Kelompok tersedia', Nilai: groupNames.join(', ') },
    { Kolom: 'Program Aktif valid', Nilai: PROGRESS_TRACKS.map((t) => `${t.value} (${t.label})`).join(' | ') },
    { Kolom: 'Kode Unik 4 Huruf', Nilai: 'Dibuat otomatis oleh sistem saat disimpan (jangan diisi manual).' },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'Template_Santri');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(guide), 'Panduan');
  XLSX.writeFile(wb, 'template-import-santri-tpq-alhidayah.xlsx');
}

export async function parseStudentExcel(
  file: File,
  existingNis: Set<string>,
  validGroups: string[]
): Promise<ImportedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  const validTracks = new Set<string>(PROGRESS_TRACKS.map((t) => t.value));
  const groupSet = new Set(validGroups.map((g) => g.toLowerCase()));

  return rawRows.map((row) => {
    const errors: string[] = [];
    const nis = String(row['NIS'] ?? row['nis'] ?? '').trim();
    const full_name = String(row['Nama Lengkap'] ?? row['full_name'] ?? '').trim();
    const rawGender = String(row['L/P'] ?? row['gender'] ?? 'L').trim().toUpperCase();
    const gender: 'L' | 'P' = rawGender === 'P' ? 'P' : 'L';
    const birthDateValue = [
      row['Tanggal Lahir (YYYY-MM-DD)'],
      row['Tanggal Lahir'],
      row['birth_date'],
    ].find((value) => value !== undefined && value !== null && String(value).trim() !== '');
    const birth_date = parseStudentBirthDate(birthDateValue);
    const guardian_name = String(row['Nama Wali'] ?? row['guardian_name'] ?? '').trim();
    const guardian_wa = String(row['No WA Wali'] ?? row['guardian_wa'] ?? '').trim();
    const address = String(row['Alamat'] ?? row['address'] ?? '').trim();
    const group_name = String(row['Kelompok'] ?? row['group_name'] ?? '').trim();
    const rawTracks = String(row['Program Aktif (pisahkan koma)'] ?? row['active_tracks'] ?? 'ummi_reading');
    const parsedTracks = rawTracks
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is ProgressTrack => validTracks.has(s));
    const active_tracks: ProgressTrack[] = parsedTracks.length > 0 ? parsedTracks : ['ummi_reading'];
    const infaqValue = [row['Nominal Infaq'], row['Infaq'], row['monthly_infaq_amount']]
      .find((value) => value !== undefined && value !== null && String(value).trim() !== '');
    const parsedInfaq = parseInfaqAmount(infaqValue);
    const monthly_infaq_amount = parsedInfaq ?? 0;

    if (!nis) errors.push('NIS wajib diisi');
    if (nis && existingNis.has(nis)) errors.push('NIS sudah terdaftar');
    if (!full_name) errors.push('Nama lengkap wajib diisi');
    if (parsedInfaq === null) errors.push('Nominal infaq harus berupa angka yang valid');
    if (group_name && !groupSet.has(group_name.toLowerCase())) {
      errors.push(`Kelompok "${group_name}" tidak ditemukan`);
    }
    return {
      nis,
      full_name,
      gender,
      birth_date,
      guardian_name,
      guardian_wa,
      address,
      group_name,
      active_tracks,
      monthly_infaq_amount,
      errors,
    };
  });
}

export function downloadScoreTemplate(
  groupName: string,
  students: Array<{ nis: string; full_name: string }>,
  subjectNames: string[]
): void {
  const rows = students.map((s) => {
    const base: Record<string, string | number> = {
      NIS: s.nis,
      'Nama Santri': s.full_name,
    };
    subjectNames.forEach((name) => {
      base[name] = '';
    });
    return base;
  });
  exportToExcel(
    `template-nilai-${groupName.toLowerCase().replace(/\s+/g, '-')}.xlsx`,
    'Nilai_Rapor',
    rows
  );
}

export async function parseScoreExcel(
  file: File,
  subjectNames: string[],
  validNis?: Set<string>,
  options?: { groupName?: string; groupNameByNis?: Map<string, string> }
): Promise<ImportedScoreRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  return rawRows.map((row) => {
    const errors: string[] = [];
    const normalizedRow = new Map(
      Object.entries(row).map(([key, value]) => [normalizeScoreHeader(key), value])
    );
    const getValue = (...keys: string[]) => {
      for (const key of keys) {
        const value = normalizedRow.get(normalizeScoreHeader(key));
        if (value !== undefined && value !== null && String(value).trim() !== '') return value;
      }
      return '';
    };
    const nis = String(getValue('NIS', 'NIS Santri', 'nis')).trim();
    const student_name = String(getValue('Nama Santri', 'Nama', 'full_name')).trim();
    const scores: Record<string, number | string> = {};
    const headerNames = new Set([...normalizedRow.keys()]);
    const matchedSubjectColumns = subjectNames.filter((name) => headerNames.has(normalizeScoreHeader(name))).length;
    if (!nis) errors.push('NIS wajib diisi');
    else if (validNis && !validNis.has(nis)) {
      const sourceGroup = options?.groupNameByNis?.get(nis);
      errors.push(
        sourceGroup
          ? `NIS terdaftar di kelompok ${sourceGroup}, bukan ${options.groupName || 'kelompok ini'}`
          : 'NIS tidak ditemukan di kelompok ini'
      );
    }
    subjectNames.forEach((name) => {
      const raw = getValue(name);
      if (raw === '') return;
      const numericText = typeof raw === 'string' ? raw.trim().replace(',', '.') : raw;
      const num = Number(numericText);
      if (!Number.isFinite(num)) {
        errors.push(`${name}: nilai harus berupa angka`);
      } else if (num < 0 || num > 100) {
        errors.push(`${name}: harus 0–100`);
      } else {
        scores[name] = num;
      }
    });
    if (Object.keys(scores).length === 0) {
      errors.push(
        matchedSubjectColumns === 0
          ? 'Kolom mapel tidak cocok dengan template kelompok ini'
          : 'Belum ada nilai angka yang terisi'
      );
    }
    return { nis, student_name, scores, errors };
  });
}

export function exportBackupJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportLevelLabel(level: UmmiLevel | null | undefined): string {
  return level ? UMMI_LEVEL_LABEL[level] : '-';
}
