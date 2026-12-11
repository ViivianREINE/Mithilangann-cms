'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { ACTIONS, atLeast, availableActions, PERMISSION_LABEL, type Action } from '@/lib/roles';
import { KIND_FIELDS, KIND_LABEL } from '@/lib/workspaces';
import type { Entry, Locale, Media, Source, Taxonomy, Translation } from '@/lib/types';
import { useAuth } from './auth';
import { Confirm, ErrorBox, Notice, StatusPill, VerifPill, fmtDate } from './ui';

const LOCALES: { code: Locale; name: string; lang: string }[] = [
  { code: 'mai', name: 'Maithili (मैथिली)', lang: 'mai' }, { code: 'anp', name: 'Angika (अंगिका)', lang: 'anp' },
  { code: 'hi', name: 'Hindi (हिन्दी)', lang: 'hi' }, { code: 'en', name: 'English', lang: 'en' },
];
const NATURES = ['historical', 'archaeological', 'ethnographic', 'religious_belief', 'oral_tradition', 'folklore', 'linguistic', 'contemporary'];

type SourceLink = { sourceId: string; locator?: string | null; claim?: string | null; source?: Source };
type MediaLink = { mediaId: string; role: string; media?: Media };
type Rel = { toId: string; relation: string; label?: string };

export interface FormState {
  slug: string; section: string; kind: string; nature: string; verification: string; originalLocale: Locale;
  regions: string; tags: string; period: string; dateLabel: string; startYear: string; endYear: string; latitude: string; longitude: string;
  attributes: Record<string, unknown>; editorialNotes: string; isIllustrative: boolean; featured: boolean; sortOrder: string;
  translations: Partial<Record<Locale, Translation>>; sources: SourceLink[]; media: MediaLink[]; relations: Rel[];
}

export function emptyForm(section = 'origins', kind = ''): FormState {
  return { slug: '', section, kind, nature: 'ethnographic', verification: 'unverified', originalLocale: 'en', regions: '', tags: '', period: '', dateLabel: '',
    startYear: '', endYear: '', latitude: '', longitude: '', attributes: {}, editorialNotes: '', isIllustrative: false, featured: false, sortOrder: '0',
    translations: { en: { locale: 'en', title: '' } }, sources: [], media: [], relations: [] };
}

export function formFromEntry(e: Entry): FormState {
  return {
    slug: e.slug, section: e.section, kind: e.kind, nature: e.nature, verification: e.verification, originalLocale: e.originalLocale,
    regions: e.regions.join(', '), tags: e.tags.join(', '), period: e.period ?? '', dateLabel: e.dateLabel ?? '', startYear: e.startYear?.toString() ?? '',
    endYear: e.endYear?.toString() ?? '', latitude: e.latitude?.toString() ?? '', longitude: e.longitude?.toString() ?? '', attributes: e.attributes ?? {},
    editorialNotes: e.editorialNotes ?? '', isIllustrative: e.isIllustrative, featured: e.featured, sortOrder: String(e.sortOrder),
    translations: Object.fromEntries(e.translations.map((t) => [t.locale, t])),
    sources: e.sources.map((s) => ({ sourceId: s.id, locator: s.locator, claim: s.claim, source: s })),
    media: e.media.map((m) => ({ mediaId: m.id, role: m.role ?? 'gallery', media: m })),
    relations: e.relations.map((r) => ({ toId: r.toId, relation: r.relation, label: `${r.slug} (${r.section})` })),
  };
}

const num = (s: string) => (s.trim() === '' ? null : Number(s));
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
const nz = (s?: string | null) => (s && s.trim() ? s : null);

export function toPayload(f: FormState) {
  return {
    slug: f.slug.trim(), section: f.section, kind: f.kind, nature: f.nature, verification: f.verification, originalLocale: f.originalLocale,
    regions: list(f.regions), tags: list(f.tags), period: nz(f.period), dateLabel: nz(f.dateLabel), startYear: num(f.startYear), endYear: num(f.endYear),
    latitude: num(f.latitude), longitude: num(f.longitude), attributes: f.attributes, editorialNotes: nz(f.editorialNotes),
    isIllustrative: f.isIllustrative, featured: f.featured, sortOrder: Number(f.sortOrder) || 0,
    translations: Object.values(f.translations).filter((t): t is Translation => !!t && !!t.title?.trim()).map((t) => ({
      locale: t.locale, title: t.title.trim(), subtitle: nz(t.subtitle), summary: nz(t.summary), body: nz(t.body), significance: nz(t.significance),
      regionalVariation: nz(t.regionalVariation), reviewed: !!t.reviewed, translatorNote: nz(t.translatorNote),
    })),
    sources: f.sources.map((s) => ({ sourceId: s.sourceId, locator: nz(s.locator), claim: nz(s.claim) })),
    media: f.media.map((m) => ({ mediaId: m.mediaId, role: m.role })),
    relations: f.relations.map((r) => ({ toId: r.toId, relation: r.relation || 'related' })),
  };
}

