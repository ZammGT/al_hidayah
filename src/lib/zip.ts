'use client';

import JSZip from 'jszip';

export interface ZipEntryItem {
  filename: string;
  content: string | Blob | Uint8Array;
}

export async function downloadZipBundle(
  zipFilename: string,
  entries: ZipEntryItem[]
): Promise<void> {
  const zip = new JSZip();
  entries.forEach((entry) => {
    zip.file(entry.filename, entry.content);
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = zipFilename.endsWith('.zip') ? zipFilename : `${zipFilename}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildPrintableHtmlDocument(title: string, bodyHtml: string, landscape = false): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: "Plus Jakarta Sans", system-ui, sans-serif; color: #1E293B; margin: 0; padding: 16px; background: #fff; font-size: 12px; }
    .header { border-bottom: 3px double #065F46; padding-bottom: 10px; margin-bottom: 14px; text-align: center; }
    .header h1 { margin: 0; font-size: 18px; color: #065F46; letter-spacing: 1px; }
    .header p { margin: 3px 0 0; color: #475569; font-size: 11px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; margin-bottom: 12px; font-size: 11.5px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; }
    th, td { border: 1px solid #CBD5E1; padding: 5px 8px; text-align: left; font-size: 11px; }
    th { background: #ECFDF5; color: #065F46; font-weight: 700; }
    .num { text-align: center; }
    .note { border: 1px solid #CBD5E1; background: #FAF8F4; padding: 8px 10px; border-radius: 4px; margin: 10px 0; }
    .sigs { display: flex; justify-content: space-between; margin-top: 28px; page-break-inside: avoid; }
    .sig-box { width: 30%; text-align: center; }
    .sig-line { margin-top: 48px; border-top: 1px solid #334155; padding-top: 4px; font-weight: 600; }
    .cert { border: 6px double #065F46; padding: 36px; text-align: center; min-height: 170mm; display: flex; flex-direction: column; justify-content: center; }
    .cert-gold { color: #B45309; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; font-size: 12px; }
    .cert-title { font-family: Georgia, serif; font-size: 32px; color: #065F46; margin: 10px 0; }
    .cert-name { font-family: Georgia, serif; font-size: 28px; color: #1E293B; border-bottom: 2px solid #B45309; display: inline-block; padding: 4px 28px; margin: 12px auto; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
