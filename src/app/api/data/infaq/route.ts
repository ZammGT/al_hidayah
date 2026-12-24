import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import {
  mockBulkSetGroupInfaq,
  mockListInfaq,
  mockUpdateInfaq,
} from '@/lib/mock-store';
import { DEMO_CURRENT_MONTH, DEMO_CURRENT_YEAR } from '@/lib/constants';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const month = Number(req.nextUrl.searchParams.get('month')) || DEMO_CURRENT_MONTH;
    const year = Number(req.nextUrl.searchParams.get('year')) || DEMO_CURRENT_YEAR;
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { data: students, error: studentError } = await supabase
        .from('students')
        .select('id, monthly_infaq_amount')
        .eq('status', 'aktif');
      if (studentError) throw studentError;
      const studentIds = (students ?? []).map((student) => student.id);
      if (!studentIds.length) return NextResponse.json({ payments: [] });

      const { error: ensureError } = await supabase.from('infaq_payments').upsert(
        (students ?? []).map((student) => ({
          student_id: student.id,
          month,
          year,
          amount: student.monthly_infaq_amount,
          status: 'belum_lunas',
        })),
        { onConflict: 'student_id,month,year', ignoreDuplicates: true }
      );
      if (ensureError) throw ensureError;

      const [{ data: payments, error: paymentError }, { data: groups, error: groupError }] = await Promise.all([
        supabase.from('infaq_payments').select('*').in('student_id', studentIds).eq('month', month).eq('year', year),
        supabase.from('groups').select('id, name'),
      ]);
      if (paymentError) throw paymentError;
      if (groupError) throw groupError;
      const [{ data: studentRows, error: rowsError }] = await Promise.all([
        supabase.from('students').select('id, full_name, nis, group_id, guardian_name, guardian_wa').in('id', studentIds),
      ]);
      if (rowsError) throw rowsError;
      const studentById = new Map((studentRows ?? []).map((student) => [student.id, student]));
      const groupById = new Map((groups ?? []).map((group) => [group.id, group.name]));
      const enrichedPayments = (payments ?? []).map((payment) => {
        const student = studentById.get(payment.student_id);
        return {
          ...payment,
          student_name: student?.full_name ?? null,
          student_nis: student?.nis ?? null,
          group_name: student?.group_id ? groupById.get(student.group_id) ?? '-' : '-',
          guardian_name: student?.guardian_name ?? null,
          guardian_wa: student?.guardian_wa ?? null,
        };
      });
      return NextResponse.json({ payments: enrichedPayments });
    }
    return NextResponse.json({ payments: mockListInfaq(month, year) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { id, ...rest } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID catatan infaq wajib diisi.' }, { status: 400 });
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const { data: existing, error: existingError } = await supabase
        .from('infaq_payments')
        .select('id, month, year, receipt_number')
        .eq('id', id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return NextResponse.json({ error: 'Catatan infaq tidak ditemukan.' }, { status: 404 });
      const updates: Record<string, unknown> = {};
      if (rest.amount !== undefined) updates.amount = Number(rest.amount);
      if (rest.note !== undefined) updates.note = rest.note || null;
      if (rest.status === 'lunas') {
        updates.status = 'lunas';
        updates.paid_at = new Date().toISOString();
        updates.recorded_by = auth.id;
        updates.receipt_number = existing.receipt_number ||
          `KWT/${existing.year}/${String(existing.month).padStart(2, '0')}/${randomBytes(4).toString('hex').toUpperCase()}`;
      } else if (rest.status === 'belum_lunas') {
        updates.status = 'belum_lunas';
        updates.paid_at = null;
        updates.receipt_number = null;
        updates.recorded_by = null;
      }
      const { data: payment, error } = await supabase
        .from('infaq_payments')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ payment });
    }
    return NextResponse.json({ payment: mockUpdateInfaq(auth, id, rest) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const { groupId, amount } = await req.json();
    if (!groupId || typeof amount !== 'number' || amount < 0) {
      return NextResponse.json({ error: 'Kelompok dan nominal valid wajib diisi.' }, { status: 400 });
    }
    if (!isMockMode()) {
      const month = Number(req.nextUrl.searchParams.get('month')) || DEMO_CURRENT_MONTH;
      const year = Number(req.nextUrl.searchParams.get('year')) || DEMO_CURRENT_YEAR;
      const supabase = createSupabaseAdminClient();
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .eq('group_id', groupId)
        .eq('status', 'aktif');
      if (studentsError) throw studentsError;
      const studentIds = (students ?? []).map((student) => student.id);
      if (!studentIds.length) return NextResponse.json({ updated: 0 });
      const { error: updateStudentsError } = await supabase
        .from('students')
        .update({ monthly_infaq_amount: amount })
        .in('id', studentIds);
      if (updateStudentsError) throw updateStudentsError;
      const { error: updatePaymentsError } = await supabase
        .from('infaq_payments')
        .update({ amount })
        .in('student_id', studentIds)
        .eq('month', month)
        .eq('year', year)
        .eq('status', 'belum_lunas');
      if (updatePaymentsError) throw updatePaymentsError;
      return NextResponse.json({ updated: studentIds.length });
    }
    return NextResponse.json(mockBulkSetGroupInfaq(auth, groupId, amount));
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
