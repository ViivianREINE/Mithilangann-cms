'use client';
import Link from 'next/link';
import { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import type { Revision } from '@/lib/types';
import { Confirm, ErrorBox, Loading, Notice, PageHeader, StatusPill, fmtDate } from '@/components/ui';

type Snap = { translations?: Record<string, { title?: string; summary?: string; body?: string }>; sources?: unknown[]; mediaIds?: unknown[]; verification?: string };

function diffLabel(a: Snap, b?: Snap) {
  if (!b) return 'initial';
  const ch: string[] = [];
  const ta = a.translations ?? {}, tb = b.translations ?? {};
  for (const l of new Set([...Object.keys(ta), ...Object.keys(tb)])) {
    if (!tb[l]) ch.push(`+${l}`); else if (!ta[l]) ch.push(`−${l}`);
    else for (const f of ['title', 'summary', 'body'] as const) if (ta[l]?.[f] !== tb[l]?.[f]) ch.push(`${l}.${f}`);
  }
  if ((a.sources?.length ?? 0) !== (b.sources?.length ?? 0)) ch.push('sources');
  if ((a.mediaIds?.length ?? 0) !== (b.mediaIds?.length ?? 0)) ch.push('media');
  if (a.verification !== b.verification) ch.push('verification');
  return ch.length ? ch.join(', ') : 'no content change';
}

export default function Revisions({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [rows, setRows] = useState<Revision[] | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [open, setOpen] = useState<Revision | null>(null);
  const [restore, setRestore] = useState<Revision | null>(null);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => { api.get<{ data: Revision[] }>(`/admin/entries/${id}/revisions`).then((r) => setRows(r.data)).catch(setErr); }, [id, done]);
  const doRestore = async () => {
    if (!restore) return;
    try { const r = await api.post<{ data: { version: number } }>(`/admin/entries/${id}/revisions/${restore.id}/restore`); setDone(`Restored version ${restore.version} as new draft version ${r.data.version}.`); } catch (e) { setErr(e); }
    setRestore(null);
  };
  return (
    <>
      <PageHeader title="Revision history" subtitle="Every save and workflow step is recorded. Restoring creates a new draft; nothing is overwritten." actions={<Link className="btn" href={`/entries/${id}`}>Back to editor</Link>} />
      <ErrorBox error={err} />{done && <Notice>{done}</Notice>}
      {!rows ? <Loading /> : (
        <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <ol className="panel divide-y divide-ink/10">
            {rows.map((r, i) => (
              <li key={r.id} className={`flex items-start gap-3 p-3 text-sm ${open?.id === r.id ? 'bg-paper' : ''}`}>
                <div className="flex-1">
                  <p><b>v{r.version}</b> <StatusPill s={r.status} /> <span className="text-xs text-ink-soft">{fmtDate(r.createdAt)} · {r.author ?? '—'}</span></p>
                  <p className="text-xs">{r.note}</p>
                  <p className="text-xs text-ink-soft">Changed: {diffLabel(r.snapshot as Snap, rows[i + 1]?.snapshot as Snap)}</p>
                </div>
                <button type="button" className="btn" onClick={() => setOpen(r)}>View</button>
                {i > 0 && <button type="button" className="btn" onClick={() => setRestore(r)}>Restore</button>}
              </li>
            ))}
          </ol>
          <div className="panel p-3">{open ? <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(open.snapshot, null, 2)}</pre> : <p className="p-6 text-sm text-ink-soft">Choose a revision to see its full snapshot.</p>}</div>
        </div>
      )}
      <Confirm open={!!restore} title={`Restore version ${restore?.version}?`} body="Its content becomes a new draft version. You will need to submit it for review again before it can be published." onCancel={() => setRestore(null)} onConfirm={doRestore} confirmLabel="Restore as draft" />
    </>
  );
}
