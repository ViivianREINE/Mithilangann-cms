'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Role, User } from '@/lib/types';
import { useAuth } from '@/components/auth';
import { atLeast } from '@/lib/roles';
import { ErrorBox, Loading, Notice, PageHeader, fmtDate } from '@/components/ui';

const ROLES: Role[] = ['editor', 'reviewer', 'publisher', 'admin'];
const ROLE_NOTE: Record<Role, string> = {
  editor: 'Create and edit entries, sources and media; submit for review.',
  reviewer: 'Also approve or reject, verify sources, read the audit trail.',
  publisher: 'Also publish, unpublish, archive and delete unpublished content.',
  admin: 'Everything, including user management.',
};

export default function Users() {
  const { user } = useAuth();
  const [rows, setRows] = useState<User[] | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [n, setN] = useState({ name: '', email: '', role: 'editor' as Role, password: '' });
  const load = useCallback(() => api.get<{ data: User[] }>('/admin/users').then((r) => setRows(r.data)).catch(setErr), []);
  useEffect(() => { void load(); }, [load]);
  if (!atLeast(user?.role, 'admin')) return <ErrorBox error={new Error('Only administrators can manage users.')} />;
  const create = async (e: React.FormEvent) => { e.preventDefault(); setErr(null); try { await api.post('/admin/users', n); setNotice(`Created ${n.email}. Share the temporary password privately and ask them to change it.`); setN({ name: '', email: '', role: 'editor', password: '' }); void load(); } catch (x) { setErr(x); } };
  const patch = async (u: User, body: Partial<User> & { password?: string }) => { setErr(null); try { await api.patch(`/admin/users/${u.id}`, body); setNotice(`Updated ${u.email}.`); void load(); } catch (x) { setErr(x); } };
  return (
    <>
      <PageHeader title="Users & roles" subtitle="Permissions are enforced by the API; this screen only manages accounts." />
      <ErrorBox error={err} />{notice && <Notice>{notice}</Notice>}
      <ul className="mb-6 grid gap-2 text-sm md:grid-cols-4">{ROLES.map((r) => <li key={r} className="panel p-3"><b className="uppercase">{r}</b><p className="text-xs text-ink-soft">{ROLE_NOTE[r]}</p></li>)}</ul>
      {!rows ? <Loading /> : (
        <div className="panel mb-6 overflow-x-auto"><table className="w-full min-w-[700px] text-sm">
          <thead className="bg-paper-deep text-left text-xs uppercase text-ink-soft"><tr><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Active</th><th className="p-2">Last sign-in</th></tr></thead>
          <tbody>{rows.map((u) => (
            <tr key={u.id} className="border-t border-ink/10">
              <td className="p-2">{u.name}</td><td className="p-2">{u.email}</td>
              <td className="p-2"><select className="field" value={u.role} disabled={u.id === user?.id} onChange={(e) => patch(u, { role: e.target.value as Role })} aria-label={`Role for ${u.email}`}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
              <td className="p-2"><input type="checkbox" checked={!!u.active} disabled={u.id === user?.id} onChange={(e) => patch(u, { active: e.target.checked })} aria-label={`Active ${u.email}`} /></td>
              <td className="p-2 text-xs">{fmtDate(u.lastLoginAt)}</td>
            </tr>))}</tbody>
        </table></div>
      )}
      <form onSubmit={create} className="panel grid gap-3 p-5 md:grid-cols-4" aria-label="Create user">
        <h2 className="font-semibold text-night md:col-span-4">Add a user</h2>
        <label className="label">Name<input className="field" required value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /></label>
        <label className="label">Email<input className="field" type="email" required value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} /></label>
        <label className="label">Role<select className="field" value={n.role} onChange={(e) => setN({ ...n, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label className="label">Temporary password<input className="field" type="password" required minLength={12} autoComplete="new-password" value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} /></label>
        <p className="text-xs text-ink-soft md:col-span-3">At least 12 characters, including a letter and a number.</p>
        <button className="btn-primary">Create user</button>
      </form>
    </>
  );
}
