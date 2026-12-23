'use client';

import * as React from 'react';
import { Check, Copy, ExternalLink, ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/primitives';
import { buildAccessCodeWaMessage, buildWaLink } from '@/lib/utils';

interface AccessCodeModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  guardianName?: string | null;
  guardianWa?: string | null;
  code: string;
  title?: string;
}

export function AccessCodeModal({
  open,
  onClose,
  studentName,
  guardianName,
  guardianWa,
  code,
  title = 'Kode Unik Santri Berhasil Dibuat',
}: AccessCodeModalProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback jika clipboard diblokir browser
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const waHref = buildWaLink(
    guardianWa,
    buildAccessCodeWaMessage({
      studentName,
      guardianName,
      code,
      siteUrl: origin,
    })
  );

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-muted">
          Kode akses portal wali untuk <strong className="text-slate-dark">{studentName}</strong>
        </p>

        <div className="my-5 rounded-2xl border-2 border-dashed border-emerald-main/40 bg-emerald-soft/60 px-6 py-5">
          <p className="font-mono text-4xl font-bold tracking-[0.45em] text-emerald-deep pl-[0.45em]">
            {code}
          </p>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-slate-muted">
          Simpan atau kirim kode ini sekarang. Demi keamanan, sistem hanya menyimpan bentuk hash
          sehingga kode tidak dapat ditampilkan ulang setelah modal ini ditutup.
        </p>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button variant="outline" className="flex-1" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 text-status-success" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Tersalin!' : 'Salin Kode'}
          </Button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-deep px-4 text-sm font-semibold text-white hover:bg-emerald-main transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Kirim via WA
          </a>
        </div>

        <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={onClose}>
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
