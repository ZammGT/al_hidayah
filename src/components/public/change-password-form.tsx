'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { Alert, Button, Card, FieldLabel, Input } from '@/components/ui/primitives';
import { authService } from '@/lib/services';

export function ChangePasswordForm({ username, forced }: { username: string; forced: boolean }) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { user } = await authService.changePassword(currentPassword, newPassword);
      router.push(user.role === 'admin' ? '/admin' : '/guru');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-light text-gold-accent">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-slate-dark">Ganti Password</h1>
        <p className="mt-1 text-sm text-slate-muted">
          Akun <span className="font-mono font-semibold text-emerald-deep">{username}</span>
        </p>
      </div>

      {forced && (
        <Alert tone="gold" className="mb-4 text-xs">
          Anda masuk menggunakan password sementara dari Admin. Demi keamanan, silakan buat password
          baru sebelum melanjutkan ke dashboard.
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="curPw" required>
            Password Saat Ini / Sementara
          </FieldLabel>
          <Input
            id="curPw"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="newPw" required>
            Password Baru (min. 8 karakter)
          </FieldLabel>
          <Input
            id="newPw"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="confPw" required>
            Ulangi Password Baru
          </FieldLabel>
          <Input
            id="confPw"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Simpan Password Baru
        </Button>
      </form>
    </Card>
  );
}
