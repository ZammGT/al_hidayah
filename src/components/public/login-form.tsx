'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp, Eye, EyeOff, Lock } from 'lucide-react';
import { Alert, Button, Card, FieldLabel, Input } from '@/components/ui/primitives';
import { authService } from '@/lib/services';

interface LoginFormProps {
  showDemoPanel: boolean;
}

const DEMO_ACCOUNTS = [
  { label: 'Admin / Koordinator (H. Sulaiman)', username: 'admin', password: 'demo-admin-123' },
  { label: 'Ustadz Ahmad (Jilid 1A & 2A)', username: 'ustadz_ahmad', password: 'demo-guru-123' },
  { label: 'Ustadzah Siti (Pra-TK & Jilid 3A)', username: 'ustadzah_siti', password: 'demo-guru-123' },
];

export function LoginForm({ showDemoPanel }: LoginFormProps) {
  const router = useRouter();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [demoOpen, setDemoOpen] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await authService.login(username.trim().toLowerCase(), password);
      if (user.must_change_password) {
        router.push('/ganti-password');
      } else {
        router.push(user.role === 'admin' ? '/admin' : '/guru');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Username atau password tidak sesuai.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-border-subtle/80 p-6 shadow-lg shadow-emerald-deep/5 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-deep text-white shadow-sm">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-emerald-deep">TPQ ALHIDAYAH</h1>
        <p className="mt-1 text-sm text-slate-muted">Portal Pengurus &amp; Ustadz/ah</p>
      </div>

      {/* Hanya 2 field input: Username dan Password (tanpa email & tanpa dropdown role) */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="username" required>
            Username
          </FieldLabel>
          <Input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="contoh: ustadz_ahmad"
            className="font-mono"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel htmlFor="password" required>
            Password
          </FieldLabel>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Masukkan password"
              className="pr-11"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-muted hover:text-slate-dark cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && <Alert tone="danger">{error}</Alert>}

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Masuk
        </Button>

        <p className="pt-1 text-center text-xs text-slate-muted">
          Lupa password? Hubungi Admin TPQ.
        </p>
      </form>

      {/* Panel Demo HANYA muncul saat NEXT_PUBLIC_USE_MOCK_DATA=true */}
      {showDemoPanel && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-gold-light/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-gold-accent cursor-pointer hover:bg-gold-light/80"
          >
            <span>Akun Demo (Mockup)</span>
            {demoOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {demoOpen && (
            <div className="space-y-2 border-t border-amber-200/80 p-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(acc.password);
                    setError(null);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-emerald-main hover:bg-emerald-soft/60 cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-slate-dark">{acc.label}</p>
                    <p className="font-mono text-[11px] text-slate-muted">
                      {acc.username} / {acc.password}
                    </p>
                  </div>
                  <span className="rounded-md bg-emerald-soft px-2 py-0.5 text-[10px] font-semibold text-emerald-deep">
                    Isi
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
