'use client';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import { ErrorBox, Loading, PageHeader, StatusPill, VerifPill } from '@/components/ui';
import { Thumb } from '@/components/EntryEditor';
import type { Locale, Media, Source, Status } from '@/lib/types';

interface Preview {
  slug: string; section: string; kind: string; status: Status; verification: string; nature: string; dateLabel?: string | null;
  translations: Partial<Record<Locale, { title: string; subtitle?: string; summary?: string; body?: string; significance?: string; regionalVariation?: string; reviewed?: boolean }>>;
  media: Media[]; sources: Source[]; attributes: Record<string, unknown>;
}

export default function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [p, setP] = useState<Preview | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [loc, setLoc] = useState<Locale>('en');
  useEffect(() => { api.get<{ data: Preview }>(`/admin/entries/${id}/preview`).then((r) => setP(r.data)).catch(setErr); }, [id]);
  if (err) return <ErrorBox error={err} />;
  if (!p) return <Loading />;
  const tr = p.translations[loc] ?? p.translations.en ?? Object.values(p.translations)[0];
  return (
    <>
      <PageHeader title="Preview" subtitle={<>The working copy, exactly as the public API would return it. Media with pending or restricted permission are already filtered out. <StatusPill s={p.status} /></>}
        actions={<><Link className="btn" href={`/entries/${id}`}>Back to editor</Link></>} />
      <div role="tablist" className="mb-4 flex gap-1">{(['en', 'hi', 'mai', 'anp'] as Locale[]).map((l) => <button key={l} role="tab" aria-selected={loc === l} type="button" className={loc === l ? 'btn-primary' : 'btn'} disabled={!p.translations[l]} onClick={() => setLoc(l)}>{l}</button>)}</div>
      <article className="panel mx-auto max-w-3xl p-8" lang={loc}>
        <p className="text-xs uppercase tracking-widest text-terracotta">{p.section} · {p.kind} · {p.nature.replace('_', ' ')}</p>
        <h1 className="mt-2 text-4xl font-semibold text-night">{tr?.title}</h1>
        {tr?.subtitle && <p className="mt-1 text-xl italic text-ink-soft">{tr.subtitle}</p>}
        <div className="mt-2 flex gap-2"><VerifPill v={p.verification} />{p.dateLabel && <span className="text-xs">{p.dateLabel}</span>}</div>
        {tr?.summary && <p className="mt-4 text-lg">{tr.summary}</p>}
        <div className="mt-6 space-y-3 [&_li]:ml-5 [&_ol]:list-decimal [&_strong]:text-night [&_ul]:list-disc"><ReactMarkdown skipHtml>{tr?.body ?? ''}</ReactMarkdown></div>
        {tr?.significance && <p className="mt-6 bg-night p-4 text-paper">{tr.significance}</p>}
        {tr?.regionalVariation && <p className="mt-4 border-l-4 border-terracotta pl-3 text-sm">{tr.regionalVariation}</p>}
        {p.media.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{p.media.map((m) => <figure key={m.id} className="text-xs"><Thumb m={m} /><figcaption className="max-w-16 truncate">{m.creator}</figcaption></figure>)}</div>}
        <h2 className="mt-8 font-semibold text-night">Sources</h2>
        <ol className="list-decimal pl-5 text-sm">{p.sources.map((s) => <li key={s.id}>{s.title}{s.locator ? ` · ${s.locator}` : ''}</li>)}</ol>
      </article>
    </>
  );
}
