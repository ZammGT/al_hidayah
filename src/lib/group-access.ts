import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export function isMissingGroupTeachersTable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const details = error as { code?: string; message?: string };
  return details.code === 'PGRST205' || details.code === '42P01' ||
    Boolean(details.message?.includes("Could not find the table 'public.group_teachers'"));
}

export async function getTeacherGroupIds(
  supabase: SupabaseAdmin,
  teacherId: string
): Promise<string[]> {
  const [{ data: assignments, error: assignmentsError }, { data: legacyGroups, error: legacyError }] =
    await Promise.all([
      supabase.from('group_teachers').select('group_id').eq('teacher_id', teacherId),
      supabase.from('groups').select('id').eq('teacher_id', teacherId),
    ]);

  if (assignmentsError && !isMissingGroupTeachersTable(assignmentsError)) throw assignmentsError;
  if (legacyError) throw legacyError;
  return [...new Set([
    ...(!assignmentsError ? (assignments ?? []).map((assignment) => assignment.group_id) : []),
    ...(legacyGroups ?? []).map((group) => group.id),
  ])];
}

export async function isTeacherAssignedToGroup(
  supabase: SupabaseAdmin,
  teacherId: string,
  groupId: string | null
): Promise<boolean> {
  if (!groupId) return false;
  const groupIds = await getTeacherGroupIds(supabase, teacherId);
  return groupIds.includes(groupId);
}
