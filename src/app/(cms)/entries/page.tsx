'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ErrorBox, Loading, PageHeader, Pager, StatusPill, VerifPill, Empty, fmtDate } from '@/components/ui';
import { ws, WORKSPACES, KIND_LABEL } from '@/lib/workspaces';
import type { EntryListItem, Meta } from '@/lib/types';

const SECTIONS = ['arrival', 'origins', 'land', 'language', 'rituals', 'festivals', 'art', 'music', 'everyday', 'today'];

function EntriesList() {
  const sp = useSearchParams();
  const router = useRouter();
  const w = ws(sp.get('ws'));
  const [rows, setRows] = useState<EntryListItem[] | null>(null);
  const [meta, setMeta] = useState<Meta>();
  const [err, setErr] = useState<unknown>(null);
  const [q, setQ] = useState(sp.get('q') ?? '');
  const param = (k: string) => sp.get(k) ?? undefined;
  const section = w?.section ?? param('section');
  const kind = w?.kind ?? param('kind');
  const key = sp.toString();

  useEffect(() => {
    let live = true;
    api.get<{ data: EntryListItem[]; meta: Meta }>('/admin/entries', { section, kind, status: param('status'), verification: param('verification'), q: param('q'), sort: param('sort'), page: param('page'), pageSize: w?.kinds ? 100 : 25 })
      .then((r) => { if (!live) return; setRows(w?.kinds ? r.data.filter((x) => w.kinds!.includes(x.kind)) : r.data); setMeta(r.meta); setErr(null); })
      .catch((e) => live && setErr(e));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (k: string, v?: string) => { const n = new URLSearchParams(sp.toString()); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); router.push(`/entries?${n}`); };
  const newHref = `/entries/new?${new URLSearchParams({ ...(section ? { section } : {}), ...(kind ? { kind } : w?.kinds ? { kind: w.kinds[0] } : {}) })}`;

  return (
    <>
      <PageHeader title={w?.label ?? 'All entries'} subtitle={w?.note ?? 'Every cultural record in the archive, in any state.'} actions={<Link href={newHref} className="btn-primary">New entry</Link>} />
      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_repeat(4,10rem)]" onSubmit={(e) => { e.preventDefault(); set('q', q.trim() || undefined); }} role="search">
        <label className="sr-only" htmlFor="q">Search entries</label>
        <input id="q" className="field" placeholder="Search title, summary or slug…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!w && (
          <select aria-label="Section" className="field" value={param('section') ?? ''} onChange={(e) => set('section', e.target.value || undefined)}>
            <option value="">All sections</option>{SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        <select aria-label="Status" className="field" value={param('status') ?? ''} onChange={(e) => set('status', e.target.value || undefined)}>
          <option value="">Any status</option>{['draft', 'in_review', 'approved', 'published', 'archived'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select aria-label="Verification" className="field" value={param('verification') ?? ''} onChange={(e) => set('verification', e.target.value || undefined)}>
          <option value="">Any verification</option>{['unverified', 'source_cited', 'community_reviewed', 'expert_verified'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select aria-label="Sort" className="field" value={param('sort') ?? ''} onChange={(e) => set('sort', e.target.value || undefined)}>
          <option value="">Recently updated</option><option value="title">Title</option><option value="section">Section order</option>
        </select>
      </form>
      {w && <p className="mb-3 text-xs text-ink-soft">Workspace filter: section <b>{w.section}</b>{w.kind ? <> · kind <b>{w.kind}</b></> : w.kinds ? <> · kinds <b>{w.kinds.join(', ')}</b></> : null}. Other workspaces: {WORKSPACES.filter((x) => x.key !== w.key).slice(0, 4).map((x) => <Link key={x.key} className="mr-2 underline" href={x.href}>{x.label}</Link>)}</p>}
      <ErrorBox error={err} />
      {!rows ? <Loading /> : rows.length === 0 ? <Empty>No entries match these filters.</Empty> : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-paper-deep text-left text-xs uppercase tracking-wide text-ink-soft"><tr><th className="p-2">Title</th><th className="p-2">Section / kind</th><th className="p-2">Status</th><th className="p-2">Verification</th><th className="p-2">Languages</th><th className="p-2">Src</th><th className="p-2">Media</th><th className="p-2">Updated</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-ink/10 hover:bg-paper/60">
                  <td className="p-2"><Link href={`/entries/${r.id}`} className="font-medium text-night hover:underline">{r.title ?? r.slug}</Link><div className="text-xs text-ink-soft">{r.slug}{r.isIllustrative ? ' · illustrative' : ''}</div></td>
                  <td className="p-2">{r.section}<div className="text-xs text-ink-soft">{KIND_LABEL[r.kind] ?? r.kind}</div></td>
                  <td className="p-2"><StatusPill s={r.status} />{r.isLive && r.status !== 'published' && <div className="mt-1 text-xs text-leaf">live v{r.publishedVersion}{r.hasUnpublishedChanges ? ' · unpublished edits' : ''}</div>}</td>
                  <td className="p-2"><VerifPill v={r.verification} /></td>
                  <td className="p-2 text-xs">{(r.locales ?? []).join(' · ')}</td>
                  <td className={`p-2 tabular-nums ${r.sourceCount === 0 ? 'font-semibold text-terracotta' : ''}`}>{r.sourceCount}</td>
                  <td className="p-2 tabular-nums">{r.mediaCount}</td>
                  <td className="p-2 text-xs text-ink-soft">{fmtDate(r.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager meta={meta} onPage={(p) => set('page', String(p))} />
    </>
  );
}

export default function EntriesPage() { return <Suspense fallback={<Loading />}><EntriesList /></Suspense>; }
