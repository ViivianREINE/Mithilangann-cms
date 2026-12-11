/**
 * Authenticated client for the Mithilangan API (see PROJECT-OPERATIONS/API-CONTRACT.md).
 * Runs in the browser: the session is an httpOnly cookie set by the API, so this code never sees the token.
 * Every state-changing request carries X-Mithilangan-Client: cms (required by the API for cookie sessions).
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { path?: string; message: string }[] | unknown) {
    super(message);
  }
  fieldErrors(): Record<string, string> {
    return Array.isArray(this.details) ? Object.fromEntries(this.details.filter((d) => d && d.path).map((d) => [d.path as string, d.message as string])) : {};
  }
}

type Q = Record<string, string | number | boolean | undefined | null>;
const qs = (q?: Q) => {
  if (!q) return '';
  const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : '';
};

let onUnauthenticated: (() => void) | null = null;
export const setUnauthenticatedHandler = (fn: () => void) => { onUnauthenticated = fn; };

export async function request<T>(method: string, path: string, body?: unknown, query?: Q): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}${qs(query)}`, {
      method,
      credentials: 'include',
      headers: { Accept: 'application/json', 'X-Mithilangan-Client': 'cms', ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network', 'Cannot reach the Mithilangan API. Check that it is running and that CORS allows this CMS.');
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = json?.error ?? {};
    if (res.status === 401 && path !== '/auth/login') onUnauthenticated?.();
    throw new ApiError(res.status, e.code ?? 'error', e.message ?? `Request failed (${res.status})`, e.details);
  }
  return json as T;
}

export const api = {
  get: <T>(path: string, q?: Q) => request<T>('GET', path, undefined, q),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: (path: string) => request<void>('DELETE', path),
};
