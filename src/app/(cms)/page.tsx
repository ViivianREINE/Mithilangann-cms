'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ErrorBox, Loading, PageHeader, StatusPill, fmtDate } from '@/components/ui';
import { useAuth } from '@/components/auth';
import { WORKSPACES } from '@/lib/workspaces';
import { PERMISSION_LABEL } from '@/lib/roles';
import type { Status } from '@/lib/types';

interface Dash {
  status: Record<Status, number>; livePublic: number; bySection: { section: string; count: number }[];
  media: { kind: string; permission: string; count: number }[];
  recent: { id: string; slug: string; section: string; status: Status; updatedAt: string; title: string | null }[];
  activity: { id: string; action: string; entityId: string | null; createdAt: string; actor: string | null; meta: Record<string, unknown> }[];
  completeness: { no_sources: number; no_hindi: number; no_native: number; no_media: number; awaiting_review: number; total: number };
}

function Stat({ label, value, href, tone }: { label: string; value: number; href?: string; tone?: string }) {
  const body = <><p className={`text-3xl font-semibold ${tone ?? 'text-night'}`}>{value}</p><p className="text-xs uppercase tracking-wide text-ink-soft">{label}</p></>;
  return href ? <Link href={href} className="panel block p-4 hover:border-night">{body}</Link> : <div className="panel p-4">{body}</div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState<Dash | null>(null);
  const [err, setErr] = useState<unknown>(null);
  useEffect(() => { api.get<{ data: Dash }>('/admin/dashboard').then((r) => setD(r.data)).catch(setErr); }, []);
  if (err) return <ErrorBox error={err} />;
  if (!d) return <Loading />;
  const c = d.completeness;
  const pct = (n: number) => (c.total ? Math.round(((c.total - n) / c.total) * 100) : 0);
  return (
    <>
      <PageHeader title={`Namaskar, ${user?.name.split(' ')[0] ?? ''}`} subtitle="Live figures from the archive database." />
      <section aria-label="Publication status" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Published (live)" value={d.livePublic} href="/entries?status=published" tone="text-leaf" />
        <Stat label="Drafts" value={d.status.draft} href="/entries?status=draft" />
        <Stat label="Pending review" value={d.status.in_review} href="/entries?status=in_review" tone="text-terracotta" />
        <Stat label="Approved, unpublished" value={d.status.approved} href="/entries?status=approved" />
        <Stat label="Archived" value={d.status.archived} href="/entries?status=archived" />
        <Stat label="All entries" value={Object.values(d.status).reduce((a, b) => a + b, 0)} href="/entries" />
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <section className="panel p-5 xl:col-span-2" aria-labelledby="comp-h">
          <h2 id="comp-h" className="font-semibold text-night">Content completeness</h2>
          <p className="text-xs text-ink-soft">Across {c.total} non-archived entries.</p>
          <ul className="mt-4 space-y-3 text-sm">
            {([['Have at least one source', c.no_sources], ['Have a Hindi version', c.no_hindi], ['Have a Maithili or Angika version', c.no_native], ['Have media attached', c.no_media], ['Community- or expert-reviewed', c.awaiting_review]] as [string, number][]).map(([label, missing]) => (
              <li key={label}>
                <div className="flex justify-between"><span>{label}</span><span className="tabular-nums">{c.total - missing}/{c.total} · {pct(missing)}%</span></div>
                <div className="mt-1 h-2 bg-ink/10" role="progressbar" aria-valuenow={pct(missing)} aria-valuemin={0} aria-valuemax={100} aria-label={label}><div className="h-2 bg-night" style={{ width: `${pct(missing)}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel p-5" aria-labelledby="media-h">
          <h2 id="media-h" className="font-semibold text-night">Media register</h2>
          <table className="mt-3 w-full text-sm"><tbody>
            {d.media.map((m) => <tr key={m.kind + m.permission} className="border-b border-ink/10"><td className="py-1">{m.kind.replace('_', ' ')}</td><td>{PERMISSION_LABEL[m.permission]}</td><td className="text-right tabular-nums">{m.count}</td></tr>)}
          </tbody></table>
          <Link href="/media" className="mt-3 inline-block text-sm text-night underline">Open media library</Link>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="panel p-5" aria-labelledby="recent-h">
          <h2 id="recent-h" className="font-semibold text-night">Recently updated</h2>
          <ul className="mt-3 divide-y divide-ink/10 text-sm">
            {d.recent.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/entries/${r.id}`} className="truncate text-night hover:underline">{r.title ?? r.slug}</Link><span className="flex shrink-0 items-center gap-2 text-xs text-ink-soft">{r.section} <StatusPill s={r.status} /></span></li>)}
          </ul>
        </section>
        <section className="panel p-5" aria-labelledby="act-h">
          <h2 id="act-h" className="font-semibold text-night">Editorial activity</h2>
          <ul className="mt-3 divide-y divide-ink/10 text-sm">
            {d.activity.map((a) => <li key={a.id} className="py-2"><span className="font-medium">{a.actor ?? 'System'}</span> <code className="text-xs">{a.action}</code> <span className="text-xs text-ink-soft">· {fmtDate(a.createdAt)}</span></li>)}
          </ul>
        </section>
      </div>

      <section className="mt-6" aria-labelledby="ws-h">
        <h2 id="ws-h" className="mb-3 font-semibold text-night">Workspaces</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {WORKSPACES.map((w) => <Link key={w.key} href={w.href} className="panel block p-4 hover:border-night"><p className="font-semibold text-night">{w.label}</p><p className="text-xs text-ink-soft">{w.note}</p><p className="mt-2 text-xs">{d.bySection.find((s) => s.section === w.section)?.count ?? 0} entries in section</p></Link>)}
        </div>
      </section>
    </>
  );
}
