import { PublicNavbar } from '@/components/layout/public-navbar';
import { ChangePasswordForm } from '@/components/public/change-password-form';
import { requirePageUser } from '@/lib/route-auth';

export default async function GantiPasswordPage() {
  const user = await requirePageUser({ allowMustChangePassword: true });
  return (
    <div className="bg-islamic-pattern flex min-h-screen flex-col">
      <PublicNavbar variant="login" />
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <ChangePasswordForm username={user.username} forced={user.must_change_password} />
      </main>
    </div>
  );
}
