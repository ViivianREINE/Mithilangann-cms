'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, setUnauthenticatedHandler, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';

interface AuthState { user: User | null; loading: boolean; error: string | null; logout: () => Promise<void>; refresh: () => Promise<void> }
const Ctx = createContext<AuthState>({ user: null, loading: true, error: null, logout: async () => {}, refresh: async () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    try {
      const r = await api.get<{ data: { user: User } }>('/auth/me');
      setUser(r.data.user); setError(null);
    } catch (e) {
      setUser(null);
      if (e instanceof ApiError && e.status === 0) setError(e.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    setUnauthenticatedHandler(() => {
      setUser(null);
      if (window.location.pathname !== '/login') router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial session check against the API
    void refresh();
  }, [refresh, router]);

  useEffect(() => {
    if (!loading && !user && !error && pathname !== '/login') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, error, pathname, router]);

  const logout = async () => { await api.post('/auth/logout').catch(() => undefined); setUser(null); router.replace('/login'); };
  return <Ctx.Provider value={{ user, loading, error, logout, refresh }}>{children}</Ctx.Provider>;
}
