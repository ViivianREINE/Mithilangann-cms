'use client';
import { useCallback, useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import type { Entry } from '@/lib/types';
import { EntryEditor, formFromEntry } from '@/components/EntryEditor';
import { ErrorBox, Loading, PageHeader } from '@/components/ui';

export default function EditEntry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [e, setE] = useState<Entry | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [rev, setRev] = useState(0);
  const load = useCallback(() => api.get<{ data: Entry }>(`/admin/entries/${id}`).then((r) => { setE(r.data); setRev((x) => x + 1); }).catch(setErr), [id]);
  useEffect(() => { void load(); const h = () => void load(); window.addEventListener('entry-updated', h); return () => window.removeEventListener('entry-updated', h); }, [load]);
  if (err) return <ErrorBox error={err} />;
  if (!e) return <Loading />;
  const title = e.translations.find((t) => t.locale === 'en')?.title ?? e.translations[0]?.title ?? e.slug;
  return (
    <>
      <PageHeader title={title} subtitle={<>{e.section} · {e.kind} · <code>{e.slug}</code></>} />
      <EntryEditor key={`${e.id}-${rev}`} entry={e} initial={formFromEntry(e)} />
    </>
  );
}
