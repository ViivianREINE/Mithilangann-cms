'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { STATUS_STYLE, VERIFICATION_LABEL } from '@/lib/roles';
import type { Status } from '@/lib/types';
import { ApiError } from '@/lib/api';

export const StatusPill = ({ s }: { s: Status }) => <span className={`inline-block px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[s]}`}>{s.replace('_', ' ')}</span>;
export const VerifPill = ({ v }: { v: string }) => (
  <span className={`inline-block border px-2 py-0.5 text-xs ${v === 'unverified' ? 'border-terracotta text-terracotta' : v === 'source_cited' ? 'border-ink/30 text-ink-soft' : 'border-leaf text-leaf'}`}>{VERIFICATION_LABEL[v] ?? v}</span>
);

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-4">
      <div><h1 className="text-2xl font-semibold text-night">{title}</h1>{subtitle && <div className="mt-1 text-sm text-ink-soft">{subtitle}</div>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const msg = error instanceof ApiError ? error.message : error instanceof Error ? error.message : String(error);
  const details = error instanceof ApiError && Array.isArray(error.details) ? (error.details as { path?: string; message: string }[]) : [];
  return (
    <div role="alert" className="mb-4 border-l-4 border-terracotta bg-terracotta/10 p-3 text-sm">
      <p className="font-semibold text-terracotta">{msg}</p>
      {details.length > 0 && <ul className="mt-1 list-disc pl-5">{details.map((d, i) => <li key={i}>{d.path ? <code>{d.path}</code> : null} {d.message}</li>)}</ul>}
    </div>
  );
}

export function Notice({ children, tone = 'ok' }: { children: ReactNode; tone?: 'ok' | 'warn' }) {
  return <div role="status" className={`mb-4 border-l-4 p-3 text-sm ${tone === 'ok' ? 'border-leaf bg-leaf/10' : 'border-haldi bg-haldi/20'}`}>{children}</div>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <p role="status" className="py-10 text-center text-sm text-ink-soft">{label}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="border border-dashed border-ink/30 p-10 text-center text-sm text-ink-soft">{children}</div>;
}

/** Accessible confirmation dialog using the native <dialog> element. */
export function Confirm({ open, title, body, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel, requireText }: {
  open: boolean; title: string; body: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void; requireText?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState('');
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onCancel(); }} className="m-auto max-w-md border border-ink/30 bg-surface p-0 backdrop:bg-ink/50">
      <div className="p-5">
        <h2 className="text-lg font-semibold text-night">{title}</h2>
        <div className="mt-2 text-sm">{body}</div>
        {requireText && (
          <label className="mt-3 block text-sm">Type <code className="bg-paper px-1">{requireText}</code> to confirm
            <input className="field mt-1" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} disabled={!!requireText && typed !== requireText} onClick={() => { setTyped(''); onConfirm(); }}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}

export function Pager({ meta, onPage }: { meta?: { page: number; totalPages: number; total: number }; onPage: (p: number) => void }) {
  if (!meta || meta.totalPages <= 1) return meta ? <p className="mt-3 text-xs text-ink-soft">{meta.total} total</p> : null;
  return (
    <div className="mt-4 flex items-center gap-2 text-sm">
      <button type="button" className="btn" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button>
      <span>Page {meta.page} of {meta.totalPages} · {meta.total} total</span>
      <button type="button" className="btn" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>Next</button>
    </div>
  );
}

export const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
