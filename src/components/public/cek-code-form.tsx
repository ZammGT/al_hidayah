'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { Alert, Button, Card, FieldLabel, Input } from '@/components/ui/primitives';
import { waliService } from '@/lib/services';

interface CekCodeFormProps {
  requireBirthdate: boolean;
  showDemoHint?: boolean;
}

const VALID_ALPHA = /[^ABCDEFGHJKLMNPQRSTUVWXYZ]/g;

export function CekCodeForm({ requireBirthdate, showDemoHint }: CekCodeFormProps) {
  const router = useRouter();
  const [letters, setLetters] = React.useState<string[]>(['', '', '', '']);
  const [birthDate, setBirthDate] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);

  const setCharAt = (index: number, raw: string) => {
    const cleaned = raw.toUpperCase().replace(VALID_ALPHA, '');
    setError(null);
    if (!cleaned) {
      const next = [...letters];
      next[index] = '';
      setLetters(next);
      return;
    }
    const next = [...letters];
    let cursor = index;
    for (const ch of cleaned) {
      if (cursor > 3) break;
      next[cursor] = ch;
      cursor += 1;
    }
    setLetters(next);
    const focusIdx = Math.min(3, cursor);
    refs.current[focusIdx]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !letters[index] && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 3) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').toUpperCase().replace(VALID_ALPHA, '').slice(0, 4);
    const next = ['', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setLetters(next);
    refs.current[Math.min(3, pasted.length)]?.focus();
  };

  const code = letters.join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 4) {
      setError('Masukkan lengkap 4 huruf kode unik (tanpa huruf I, O, atau angka).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await waliService.verify(code, requireBirthdate ? birthDate : undefined);
      router.push('/pantau');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kode unik tidak valid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-border-subtle/80 p-6 shadow-lg shadow-emerald-deep/5 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-dark">Dashboard Wali Santri</h1>
        <p className="mt-1.5 text-sm text-slate-muted">
          Masukkan 4 huruf kode unik yang diberikan oleh Admin TPQ
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <div className="flex items-center justify-center gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <input
                key={idx}
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={4}
                aria-label={`Huruf kode ke-${idx + 1}`}
                value={letters[idx]}
                onChange={(e) => setCharAt(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                className="h-16 w-14 rounded-2xl border-2 border-border-subtle bg-ivory/60 text-center font-mono text-2xl font-bold text-emerald-deep uppercase transition-all focus:border-emerald-main focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-main/15 sm:h-18 sm:w-16 sm:text-3xl"
              />
            ))}
          </div>
          <p className="mt-2.5 text-center text-[11px] text-slate-muted">
            Hanya 4 huruf kapital (tanpa huruf <span className="font-mono font-semibold">I</span>,{' '}
            <span className="font-mono font-semibold">O</span>, atau angka)
          </p>
        </div>

        {requireBirthdate && (
          <div>
            <FieldLabel htmlFor="birthDate" required>
              Tanggal Lahir Santri
            </FieldLabel>
            <Input
              id="birthDate"
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>
        )}

        {error && <Alert tone="danger">{error}</Alert>}

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          <span>Masuk ke Dashboard</span>
          <ArrowRight className="h-4 w-4" />
        </Button>

        {showDemoHint && (
          <p className="mt-4 text-center text-sm text-slate-muted">
            Demo: <span className="font-mono font-semibold">KMRZ</span>
          </p>
        )}
      </form>
    </Card>
  );
}