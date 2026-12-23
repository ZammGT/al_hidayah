import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashAccessCode, isValidAccessCodeFormat } from '@/lib/access-code';
import { mockVerifyWaliCode } from '@/lib/mock-store';
import {
  clearRateLimit,
  extractClientIp,
  getRateLimitStatus,
  recordFailedAttempt,
} from '@/lib/rate-limit';
import { setWaliCookie } from '@/lib/session';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMockMode } from '@/lib/utils';
import { friendlyErrorMessage } from '@/lib/route-auth';

const schema = z.object({
  code: z.string().min(1),
  birthDate: z.string().optional(),
});

const GENERIC_ERROR = 'Kode unik tidak ditemukan atau sedang nonaktif.';

export async function POST(req: NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    const rate = getRateLimitStatus(ip);
    if (rate.blocked) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan gagal. Silakan coba lagi dalam ${Math.ceil(rate.retryAfterSeconds / 60)} menit.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    const rawCode = parsed.success ? parsed.data.code.trim().toUpperCase() : '';

    if (!isValidAccessCodeFormat(rawCode)) {
      const updated = recordFailedAttempt(ip);
      if (updated.blocked) {
        return NextResponse.json(
          {
            error: `Terlalu banyak percobaan gagal. Silakan coba lagi dalam ${Math.ceil(updated.retryAfterSeconds / 60)} menit.`,
          },
          { status: 429, headers: { 'Retry-After': String(updated.retryAfterSeconds) } }
        );
      }
      return NextResponse.json(
        { error: 'Masukkan tepat 4 huruf kapital (tanpa huruf I, O, atau angka).' },
        { status: 400 }
      );
    }

    if (isMockMode()) {
      const check = mockVerifyWaliCode(rawCode, parsed.data?.birthDate);
      if (!check.ok || !check.studentId) {
        const updated = recordFailedAttempt(ip);
        if (updated.blocked) {
          return NextResponse.json(
            {
              error: `Terlalu banyak percobaan gagal. Silakan coba lagi dalam ${Math.ceil(updated.retryAfterSeconds / 60)} menit.`,
            },
            { status: 429, headers: { 'Retry-After': String(updated.retryAfterSeconds) } }
          );
        }
        return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
      }
      clearRateLimit(ip);
      const res = NextResponse.json({ ok: true });
      setWaliCookie(res, check.studentId, req);
      return res;
    }

    // Mode Live Supabase via HMAC-SHA256 hash lookup (server-only)
    const adminClient = createSupabaseAdminClient();
    const hash = hashAccessCode(rawCode);
    const { data: student, error } = await adminClient
      .from('students')
      .select('id, birth_date, access_code_active')
      .eq('access_code_hash', hash)
      .maybeSingle();

    if (error || !student || !student.access_code_active) {
      const updated = recordFailedAttempt(ip);
      return NextResponse.json(
        { error: updated.blocked ? 'Terlalu banyak percobaan gagal. Coba lagi 15 menit.' : GENERIC_ERROR },
        { status: updated.blocked ? 429 : 401 }
      );
    }

    if (process.env.REQUIRE_BIRTHDATE_CHECK === 'true') {
      if (!parsed.data?.birthDate || student.birth_date !== parsed.data.birthDate) {
        const updated = recordFailedAttempt(ip);
        return NextResponse.json(
          { error: updated.blocked ? 'Terlalu banyak percobaan gagal. Coba lagi 15 menit.' : GENERIC_ERROR },
          { status: updated.blocked ? 429 : 401 }
        );
      }
    }

    clearRateLimit(ip);
    const res = NextResponse.json({ ok: true });
    setWaliCookie(res, student.id, req);
    return res;
  } catch (err) {
    return NextResponse.json({ error: friendlyErrorMessage(err) }, { status: 500 });
  }
}
