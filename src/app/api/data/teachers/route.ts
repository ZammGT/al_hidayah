import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import {
  mockCreateTeacher,
  mockDeleteTeacher,
  mockListTeachers,
  mockResetTeacherPassword,
  mockUpdateTeacher,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { createSupabaseAdminClient, toSyntheticEmail } from '@/lib/supabase/admin';
import { isMissingGroupTeachersTable } from '@/lib/group-access';
import { isMockMode } from '@/lib/utils';
import { normalizeUsername } from '@/lib/utils';
import { USERNAME_REGEX } from '@/lib/constants';

function makeTemporaryPassword(): string {
  return `tpq-${randomBytes(8).toString('hex')}`;
}

async function assignGroups(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  profileId: string,
  groupIds: string[]
) {
  const uniqueGroupIds = [...new Set(groupIds)];
  const [{ data: assignedLinks, error: linksError }, { data: primaryGroups, error: primaryError }] = await Promise.all([
    supabase.from('group_teachers').select('group_id').eq('teacher_id', profileId),
    supabase.from('groups').select('id').eq('teacher_id', profileId),
  ]);
  if (isMissingGroupTeachersTable(linksError)) {
    throw new Error('Penugasan beberapa guru belum aktif. Jalankan migrasi supabase/migrations/002_group_teachers.sql terlebih dahulu.');
  }
  if (linksError) throw linksError;
  if (primaryError) throw primaryError;

  if (uniqueGroupIds.length) {
    const { data: validGroups, error: validateError } = await supabase
      .from('groups')
      .select('id')
      .in('id', uniqueGroupIds);
    if (validateError) throw validateError;
    if ((validGroups ?? []).length !== uniqueGroupIds.length) {
      throw new Error('Satu atau lebih kelompok yang dipilih tidak ditemukan. Muat ulang halaman lalu coba lagi.');
    }
  }

  const retainedIds = new Set(uniqueGroupIds);
  const removedPrimaryIds = (primaryGroups ?? [])
    .map((group) => group.id)
    .filter((groupId) => !retainedIds.has(groupId));

  const { error: removeLinksError } = await supabase
    .from('group_teachers')
    .delete()
    .eq('teacher_id', profileId);
  if (removeLinksError) throw removeLinksError;

  if (uniqueGroupIds.length) {
    const { error: assignError } = await supabase
      .from('group_teachers')
      .insert(uniqueGroupIds.map((groupId) => ({ group_id: groupId, teacher_id: profileId })));
    if (assignError) throw assignError;
  }

  if (removedPrimaryIds.length) {
    const { data: remainingLinks, error } = await supabase
      .from('group_teachers')
      .select('group_id, teacher_id')
      .in('group_id', removedPrimaryIds);
    if (error) throw error;
    for (const groupId of removedPrimaryIds) {
      const nextTeacherId = remainingLinks?.find((link) => link.group_id === groupId)?.teacher_id ?? null;
      const { error: updateError } = await supabase
        .from('groups')
        .update({ teacher_id: nextTeacherId })
        .eq('id', groupId);
      if (updateError) throw updateError;
    }
  }

  const { data: groupsWithoutPrimary, error: unassignedError } = uniqueGroupIds.length
    ? await supabase.from('groups').select('id').in('id', uniqueGroupIds).is('teacher_id', null)
    : { data: [], error: null };
  if (unassignedError) throw unassignedError;
  if (groupsWithoutPrimary?.length) {
    const { error } = await supabase
      .from('groups')
      .update({ teacher_id: profileId })
      .in('id', groupsWithoutPrimary.map((group) => group.id));
    if (error) throw error;
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const [{ data: profiles, error: profilesError }, { data: groups, error: groupsError }, { data: assignments, error: assignmentsError }] = await Promise.all([
        supabase.from('profiles').select('*').eq('role', 'guru').order('full_name'),
        supabase.from('groups').select('id, name, teacher_id'),
        supabase.from('group_teachers').select('group_id, teacher_id'),
      ]);
      if (profilesError) throw profilesError;
      if (groupsError) throw groupsError;
      if (assignmentsError && !isMissingGroupTeachersTable(assignmentsError)) throw assignmentsError;
      const teachers = (profiles ?? []).map((profile) => {
        const assignedIds = new Set([
          ...(!assignmentsError ? (assignments ?? []).filter((assignment) => assignment.teacher_id === profile.id).map((assignment) => assignment.group_id) : []),
          ...(groups ?? []).filter((group) => group.teacher_id === profile.id).map((group) => group.id),
        ]);
        const assignedGroups = (groups ?? []).filter((group) => assignedIds.has(group.id));
        return {
          ...profile,
          group_ids: assignedGroups.map((group) => group.id),
          group_names: assignedGroups.map((group) => group.name),
        };
      });
      return NextResponse.json({ teachers });
    }
    return NextResponse.json({ teachers: mockListTeachers() });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!isMockMode()) {
      const username = normalizeUsername(String(body.username ?? ''));
      const fullName = String(body.full_name ?? '').trim();
      if (!USERNAME_REGEX.test(username)) {
        return NextResponse.json({
          error: 'Username harus 3–32 karakter huruf kecil, angka, titik, underscore, atau strip.',
        }, { status: 400 });
      }
      if (!fullName) return NextResponse.json({ error: 'Nama lengkap wajib diisi.' }, { status: 400 });

      const supabase = createSupabaseAdminClient();
      const temporaryPassword = String(body.temp_password ?? '').trim() || makeTemporaryPassword();
      const { data: createdUser, error: createUserError } = await supabase.auth.admin.createUser({
        email: toSyntheticEmail(username),
        password: temporaryPassword,
        email_confirm: true,
      });
      if (createUserError) throw createUserError;
      if (!createdUser.user) throw new Error('Supabase tidak mengembalikan akun guru yang dibuat.');

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: createdUser.user.id,
          username,
          full_name: fullName,
          role: 'guru',
          phone_wa: body.phone_wa || null,
          is_examiner: Boolean(body.is_examiner),
          is_active: true,
          must_change_password: true,
        })
        .select('*')
        .single();
      if (profileError) {
        await supabase.auth.admin.deleteUser(createdUser.user.id);
        if (profileError.code === '23505') throw new Error('Username sudah digunakan.');
        throw profileError;
      }

      try {
        await assignGroups(supabase, profile.id, Array.isArray(body.group_ids) ? body.group_ids : []);
      } catch (error) {
        await supabase.from('profiles').delete().eq('id', profile.id);
        await supabase.auth.admin.deleteUser(profile.id);
        throw error;
      }
      return NextResponse.json({ profile, tempPassword: temporaryPassword }, { status: 201 });
    }
    const result = mockCreateTeacher(auth, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID guru wajib disertakan.' }, { status: 400 });
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { data: currentProfile, error: profileLookupError } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('id', id)
        .maybeSingle();
      if (profileLookupError) throw profileLookupError;
      if (!currentProfile) return NextResponse.json({ error: 'Data pengajar tidak ditemukan.' }, { status: 404 });
      if (currentProfile.role === 'admin' && rest.is_active === false) {
        return NextResponse.json({ error: 'Akun Admin tidak dapat dinonaktifkan.' }, { status: 400 });
      }

      const updates: Record<string, unknown> = {};
      for (const key of ['full_name', 'phone_wa', 'is_examiner', 'is_active', 'signature_path']) {
        if (key in rest) updates[key] = rest[key];
      }
      if (typeof updates.full_name === 'string') updates.full_name = updates.full_name.trim();
      let profile = currentProfile;
      if (Object.keys(updates).length) {
        const { data, error } = await supabase
          .from('profiles')
          .update(updates)
          .eq('id', id)
          .select('*')
          .single();
        if (error) throw error;
        profile = data;
      } else {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
        if (error) throw error;
        profile = data;
      }
      if (Array.isArray(rest.group_ids)) await assignGroups(supabase, id, rest.group_ids);
      return NextResponse.json({ profile });
    }
    const profile = mockUpdateTeacher(auth, id, rest);
    return NextResponse.json({ profile });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID guru wajib disertakan.' }, { status: 400 });
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const temporaryPassword = makeTemporaryPassword();
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return NextResponse.json({ error: 'Data pengajar tidak ditemukan.' }, { status: 404 });
      if (profile.role === 'admin') {
        return NextResponse.json({ error: 'Password akun Admin tidak dapat direset melalui dashboard.' }, { status: 400 });
      }
      const { error: authError } = await supabase.auth.admin.updateUserById(id, {
        password: temporaryPassword,
      });
      if (authError) throw authError;
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ must_change_password: true })
        .eq('id', id);
      if (updateError) throw updateError;
      return NextResponse.json({ tempPassword: temporaryPassword });
    }
    const result = mockResetTeacherPassword(auth, id);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID guru wajib disertakan.' }, { status: 400 });
    if (!isMockMode()) {
      if (auth.id === id) {
        return NextResponse.json({ error: 'Tidak dapat menghapus akun yang sedang digunakan.' }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return NextResponse.json({ error: 'Data pengajar tidak ditemukan.' }, { status: 404 });
      if (profile.role === 'admin') {
        return NextResponse.json({ error: 'Akun Admin tidak dapat dihapus melalui dashboard.' }, { status: 400 });
      }
      const detachProfileReferences = await Promise.all([
        supabase.from('groups').update({ teacher_id: null }).eq('teacher_id', id),
        supabase.from('attendances').update({ recorded_by: null }).eq('recorded_by', id),
        supabase.from('daily_progress_logs').update({ recorded_by: null }).eq('recorded_by', id),
        supabase.from('level_promotions').update({ examiner_id: null }).eq('examiner_id', id),
        supabase.from('level_promotions').update({ created_by: null }).eq('created_by', id),
        supabase.from('report_cards').update({ locked_by: null }).eq('locked_by', id),
        supabase.from('infaq_payments').update({ recorded_by: null }).eq('recorded_by', id),
        supabase.from('tpq_documents').update({ updated_by: null }).eq('updated_by', id),
        supabase.from('announcements').update({ created_by: null }).eq('created_by', id),
        supabase.from('audit_logs').update({ actor_id: null }).eq('actor_id', id),
      ]);
      const detachError = detachProfileReferences.find(({ error }) => error)?.error;
      if (detachError) throw detachError;
      const { error: assignmentDeleteError } = await supabase.from('group_teachers').delete().eq('teacher_id', id);
      if (assignmentDeleteError && !isMissingGroupTeachersTable(assignmentDeleteError)) throw assignmentDeleteError;
      const { error: deleteUserError } = await supabase.auth.admin.deleteUser(id);
      if (deleteUserError) throw deleteUserError;
      return NextResponse.json({ ok: true });
    }
    mockDeleteTeacher(auth, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}