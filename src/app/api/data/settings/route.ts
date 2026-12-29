import { NextRequest, NextResponse } from 'next/server';
import {
  mockGetSettings,
  mockListAuditLogs,
  mockUpdateSettings,
} from '@/lib/mock-store';
import { friendlyErrorMessage, requireApiAdmin } from '@/lib/route-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';

const SETTINGS_FIELDS = [
  'name',
  'address',
  'phone',
  'letterhead_text',
  'logo_path',
  'letterhead_path',
  'headmaster_name',
  'headmaster_signature_path',
  'stamp_path',
  'require_birthdate_check',
] as const;

export async function GET(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const [{ data: settings, error: settingsError }, { data: auditLogs, error: auditError }] = await Promise.all([
        supabase.from('institution_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
      ]);
      if (settingsError) throw settingsError;
      if (auditError) throw auditError;
      return NextResponse.json({ settings, auditLogs: auditLogs ?? [] });
    }
    return NextResponse.json({
      settings: mockGetSettings(),
      auditLogs: mockListAuditLogs(100),
    });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireApiAdmin(req);
    if (auth instanceof NextResponse) return auth;
    const body = await req.json();
    if (!isMockMode()) {
      const supabase = createSupabaseAdminClient();
      const payload = Object.fromEntries(
        SETTINGS_FIELDS.filter((field) => field in body).map((field) => [field, body[field]])
      );
      const { data: settings, error } = await supabase
        .from('institution_settings')
        .upsert({ id: 1, ...payload, updated_at: new Date().toISOString() })
        .select('*')
        .single();
      if (error) throw error;
      await supabase.from('audit_logs').insert({
        actor_id: auth.id,
        action: 'settings_update',
        target_table: 'institution_settings',
        target_id: '1',
        new_data: payload,
      });
      return NextResponse.json({ settings });
    }
    return NextResponse.json({ settings: mockUpdateSettings(auth, body) });
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 400 });
  }
}
