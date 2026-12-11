'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { AuditRow, Meta } from '@/lib/types';
import { ErrorBox, Loading, PageHeader, Pager, fmtDate } from '@/components/ui';

function Audit() {
  const sp = useSearchParams();
  const entityId = sp.get('entityId') ?? undefined;
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [meta, setMeta] = useState<Meta>();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [err, setErr] = useState<unknown>(null);
  useEffect(() => { api.get<{ data: AuditRow[]; meta: Meta }>('/admin/audit', { entityId, action: action || undefined, page, pageSize: 50 }).then((r) => { setRows(r.data); setMeta(r.meta); }).catch(setErr); }, [entityId, action, page]);
  return (
    <>
      <PageHeader title="Audit trail" subtitle={entityId ? <>Filtered to one record · <Link className="underline" href="/audit">show all</Link></> : 'Every change to culturally important content, with who made it and when.'} />
      <ErrorBox error={err} />
      <select className="field mb-3 max-w-64" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="Action type">
        <option value="">All actions</option>{['entry.', 'entry.publish', 'entry.approve', 'source.', 'media.', 'user.', 'auth.'].map((a) => <option key={a} value={a}>{a}</option>)}
      </select>
      {!rows ? <Loading /> : (
        <div className="panel overflow-x-auto"><table className="w-full min-w-[700px] text-sm">
          <thead className="bg-paper-deep text-left text-xs uppercase text-ink-soft"><tr><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">Action</th><th className="p-2">Record</th><th className="p-2">Details</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-ink/10 align-top">
              <td className="p-2 text-xs whitespace-nowrap">{fmtDate(r.createdAt)}</td><td className="p-2">{r.actor ?? '—'}</td><td className="p-2"><code className="text-xs">{r.action}</code></td>
              <td className="p-2 text-xs">{r.entityType === 'entry' && r.entityId ? <Link className="underline" href={`/entries/${r.entityId}`}>entry</Link> : r.entityType}</td>
              <td className="p-2 text-xs"><code className="break-all">{JSON.stringify(r.meta)}</code></td>
            </tr>))}</tbody>
        </table></div>
      )}
      <Pager meta={meta} onPage={setPage} />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><Audit /></Suspense>; }
