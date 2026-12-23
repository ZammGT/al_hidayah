import { GuruShell } from '@/components/layout/guru-shell';
import { requirePageUser } from '@/lib/route-auth';

export default async function GuruLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageUser({ allowRole: ['guru'] });
  return <GuruShell user={user}>{children}</GuruShell>;
}
