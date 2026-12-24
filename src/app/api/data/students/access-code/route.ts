import { NextRequest, NextResponse } from 'next/server';
import { generateUniqueAccessCode } from '@/lib/access-code';
import { mockResetStudentAccessCode, mockToggleStudentAccessCode } from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, action } = (await req.json()) as {
      id?: string;
      action?: 'reset' | 'activate' | 'deactivate';
    };
    if (!id) return NextResponse.json({ error: 'ID santri wajib disertakan.' }, { status: 400 });
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      if (action === 'reset') {
        const { data: existingStudent, error: studentError } = await supabase
          .from('students')
          .select('id, nis, full_name, guardian_name, guardian_wa')
          .eq('id', id)
          .maybeSingle();
        if (studentError) throw studentError;
        if (!existingStudent) {
          return NextResponse.json({ error: 'Santri tidak ditemukan.' }, { status: 404 });
        }
        const { code, hash } = await generateUniqueAccessCode(async (accessCodeHash) => {
          const { data, error } = await supabase
            .from('students')
            .select('id')
            .eq('access_code_hash', accessCodeHash)
            .neq('id', id)
            .maybeSingle();
          if (error) throw error;
          return Boolean(data);
        });
        const { data: student, error } = await supabase
          .from('students')
          .update({
            access_code_hash: hash,
            access_code_active: true,
            access_code_updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .select('id, nis, full_name, guardian_name, guardian_wa, access_code_active, access_code_updated_at')
          .single();
        if (error) throw error;
        return NextResponse.json({ student: { ...student, has_access_code: true }, generatedCode: code });
      }
      if (action === 'activate' || action === 'deactivate') {
        const { data: student, error } = await supabase
          .from('students')
          .update({
            access_code_active: action === 'activate',
            access_code_updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .select('id, access_code_active, access_code_updated_at')
          .maybeSingle();
        if (error) throw error;
        if (!student) return NextResponse.json({ error: 'Santri tidak ditemukan.' }, { status: 404 });
        return NextResponse.json({ student });
      }
      return NextResponse.json({ error: 'Aksi kode tidak valid.' }, { status: 400 });
    }
    if (action === 'reset') {
      const result = await mockResetStudentAccessCode(auth, id);
      return NextResponse.json(result);
    }
    if (action === 'activate' || action === 'deactivate') {
      const student = mockToggleStudentAccessCode(auth, id, action === 'activate');
      return NextResponse.json({ student });
    }
    return NextResponse.json({ error: 'Aksi kode tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
