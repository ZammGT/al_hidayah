import { PublicNavbar } from '@/components/layout/public-navbar';
import { CekCodeForm } from '@/components/public/cek-code-form';
import { isMockMode } from '@/lib/utils';

export default function CekPage() {
  const requireBirthdate = process.env.REQUIRE_BIRTHDATE_CHECK === 'true';
  return (
    <div className="bg-islamic-pattern flex min-h-screen flex-col">
      <PublicNavbar variant="cek" />
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <CekCodeForm requireBirthdate={requireBirthdate} showDemoHint={isMockMode()} />
      </main>
    </div>
  );
}
