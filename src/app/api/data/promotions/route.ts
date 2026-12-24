import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import {
  mockCreatePromotion,
  mockDecidePromotion,
  mockListPromotions,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin, requireApiUser } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const status = req.nextUrl.searchParams.get('status') || undefined;
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const [{ data: groups, error: groupsError }, { data: examiners, error: examinersError }] = await Promise.all([
        supabase.from('groups').select('id, name, teacher_id'),
        supabase.from('profiles').select('id, full_name').eq('is_examiner', true),
      ]);
      if (groupsError) throw groupsError;
      if (examinersError) throw examinersError;
      const visibleGroupIds = auth.role === 'admin'
        ? (groups ?? []).map((group) => group.id)
        : (groups ?? []).filter((group) => group.teacher_id === auth.id).map((group) => group.id);
      const { data: students, error: studentsError } = visibleGroupIds.length
        ? await supabase.from('students').select('id, full_name, nis, group_id').in('group_id', visibleGroupIds)
        : { data: [], error: null };
      if (studentsError) throw studentsError;
      const studentIds = (students ?? []).map((student) => student.id);
      if (!studentIds.length) return NextResponse.json({ promotions: [] });
      let query = supabase.from('level_promotions').select('*').in('student_id', studentIds).order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);
      const { data: rows, error } = await query;
      if (error) throw error;
      const studentsById = new Map((students ?? []).map((student) => [student.id, student]));
      const groupsById = new Map((groups ?? []).map((group) => [group.id, group]));
      const examinersById = new Map((examiners ?? []).map((examiner) => [examiner.id, examiner.full_name]));
      const promotions = (rows ?? []).map((promotion) => {
        const student = studentsById.get(promotion.student_id);
        const group = student?.group_id ? groupsById.get(student.group_id) : undefined;
        return {
          ...promotion,
          student_name: student?.full_name ?? null,
          student_nis: student?.nis ?? null,
          group_name: group?.name ?? null,
          examiner_name: promotion.examiner_id ? examinersById.get(promotion.examiner_id) ?? null : null,
        };
      });
      return NextResponse.json({ promotions });
    }
    return NextResponse.json({ promotions: mockListPromotions(status, auth) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiUser(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, group_id, status')
        .eq('id', body.student_id)
        .maybeSingle();
      if (studentError) throw studentError;
      if (!student || student.status !== 'aktif') {
        return NextResponse.json({ error: 'Santri aktif tidak ditemukan.' }, { status: 404 });
      }
      if (auth.role === 'guru') {
        const { data: group, error } = await supabase
          .from('groups')
          .select('id')
          .eq('id', student.group_id)
          .eq('teacher_id', auth.id)
          .maybeSingle();
        if (error) throw error;
        if (!group) return NextResponse.json({ error: 'Tidak memiliki akses ke santri ini.' }, { status: 403 });
      }
      const { data: examiners, error: examinerError } = await supabase
        .from('profiles')
        .select('id')
        .eq('is_examiner', true)
        .limit(1);
      if (examinerError) throw examinerError;
      const { data: promotion, error } = await supabase
        .from('level_promotions')
        .insert({
          student_id: student.id,
          from_level: body.from_level,
          to_level: body.to_level,
          proposed_date: new Date().toISOString().slice(0, 10),
          examiner_id: examiners?.[0]?.id ?? null,
          status: 'pending',
          notes: body.notes?.trim() || null,
          created_by: auth.id,
        })
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ promotion }, { status: 201 });
    }
    const promotion = mockCreatePromotion(auth, body);
    return NextResponse.json({ promotion }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...decision } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID pengajuan wajib diisi.' }, { status: 400 });
    if (!isMockMode()) {
      if (decision.status !== 'passed' && decision.status !== 'retry') {
        return NextResponse.json({ error: 'Hasil tes tidak valid.' }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
      const { data: existing, error: lookupError } = await supabase
        .from('level_promotions')
        .select('id, status, certificate_number, student_id')
        .eq('id', id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!existing) return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
      const updates: Record<string, unknown> = {
        status: decision.status,
        exam_date: decision.exam_date || new Date().toISOString().slice(0, 10),
        examiner_id: decision.examiner_id || null,
        notes: decision.notes ?? null,
      };
      if (decision.status === 'passed') {
        updates.certificate_number = existing.certificate_number ||
          `SERT/TPQ-AH/${new Date().getFullYear()}/${randomBytes(4).toString('hex').toUpperCase()}`;
        updates.certificate_issued_at = new Date().toISOString();
      } else {
        updates.certificate_number = null;
        updates.certificate_issued_at = null;
      }
      const { data: promotion, error } = await supabase
        .from('level_promotions')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ promotion });
    }
    const promotion = mockDecidePromotion(auth, id, decision);
    return NextResponse.json({ promotion });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
