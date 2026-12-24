import { notFound } from 'next/navigation';
import { isPpdbEnabled } from '@/lib/utils';

export default function PpdbLayout({ children }: { children: React.ReactNode }) {
  if (!isPpdbEnabled()) notFound();
  return children;
}