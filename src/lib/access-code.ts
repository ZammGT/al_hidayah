import 'server-only';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';

// 24 huruf kapital (tanpa I dan O agar tidak tertukar 1/0)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function normalizeAccessCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

export function isValidAccessCodeFormat(input: string): boolean {
  const normalized = input.trim().toUpperCase();
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(normalized);
}

export function hashAccessCode(code: string): string {
  const pepper = process.env.ACCESS_CODE_PEPPER;
  if (!pepper) {
    throw new Error('ACCESS_CODE_PEPPER belum diatur di environment variable.');
  }
  return createHmac('sha256', pepper)
    .update(normalizeAccessCode(code))
    .digest('hex');
}

export function verifyAccessCodeHash(inputCode: string, storedHashHex: string): boolean {
  const a = Buffer.from(hashAccessCode(inputCode), 'hex');
  const b = Buffer.from(storedHashHex, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function generateUniqueAccessCode(
  existsByHash: (hash: string) => Promise<boolean>,
  maxAttempts = 10
): Promise<{ code: string; hash: string }> {
  for (let i = 0; i < maxAttempts; i++) {
    let code = '';
    for (let j = 0; j < 4; j++) {
      code += ALPHABET[randomInt(0, ALPHABET.length)];
    }
    const hash = hashAccessCode(code);
    if (!(await existsByHash(hash))) {
      return { code, hash };
    }
  }
  throw new Error('Gagal membuat kode unik 4 huruf setelah beberapa percobaan.');
}
