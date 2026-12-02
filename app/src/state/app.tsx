// App-wide state: session (simulated sign-in), warehouse context, UI prefs, toasts, confirm dialogs, data hook.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { session, me, startSimulation } from '../data/api';
import { subscribe, dbVersion, setSaveErrorHandler } from '../data/db';
import type { RoleCode, User } from '../data/types';
import { db } from '../data/db';

// ---------- prefs ----------
export interface Prefs { theme: 'light' | 'dark' | 'system'; reduceMotion: boolean; rail: boolean; groups: Record<string, boolean>; cols: Record<string, string[]>; live: boolean }
const PREFS_KEY = 'vt24:prefs';
const readPrefs = (): Prefs => { try { return { theme: 'light', reduceMotion: false, rail: false, groups: {}, cols: {}, live: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; } catch { return { theme: 'light', reduceMotion: false, rail: false, groups: {}, cols: {}, live: true }; } };
export const resolvedTheme = (t: Prefs['theme']) => (t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t);

// ---------- toasts ----------
export interface Toast { id: number; text: string; tone: 'good' | 'warn' | 'bad'; action?: { label: string; run: () => void }; closing?: boolean }

interface Ctx {
  user: User | null; signIn: (role: RoleCode, userId?: number) => void; signOut: () => void;
  warehouseId: number | null; setWarehouse: (id: number | null) => void;
  prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void;
  toasts: Toast[]; toast: (text: string, o?: Partial<Omit<Toast, 'id' | 'text'>>) => void; dismissToast: (id: number) => void;
  confirm: (c: ConfirmReq) => Promise<string | false>; confirmReq: (ConfirmReq & { resolve: (v: string | false) => void }) | null; closeConfirm: (v: string | false) => void;
  paletteOpen: boolean; setPaletteOpen: (v: boolean) => void;
}
export interface ConfirmReq { title: string; text?: string; confirmLabel?: string; danger?: boolean; reason?: { label: string; required?: boolean; placeholder?: string } }
const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<number | null>(() => { const v = Number(sessionStorage.getItem('vt24:user')); return v || null; });
  const [warehouseId, setWh] = useState<number | null>(() => { const v = Number(sessionStorage.getItem('vt24:wh')); return v || null; });
  const [prefs, setP] = useState<Prefs>(readPrefs);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmReq, setConfirmReq] = useState<Ctx['confirmReq']>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  session.userId = userId; session.warehouseId = warehouseId;
  useEffect(() => { if (userId) startSimulation(); }, [userId]);
  const signIn = useCallback((role: RoleCode, id?: number) => { const u = id ? db.users.find(x => x.id === id) : db.users.find(x => x.role === role && x.status === 'active'); if (!u) return; u.last_login_at = new Date().toISOString(); sessionStorage.setItem('vt24:user', String(u.id)); sessionStorage.removeItem('vt24:wh'); session.userId = u.id; session.warehouseId = null; setWh(null); setUserId(u.id); }, []);
  const signOut = useCallback(() => { sessionStorage.removeItem('vt24:user'); session.userId = null; setUserId(null); }, []);
  const setWarehouse = useCallback((id: number | null) => { if (id) sessionStorage.setItem('vt24:wh', String(id)); else sessionStorage.removeItem('vt24:wh'); session.warehouseId = id; setWh(id); }, []);
  const setPrefs = useCallback((p: Partial<Prefs>) => setP(prev => { const n = { ...prev, ...p }; localStorage.setItem(PREFS_KEY, JSON.stringify(n)); return n; }), []);
  useEffect(() => { document.documentElement.dataset.theme = resolvedTheme(prefs.theme); if (prefs.reduceMotion) document.documentElement.dataset.motion = 'reduced'; else delete document.documentElement.dataset.motion; document.documentElement.classList.toggle('is-rail', prefs.rail); }, [prefs]);
  const tid = useRef(0);
  const dismissToast = useCallback((id: number) => { setToasts(ts => ts.map(t => (t.id === id ? { ...t, closing: true } : t))); setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 260); }, []);
  const toast = useCallback((text: string, o: Partial<Omit<Toast, 'id' | 'text'>> = {}) => { const id = ++tid.current; setToasts(ts => [...ts.slice(-2), { id, text, tone: o.tone ?? 'good', action: o.action }]); setTimeout(() => dismissToast(id), o.action ? 5200 : 2800); }, [dismissToast]);
  useEffect(() => setSaveErrorHandler(() => toast('Browser storage is full — your latest changes were not saved. Remove product images or reset data in System settings.', { tone: 'bad' })), [toast]);
  const confirm = useCallback((c: ConfirmReq) => new Promise<string | false>(resolve => setConfirmReq({ ...c, resolve })), []);
  const closeConfirm = useCallback((v: string | false) => setConfirmReq(r => { r?.resolve(v); return null; }), []);
  // keep the current user object fresh after mutations
  useSyncExternalStore(subscribe, dbVersion);
  const user = userId ? me() : null;
  const value = useMemo(() => ({ user, signIn, signOut, warehouseId, setWarehouse, prefs, setPrefs, toasts, toast, dismissToast, confirm, confirmReq, closeConfirm, paletteOpen, setPaletteOpen }), [user, signIn, signOut, warehouseId, setWarehouse, prefs, setPrefs, toasts, toast, dismissToast, confirm, confirmReq, closeConfirm, paletteOpen]);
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
    fn().then(d => { if (live) set({ data: d, loading: false }); }).catch((e: Error) => { if (live) set(s => ({ ...s, loading: false, error: e.message })); void started; });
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
    catch (e) { toast((e as Error).message, { tone: 'bad' }); return undefined; }
  }, [toast]);
}
