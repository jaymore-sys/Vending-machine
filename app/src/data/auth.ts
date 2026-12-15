// Real authentication against the backend (Dashboard API Part 1, Dec 2026): login, refresh, logout, GET /admin/me.
// The access token lives in this module only (memory, never Web Storage). The refresh token is the httpOnly
// `vt_refresh` cookie the browser sends by itself, so auth calls use credentials: 'include'.
// Only one refresh may run at a time — a used cookie is replaced, so two parallel refreshes would log the user out.
// The Web Locks API extends that to other tabs of the dashboard.

/** Production talks to the API directly. `npm run dev` goes through Vite's same-origin proxy (vite.config.ts) unless VITE_API_BASE is set. */
export const API_BASE: string = import.meta.env.VITE_API_BASE ?? (import.meta.env.DEV ? '/api/v1' : 'https://api.vendtech24.com/api/v1');

export interface AuthScope { all: boolean; warehouse_ids: number[]; machine_ids: number[] }
export interface AuthUser {
  id: number; full_name: string; email: string; phone: string | null; last_login_at: string | null;
  role: string; role_name: string; permissions: string[]; scope: AuthScope;
}
interface TokenResponse { access_token: string; token_type: 'Bearer'; expires_in: number; user: AuthUser }

/** Error from the API ({"error":{code,message,request_id}}), or code 'network' when no JSON came back (offline, CORS, 429). */
export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public request_id?: string) { super(message); this.name = 'ApiError'; }
}
const NETWORK_MSG = 'Too many attempts or no connection. Wait a minute and try again.';

let accessToken: string | null = null;
let refreshing: Promise<AuthUser> | null = null;
let onEnded: (() => void) | null = null;
/** Called when a request gets 401 and the refresh also fails: the session is over. */
export const onSessionEnded = (fn: (() => void) | null) => { onEnded = fn; };
export const hasToken = () => accessToken !== null;
export const authToken = () => accessToken;   // for multipart uploads, which can't go through api()

async function send(path: string, init: RequestInit): Promise<Response> {
  try { return await fetch(API_BASE + path, init); }
  catch { throw new ApiError('network', NETWORK_MSG, 0); }
}
async function read<X>(res: Response): Promise<X> {
  if (res.status === 204) return null as X;
  let body: { error?: { code: string; message: string; request_id?: string } } | null = null;
  try { body = await res.json(); } catch { /* no JSON body (e.g. 429 from the proxy) */ }
  if (!res.ok || !body) {
    const e = body?.error;
    if (e) throw new ApiError(e.code, e.message, res.status, e.request_id);
    throw new ApiError(res.status === 429 ? 'rate_limited' : 'network', res.status === 429 ? 'Too many attempts. Wait a minute and try again.' : NETWORK_MSG, res.status);
  }
  return body as X;
}
const take = (d: TokenResponse) => { accessToken = d.access_token; return d.user; };

export async function login(email: string, password: string): Promise<AuthUser> {
  const res = await send('/admin/auth/login', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  return take(await read<TokenResponse>(res));
}

/** New access token from the refresh cookie. Also used on page load. Throws ApiError (401 = sign in again). */
export function refresh(): Promise<AuthUser> {
  const run = async () => take(await read<TokenResponse>(await send('/admin/auth/refresh', { method: 'POST', credentials: 'include' })));
  const locks = (navigator as Navigator & { locks?: { request: <X>(name: string, cb: () => Promise<X>) => Promise<X> } }).locks;
  refreshing ??= (locks ? locks.request('vt24-auth-refresh', run) : run()).finally(() => { refreshing = null; });
  return refreshing;
}

/** Logged-in call: Bearer token; on 401 refresh once and repeat; if the refresh fails the session has ended. */
export async function api<X>(path: string, init: RequestInit = {}): Promise<X> {
  const call = () => send(path, { ...init, headers: { 'Content-Type': 'application/json', ...init.headers, ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}) } });
  let res = await call();
  if (res.status === 401) {
    try { await refresh(); } catch (e) { if (e instanceof ApiError && e.code !== 'network') { accessToken = null; onEnded?.(); } throw e; }
    res = await call();
  }
  return read<X>(res);
}

export const getMe = () => api<AuthUser>('/admin/me');

/** Ends the server session (clears the cookie). The local session is cleared even if the call fails. */
export async function logout(): Promise<void> {
  try { await send('/admin/auth/logout', { method: 'POST', credentials: 'include' }); }
  finally { accessToken = null; }
}
