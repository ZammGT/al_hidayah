import 'server-only';
import { mockGetSettings } from '@/lib/mock-store';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';
import type { InstitutionSettings } from '@/types/database';

export async function getPrintSettings(): Promise<InstitutionSettings> {
  if (isMockMode()) return mockGetSettings();

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('institution_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  return data ?? mockGetSettings();
}

export async function resolvePrivatePrintImage(path: string | null): Promise<string | null> {
  if (!path) return null;
  if (/^(data:image\/|https?:\/\/|blob:)/i.test(path)) return path;
  const supabase = createSupabaseAdminClient();
  return resolveImageSource(supabase, path, 'private-assets');
}

async function resolveImageSource(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  path: string | null,
  bucket: 'public-assets' | 'private-assets'
): Promise<string | null> {
  if (!path) return null;
  if (/^(data:image\/|https?:\/\/|blob:)/i.test(path)) return path;

  const normalizedPath = path.replace(/^\/+/, '').replace(new RegExp(`^${bucket}/`), '');
  if (bucket === 'public-assets') {
    return supabase.storage.from(bucket).getPublicUrl(normalizedPath).data.publicUrl;
  }

  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(normalizedPath, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}

export async function resolvePrintSettingsImages(settings: InstitutionSettings): Promise<InstitutionSettings> {
  if (isMockMode()) return settings;

  const supabase = createSupabaseAdminClient();
  const [logo, letterhead, headmasterSignature, stamp] = await Promise.all([
    resolveImageSource(supabase, settings.logo_path, 'public-assets'),
    resolveImageSource(supabase, settings.letterhead_path, 'public-assets'),
    resolveImageSource(supabase, settings.headmaster_signature_path, 'private-assets'),
    resolveImageSource(supabase, settings.stamp_path, 'private-assets'),
  ]);

  return {
    ...settings,
    logo_path: logo,
    letterhead_path: letterhead,
    headmaster_signature_path: headmasterSignature,
    stamp_path: stamp,
  };
}
