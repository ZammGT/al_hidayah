import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export async function getTeacherGroupIds(
  supabase: SupabaseAdmin,
  teacherId: string
): Promise<string[]> {
  const [{ data: assignments, error: assignmentsError }, { data: legacyGroups, error: legacyError }] =
    await Promise.all([
      supabase.from('group_teachers').select('group_id').eq('teacher_id', teacherId),
      supabase.from('groups').select('id').eq('teacher_id', teacherId),
    ]);

  if (assignmentsError) throw assignmentsError;
  if (legacyError) throw legacyError;
  return [...new Set([
    ...(assignments ?? []).map((assignment) => assignment.group_id),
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
