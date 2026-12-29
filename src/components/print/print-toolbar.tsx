'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/primitives';

export function PrintToolbar({ title }: { title: string }) {
  const router = useRouter();
  const printAfterImagesLoad = async () => {
    await Promise.all(
      Array.from(document.images, (image) => image.decode().catch(() => undefined))
    );
    window.print();
  };

  return (
    <div className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border-subtle bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <Button size="sm" variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" /> Kembali
        </Button>
        <p className="text-sm font-bold text-slate-dark truncate">{title}</p>
      </div>
      <Button size="sm" onClick={() => void printAfterImagesLoad()}>
        <Printer className="h-4 w-4" /> Cetak / Simpan PDF
      </Button>
    </div>
  );
}
