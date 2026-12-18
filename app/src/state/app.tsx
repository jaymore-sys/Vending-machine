// App-wide state: session (real sign-in via data/auth.ts), warehouse context, UI prefs, toasts, confirm dialogs, data hook.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { session, toSessionUser, type SessionUser } from '../data/api';
import * as auth from '../data/auth';
import { loadAll, liveReady, startLive, stopLive, onLiveEvent } from '../data/live';
import { clearLive } from '../data/db';
import { subscribe, dbVersion, setSaveErrorHandler } from '../data/db';

// ---------- prefs ----------
export interface Prefs { theme: 'light' | 'dark' | 'system'; reduceMotion: boolean; rail: boolean; groups: Record<string, boolean>; cols: Record<string, string[]>; live: boolean }
const PREFS_KEY = 'vt24:prefs';
const readPrefs = (): Prefs => { try { return { theme: 'light', reduceMotion: false, rail: false, groups: {}, cols: {}, live: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; } catch { return { theme: 'light', reduceMotion: false, rail: false, groups: {}, cols: {}, live: true }; } };
export const resolvedTheme = (t: Prefs['theme']) => (t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t);

// ---------- toasts ----------
export interface Toast { id: number; text: string; tone: 'good' | 'warn' | 'bad'; action?: { label: string; run: () => void }; closing?: boolean }

interface Ctx {
  /** 'checking' until the page-load refresh answers (the shell and login page wait for it). */
  user: SessionUser | null; authStatus: AuthStatus; authNotice: string | null;
  /** Calls the API; resolves to `commit`, which puts the user in the app (lets the login page finish its exit animation first). */
  signIn: (email: string, password: string) => Promise<{ user: SessionUser; commit: () => void }>; signOut: () => Promise<void>;
  warehouseId: number | null; setWarehouse: (id: number | null) => void;
  prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void;
  toasts: Toast[]; toast: (text: string, o?: Partial<Omit<Toast, 'id' | 'text'>>) => void; dismissToast: (id: number) => void;
  confirm: (c: ConfirmReq) => Promise<string | false>; confirmReq: (ConfirmReq & { resolve: (v: string | false) => void }) | null; closeConfirm: (v: string | false) => void;
  paletteOpen: boolean; setPaletteOpen: (v: boolean) => void;
}
export interface ConfirmReq { title: string; text?: string; confirmLabel?: string; danger?: boolean; reason?: { label: string; required?: boolean; placeholder?: string } }
export type AuthStatus = 'checking' | 'in' | 'out';
const AppCtx = createContext<Ctx>(null as unknown as Ctx);
// Page load: one refresh with the httpOnly cookie decides between the app and the login page (shared across StrictMode's double mount).
let restoring: Promise<auth.AuthUser | null> | null = null;
// …and, when signed in, start filling the store from the database (screens wait for it through useData).
const restoreSession = () => (restoring ??= auth.refresh().then(u => { void loadAll(u.permissions); return u; }, () => null));
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking');
  const [authNotice, setAuthNotice] = useState<string | null>(null);   // shown on the login page (the shell's toasts are gone by then)
  const [warehouseId, setWh] = useState<number | null>(() => { const v = Number(sessionStorage.getItem('vt24:wh')); return v || null; });
  const [prefs, setP] = useState<Prefs>(readPrefs);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmReq, setConfirmReq] = useState<Ctx['confirmReq']>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  session.warehouseId = warehouseId;
  const apply = useCallback((u: auth.AuthUser | null) => {
    const su = u ? toSessionUser(u) : null;
    if (session.user && su && session.user.id !== su.id) { sessionStorage.removeItem('vt24:wh'); session.warehouseId = null; setWh(null); }   // another person signed in
    session.user = su; session.userId = su?.id ?? null; setUser(su); if (!su) clearLive();
    setAuthStatus(su ? 'in' : 'out'); if (su) setAuthNotice(null);
  }, []);
  useEffect(() => { sessionStorage.removeItem('vt24:user'); let live = true; restoreSession().then(u => { if (live) apply(u); }); return () => { live = false; }; }, [apply]);
  // alerts, machine status and sales refresh every minute until the API's live-updates channel exists
  // live updates from the server (Part 5) while signed in; a new alert shows a toast at once
  useEffect(() => { if (!user) return; startLive(); return stopLive; }, [user?.id]);
  const signIn = useCallback(async (email: string, password: string) => {
    const u = await auth.login(email, password); void loadAll(u.permissions); restoring = Promise.resolve(u);
    return { user: toSessionUser(u), commit: () => { sessionStorage.removeItem('vt24:wh'); session.warehouseId = null; setWh(null); apply(u); } };
  }, [apply]);
  const signOut = useCallback(async () => { try { await auth.logout(); } catch { /* the local session ends anyway */ } restoring = Promise.resolve(null); sessionStorage.removeItem('vt24:wh'); apply(null); }, [apply]);
  const setWarehouse = useCallback((id: number | null) => { if (id) sessionStorage.setItem('vt24:wh', String(id)); else sessionStorage.removeItem('vt24:wh'); session.warehouseId = id; setWh(id); }, []);
  const setPrefs = useCallback((p: Partial<Prefs>) => setP(prev => { const n = { ...prev, ...p }; localStorage.setItem(PREFS_KEY, JSON.stringify(n)); return n; }), []);
  useEffect(() => { document.documentElement.dataset.theme = resolvedTheme(prefs.theme); if (prefs.reduceMotion) document.documentElement.dataset.motion = 'reduced'; else delete document.documentElement.dataset.motion; document.documentElement.classList.toggle('is-rail', prefs.rail); }, [prefs]);
  const tid = useRef(0);
  const dismissToast = useCallback((id: number) => { setToasts(ts => ts.map(t => (t.id === id ? { ...t, closing: true } : t))); setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 260); }, []);
  const toast = useCallback((text: string, o: Partial<Omit<Toast, 'id' | 'text'>> = {}) => { const id = ++tid.current; setToasts(ts => [...ts.slice(-2), { id, text, tone: o.tone ?? 'good', action: o.action }]); setTimeout(() => dismissToast(id), o.action ? 5200 : 2800); }, [dismissToast]);
  useEffect(() => onLiveEvent(e => { if (e.event === 'alert.created' && e.data.title) toast(String(e.data.title), { tone: e.data.severity === 'critical' ? 'bad' : 'warn' }); }), [toast]);
  useEffect(() => setSaveErrorHandler(() => toast('Browser storage is full — your latest changes were not saved. Remove product images or reset data in System settings.', { tone: 'bad' })), [toast]);
  const confirm = useCallback((c: ConfirmReq) => new Promise<string | false>(resolve => setConfirmReq({ ...c, resolve })), []);
  const closeConfirm = useCallback((v: string | false) => setConfirmReq(r => { r?.resolve(v); return null; }), []);
  // A 401 that the refresh can't fix ends the session (shell then sends the user to the login page).
  useEffect(() => { auth.onSessionEnded(() => { restoring = Promise.resolve(null); apply(null); setAuthNotice('Your session has ended. Sign in again.'); }); return () => auth.onSessionEnded(null); }, [apply]);
  // Role, permissions and access can change on the server: re-read GET /admin/me when the tab comes back after a while.
  useEffect(() => {
    if (authStatus !== 'in') return;
    let last = Date.now();
    const onShow = () => { if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return; last = Date.now(); auth.getMe().then(apply).catch(() => { /* 401 handled by onSessionEnded */ }); };
    document.addEventListener('visibilitychange', onShow); return () => document.removeEventListener('visibilitychange', onShow);
  }, [authStatus, apply]);
  // re-render consumers after mock-data mutations
  useSyncExternalStore(subscribe, dbVersion);
  const value = useMemo(() => ({ user, authStatus, authNotice, signIn, signOut, warehouseId, setWarehouse, prefs, setPrefs, toasts, toast, dismissToast, confirm, confirmReq, closeConfirm, paletteOpen, setPaletteOpen }), [user, authStatus, authNotice, signIn, signOut, warehouseId, setWarehouse, prefs, setPrefs, toasts, toast, dismissToast, confirm, confirmReq, closeConfirm, paletteOpen]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

/** Fetch through the mock API; refetches silently when the mock DB changes or the warehouse context changes. */
export function useData<X>(fn: () => Promise<X>, deps: unknown[] = []) {
  const v = useSyncExternalStore(subscribe, dbVersion);
  const { warehouseId, user } = useApp();
  const [state, set] = useState<{ data?: X; loading: boolean; error?: string }>({ loading: true });
  const [nonce, setNonce] = useState(0);
  const keyRef = useRef('');
  useEffect(() => {
    let live = true;
    const key = JSON.stringify([...deps, warehouseId, user?.id]);
    const hard = key !== keyRef.current; keyRef.current = key;
    if (hard) set(s => ({ data: s.data, loading: true }));
    const started = performance.now();
    liveReady().then(fn).then(d => { if (live) set({ data: d, loading: false }); }).catch((e: Error) => { if (live) set(s => ({ ...s, loading: false, error: auth.errorText(e) })); void started; });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, v, warehouseId, user?.id, nonce]);
  return { ...state, reload: () => { set({ loading: true }); setNonce(n => n + 1); } };
}

/** Run an async action with toast feedback; returns the result or undefined on error. */
export function useAction() {
  const { toast } = useApp();
  return useCallback(async <X,>(fn: () => Promise<X>, ok?: string | ((x: X) => string), opts?: { undo?: () => void }) => {
    try { const x = await fn(); if (ok) toast(typeof ok === 'function' ? ok(x) : ok, opts?.undo ? { action: { label: 'Undo', run: opts.undo } } : {}); return x; }
    catch (e) { toast(auth.errorText(e), { tone: 'bad' }); return undefined; }
  }, [toast]);
}
