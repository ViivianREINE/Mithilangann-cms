'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/components/auth';

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      await api.post('/auth/login', { email, password });
      await refresh();
      router.replace(next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login') ? next : '/');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Sign-in failed'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="w-full max-w-sm border border-ink/20 bg-surface p-8" aria-labelledby="login-h">
      <p lang="mai" className="font-deva text-3xl text-night">मिथिलांगन</p>
      <h1 id="login-h" className="mt-1 text-sm uppercase tracking-widest text-ink-soft">Editorial CMS · Sign in</h1>
      {error && <p role="alert" className="mt-4 border-l-4 border-terracotta bg-terracotta/10 p-2 text-sm">{error}</p>}
      <label className="label mt-6" htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="username" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label className="label mt-4" htmlFor="password">Password</label>
      <input id="password" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="btn-primary mt-6 w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="mt-4 text-xs text-ink-soft">Accounts are created by an administrator. Sessions expire after 12 hours.</p>
    </form>
  );
}

export default function LoginPage() {
  return <main className="flex min-h-dvh items-center justify-center bg-night p-4"><Suspense><LoginForm /></Suspense></main>;
}
