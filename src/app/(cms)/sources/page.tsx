'use client';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Meta, Source } from '@/lib/types';
import { atLeast } from '@/lib/roles';
import { useAuth } from '@/components/auth';
import { Confirm, Empty, ErrorBox, Loading, Notice, PageHeader, Pager, VerifPill, fmtDate } from '@/components/ui';

const TYPES = ['book', 'journal', 'archive', 'museum', 'government', 'encyclopedia', 'news', 'video', 'interview', 'website', 'manuscript'];
type Draft = Omit<Source, 'id' | 'usage'> & { id?: string };
const blank: Draft = { title: '', author: '', institution: '', url: '', archivalRef: '', sourceType: 'website', year: '', notes: '', verification: 'unverified' };

function SourceForm({ initial, onSaved, onCancel }: { initial: Draft; onSaved: (s: Source) => void; onCancel: () => void }) {
  const { user } = useAuth();
  const [d, setD] = useState<Draft>(initial);
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const fe = err instanceof ApiError ? err.fieldErrors() : {};
  const set = (k: keyof Draft, v: string) => setD({ ...d, [k]: v });
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const body = { title: d.title, author: d.author, institution: d.institution, url: d.url, archivalRef: d.archivalRef, sourceType: d.sourceType, year: d.year, notes: d.notes, verification: d.verification };
      const r = d.id ? await api.put<{ data: Source }>(`/admin/sources/${d.id}`, body) : await api.post<{ data: Source }>('/admin/sources', body);
      onSaved(r.data);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="panel mb-6 grid gap-3 p-5 md:grid-cols-2" aria-label={d.id ? 'Edit source' : 'New source'}>
      <div className="md:col-span-2"><ErrorBox error={err} /></div>
      <label className="label md:col-span-2">Title *<input className="field" required value={d.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label className="label">Author<input className="field" value={d.author ?? ''} onChange={(e) => set('author', e.target.value)} /></label>
      <label className="label">Institution / publisher<input className="field" value={d.institution ?? ''} onChange={(e) => set('institution', e.target.value)} /></label>
      <label className="label">URL<input className="field" type="url" value={d.url ?? ''} onChange={(e) => set('url', e.target.value)} />{fe.url && <span className="text-terracotta">{fe.url}</span>}</label>
      <label className="label">Archival reference<input className="field" value={d.archivalRef ?? ''} onChange={(e) => set('archivalRef', e.target.value)} placeholder="Collection, shelf mark, folio" /></label>
      <label className="label">Source type<select className="field" value={d.sourceType} onChange={(e) => set('sourceType', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="label">Year<input className="field" value={d.year ?? ''} onChange={(e) => set('year', e.target.value)} /></label>
      <label className="label">Verification<select className="field" value={d.verification} onChange={(e) => set('verification', e.target.value)}>
        {['unverified', 'source_cited', 'community_reviewed', 'expert_verified'].map((v) => <option key={v} value={v} disabled={!atLeast(user?.role, 'reviewer') && ['community_reviewed', 'expert_verified'].includes(v)}>{v.replace('_', ' ')}</option>)}
      </select></label>
      <label className="label md:col-span-2">Research notes<textarea className="field min-h-24" value={d.notes ?? ''} onChange={(e) => set('notes', e.target.value)} /></label>
      <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save source'}</button><button type="button" className="btn" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function SourcesPage() {
  const sp = useSearchParams();
  const { user } = useAuth();
  const [rows, setRows] = useState<Source[] | null>(null);
  const [meta, setMeta] = useState<Meta>();
  const [q, setQ] = useState('');
  const [verif, setVerif] = useState('');
  const [page, setPage] = useState(1);
  const [err, setErr] = useState<unknown>(null);
  const [editing, setEditing] = useState<Draft | null>(sp.get('new') ? blank : null);
  const [detail, setDetail] = useState<Source | null>(null);
  const [del, setDel] = useState<Source | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const load = useCallback(() => api.get<{ data: Source[]; meta: Meta }>('/admin/sources', { q: q || undefined, verification: verif || undefined, page, pageSize: 30 }).then((r) => { setRows(r.data); setMeta(r.meta); }).catch(setErr), [q, verif, page]);
  useEffect(() => { const h = setTimeout(() => void load(), 200); return () => clearTimeout(h); }, [load]);
  const open = async (s: Source) => { try { setDetail((await api.get<{ data: Source }>(`/admin/sources/${s.id}`)).data); } catch (e) { setErr(e); } };
  const remove = async () => { if (!del) return; try { await api.del(`/admin/sources/${del.id}`); setNotice('Source deleted.'); void load(); } catch (e) { setErr(e); } setDel(null); };
  return (
    <>
      <PageHeader title="Sources & citations" subtitle="Every factual claim should trace back to one of these. Unverified sources are flagged." actions={<button type="button" className="btn-primary" onClick={() => setEditing(blank)}>New source</button>} />
      <ErrorBox error={err} />{notice && <Notice>{notice}</Notice>}
      {editing && <SourceForm initial={editing} onCancel={() => setEditing(null)} onSaved={(s) => { setEditing(null); setNotice(`Saved “${s.title}”.`); void load(); }} />}
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="field max-w-md" placeholder="Search sources" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search sources" />
        <select className="field max-w-52" value={verif} onChange={(e) => { setVerif(e.target.value); setPage(1); }} aria-label="Verification"><option value="">Any verification</option>{['unverified', 'source_cited', 'community_reviewed', 'expert_verified'].map((v) => <option key={v} value={v}>{v.replace('_', ' ')}</option>)}</select>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
        <div>
          {!rows ? <Loading /> : rows.length === 0 ? <Empty>No sources found.</Empty> : (
            <div className="panel overflow-x-auto"><table className="w-full min-w-[700px] text-sm">
              <thead className="bg-paper-deep text-left text-xs uppercase text-ink-soft"><tr><th className="p-2">Title</th><th className="p-2">Type</th><th className="p-2">Verification</th><th className="p-2">Cited by</th><th className="p-2" /></tr></thead>
              <tbody>{rows.map((s) => (
                <tr key={s.id} className="border-t border-ink/10">
                  <td className="p-2"><button type="button" className="text-left font-medium text-night hover:underline" onClick={() => open(s)}>{s.title}</button><div className="truncate text-xs text-ink-soft">{[s.author, s.institution, s.year].filter(Boolean).join(' · ')}</div>{!s.url && !s.archivalRef && <div className="text-xs text-terracotta">No URL or archival reference</div>}</td>
                  <td className="p-2">{s.sourceType}</td><td className="p-2"><VerifPill v={s.verification} /></td><td className="p-2 tabular-nums">{s.usage}</td>
                  <td className="p-2 text-right whitespace-nowrap"><button type="button" className="btn" onClick={() => setEditing(s)}>Edit</button> {atLeast(user?.role, 'publisher') && <button type="button" className="btn-danger" onClick={() => setDel(s)}>Delete</button>}</td>
                </tr>))}</tbody>
            </table></div>
          )}
          <Pager meta={meta} onPage={setPage} />
        </div>
        <aside className="panel p-4 text-sm">
          {detail ? (<>
            <h2 className="font-semibold text-night">{detail.title}</h2>
            {detail.url && <a href={detail.url} target="_blank" rel="noopener noreferrer" className="break-all text-xs text-plum underline">{detail.url}</a>}
            <p className="mt-2 text-xs">{detail.notes}</p>
            <p className="mt-2 text-xs text-ink-soft">Last reviewed: {fmtDate(detail.lastReviewedAt)}</p>
            <h3 className="mt-3 text-xs font-semibold uppercase text-ink-soft">Cited by</h3>
            <ul className="mt-1 space-y-1">{detail.usedBy?.map((u) => <li key={u.id}><Link className="text-night underline" href={`/entries/${u.id}`}>{u.slug}</Link> <span className="text-xs">({u.status})</span></li>)}</ul>
          </>) : <p className="text-ink-soft">Select a source to see where it is cited.</p>}
        </aside>
      </div>
      <Confirm open={!!del} danger title="Delete this source?" body={`“${del?.title}” will be removed. Sources that are still cited cannot be deleted.`} onCancel={() => setDel(null)} onConfirm={remove} confirmLabel="Delete" />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><SourcesPage /></Suspense>; }
