import { AdminShell } from '@/components/layout/admin-shell';
import { requirePageUser } from '@/lib/route-auth';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageUser({ allowRole: ['admin'] });
  return <AdminShell user={user}>{children}</AdminShell>;
}
