import { redirect } from 'next/navigation';
import { WaliPortalClient } from '@/components/wali/wali-portal-client';
import { getWaliSession } from '@/lib/session';
import { mockGetWaliPortalData } from '@/lib/mock-store';
import { isMockMode } from '@/lib/utils';

export default async function PantauPage() {
  const wali = await getWaliSession();
  if (!wali) redirect('/cek');

  if (isMockMode()) {
    const data = mockGetWaliPortalData(wali.studentId);
    if (!data) redirect('/cek');
    return <WaliPortalClient data={data} />;
  }

  redirect('/cek');
}
