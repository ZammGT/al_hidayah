'use client';

import * as React from 'react';
import {
  FileText,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import {
  Alert,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  LoadingSpinner,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { DOC_CATEGORY_LABEL } from '@/lib/constants';
import { announcementService, documentService } from '@/lib/services';
import { formatDateID } from '@/lib/utils';
import type { Announcement, AnnouncementTarget, TpqDocument } from '@/types/database';

export default function AdminDokumenPage() {
  const [tab, setTab] = React.useState<'dokumen' | 'pengumuman'>('dokumen');
  const [docs, setDocs] = React.useState<TpqDocument[]>([]);
  const [announcements, setAnnouncements] = React.useState<Announcement[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [editingDoc, setEditingDoc] = React.useState<TpqDocument | null>(null);
  const [docForm, setDocForm] = React.useState({
    title: '',
    description: '',
    version_label: 'v1.0',
    file_path: '' as string | null,
  });

  const [annOpen, setAnnOpen] = React.useState(false);
  const [annForm, setAnnForm] = React.useState({
    title: '',
    body: '',
    event_date: '',
    target_role: 'guru' as AnnouncementTarget,
  });

  const loadData = React.useCallback(async () => {
    try {
      const [dRes, aRes] = await Promise.all([
        documentService.list(),
        announcementService.list(),
      ]);
      setDocs(dRes.documents);
      setAnnouncements(aRes.announcements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pusat dokumen.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const openEditDoc = (d: TpqDocument) => {
    setEditingDoc(d);
    setDocForm({
      title: d.title,
      description: d.description || '',
      version_label: d.version_label,
      file_path: d.file_path,
    });
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    try {
      await documentService.update(editingDoc.id, docForm);
      setEditingDoc(null);
      setNotice(`Dokumen #${editingDoc.doc_number} berhasil diperbarui.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui dokumen.');
    }
  };

  const handleSaveAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await announcementService.save({
        title: annForm.title,
        body: annForm.body,
        event_date: annForm.event_date ? new Date(annForm.event_date).toISOString() : null,
        target_role: annForm.target_role,
      });
      setAnnOpen(false);
      setAnnForm({ title: '', body: '', event_date: '', target_role: 'guru' });
      setNotice('Pengumuman / undangan rapat berhasil dikirim ke dashboard Ustadz/ah.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    }
  };

  const handleDeleteAnn = async (id: string) => {
    try {
      await announcementService.remove(id);
      setNotice('Pengumuman dihapus.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pusat 17 Dokumen Paket TPQ & Pengumuman"
        description="Kelola arsip 17 dokumen standar lembaga (Profil, SOP, Formulir Kemenag, Undangan) dan pengumuman rapat yang langsung tampil di /guru."
      />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="emerald">{notice}</Alert>}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('dokumen')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'dokumen'
              ? 'border-emerald-deep bg-emerald-deep text-white'
              : 'border-border-subtle bg-white hover:bg-emerald-soft'
          }`}
        >
          <FileText className="h-4 w-4" /> 17 Dokumen Paket TPQ
        </button>
        <button
          type="button"
          onClick={() => setTab('pengumuman')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'pengumuman'
              ? 'border-emerald-deep bg-emerald-deep text-white'
              : 'border-border-subtle bg-white hover:bg-emerald-soft'
          }`}
        >
          <Megaphone className="h-4 w-4" /> Pengumuman &amp; Undangan Rapat ({announcements.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'dokumen' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {docs.map((d) => (
            <Card key={d.id} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-soft font-mono text-xs font-bold text-emerald-deep">
                    {String(d.doc_number).padStart(2, '0')}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge tone="neutral">{DOC_CATEGORY_LABEL[d.category]}</Badge>
                    <Badge tone="gold">{d.version_label}</Badge>
                  </div>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-dark">{d.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-muted">{d.description}</p>
              </div>
              <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-[11px] text-slate-muted">
                <span>
                  {d.file_path ? `File: ${d.file_path}` : 'Belum ada file diunggah'}
                </span>
                <Button size="sm" variant="outline" onClick={() => openEditDoc(d)}>
                  <Pencil className="h-3.5 w-3.5" /> Kelola
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-dark">Daftar Pengumuman / Undangan Rapat</h2>
            <Button size="sm" onClick={() => setAnnOpen(true)}>
              <Plus className="h-4 w-4" /> Buat Pengumuman
            </Button>
          </div>
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-ivory/50 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-dark">{a.title}</h3>
                    <Badge tone="emerald">Target: {a.target_role}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-muted">{a.body}</p>
                  <p className="text-[11px] text-slate-muted">
                    Dibuat: {formatDateID(a.created_at)}
                    {a.event_date ? ` • Agenda: ${formatDateID(a.event_date, true)}` : ''}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-status-danger hover:bg-rose-50"
                  onClick={() => handleDeleteAnn(a.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modal Kelola Dokumen */}
      <Modal
        open={Boolean(editingDoc)}
        onClose={() => setEditingDoc(null)}
        title={editingDoc ? `Kelola Dokumen #${editingDoc.doc_number}` : ''}
      >
        {editingDoc && (
          <form onSubmit={handleSaveDoc} className="space-y-4">
            <div>
              <FieldLabel required>Judul Dokumen</FieldLabel>
              <Input
                required
                value={docForm.title}
                onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel>Deskripsi / Ringkasan</FieldLabel>
              <Textarea
                rows={3}
                value={docForm.description}
                onChange={(e) => setDocForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Versi</FieldLabel>
                <Input
                  value={docForm.version_label}
                  onChange={(e) => setDocForm((p) => ({ ...p, version_label: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel>Unggah File (Simulasi Metadata)</FieldLabel>
                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white text-xs font-semibold hover:bg-ivory">
                  <Upload className="h-3.5 w-3.5" /> Pilih File
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setDocForm((p) => ({ ...p, file_path: f.name }));
                    }}
                  />
                </label>
              </div>
            </div>
            {docForm.file_path && (
              <p className="text-xs text-status-success">File dipilih: {docForm.file_path}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingDoc(null)}>
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Buat Pengumuman */}
      <Modal open={annOpen} onClose={() => setAnnOpen(false)} title="Buat Pengumuman / Undangan Rapat">
        <form onSubmit={handleSaveAnn} className="space-y-4">
          <div>
            <FieldLabel required>Judul</FieldLabel>
            <Input
              required
              value={annForm.title}
              onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="cth: Rapat Rutin Bulan Januari 2027"
            />
          </div>
          <div>
            <FieldLabel required>Isi Pengumuman</FieldLabel>
            <Textarea
              rows={3}
              required
              value={annForm.body}
              onChange={(e) => setAnnForm((p) => ({ ...p, body: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Tanggal Agenda (opsional)</FieldLabel>
              <Input
                type="datetime-local"
                value={annForm.event_date}
                onChange={(e) => setAnnForm((p) => ({ ...p, event_date: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel>Target Penerima</FieldLabel>
              <Select
                value={annForm.target_role}
                onChange={(e) =>
                  setAnnForm((p) => ({ ...p, target_role: e.target.value as AnnouncementTarget }))
                }
              >
                <option value="guru">Ustadz/ah Pengajar</option>
                <option value="all">Semua (Admin &amp; Guru)</option>
                <option value="admin">Admin Saja</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAnnOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Publikasikan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
