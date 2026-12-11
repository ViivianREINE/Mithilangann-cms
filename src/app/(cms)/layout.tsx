import { Suspense } from 'react';
import { Shell } from '@/components/Shell';
import { Loading } from '@/components/ui';

export default function CmsLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Loading />}><Shell>{children}</Shell></Suspense>;
}