const confirmTitle = (a?: Action | 'delete') => (!a ? '' : a === 'delete' ? 'Delete this entry permanently?' : `${ACTIONS[a].label}?`);

const TABS = ['Overview', 'Details', 'Languages', 'Sources', 'Media', 'Related'] as const;

export function EntryEditor({ entry, initial }: { entry?: Entry; initial: FormState }) {
  const { user } = useAuth();
  const router = useRouter();
  const [f, setF] = useState<FormState>(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [tax, setTax] = useState<Taxonomy | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [revNote, setRevNote] = useState('');
  const [confirm, setConfirm] = useState<null | { action: Action | 'delete' }>(null);
  const [actionNote, setActionNote] = useState('');

  useEffect(() => { api.get<{ data: Taxonomy }>('/public/taxonomy').then((r) => setTax(r.data)).catch(setErr); }, []);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); } };
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const up = <K extends keyof FormState>(k: K, v: FormState[K]) => { setF((p) => ({ ...p, [k]: v })); setDirty(true); };
  const kinds = useMemo(() => tax?.sections.find((s) => s.key === f.section)?.kinds ?? [], [tax, f.section]);
  const fieldErrors = err instanceof ApiError ? err.fieldErrors() : {};
  const canVerify = atLeast(user?.role, 'reviewer');

  const save = async () => {
    setBusy(true); setErr(null); setNotice(null);
    try {
      const payload = toPayload(f);
      if (entry) {
        const r = await api.patch<{ data: Entry }>(`/admin/entries/${entry.id}`, { ...payload, revisionNote: revNote || undefined });
        setNotice(`Saved as version ${r.data.version}. The entry is now a draft${entry.live ? '; the published version stays live until this is re-approved and re-published' : ''}.`);
        setDirty(false); setRevNote(''); router.refresh(); window.dispatchEvent(new Event('entry-updated'));
      } else {
        const r = await api.post<{ data: Entry }>('/admin/entries', payload);
        setDirty(false); router.push(`/entries/${r.data.id}?created=1`);
      }
    } catch (e) { setErr(e); } finally { setBusy(false); }
  };

  const doAction = async (a: Action | 'delete') => {
    if (!entry) return;
    setBusy(true); setErr(null); setConfirm(null);
    try {
      if (a === 'delete') { await api.del(`/admin/entries/${entry.id}`); router.push('/entries'); return; }
      await api.post(`/admin/entries/${entry.id}/${a}`, { note: actionNote || undefined });
      setActionNote(''); setNotice(`${ACTIONS[a].label}: done.`); window.dispatchEvent(new Event('entry-updated'));
    } catch (e) { setErr(e); } finally { setBusy(false); }
  };

  const actions = entry ? availableActions(user?.role, entry.status) : [];
  const t = (l: Locale) => f.translations[l];
  const setT = (l: Locale, patch: Partial<Translation>) => up('translations', { ...f.translations, [l]: { locale: l, title: '', ...f.translations[l], ...patch } });

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <ErrorBox error={err} />
        {notice && <Notice>{notice}</Notice>}
        <div role="tablist" aria-label="Entry sections" className="mb-4 flex flex-wrap gap-1 border-b border-ink/15">
          {TABS.map((x) => (
            <button key={x} role="tab" type="button" aria-selected={tab === x} onClick={() => setTab(x)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === x ? 'border-night font-semibold text-night' : 'border-transparent text-ink-soft hover:text-night'}`}>
              {x}{x === 'Sources' ? ` (${f.sources.length})` : x === 'Media' ? ` (${f.media.length})` : x === 'Languages' ? ` (${Object.values(f.translations).filter((v) => v?.title).length})` : ''}
            </button>
          ))}
        </div>

        {tab === 'Overview' && (
          <div className="panel grid gap-4 p-5 md:grid-cols-2">
            <Field label="Slug (URL)" error={fieldErrors.slug}><input className="field font-mono" value={f.slug} onChange={(e) => up('slug', e.target.value)} placeholder="chhath-puja" required /></Field>
            <Field label="Original language"><select className="field" value={f.originalLocale} onChange={(e) => up('originalLocale', e.target.value as Locale)}>{LOCALES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select></Field>
            <Field label="Section" error={fieldErrors.section}><select className="field" value={f.section} onChange={(e) => { up('section', e.target.value); up('kind', ''); }}>{tax?.sections.map((s) => <option key={s.key} value={s.key}>{s.title.en}</option>)}</select></Field>
            <Field label="Kind" error={fieldErrors.kind}><select className="field" value={f.kind} onChange={(e) => up('kind', e.target.value)} required><option value="">Choose…</option>{kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k] ?? k}</option>)}</select></Field>
            <Field label="Kind of knowledge" hint="Separates historical evidence from belief, folklore and living practice."><select className="field" value={f.nature} onChange={(e) => up('nature', e.target.value)}>{NATURES.map((n) => <option key={n} value={n}>{n.replace('_', ' ')}</option>)}</select></Field>
            <Field label="Verification" hint={canVerify ? 'Reviewers may confirm community or expert review.' : 'Only reviewers can mark community/expert review.'}>
              <select className="field" value={f.verification} onChange={(e) => up('verification', e.target.value)}>
                {(['unverified', 'source_cited', 'community_reviewed', 'expert_verified']).map((v) => <option key={v} value={v} disabled={!canVerify && ['community_reviewed', 'expert_verified'].includes(v)}>{v.replace('_', ' ')}</option>)}
              </select>
            </Field>
            <Field label="Date label" hint="As readers should see it, e.g. “c. 14th century CE (traditional)”"><input className="field" value={f.dateLabel} onChange={(e) => up('dateLabel', e.target.value)} /></Field>
            <Field label="Period"><input className="field" value={f.period} onChange={(e) => up('period', e.target.value)} /></Field>
            <Field label="Start year (negative = BCE)" error={fieldErrors.startYear}><input className="field" inputMode="numeric" value={f.startYear} onChange={(e) => up('startYear', e.target.value)} /></Field>
            <Field label="End year" error={fieldErrors.endYear}><input className="field" inputMode="numeric" value={f.endYear} onChange={(e) => up('endYear', e.target.value)} /></Field>
            <Field label="Latitude" error={fieldErrors.latitude}><input className="field" inputMode="decimal" value={f.latitude} onChange={(e) => up('latitude', e.target.value)} /></Field>
            <Field label="Longitude" error={fieldErrors.longitude}><input className="field" inputMode="decimal" value={f.longitude} onChange={(e) => up('longitude', e.target.value)} /></Field>
            <Field label="Regions (comma separated)"><input className="field" value={f.regions} onChange={(e) => up('regions', e.target.value)} placeholder="Darbhanga, Madhubani, Janakpur (Nepal)" /></Field>
            <Field label="Tags (comma separated)"><input className="field" value={f.tags} onChange={(e) => up('tags', e.target.value)} /></Field>
            <Field label="Sort order"><input className="field" inputMode="numeric" value={f.sortOrder} onChange={(e) => up('sortOrder', e.target.value)} /></Field>
            <div className="flex flex-col gap-2 pt-5 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => up('featured', e.target.checked)} /> Featured on the site</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.isIllustrative} onChange={(e) => up('isIllustrative', e.target.checked)} /> Illustrative content (clearly labelled; not documentation)</label>
            </div>
            <Field label="Editorial notes (internal, never published)" className="md:col-span-2"><textarea className="field min-h-24" value={f.editorialNotes} onChange={(e) => up('editorialNotes', e.target.value)} /></Field>
          </div>
        )}

        {tab === 'Details' && <AttributesEditor kind={f.kind} value={f.attributes} onChange={(v) => up('attributes', v)} />}

        {tab === 'Languages' && (
          <div className="space-y-4">
            <Notice tone="warn">Write or paste each language version by hand. Published text is never machine-translated. Preserve the original script; mark a version “reviewed” only after a native speaker has checked it.</Notice>
            {LOCALES.map((l) => {
              const tr = t(l.code);
              return (
                <details key={l.code} open={!!tr?.title || l.code === 'en'} className="panel p-4">
                  <summary className="cursor-pointer font-semibold text-night">{l.name} {tr?.title ? <span className="ml-2 text-xs font-normal text-ink-soft">“{tr.title}”{tr.reviewed ? ' · reviewed' : ' · not reviewed'}</span> : <span className="ml-2 text-xs font-normal text-terracotta">missing</span>}</summary>
                  <div className="mt-3 grid gap-3 md:grid-cols-2" lang={l.lang}>
                    <Field label="Title" error={fieldErrors[`translations.${Object.keys(f.translations).indexOf(l.code)}.title`]}><input className="field" value={tr?.title ?? ''} onChange={(e) => setT(l.code, { title: e.target.value })} /></Field>
                    <Field label="Subtitle"><input className="field" value={tr?.subtitle ?? ''} onChange={(e) => setT(l.code, { subtitle: e.target.value })} /></Field>
                    <Field label="Summary" className="md:col-span-2"><textarea className="field min-h-20" value={tr?.summary ?? ''} onChange={(e) => setT(l.code, { summary: e.target.value })} /></Field>
                    <Field label="Full text (Markdown)" className="md:col-span-2"><textarea className="field min-h-64 font-mono text-[0.85rem]" value={tr?.body ?? ''} onChange={(e) => setT(l.code, { body: e.target.value })} /></Field>
                    <Field label="Cultural significance"><textarea className="field min-h-24" value={tr?.significance ?? ''} onChange={(e) => setT(l.code, { significance: e.target.value })} /></Field>
                    <Field label="Regional variation"><textarea className="field min-h-24" value={tr?.regionalVariation ?? ''} onChange={(e) => setT(l.code, { regionalVariation: e.target.value })} /></Field>
                    <Field label="Translator / reviewer note"><input className="field" value={tr?.translatorNote ?? ''} onChange={(e) => setT(l.code, { translatorNote: e.target.value })} /></Field>
                    <label className="flex items-center gap-2 pt-6 text-sm" lang="en"><input type="checkbox" checked={!!tr?.reviewed} onChange={(e) => setT(l.code, { reviewed: e.target.checked })} disabled={!tr?.title} /> Reviewed by a knowledgeable speaker</label>
                  </div>
                  {tr?.title && l.code !== 'en' && <button type="button" className="mt-3 text-xs text-terracotta underline" onClick={() => { const n = { ...f.translations }; delete n[l.code]; up('translations', n); }}>Remove this language version</button>}
                </details>
              );
            })}
          </div>
        )}

        {tab === 'Sources' && <SourcesEditor value={f.sources} onChange={(v) => up('sources', v)} />}
        {tab === 'Media' && <MediaPicker value={f.media} onChange={(v) => up('media', v)} />}
        {tab === 'Related' && <RelationsEditor selfId={entry?.id} value={f.relations} onChange={(v) => up('relations', v)} />}

        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-3 border-t border-ink/15 bg-paper/95 py-3">
          {entry && <input className="field max-w-sm" placeholder="Revision note (optional)" value={revNote} onChange={(e) => setRevNote(e.target.value)} aria-label="Revision note" />}
          <button type="button" className="btn-primary" onClick={save} disabled={busy || entry?.status === 'archived'}>{busy ? 'Saving…' : entry ? 'Save changes' : 'Create draft'}</button>
          {dirty && <span className="text-xs text-terracotta">Unsaved changes</span>}
          {entry?.status === 'archived' && <span className="text-xs">Restore this entry before editing.</span>}
        </div>
      </div>

      {entry && (
        <aside className="space-y-4">
          <div className="panel p-4 text-sm">
            <div className="flex items-center justify-between"><StatusPill s={entry.status} /><VerifPill v={entry.verification} /></div>
            <dl className="mt-3 grid grid-cols-2 gap-1 text-xs">
              <dt className="text-ink-soft">Working version</dt><dd>v{entry.version}</dd>
              <dt className="text-ink-soft">Live version</dt><dd>{entry.live ? `v${entry.live.version} · ${fmtDate(entry.live.publishedAt)}` : 'not public'}</dd>
              <dt className="text-ink-soft">Updated</dt><dd>{fmtDate(entry.updatedAt)}</dd>
              {entry.reviewedAt && <><dt className="text-ink-soft">Last review</dt><dd>{fmtDate(entry.reviewedAt)}</dd></>}
            </dl>
            {entry.hasUnpublishedChanges && <p className="mt-2 text-xs text-terracotta">Edits since the live version are not yet public.</p>}
            {entry.reviewNote && <p className="mt-2 border-l-2 border-haldi pl-2 text-xs">Reviewer: {entry.reviewNote}</p>}
          </div>
          {!!entry.publishBlockers?.length && (
            <div className="panel border-terracotta/50 p-4 text-sm"><p className="font-semibold text-terracotta">Before publishing</p><ul className="mt-1 list-disc pl-4 text-xs">{entry.publishBlockers.map((b) => <li key={b}>{b}</li>)}</ul></div>
          )}
          <div className="panel space-y-2 p-4">
            <p className="text-sm font-semibold text-night">Workflow</p>
            {actions.length === 0 ? <p className="text-xs text-ink-soft">No workflow actions available for your role in this state.</p> : (
              <>
                <textarea className="field min-h-16 text-xs" placeholder="Note for the record (optional)" value={actionNote} onChange={(e) => setActionNote(e.target.value)} aria-label="Workflow note" />
                {actions.map((a) => (
                  <button key={a} type="button" disabled={busy || dirty} className={`w-full ${ACTIONS[a].tone === 'primary' ? 'btn-primary' : ACTIONS[a].tone === 'danger' ? 'btn-danger' : 'btn'}`}
                    onClick={() => (['archive', 'unpublish', 'publish'].includes(a) ? setConfirm({ action: a }) : doAction(a))}>{ACTIONS[a].label}</button>
                ))}
                {dirty && <p className="text-xs text-terracotta">Save your changes first.</p>}
              </>
            )}
          </div>
          <div className="panel space-y-2 p-4 text-sm">
            <Link className="btn w-full" href={`/entries/${entry.id}/preview`}>Preview as readers see it</Link>
            <Link className="btn w-full" href={`/entries/${entry.id}/revisions`}>Revision history</Link>
            <Link className="btn w-full" href={`/audit?entityId=${entry.id}`}>Audit trail</Link>
            {atLeast(user?.role, 'publisher') && <button type="button" className="btn-danger w-full" onClick={() => setConfirm({ action: 'delete' })}>Delete entry</button>}
          </div>
          <Confirm open={!!confirm} danger={confirm?.action === 'delete' || confirm?.action === 'archive'}
            title={confirmTitle(confirm?.action)}
            body={confirm?.action === 'delete' ? 'This removes the entry, its translations, revisions and links. Media and sources stay in the library. This cannot be undone.'
              : confirm?.action === 'publish' ? 'The approved version becomes visible on the public website.' : 'The entry will be removed from the public website.'}
            requireText={confirm?.action === 'delete' ? entry.slug : undefined}
            confirmLabel={confirm?.action === 'delete' ? 'Delete permanently' : 'Confirm'}
            onCancel={() => setConfirm(null)} onConfirm={() => confirm && doAction(confirm.action)} />
        </aside>
      )}
    </div>
  );
}

function Field({ label, children, hint, error, className = '' }: { label: string; children: React.ReactNode; hint?: string; error?: string; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}{children}</label>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p className="mt-1 text-xs font-semibold text-terracotta" role="alert">{error}</p>}
    </div>
  );
}

function AttributesEditor({ kind, value, onChange }: { kind: string; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  const fields = KIND_FIELDS[kind] ?? [];
  const [raw, setRaw] = useState(JSON.stringify(value, null, 2));
  const [jsonErr, setJsonErr] = useState<string | null>(null);
  const set = (k: string, v: unknown) => { const n = { ...value }; if (v === '' || v == null || (Array.isArray(v) && !v.length)) delete n[k]; else n[k] = v; onChange(n); setRaw(JSON.stringify(n, null, 2)); };
  return (
    <div className="space-y-4">
      {fields.length > 0 ? (
        <div className="panel grid gap-4 p-5 md:grid-cols-2">
          {fields.map((fd) => (
            <label key={fd.key} className="label">{fd.label}
              {fd.type === 'select' ? <select className="field" value={String(value[fd.key] ?? '')} onChange={(e) => set(fd.key, e.target.value)}><option value="">—</option>{fd.options!.map((o) => <option key={o}>{o}</option>)}</select>
                : fd.type === 'bool' ? <input type="checkbox" className="ml-2" checked={!!value[fd.key]} onChange={(e) => set(fd.key, e.target.checked || undefined)} />
                  : fd.type === 'list' ? <input className="field" value={Array.isArray(value[fd.key]) ? (value[fd.key] as string[]).join(', ') : ''} onChange={(e) => set(fd.key, list(e.target.value))} placeholder="comma separated" />
                    : <input className="field" value={String(value[fd.key] ?? '')} onChange={(e) => set(fd.key, e.target.value)} lang={fd.key === 'native' ? 'mai' : undefined} />}
            </label>
          ))}
        </div>
      ) : <p className="text-sm text-ink-soft">No structured fields for this kind. Use JSON below if needed.</p>}
      <div className="panel p-5">
        <label className="label" htmlFor="attrs">All attributes (JSON)</label>
        <textarea id="attrs" className="field min-h-48 font-mono text-xs" value={raw} onChange={(e) => {
          setRaw(e.target.value);
          try { const v = JSON.parse(e.target.value || '{}'); if (typeof v !== 'object' || Array.isArray(v) || v === null) throw new Error('Must be an object'); setJsonErr(null); onChange(v); } catch (er) { setJsonErr((er as Error).message); }
        }} />
        {jsonErr && <p className="mt-1 text-xs text-terracotta" role="alert">Invalid JSON: {jsonErr}</p>}
        <p className="mt-1 text-xs text-ink-soft">Festival days use <code>{'{"days":[{"name":"…","note":"…"}]}'}</code>.</p>
      </div>
    </div>
  );
}

function SourcesEditor({ value, onChange }: { value: SourceLink[]; onChange: (v: SourceLink[]) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Source[]>([]);
  useEffect(() => {
    const h = setTimeout(() => { api.get<{ data: Source[] }>('/admin/sources', { q: q || undefined, pageSize: 20 }).then((r) => setResults(r.data)).catch(() => setResults([])); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  const have = new Set(value.map((v) => v.sourceId));
  return (
    <div className="space-y-4">
      {value.length === 0 && <Notice tone="warn">No sources cited. Entries without a source cannot be published unless marked illustrative.</Notice>}
      <ol className="space-y-2">
        {value.map((s, i) => (
          <li key={s.sourceId} className="panel grid gap-2 p-3 md:grid-cols-[1fr_12rem_1fr_auto]">
            <div className="text-sm"><span className="font-semibold">{i + 1}. {s.source?.title ?? s.sourceId}</span>{s.source?.url && <a className="block truncate text-xs text-plum underline" href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.url}</a>}<VerifPill v={s.source?.verification ?? 'unverified'} /></div>
            <input className="field" placeholder="Page / timestamp" value={s.locator ?? ''} onChange={(e) => onChange(value.map((x) => x.sourceId === s.sourceId ? { ...x, locator: e.target.value } : x))} aria-label="Locator" />
            <input className="field" placeholder="Which claim it supports" value={s.claim ?? ''} onChange={(e) => onChange(value.map((x) => x.sourceId === s.sourceId ? { ...x, claim: e.target.value } : x))} aria-label="Claim" />
            <button type="button" className="btn" onClick={() => onChange(value.filter((x) => x.sourceId !== s.sourceId))}>Remove</button>
          </li>
        ))}
      </ol>
      <div className="panel p-4">
        <label className="label" htmlFor="src-q">Add a source from the library</label>
        <input id="src-q" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, author, institution or URL" />
        <ul className="mt-2 max-h-64 divide-y divide-ink/10 overflow-y-auto text-sm">
          {results.filter((r) => !have.has(r.id)).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 py-1.5"><span className="truncate">{r.title} <span className="text-xs text-ink-soft">· {r.sourceType}</span></span><button type="button" className="btn shrink-0" onClick={() => onChange([...value, { sourceId: r.id, source: r }])}>Add</button></li>
          ))}
        </ul>
        <Link href="/sources?new=1" target="_blank" className="mt-2 inline-block text-xs text-night underline">Create a new source (opens in a new tab)</Link>
      </div>
    </div>
  );
}

function MediaPicker({ value, onChange }: { value: MediaLink[]; onChange: (v: MediaLink[]) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Media[]>([]);
  useEffect(() => {
    const h = setTimeout(() => { api.get<{ data: Media[] }>('/admin/media', { q: q || undefined, pageSize: 24 }).then((r) => setResults(r.data)).catch(() => setResults([])); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  const have = new Set(value.map((v) => v.mediaId));
  return (
    <div className="space-y-4">
      <ul className="grid gap-3 md:grid-cols-2">
        {value.map((m) => (
          <li key={m.mediaId} className="panel flex gap-3 p-3">
            <Thumb m={m.media} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-semibold">{m.media?.title ?? m.mediaId}</p>
              <p className={`text-xs ${m.media && ['pending', 'restricted'].includes(m.media.permission) ? 'font-semibold text-terracotta' : 'text-ink-soft'}`}>{m.media ? PERMISSION_LABEL[m.media.permission] : ''}</p>
              <select className="field mt-1" value={m.role} onChange={(e) => onChange(value.map((x) => x.mediaId === m.mediaId ? { ...x, role: e.target.value } : x))} aria-label="Role">
                {['cover', 'gallery', 'audio', 'video', 'document'].map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <button type="button" className="btn self-start" onClick={() => onChange(value.filter((x) => x.mediaId !== m.mediaId))}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="panel p-4">
        <label className="label" htmlFor="m-q">Attach from the media library</label>
        <input id="m-q" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search media" />
        <ul className="mt-3 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
          {results.filter((r) => !have.has(r.id)).map((r) => (
            <li key={r.id}><button type="button" className="w-full border border-ink/20 p-1 text-left text-xs hover:border-night" onClick={() => onChange([...value, { mediaId: r.id, role: r.kind === 'video_embed' ? 'video' : r.kind === 'audio' ? 'audio' : 'gallery', media: r }])}>
              <Thumb m={r} /><span className="mt-1 block truncate">{r.title}</span></button></li>
          ))}
        </ul>
        <Link href="/media" target="_blank" className="mt-2 inline-block text-xs text-night underline">Upload new media (opens in a new tab)</Link>
      </div>
    </div>
  );
}

export function Thumb({ m }: { m?: Media }) {
  if (!m) return <div className="h-16 w-16 bg-ink/10" />;
  // eslint-disable-next-line @next/next/no-img-element
  if (m.kind === 'image') return <img src={m.url} alt={m.altText ?? ''} className="h-16 w-16 shrink-0 object-cover" loading="lazy" />;
  return <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-night text-[0.65rem] uppercase text-paper">{m.kind === 'video_embed' ? 'Video' : m.kind}</div>;
}

function RelationsEditor({ selfId, value, onChange }: { selfId?: string; value: Rel[]; onChange: (v: Rel[]) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ id: string; slug: string; section: string; title: string; status: string }[]>([]);
  useEffect(() => {
    if (!q.trim()) { const h = setTimeout(() => setResults([]), 0); return () => clearTimeout(h); }
    const h = setTimeout(() => { api.get<{ data: typeof results }>('/admin/lookup/entries', { q }).then((r) => setResults(r.data)).catch(() => setResults([])); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  const have = new Set(value.map((v) => v.toId));
  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {value.map((r) => (
          <li key={r.toId} className="panel flex items-center gap-3 p-3 text-sm">
            <Link href={`/entries/${r.toId}`} className="flex-1 text-night underline">{r.label ?? r.toId}</Link>
            <input className="field max-w-40" value={r.relation} onChange={(e) => onChange(value.map((x) => x.toId === r.toId ? { ...x, relation: e.target.value } : x))} aria-label="Relation" />
            <button type="button" className="btn" onClick={() => onChange(value.filter((x) => x.toId !== r.toId))}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="panel p-4">
        <label className="label" htmlFor="rel-q">Link a related entry</label>
        <input id="rel-q" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or slug" />
        <ul className="mt-2 divide-y divide-ink/10 text-sm">
          {results.filter((r) => r.id !== selfId && !have.has(r.id)).map((r) => (
            <li key={r.id} className="flex items-center justify-between py-1.5"><span>{r.title} <span className="text-xs text-ink-soft">· {r.section} · {r.status}</span></span><button type="button" className="btn" onClick={() => onChange([...value, { toId: r.id, relation: 'related', label: `${r.slug} (${r.section})` }])}>Link</button></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
