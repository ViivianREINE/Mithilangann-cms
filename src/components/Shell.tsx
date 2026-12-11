'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from './auth';
import { WORKSPACES } from '@/lib/workspaces';
import { atLeast } from '@/lib/roles';
import { Loading } from './ui';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

function NavLink({ href, children, active }: { href: string; children: ReactNode; active: boolean }) {
  return <Link href={href} aria-current={active ? 'page' : undefined} className={`block px-3 py-1.5 text-sm ${active ? 'bg-plum text-paper' : 'text-paper/85 hover:bg-plum/50'}`}>{children}</Link>;
}

export function Shell({ children }: { children: ReactNode }) {
  const { user, loading, error, logout } = useAuth();
  const pathname = usePathname();
  const sp = useSearchParams();
  if (error) return <div className="mx-auto mt-24 max-w-md border-l-4 border-terracotta bg-surface p-6"><h1 className="font-semibold text-night">API unreachable</h1><p className="mt-2 text-sm">{error}</p></div>;
  if (loading || !user) return <Loading label="Checking your session…" />;
  const wsKey = sp.get('ws');
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="bg-night text-paper lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
        <div className="border-b border-paper/15 px-4 py-4">
          <Link href="/" className="block"><span lang="mai" className="font-deva text-xl text-haldi">मिथिलांगन</span><span className="block text-xs uppercase tracking-widest text-paper/70">Editorial CMS</span></Link>
        </div>
        <nav aria-label="CMS" className="space-y-4 px-2 py-4">
          <div><NavLink href="/" active={pathname === '/'}>Dashboard</NavLink><NavLink href="/entries" active={pathname === '/entries' && !wsKey}>All entries</NavLink><NavLink href="/entries?status=in_review" active={false}>Review queue</NavLink></div>
          <div>
            <p className="px-3 pb-1 text-[0.7rem] uppercase tracking-widest text-haldi">Workspaces</p>
            {WORKSPACES.map((w) => <NavLink key={w.key} href={w.href} active={wsKey === w.key}>{w.label}</NavLink>)}
          </div>
          <div>
            <p className="px-3 pb-1 text-[0.7rem] uppercase tracking-widest text-haldi">Library</p>
            <NavLink href="/sources" active={pathname.startsWith('/sources')}>Sources & citations</NavLink>
            <NavLink href="/media" active={pathname.startsWith('/media')}>Media assets</NavLink>
          </div>
          <div>
            <p className="px-3 pb-1 text-[0.7rem] uppercase tracking-widest text-haldi">Administration</p>
            {atLeast(user.role, 'reviewer') && <NavLink href="/audit" active={pathname.startsWith('/audit')}>Audit trail</NavLink>}
            {atLeast(user.role, 'admin') && <NavLink href="/users" active={pathname.startsWith('/users')}>Users & roles</NavLink>}
            <a href={SITE} target="_blank" rel="noopener noreferrer" className="block px-3 py-1.5 text-sm text-paper/85 hover:bg-plum/50">Open public site ↗</a>
          </div>
        </nav>
        <div className="border-t border-paper/15 px-4 py-3 text-sm">
          <p className="font-semibold">{user.name}</p><p className="text-xs text-paper/70">{user.email} · <span className="uppercase">{user.role}</span></p>
          <button type="button" onClick={logout} className="mt-2 text-xs text-haldi underline">Sign out</button>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
