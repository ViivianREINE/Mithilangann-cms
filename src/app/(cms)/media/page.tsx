'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Media, Meta, Permission } from '@/lib/types';
import { atLeast, PERMISSION_LABEL } from '@/lib/roles';
import { useAuth } from '@/components/auth';
import { Thumb } from '@/components/EntryEditor';
import { Confirm, Empty, ErrorBox, Loading, Notice, PageHeader, Pager } from '@/components/ui';

const PERMS = Object.keys(PERMISSION_LABEL) as Permission[];
const MAX_IMAGE_MB = 10, MAX_AUDIO_MB = 40;
type MetaForm = { title: string; caption: string; altText: string; creator: string; credit: string; license: string; licenseUrl: string; permission: Permission; sourcePageUrl: string; category: string; isIllustration: boolean };
const blankMeta: MetaForm = { title: '', caption: '', altText: '', creator: '', credit: '', license: '', licenseUrl: '', permission: 'pending', sourcePageUrl: '', category: '', isIllustration: false };
const fromMedia = (m: Media): MetaForm => ({ title: m.title, caption: m.caption ?? '', altText: m.altText ?? '', creator: m.creator ?? '', credit: m.credit ?? '', license: m.license ?? '', licenseUrl: m.licenseUrl ?? '', permission: m.permission, sourcePageUrl: m.sourcePageUrl ?? '', category: m.category ?? '', isIllustration: m.isIllustration });

function MetaFields({ v, set, requireAlt }: { v: MetaForm; set: (k: keyof MetaForm, x: string | boolean) => void; requireAlt: boolean }) {
  return (
    <>
      <label className="label">Title *<input className="field" required value={v.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label className="label">Alt text {requireAlt ? '*' : ''}<input className="field" required={requireAlt} value={v.altText} onChange={(e) => set('altText', e.target.value)} placeholder="Describe what is visible" /></label>
      <label className="label md:col-span-2">Caption<input className="field" value={v.caption} onChange={(e) => set('caption', e.target.value)} /></label>
      <label className="label">Creator / artist<input className="field" value={v.creator} onChange={(e) => set('creator', e.target.value)} /></label>
      <label className="label">Credit line<input className="field" value={v.credit} onChange={(e) => set('credit', e.target.value)} /></label>
      <label className="label">Licence<input className="field" value={v.license} onChange={(e) => set('license', e.target.value)} placeholder="CC BY-SA 4.0, permission letter, …" /></label>
      <label className="label">Licence URL<input className="field" type="url" value={v.licenseUrl} onChange={(e) => set('licenseUrl', e.target.value)} /></label>
      <label className="label">Permission status<select className="field" value={v.permission} onChange={(e) => set('permission', e.target.value)}>{PERMS.map((p) => <option key={p} value={p}>{PERMISSION_LABEL[p]}</option>)}</select></label>
      <label className="label">Original / source page<input className="field" type="url" value={v.sourcePageUrl} onChange={(e) => set('sourcePageUrl', e.target.value)} /></label>
      <label className="label">Category<input className="field" value={v.category} onChange={(e) => set('category', e.target.value)} placeholder="festival, art, music…" /></label>
      <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={v.isIllustration} onChange={(e) => set('isIllustration', e.target.checked)} /> This is an illustration, not documentation</label>
    </>
  );
}

const clean = (v: MetaForm) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === '' ? null : x]));

