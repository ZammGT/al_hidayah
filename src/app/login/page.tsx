import { redirect } from 'next/navigation';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { LoginForm } from '@/components/public/login-form';
import { getAuthSession } from '@/lib/session';
import { isMockMode } from '@/lib/utils';

export default async function LoginPage() {
  const session = await getAuthSession();
  if (session) {
    if (session.must_change_password) redirect('/ganti-password');
    redirect(session.role === 'admin' ? '/admin' : '/guru');
  }

  return (
    <div className="bg-islamic-pattern flex min-h-screen flex-col">
      <PublicNavbar variant="login" />
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <LoginForm showDemoPanel={isMockMode()} />
      </main>
    </div>
  );
}
