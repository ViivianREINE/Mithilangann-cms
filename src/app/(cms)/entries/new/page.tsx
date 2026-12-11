'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { EntryEditor, emptyForm } from '@/components/EntryEditor';
import { Loading, PageHeader } from '@/components/ui';

function NewEntry() {
  const sp = useSearchParams();
  return (
    <>
      <PageHeader title="New entry" subtitle="Creates a draft. Nothing is public until it is reviewed, approved and published." />
      <EntryEditor initial={emptyForm(sp.get('section') ?? 'origins', sp.get('kind') ?? '')} />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><NewEntry /></Suspense>; }