export default function MediaPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Media[] | null>(null);
  const [meta, setMeta] = useState<Meta>();
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('');
  const [perm, setPerm] = useState('');
  const [q, setQ] = useState('');
  const [err, setErr] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<'none' | 'upload' | 'external'>('none');
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState<MetaForm>(blankMeta);
  const [ext, setExt] = useState({ kind: 'video_embed', url: '', embedProvider: 'youtube', embedId: '' });
  const [editing, setEditing] = useState<Media | null>(null);
  const [editForm, setEditForm] = useState<MetaForm>(blankMeta);
  const [del, setDel] = useState<Media | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get<{ data: Media[]; meta: Meta }>('/admin/media', { kind: kind || undefined, permission: perm || undefined, q: q || undefined, page, pageSize: 24 }).then((r) => { setRows(r.data); setMeta(r.meta); }).catch(setErr), [kind, perm, q, page]);
  useEffect(() => { const h = setTimeout(() => void load(), 200); return () => clearTimeout(h); }, [load]);

  const fileProblem = (() => {
    if (!file) return null;
    const isImg = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    const isAud = file.type.startsWith('audio/');
    if (!isImg && !isAud && file.type !== 'application/pdf') return 'Use JPEG, PNG or WebP images, MP3/WAV/OGG/M4A/FLAC audio, or PDF.';
    if (isImg && file.size > MAX_IMAGE_MB * 1048576) return `Images must be under ${MAX_IMAGE_MB} MB.`;
    if (file.size > MAX_AUDIO_MB * 1048576) return `Files must be under ${MAX_AUDIO_MB} MB.`;
    return null;
  })();

  const upload = async (e: React.FormEvent) => {
    e.preventDefault(); if (!file || fileProblem) return; setBusy(true); setErr(null);
    try {
      const fd = new FormData(); fd.append('file', file); fd.append('meta', JSON.stringify(clean(form)));
      const r = await api.post<{ data: Media }>('/admin/media/upload', fd);
      setNotice(`Uploaded “${r.data.title}”.${form.permission === 'pending' ? ' It stays hidden from the public site until its permission is cleared.' : ''}`);
      setMode('none'); setFile(null); setForm(blankMeta); void load();
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const addExternal = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const yt = ext.kind === 'video_embed' ? (ext.url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/)?.[1] ?? ext.embedId) : null;
      const body = { ...clean(form), kind: ext.kind, url: ext.url, embedProvider: ext.kind === 'video_embed' ? 'youtube' : null, embedId: yt || null };
      await api.post('/admin/media/external', body);
      setNotice('Media registered.'); setMode('none'); setForm(blankMeta); void load();
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!editing) return; setBusy(true); setErr(null);
    try { await api.put(`/admin/media/${editing.id}`, clean(editForm)); setNotice('Media details saved.'); setEditing(null); void load(); } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const remove = async () => { if (!del) return; try { await api.del(`/admin/media/${del.id}`); setNotice('Media deleted.'); void load(); } catch (x) { setErr(x); } setDel(null); };
  const setF = (k: keyof MetaForm, x: string | boolean) => setForm({ ...form, [k]: x });

  return (
    <>
      <PageHeader title="Media assets" subtitle="Images, audio and approved embeds with credits, licences and permission status. Pending or restricted items never appear on the public site."
        actions={<><button type="button" className="btn-primary" onClick={() => { setMode('upload'); setForm(blankMeta); }}>Upload file</button><button type="button" className="btn" onClick={() => { setMode('external'); setForm(blankMeta); }}>Add link or embed</button></>} />
      <ErrorBox error={err} />{notice && <Notice>{notice}</Notice>}
      {mode === 'upload' && (
        <form onSubmit={upload} className="panel mb-6 grid gap-3 p-5 md:grid-cols-2" aria-label="Upload media">
          <label className="label md:col-span-2">File *<input type="file" required accept="image/jpeg,image/png,image/webp,audio/*,application/pdf" className="field" onChange={(e) => { const f0 = e.target.files?.[0] ?? null; setFile(f0); if (f0 && !form.title) setF('title', f0.name.replace(/\.[^.]+$/, '')); }} /></label>
          {fileProblem && <p className="text-sm text-terracotta md:col-span-2" role="alert">{fileProblem}</p>}
          <MetaFields v={form} set={setF} requireAlt={!!file?.type.startsWith('image/')} />
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={busy || !file || !!fileProblem}>{busy ? 'Uploading…' : 'Upload'}</button><button type="button" className="btn" onClick={() => setMode('none')}>Cancel</button></div>
        </form>
      )}
      {mode === 'external' && (
        <form onSubmit={addExternal} className="panel mb-6 grid gap-3 p-5 md:grid-cols-2" aria-label="Register external media">
          <label className="label">Kind<select className="field" value={ext.kind} onChange={(e) => setExt({ ...ext, kind: e.target.value })}><option value="video_embed">YouTube embed (official upload)</option><option value="image">Openly licensed image URL</option><option value="audio">Openly licensed audio URL</option></select></label>
          <label className="label">URL *<input className="field" type="url" required value={ext.url} onChange={(e) => setExt({ ...ext, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" /></label>
          <p className="text-xs text-ink-soft md:col-span-2">Embed only official or permitted uploads. Do not register re-uploads of commercial recordings.</p>
          <MetaFields v={form} set={setF} requireAlt={ext.kind === 'image'} />
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={busy}>Save</button><button type="button" className="btn" onClick={() => setMode('none')}>Cancel</button></div>
        </form>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="field max-w-sm" placeholder="Search media" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search media" />
        <select className="field max-w-44" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} aria-label="Kind"><option value="">All kinds</option><option value="image">Images</option><option value="audio">Audio</option><option value="video_embed">Video embeds</option><option value="document">Documents</option></select>
        <select className="field max-w-52" value={perm} onChange={(e) => { setPerm(e.target.value); setPage(1); }} aria-label="Permission"><option value="">Any permission</option>{PERMS.map((p) => <option key={p} value={p}>{PERMISSION_LABEL[p]}</option>)}</select>
      </div>
      {!rows ? <Loading /> : rows.length === 0 ? <Empty>No media found.</Empty> : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((m) => (
            <li key={m.id} className="panel flex gap-3 p-3 text-sm">
              <Thumb m={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-night">{m.title}</p>
                <p className="truncate text-xs text-ink-soft">{m.creator ?? 'Unknown creator'} · {m.license ?? 'no licence recorded'}</p>
                <p className={`text-xs ${['pending', 'restricted'].includes(m.permission) ? 'font-semibold text-terracotta' : 'text-leaf'}`}>{PERMISSION_LABEL[m.permission]}{m.isIllustration ? ' · illustration' : ''}</p>
                {m.kind === 'image' && !m.altText && <p className="text-xs text-terracotta">Missing alt text</p>}
                <p className="text-xs text-ink-soft">Used by {m.usage} entr{m.usage === 1 ? 'y' : 'ies'}</p>
                {m.kind === 'audio' && <audio controls preload="none" src={m.url} className="mt-1 w-full" aria-label={`Play ${m.title}`} />}
                <div className="mt-2 flex gap-2"><button type="button" className="btn" onClick={() => { setEditing(m); setEditForm(fromMedia(m)); }}>Edit details</button>{atLeast(user?.role, 'publisher') && <button type="button" className="btn-danger" onClick={() => setDel(m)}>Delete</button>}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager meta={meta} onPage={setPage} />
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" role="dialog" aria-modal="true" aria-label="Edit media details">
          <form onSubmit={saveEdit} className="grid max-h-[90vh] w-full max-w-3xl gap-3 overflow-y-auto bg-surface p-5 md:grid-cols-2">
            <h2 className="font-semibold text-night md:col-span-2">Edit: {editing.title}</h2>
            <MetaFields v={editForm} set={(k, x) => setEditForm({ ...editForm, [k]: x })} requireAlt={editing.kind === 'image'} />
            <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={busy}>Save</button><button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button></div>
          </form>
        </div>
      )}
      <Confirm open={!!del} danger title="Delete this media item?" body={`“${del?.title}” will be removed${del?.kind !== 'video_embed' ? ' along with its stored file' : ''}. Items still attached to entries cannot be deleted.`} onCancel={() => setDel(null)} onConfirm={remove} confirmLabel="Delete" />
    </>
  );
}
