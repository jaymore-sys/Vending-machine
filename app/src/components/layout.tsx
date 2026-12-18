// App shell (MASTER_COMPONENTS §1): sidebar, top bar, command palette, notifications, page header, tabs, phone tab bar,
// route transitions (S5), intro (S1–S4), keyboard shortcuts.
import { Suspense, createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, useLocation, useMatches, useNavigate, useNavigationType, Navigate } from 'react-router';
import {
  LayoutDashboard, Bell, Cpu, Activity, Boxes, MapPin, LayoutGrid, Truck, History, Package, Tags, Warehouse as WarehouseIcon, PackagePlus, SlidersHorizontal,
  UserRoundCheck, ScrollText, ShoppingCart, Undo2, CreditCard, FileBarChart, Users, ShieldCheck, Download, Settings, FileClock, UserRound, Search, ChevronRight, ChevronDown,
  PanelLeftClose, Menu as MenuIcon, ArrowLeft, ArrowRight, Sun, Moon, LogOut, Keyboard, Check, Plus, Home, MoreHorizontal, X, CornerDownLeft, TriangleAlert, Building2, WifiOff, RefreshCw,
} from 'lucide-react';
import { useApp, resolvedTheme } from '../state/app';
import { me, unreadAlerts, warehousesForUser, alertAction, machineScope, all, L, can } from '../data/api';
import { db, subscribe, dbVersion } from '../data/db';
import { apiReachable, onReachability } from '../data/auth';
import { failedLive, retryFailed } from '../data/live';
import type { RoleCode } from '../data/types';
import { gsap, t, E, afterBoot, slideIndicator, splitHeadline, playIntro, ringBell, switchTheme, reduced, tiltRise, rise, press } from '../motion';
import { Avatar, IconButton, Button, Skel, Empty, Pill, label, Count, Delta } from './ui';
import { Popover, Menu, Modal, Toasts, ConfirmHost, TipLayer, type MenuItem } from './overlays';
import { Sparkline } from './charts';
import { ago } from '../lib/format';

// ---------- navigation model (PAGE_DESIGN_MAPPING site map; roles per G-13) ----------
const A: RoleCode = 'administrator', C: RoleCode = 'admin', W: RoleCode = 'warehouse_manager', R: RoleCode = 'refiller';
export interface NavItem { to: string; label: string; icon: typeof Home; roles: RoleCode[]; count?: () => number }
export interface NavGroup { id: string; label: string; icon: typeof Home; items: NavItem[] }
export const NAV: { label: string; entries: (NavItem | NavGroup)[] }[] = [
  { label: 'Main', entries: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [A, C, W] },
    { to: '/my-day', label: 'My day', icon: Home, roles: [R] },
    { to: '/alerts', label: 'Alerts', icon: Bell, roles: [A, C, W], count: () => unreadAlerts().length },
  ] },
  { label: 'Operations', entries: [
    { id: 'machines', label: 'Machines', icon: Cpu, items: [
      { to: '/machines', label: 'All machines', icon: Cpu, roles: [A, C, W, R] },
      { to: '/machines/activity', label: 'Activities', icon: Activity, roles: [A, C, W] },
      { to: '/machines/groups', label: 'Groups', icon: Boxes, roles: [A] },
      { to: '/machines/locations', label: 'Locations', icon: MapPin, roles: [A, C] },
      { to: '/machines/models', label: 'Models', icon: LayoutGrid, roles: [A] },
    ] },
    { id: 'refills', label: 'Refills', icon: Truck, items: [
      { to: '/refills', label: 'Tasks', icon: Truck, roles: [A, W, R] },
      { to: '/refills/history', label: 'History', icon: History, roles: [A, C, W, R] },
    ] },
  ] },
  { label: 'Inventory', entries: [
    { id: 'products', label: 'Products', icon: Package, items: [
      { to: '/inventory/products', label: 'Products', icon: Package, roles: [A, W] },
      { to: '/inventory/catalog-settings', label: 'Categories & brands', icon: Tags, roles: [A] },
    ] },
    { id: 'stock', label: 'Stock', icon: WarehouseIcon, items: [
      { to: '/inventory/stock', label: 'Warehouse stock', icon: WarehouseIcon, roles: [A, W] },
      { to: '/inventory/stock-in', label: 'Stock in', icon: PackagePlus, roles: [A, W] },
      { to: '/inventory/adjustments', label: 'Adjustments', icon: SlidersHorizontal, roles: [A, W] },
      { to: '/inventory/refiller-stock', label: 'Refiller stock', icon: UserRoundCheck, roles: [A, W, R] },
      { to: '/inventory/ledger', label: 'Ledger', icon: ScrollText, roles: [A, W] },
    ] },
    { to: '/warehouses', label: 'Warehouses', icon: Building2, roles: [A, W] },
  ] },
  { label: 'Sales', entries: [
    { to: '/sales/orders', label: 'Orders', icon: ShoppingCart, roles: [A, C] },
    { to: '/sales/refunds', label: 'Refunds', icon: Undo2, roles: [A, C] },
    { to: '/sales/payments', label: 'Payments', icon: CreditCard, roles: [A] },
  ] },
  { label: 'Insights', entries: [{ to: '/reports', label: 'Reports', icon: FileBarChart, roles: [A, C, W] }] },
  { label: 'Administration', entries: [
    { to: '/admin/users', label: 'Users', icon: Users, roles: [A] },
    { to: '/admin/roles', label: 'Roles', icon: ShieldCheck, roles: [A] },
    { to: '/admin/app-updates', label: 'App updates', icon: Download, roles: [A] },
    { to: '/admin/settings', label: 'System settings', icon: Settings, roles: [A] },
    { to: '/admin/audit-log', label: 'Audit log', icon: FileClock, roles: [A] },
  ] },
];
const isGroup = (e: NavItem | NavGroup): e is NavGroup => 'items' in e;
export const flatNav = () => NAV.flatMap(s => s.entries.flatMap(e => (isGroup(e) ? e.items.map(i => ({ ...i, section: s.label, group: e.label })) : [{ ...e, section: s.label, group: '' }])));
/** Longest nav prefix that matches the path (used for active state, crumbs and the role guard). */
export const navFor = (path: string) => flatNav().filter(i => path === i.to || path.startsWith(i.to + '/')).sort((a, b) => b.to.length - a.to.length)[0];
// Menus also need the API permission (Part 1 §5: hide what the user may not use; the API checks again on every call).
const NAV_PERM: [string, string][] = [
  ['/dashboard', 'dashboard.view'], ['/my-day', 'refills.view'], ['/alerts', 'alerts.view'], ['/machines', 'machines.view'], ['/refills', 'refills.view'],
  ['/inventory/products', 'products.view'], ['/inventory/catalog-settings', 'products.view'], ['/inventory', 'stock.view'], ['/warehouses', 'stock.view'],
  ['/sales', 'sales.view'], ['/reports', 'reports.view'], ['/admin/users', 'users.view'], ['/admin/roles', 'users.view'],
  ['/admin/app-updates', 'releases.manage'], ['/admin/settings', 'settings.manage'], ['/admin/audit-log', 'audit.view'],
];
// Screens whose API (Parts 8–9) isn't published yet: still demo data, marked in the top bar.
const DEMO_PATHS = ['/admin/app-updates', '/admin/settings', '/admin/audit-log', '/reports/generated', '/reports/scheduled'];
const isDemoPath = (p: string) => DEMO_PATHS.some(d => p === d || p.startsWith(d + '/'));
export const navPerm = (to: string) => NAV_PERM.find(([p]) => to === p || to.startsWith(p + '/'))?.[1];
export const canOpen = (i: NavItem, role: RoleCode) => i.roles.includes(role) && (!navPerm(i.to) || can(navPerm(i.to)!));
export const homeFor = (role: RoleCode) => (role === 'refiller' ? '/my-day' : '/dashboard');
const ROLE_NAME: Record<RoleCode, string> = { administrator: 'Administrator', admin: 'Admin (client)', warehouse_manager: 'Warehouse manager', refiller: 'Refiller' };
export const roleName = (r: RoleCode) => ROLE_NAME[r];

// ---------- route transitions (S5): animate the view out, then navigate ----------
const GoCtx = createContext<(to: string, opts?: { replace?: boolean }) => void>(() => {});
export const useGo = () => useContext(GoCtx);
export function A_({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const go = useGo();
  return <a href={to} className={className} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }} {...rest}>{children}</a>;
}
export { A_ as Link };

// ---------- breadcrumb extra (detail pages set it) ----------
let crumbExtra = ''; const crumbSubs = new Set<() => void>();
const setCrumb = (s: string) => { if (crumbExtra === s) return; crumbExtra = s; crumbSubs.forEach(f => f()); };
const useCrumbExtra = () => useSyncExternalStore(f => { crumbSubs.add(f); return () => crumbSubs.delete(f); }, () => crumbExtra);

// ---------- Shell ----------
/** Protected routes: wait for the page-load session check, then the app or the login page (remembering where the user was going). */
export function Shell() {
  const { user, authStatus } = useApp(); const loc = useLocation();
  if (authStatus === 'checking') return null;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return <ShellView />;
}
function ShellView() {
  const { user } = useApp();
  const nav = useNavigate(), loc = useLocation(), navType = useNavigationType(), matches = useMatches();
  const shell = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), leaving = useRef(false), first = useRef(true);
  const go = useCallback((to: string, opts?: { replace?: boolean }) => {
    document.documentElement.classList.remove('is-nav-open');
    if (to === loc.pathname + loc.search) return;
    if (leaving.current || reduced() || !view.current) { nav(to, opts); return; }
    leaving.current = true;
    gsap.fromTo(bar.current, { scaleX: 0, opacity: 1 }, { scaleX: 0.7, duration: 0.6, ease: E.out });
    gsap.to(view.current, { opacity: 0, x: -12, scale: 0.985, transformOrigin: '50% 0', duration: 0.18, ease: E.in, onComplete: () => { leaving.current = false; nav(to, opts); } });
  }, [nav, loc.pathname, loc.search]);
  const pageKey = String(matches.at(-1)?.id) + (matches.at(-1)?.params.code ?? '') + (matches.at(-1)?.params.id ?? '');
  useLayoutEffect(() => {
    const v = view.current; if (!v) return;
    window.scrollTo({ top: 0 });
    // S5 page in; the first page after sign-in waits for the shell intro (S1–S4) to clear the stage.
    const firstPage = first.current;
    afterBoot(() => gsap.fromTo(v, { opacity: 0, x: navType === 'POP' ? -26 : 26, scale: 0.975, transformOrigin: '50% 0' }, { opacity: 1, x: 0, scale: 1, duration: t(0.7), delay: t(firstPage ? 0.25 : 0), ease: E.outStrong, clearProps: 'transform,opacity' }));
    if (!first.current) gsap.to(bar.current, { scaleX: 1, duration: 0.25, ease: E.out, onComplete: () => { gsap.to(bar.current, { opacity: 0, duration: 0.3, delay: 0.1 }); } });
    first.current = false;
    setCrumb('');
  }, [pageKey]);
  // Same page, another section (machine tabs, report tabs): go() faded the view out, so bring it back and finish the
  // route bar. A new page is handled by the S5 page-in above.
  const shownKey = useRef(pageKey), mounted = useRef(false);
  useLayoutEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    if (shownKey.current !== pageKey) { shownKey.current = pageKey; return; }
    const v = view.current; if (!v) return;
    gsap.to(v, { opacity: 1, x: 0, scale: 1, duration: t(0.35), ease: E.out, clearProps: 'transform,opacity' });
    gsap.to(bar.current, { scaleX: 1, duration: 0.25, ease: E.out, onComplete: () => { gsap.to(bar.current, { opacity: 0, duration: 0.3, delay: 0.1 }); } });
  }, [loc.key]);
  useEffect(() => { if (shell.current) playIntro(shell.current); }, []);
  useEffect(() => { const onScroll = () => document.querySelector('.top')?.classList.toggle('is-scrolled', scrollY > 4); addEventListener('scroll', onScroll, { passive: true }); return () => removeEventListener('scroll', onScroll); }, []);
  useShortcuts(go);
  if (!user) return null;
  const item = navFor(loc.pathname);
  const allowed = !item || canOpen(item, user.role) || loc.pathname === '/profile';
  return <GoCtx.Provider value={go}>
    <div ref={shell} className="shell">
      <Sidebar />
      <div className="side-scrim" onClick={() => document.documentElement.classList.remove('is-nav-open')} />
      <div className="stage">
        <TopBar />
        <main id="main" className="panel" tabIndex={-1}><div className="content"><StatusBanners /><div ref={view} className="view" key={pageKey}>
          <Suspense fallback={<PageSkeleton />}>{allowed ? <Outlet /> : <NoAccess />}</Suspense>
        </div></div></main>
      </div>
      {user.role === 'refiller' && <PhoneTabBar />}
    </div>
    <div ref={bar} className="routebar" aria-hidden />
    <Palette /><ShortcutsModal /><Toasts /><ConfirmHost /><TipLayer />
  </GoCtx.Provider>;
}
const PageSkeleton = () => <div className="stack"><Skel w={260} h={30} /><div className="grid g-4">{[0, 1, 2, 3].map(i => <div key={i} className="card"><Skel w="60%" /><div style={{ height: 10 }} /><Skel h={26} w="70%" /></div>)}</div><div className="card"><Skel h={220} /></div></div>;
function NoAccess() { const { user } = useApp(); return <div className="card"><Empty icon={<ShieldCheck size={22} />} title="You don't have access to this page" text={`The ${user ? roleName(user.role) : ''} role can't open this screen. Ask an Administrator if you need it.`} action={<A_ to={user ? homeFor(user.role) : '/'} className="btn btn--primary btn--sm">Go home</A_>} /></div>; }

// ---------- Sidebar ----------
function Sidebar() {
  const { user, prefs, setPrefs, warehouseId } = useApp();
  const loc = useLocation(); useSyncExternalStore(subscribe, dbVersion);
  const navRef = useRef<HTMLElement>(null), pill = useRef<HTMLSpanElement>(null), bar = useRef<HTMLSpanElement>(null), first = useRef(true);
  const active = navFor(loc.pathname)?.to;
  const role = user!.role;
  const sections = NAV.map(s => ({ ...s, entries: s.entries.map(e => (isGroup(e) ? { ...e, items: e.items.filter(i => canOpen(i, role)) } : e)).filter(e => (isGroup(e) ? e.items.length > 0 : canOpen(e, role))) })).filter(s => s.entries.length);
  const groupOpen = (g: NavGroup) => prefs.groups[g.id] ?? true;
  const place = useCallback((animate: boolean) => {
    const root = navRef.current; if (!root) return;
    let el = root.querySelector<HTMLElement>('.nav__item[aria-current=page]');
    if (el && el.offsetParent === null || el && el.closest('.nav-group[data-open=false]')) el = el.closest('.nav-group')?.querySelector<HTMLElement>('.nav-group__head') ?? el;
    slideIndicator(pill.current, el, 12, { animate });
    if (el && (el.offsetTop < root.scrollTop || el.offsetTop + el.offsetHeight > root.scrollTop + root.clientHeight)) root.scrollTo({ top: el.offsetTop - root.clientHeight / 3, behavior: animate && !reduced() ? 'smooth' : 'auto' });
    if (bar.current) { if (el) gsap.to(bar.current, { y: el.offsetTop + el.offsetHeight / 2 - 10, opacity: 1, duration: animate ? t(0.5) : 0, ease: E.outStrong }); else gsap.set(bar.current, { opacity: 0 }); }
  }, []);
  useLayoutEffect(() => { place(!first.current); first.current = false; }, [active, prefs.groups, prefs.rail, place]);
  useEffect(() => { const ro = new ResizeObserver(() => place(false)); if (navRef.current) ro.observe(navRef.current); const tm = setTimeout(() => place(false), 1300); return () => { ro.disconnect(); clearTimeout(tm); }; }, [place]); // re-measure after the intro (S1–S4) moved the items
  const toggleGroup = (g: NavGroup) => {
    const open = !groupOpen(g); const list = navRef.current?.querySelector<HTMLElement>(`[data-group="${g.id}"] .nav-group__list`);
    if (list && !reduced()) {
      if (open) { setPrefs({ groups: { ...prefs.groups, [g.id]: true } }); requestAnimationFrame(() => gsap.fromTo(list, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.45, ease: E.outStrong, clearProps: 'height,opacity', onUpdate: () => place(false) })); }
      else gsap.to(list, { height: 0, opacity: 0, duration: 0.3, ease: E.inOut, onUpdate: () => place(false), onComplete: () => { setPrefs({ groups: { ...prefs.groups, [g.id]: false } }); gsap.set(list, { clearProps: 'height,opacity' }); } });
    } else setPrefs({ groups: { ...prefs.groups, [g.id]: open } });
  };
  const item = (i: NavItem, sub = false) => { const n = i.count?.() ?? 0; return <A_ key={i.to} to={i.to} className={`nav__item${sub ? ' nav__item--sub' : ''}`} aria-current={active === i.to ? 'page' : undefined} data-tip={i.label}><i.icon size={sub ? 17 : 19} strokeWidth={1.75} /><span className="nav__text">{i.label}</span>{n > 0 && <span className={`nav__count${i.to === '/alerts' ? ' nav__count--hot' : ''}`}>{n > 99 ? '99+' : n}</span>}</A_>; };
  return <aside className="side" aria-label="Main navigation">
    <div className="side__head"><span className="brand"><img className="brand__img" src="/brand/valencia-nutrition.webp" alt="Valencia Nutrition" width="480" height="167" data-brand-target /></span>
      <button type="button" className="side__fold" aria-label={prefs.rail ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={prefs.rail} onClick={e => { press(e.currentTarget); setPrefs({ rail: !prefs.rail }); }}><PanelLeftClose size={17} /></button></div>
    <WarehouseSwitcher current={warehouseId} />
    <SideSearch />
    <nav ref={navRef} className="nav">
      <span ref={pill} className="nav__pill" /><span ref={bar} className="nav__bar" />
      {sections.map(s => <div key={s.label} style={{ display: 'contents' }}><div className="nav__label">{s.label}</div>
        {s.entries.map(e => isGroup(e) ? <div key={e.id} className="nav-group" data-group={e.id} data-open={groupOpen(e)}>
          <button type="button" className="nav-group__head" aria-expanded={groupOpen(e)} data-tip={e.label} onClick={() => toggleGroup(e)}><e.icon size={19} strokeWidth={1.75} /><span>{e.label}</span><ChevronRight size={16} className="nav-group__chev" /></button>
          {groupOpen(e) && <div className="nav-group__list">{e.items.map(i => item(i, true))}</div>}
        </div> : item(e))}
      </div>)}
    </nav>
    <div className="side__foot"><UserCard /></div>
  </aside>;
}
function SideSearch() { const { setPaletteOpen } = useApp(); return <button type="button" className="side__search" onClick={() => setPaletteOpen(true)} data-tip="Search"><Search size={17} /><span>Search</span><span className="kbd">⌘K</span></button>; }
function WarehouseSwitcher({ current }: { current: number | null }) {
  const { setWarehouse, user, toast } = useApp(); const go = useGo();
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const [q, setQ] = useState('');
  const list = warehousesForUser(); const cur = current ? list.find(w => w.id === current) : null;
  const canAll = user!.role === 'administrator' || user!.role === 'admin' || list.length > 1;
  const pick = (id: number | null) => { setOpen(false); if (id === current) return; setWarehouse(id); toast(`Showing ${id ? list.find(w => w.id === id)!.name : 'all warehouses'}`); };
  return <>
    <button ref={setEl} type="button" className="switcher" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)} data-tip="Switch warehouse"><span className="switcher__logo">{cur ? cur.code.slice(3, 6) : 'ALL'}</span><span className="switcher__name"><b>{cur ? cur.name : 'All warehouses'}</b><small>{cur ? `${cur.city} · ${cur.code}` : `${list.length} warehouse${list.length === 1 ? '' : 's'}`}</small></span><ChevronDown size={16} /></button>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} width={280}>
      <div className="inwrap" style={{ marginBottom: 6 }}><Search size={16} /><input className="input input--sm" placeholder="Search warehouses" aria-label="Search warehouses" value={q} onChange={e => setQ(e.target.value)} autoFocus /></div>
      <div role="listbox" aria-label="Warehouses">
        {canAll && <button type="button" role="option" aria-selected={!current} className="menu__item" onClick={() => pick(null)}><Building2 size={16} /><span className="grow">All warehouses</span>{!current && <Check size={15} />}</button>}
        {list.filter(w => !q || `${w.name} ${w.code} ${w.city}`.toLowerCase().includes(q.toLowerCase())).map(w => <button key={w.id} type="button" role="option" aria-selected={w.id === current} className="menu__item" style={{ height: 'auto', padding: '7px 10px' }} onClick={() => pick(w.id)}><span className="switcher__logo" style={{ width: 26, height: 26, fontSize: 10 }}>{w.code.slice(3, 6)}</span><span className="cell__text grow"><b style={{ fontWeight: 600 }}>{w.name}</b><small>{w.city} · {w.code}</small></span>{w.id === current && <Check size={15} />}</button>)}
      </div>
      {(user!.role === 'administrator' || user!.role === 'warehouse_manager') && <><div className="menu__sep" /><button type="button" className="menu__item" onClick={() => { setOpen(false); go('/warehouses'); }}><Settings size={16} />Manage warehouses</button></>}
    </Popover>
  </>;
}
function UserCard() {
  const { user } = useApp(); const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const items = useAccountItems(el);
  return <><button ref={setEl} type="button" className="usercard" onClick={() => setOpen(o => !o)} aria-haspopup="menu" data-tip={user!.full_name}><Avatar name={user!.full_name} tint={user!.tint} /><span className="usercard__text"><b>{user!.full_name}</b><small>{roleName(user!.role)}</small></span><MoreHorizontal size={16} /></button>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} width={250}><Menu items={items} onDone={() => setOpen(false)} /></Popover></>;
}
function useAccountItems(anchor: Element | null): MenuItem[] {
  const { user, prefs, setPrefs, signOut } = useApp();
  const go = useGo();
  const dark = resolvedTheme(prefs.theme) === 'dark';
  const items: MenuItem[] = [
    { heading: user!.email },
    { label: 'My profile', icon: <UserRound size={16} />, run: () => go('/profile') },
    { label: dark ? 'Light theme' : 'Dark theme', icon: dark ? <Sun size={16} /> : <Moon size={16} />, run: () => switchTheme(() => setPrefs({ theme: dark ? 'light' : 'dark' }), anchor) },
    { label: 'Keyboard shortcuts', icon: <Keyboard size={16} />, kbd: '?', run: () => window.dispatchEvent(new Event('vt24:shortcuts')) },
  ];
  items.push({ sep: true, label: '' }, { label: 'Sign out', icon: <LogOut size={16} />, danger: true, run: () => { void signOut(); } });
  return items;
}

// ---------- Top bar ----------
// Back / Forward only move within this app's own history entries (react-router numbers them in history.state.idx), so
// Back never leaves the site and Forward is only offered when there is a page ahead.
const HIST_MAX = 'vt24:hist-max';
function useInAppHistory() {
  const loc = useLocation(), type = useNavigationType();
  const idx = (history.state as { idx?: number } | null)?.idx ?? 0;
  const [max, setMax] = useState(() => Number(sessionStorage.getItem(HIST_MAX)) || 0);
  useEffect(() => {
    setMax(m => { const n = type === 'POP' ? Math.max(m, idx) : idx; try { sessionStorage.setItem(HIST_MAX, String(n)); } catch { /* storage blocked */ } return n; });
  }, [loc.key, type, idx]);
  return { back: idx > 0, fwd: idx < max };
}
function TopBar() {
  const { setPaletteOpen, prefs, setPrefs, user } = useApp(); const loc = useLocation(); const extra = useCrumbExtra();
  const item = navFor(loc.pathname); const dark = resolvedTheme(prefs.theme) === 'dark';
  const navigate = useNavigate(); const hist = useInAppHistory(); const themeBtn = useRef<HTMLButtonElement>(null); const [av, setAv] = useState<HTMLButtonElement | null>(null); const [avOpen, setAvOpen] = useState(false); const items = useAccountItems(av);
  return <header className="top">
    <IconButton className="top__menu" variant="ring" label="Open menu" onClick={() => document.documentElement.classList.add('is-nav-open')}><MenuIcon size={18} /></IconButton>
    <div className="top__hist"><IconButton variant="ring" size="sm" label="Back" disabled={!hist.back} onClick={() => navigate(-1)}><ArrowLeft size={16} /></IconButton><IconButton variant="ring" size="sm" label="Forward" disabled={!hist.fwd} onClick={() => navigate(1)}><ArrowRight size={16} /></IconButton></div>
    <nav className="crumbs" aria-label="Breadcrumb">
      {item ? <><span>{item.section}</span>{item.group && <><ChevronRight size={14} /><span>{item.group}</span></>}<ChevronRight size={14} />{extra ? <><A_ to={item.to}>{item.label}</A_><ChevronRight size={14} /><b aria-current="page">{extra}</b></> : <b aria-current="page">{item.label}</b>}</> : <b>{loc.pathname === '/profile' ? 'My profile' : 'VendTech24'}</b>}
    </nav>
    {isDemoPath(loc.pathname) && <span className="sim top__demo" title="This screen still uses demo data saved in this browser; its part of the API (alerts, app updates, settings, audit log, report history) has not been published yet.">Demo data</span>}
    <span className="top__title">{extra || item?.label || 'VendTech24'}</span>
    <div className="top__tools">
      <button type="button" className="hsearch" onClick={() => setPaletteOpen(true)}><Search size={17} /><span>Search machines, orders…</span><span className="kbd">⌘K</span></button>
      <IconButton ref={themeBtn} variant="ring" label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => switchTheme(() => setPrefs({ theme: dark ? 'light' : 'dark' }), themeBtn.current)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</IconButton>
      {user!.role !== 'refiller' && <Notifications />}
      <button ref={setAv} type="button" aria-label="Account menu" aria-haspopup="menu" onClick={() => setAvOpen(o => !o)} style={{ borderRadius: 99 }}><Avatar name={user!.full_name} tint={user!.tint} /></button>
      <Popover anchor={av} open={avOpen} onClose={() => setAvOpen(false)} align="end" width={250}><Menu items={items} onDone={() => setAvOpen(false)} /></Popover>
    </div>
  </header>;
}
const ALERT_ICON: Record<string, string> = { critical: 'bad', warning: 'warn', info: 'info' };
function Notifications() {
  useSyncExternalStore(subscribe, dbVersion);
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const go = useGo();
  const unread = unreadAlerts(); const n = unread.length; const prev = useRef(n);
  useEffect(() => { if (n > prev.current) ringBell(el); prev.current = n; }, [n, el]);
  useEffect(() => { const tm = setTimeout(() => ringBell(el), 1400); return () => clearTimeout(tm); }, [el]);
  const list = [...db.alerts].filter(a => a.status !== 'resolved' && (!a.machine_id || machineScope().some(m => m.id === a.machine_id))).sort((a, b) => b.last_seen.localeCompare(a.last_seen)).slice(0, 8);
  return <>
    <IconButton ref={setEl} variant="ring" label={`Notifications${n ? ` (${n} unread)` : ''}`} badge={n ? (n > 9 ? '9+' : n) : undefined} onClick={() => setOpen(o => !o)} aria-haspopup="dialog"><Bell size={18} /></IconButton>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} align="end" className="notices">
      <div className="row row--between" style={{ padding: '4px 6px 8px' }}><b>Notifications</b>{n > 0 && <button type="button" className="btn btn--link btn--sm" onClick={() => alertAction(unread.map(a => a.id), 'read')}>Mark all read</button>}</div>
      {list.length ? list.map(a => <button key={a.id} type="button" className={`notice${a.read ? '' : ' is-unread'}`} onClick={() => { alertAction([a.id], 'read'); setOpen(false); go(`/alerts?open=${a.id}`); }}><span className={`notice__ico tone--${ALERT_ICON[a.severity]}`}><TriangleAlert size={16} /></span><span className="cell__text grow"><b style={{ whiteSpace: 'normal' }}>{a.title}</b><small>{label(a.alert_type)} · {ago(a.last_seen)}</small></span></button>) : <Empty title="You're all caught up" />}
      <div className="menu__sep" /><button type="button" className="menu__item" onClick={() => { setOpen(false); go('/alerts'); }}>View all alerts<ChevronRight size={15} style={{ marginLeft: 'auto' }} /></button>
      <p className="muted" style={{ fontSize: 11, padding: '4px 10px' }}>In-app only — email / SMS alerts are not part of this prototype.</p>
    </Popover>
  </>;
}

// ---------- Command palette (finder) ----------
interface Hit { group: string; label: string; sub?: string; icon: ReactNode; run: () => void }
function Palette() {
  const { paletteOpen: open, setPaletteOpen, user, prefs, setPrefs } = useApp(); const go = useGo();
  const [q, setQ] = useState(''); const [hi, setHi] = useState(0); const ref = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false); const [host, setHost] = useState<Element>(document.body);
  // A modal <dialog> makes everything outside it inert, so render inside the topmost open dialog.
  useEffect(() => { if (open) { setHost([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body); setShown(true); setQ(''); setHi(0); } }, [open]);
  useLayoutEffect(() => {
    if (!shown || !ref.current) return;
    if (open) { input.current?.focus(); gsap.fromTo(ref.current, { opacity: 0, scale: 0.96, y: -8 }, { opacity: 1, scale: 1, y: 0, duration: t(0.4), ease: E.pop }); gsap.fromTo(scrim.current, { opacity: 0 }, { opacity: 1, duration: t(0.25) }); }
    else { gsap.to(ref.current, { opacity: 0, scale: 0.97, duration: t(0.18), ease: E.in }); gsap.to(scrim.current, { opacity: 0, duration: t(0.18), onComplete: () => setShown(false) }); }
  }, [open, shown]);
  const hits = useMemo<Hit[]>(() => {
    if (!user) return [];
    const s = q.trim().toLowerCase(), m = (x: string) => !s || x.toLowerCase().includes(s);
    const pages = flatNav().filter(i => canOpen(i, user.role) && m(`${i.label} ${i.group} ${i.section}`)).slice(0, s ? 6 : 5).map(i => ({ group: 'Pages', label: i.label, sub: [i.section, i.group].filter(Boolean).join(' › '), icon: <i.icon size={16} />, run: () => go(i.to) }));
    const actions: Hit[] = [
      ...(user.role === 'administrator' ? [{ group: 'Actions', label: 'Add machine', icon: <Plus size={16} />, run: () => go('/machines/new') }] : []),
      ...(['administrator', 'warehouse_manager'].includes(user.role) ? [{ group: 'Actions', label: 'Create refill task', icon: <Truck size={16} />, run: () => go('/refills?new=1') }, { group: 'Actions', label: 'Receive stock', icon: <PackagePlus size={16} />, run: () => go('/inventory/stock-in?new=1') }] : []),
      { group: 'Actions', label: resolvedTheme(prefs.theme) === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: <Moon size={16} />, run: () => switchTheme(() => setPrefs({ theme: resolvedTheme(prefs.theme) === 'dark' ? 'light' : 'dark' })) },
    ].filter(a => m(a.label));
    const machines = s ? machineScope().filter(x => m(`${x.machine_code} ${x.name} ${x.serial_number}`)).slice(0, 6).map(x => ({ group: 'Machines', label: `${x.machine_code} · ${x.name}`, sub: `${L.location(x.location_id).city} · ${label(x.status)}`, icon: <Cpu size={16} />, run: () => go(`/machines/${x.machine_code}/overview`) })) : [];
    const products = s && ['administrator', 'warehouse_manager'].includes(user.role) ? all.products().filter(p => m(`${p.name} ${p.sku} ${p.barcode}`)).slice(0, 4).map(p => ({ group: 'Products', label: p.name, sub: p.sku, icon: <Package size={16} />, run: () => go(`/inventory/products/${p.id}/edit`) })) : [];
    const ids = new Set(machineScope().map(x => x.id));
    const orders = s.length >= 3 && ['administrator', 'admin'].includes(user.role) ? db.orders.filter(o => ids.has(o.machine_id) && (o.order_no.toLowerCase().includes(s) || o.payments.some(p => p.upi_ref?.includes(s) || p.razorpay_payment_id?.toLowerCase().includes(s)))).slice(-4).reverse().map(o => ({ group: 'Orders', label: o.order_no, sub: `${L.machine(o.machine_id).machine_code} · ${label(o.status)}`, icon: <ShoppingCart size={16} />, run: () => go(`/sales/orders?q=${o.order_no}`) })) : [];
    return [...pages, ...machines, ...products, ...orders, ...actions];
  }, [q, user, prefs.theme]);
  useLayoutEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [hi]);
  if (!shown) return null;
  const run = (h: Hit) => { setPaletteOpen(false); h.run(); };
  let lastGroup = '';
  return createPortal(<div className="layer" style={{ position: 'fixed', inset: 0, zIndex: 74 }}>
    <div ref={scrim} className="scrim" onClick={() => setPaletteOpen(false)} />
    <div ref={ref} className="finder" role="dialog" aria-modal="true" aria-label="Search" onKeyDown={e => { if (e.key === 'Escape') setPaletteOpen(false); if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(hits.length - 1, h + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); } if (e.key === 'Enter' && hits[hi]) run(hits[hi]); }}>
      <div className="finder__in"><Search size={20} /><input ref={input} value={q} onChange={e => { setQ(e.target.value); setHi(0); }} placeholder="Search pages, machines, products, orders…" aria-label="Search" role="combobox" aria-expanded aria-controls="finder-list" aria-activedescendant={`hit-${hi}`} /><IconButton variant="ring" size="sm" label="Close search" onClick={() => setPaletteOpen(false)}><X size={16} /></IconButton></div>
      <div ref={list} id="finder-list" className="finder__list" role="listbox">
        {hits.length ? hits.map((h, i) => { const head = h.group !== lastGroup; lastGroup = h.group; return <div key={i}>{head && <div className="finder__group">{h.group}</div>}<div id={`hit-${i}`} role="option" aria-selected={i === hi} className="finder__item" onMouseMove={() => setHi(i)} onClick={() => run(h)}><span className="finder__ico">{h.icon}</span><span className="cell__text grow"><b style={{ fontWeight: 600 }}>{h.label}</b>{h.sub && <small>{h.sub}</small>}</span><CornerDownLeft size={15} /></div></div>; }) : <Empty title="No matches" text="Try a machine code, product name, SKU or order number." />}
      </div>
      <div className="finder__foot"><Button size="sm" onClick={() => setPaletteOpen(false)}>Cancel</Button></div>
    </div>
  </div>, host);
}

// ---------- keyboard shortcuts ----------
const SHORTCUTS: [string, string][] = [['⌘ K / Ctrl K', 'Open search'], ['/', 'Open search'], ['[', 'Collapse / expand sidebar'], ['?', 'Show shortcuts'], ['g then d', 'Go to Dashboard'], ['g then m', 'Go to Machines'], ['g then r', 'Go to Refill tasks'], ['g then o', 'Go to Orders'], ['g then a', 'Go to Alerts'], ['g then p', 'Go to Products'], ['Esc', 'Close dialogs and menus']];
function useShortcuts(go: (to: string) => void) {
  const { setPaletteOpen, paletteOpen, prefs, setPrefs } = useApp(); const gPressed = useRef(0);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(!paletteOpen); return; }
      const el = e.target as HTMLElement; if (el.closest('input, textarea, select, [contenteditable], dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); setPaletteOpen(true); }
      else if (e.key === '[') setPrefs({ rail: !prefs.rail });
      else if (e.key === '?') window.dispatchEvent(new Event('vt24:shortcuts'));
      else if (e.key === 'g') gPressed.current = Date.now();
      else if (Date.now() - gPressed.current < 1200) { const to = ({ d: '/dashboard', m: '/machines', r: '/refills', o: '/sales/orders', a: '/alerts', p: '/inventory/products' } as Record<string, string>)[e.key]; gPressed.current = 0; if (to) go(to); }
    };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }, [paletteOpen, prefs.rail, go, setPaletteOpen, setPrefs]);
}
function ShortcutsModal() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setOpen(true); addEventListener('vt24:shortcuts', f); return () => removeEventListener('vt24:shortcuts', f); }, []);
  return <Modal open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts" size="sm"><div className="stack-sm">{SHORTCUTS.map(([k, d]) => <div key={k} className="row row--between"><span>{d}</span><span className="kbd">{k}</span></div>)}</div></Modal>;
}

// ---------- phone tab bar (Refiller, G-29) ----------
function PhoneTabBar() {
  const loc = useLocation(); const ref = useRef<HTMLElement>(null), pill = useRef<HTMLSpanElement>(null); const [hidden, setHidden] = useState(false);
  const tabs = [{ to: '/my-day', label: 'Home', icon: Home }, { to: '/refills', label: 'Tasks', icon: Truck }, { to: '/machines', label: 'Machines', icon: Cpu }, { to: '/inventory/refiller-stock', label: 'Stock', icon: Package }];
  const cur = navFor(loc.pathname)?.to;
  useLayoutEffect(() => { const el = ref.current?.querySelector<HTMLElement>('[aria-current=page] svg'); const p = pill.current; if (!p) return; if (!el) { gsap.set(p, { opacity: 0 }); return; } const x = el.parentElement!.offsetLeft + el.parentElement!.offsetWidth / 2 - 28; gsap.to(p, { x, opacity: 1, duration: t(0.5), ease: E.elastic }); }, [cur]);
  useEffect(() => { let y = scrollY; const f = () => { const d = scrollY - y; if (Math.abs(d) > 8) setHidden(d > 0 && scrollY > 80); y = scrollY; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  return <nav ref={ref} className={`tabbar is-on${hidden ? ' is-hidden' : ''}`} aria-label="Quick navigation"><span ref={pill} className="tabbar__pill" />
    {tabs.map(tb => <A_ key={tb.to} to={tb.to} aria-current={cur === tb.to ? 'page' : undefined}><tb.icon size={20} />{tb.label}</A_>)}
    <button type="button" onClick={() => document.documentElement.classList.add('is-nav-open')}><MenuIcon size={20} />Menu</button>
  </nav>;
}

// ---------- page building blocks ----------
export function PageHeader({ title, sub, back, actions, crumb }: { title: string; sub?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode; crumb?: string }) {
  const h = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { const el = h.current; afterBoot(() => splitHeadline(el, title)); document.title = `${title} · VendTech24`; }, [title]);
  // P2 / P3 page entrance, run when the page itself mounts (after any lazy chunk), not on the loading skeleton.
  useLayoutEffect(() => {
    const v = h.current?.closest('.view'); if (!v) return;
    afterBoot(() => {
      const d = document.documentElement.dataset.intro === 'on' || document.getElementById('boot') ? 0.35 : 0;
      tiltRise(v.querySelectorAll('.kpi'), { delay: 0.1 + d });
      rise(Array.from(v.querySelectorAll('.card:not(.kpi), .fbar, .tabs')).slice(0, 14), { delay: 0.14 + d, stagger: 0.05 });
    });
  }, []);
  useEffect(() => { setCrumb(crumb ?? ''); }, [crumb]);
  return <header className="phead"><div style={{ minWidth: 0 }}>{back && <A_ to={back.to} className="phead__back"><ArrowLeft size={15} />{back.label}</A_>}<h1 ref={h}>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="phead__actions">{actions}</div>}</header>;
}
export interface TabDef<K extends string> { key: K; label: ReactNode; count?: number }
export function Tabs<K extends string>({ tabs, value, onChange, label: l = 'Sections' }: { tabs: TabDef<K>[]; value: K; onChange: (k: K) => void; label?: string }) {
  const wrap = useRef<HTMLDivElement>(null), line = useRef<HTMLSpanElement>(null), first = useRef(true);
  useLayoutEffect(() => { const el = wrap.current?.querySelector<HTMLElement>('[aria-selected=true]'); slideIndicator(line.current, el ?? null, 2, { animate: !first.current, line: true }); first.current = false; el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [value, tabs.length]);
  useEffect(() => { const ro = new ResizeObserver(() => slideIndicator(line.current, wrap.current?.querySelector<HTMLElement>('[aria-selected=true]') ?? null, 2, { animate: false, line: true })); if (wrap.current) ro.observe(wrap.current); return () => ro.disconnect(); }, []);
  const key = (e: React.KeyboardEvent, i: number) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; onChange(tabs[n].key); (wrap.current?.querySelectorAll<HTMLElement>('[role=tab]')[n])?.focus(); };
  return <div ref={wrap} className="tabs" role="tablist" aria-label={l}><span ref={line} className="tabs__line" />{tabs.map((tb, i) => <button key={tb.key} type="button" role="tab" aria-selected={tb.key === value} tabIndex={tb.key === value ? 0 : -1} onKeyDown={e => key(e, i)} onClick={() => onChange(tb.key)}>{tb.label}{tb.count != null && <span className="nav__count">{tb.count}</span>}</button>)}</div>;
}
/** Tab panel that cross-fades its content when the key changes (M9). */
export function TabPanel({ k, children }: { k: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), prev = useRef(k);
  useLayoutEffect(() => { if (prev.current !== k && ref.current && !reduced()) gsap.fromTo(ref.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: E.out, clearProps: 'transform,opacity' }); prev.current = k; }, [k]);
  return <div ref={ref} role="tabpanel">{children}</div>;
}
export function Card({ title, sub, tools, children, flush, className = '', id }: { title?: ReactNode; sub?: ReactNode; tools?: ReactNode; children: ReactNode; flush?: boolean; className?: string; id?: string }) {
  return <section id={id} className={`card${flush ? ' card--flush' : ''} ${className}`}>{(title || tools) && <div className="chead"><div style={{ minWidth: 0 }}>{title && <h2>{title}</h2>}{sub && <p>{sub}</p>}</div>{tools && <div className="chead__tools">{tools}</div>}</div>}{children}</section>;
}
export function Kpi({ label: l, value, fmt, prev, invert, featured, spark, note, onClick, icon }: { label: string; value: number; fmt: (n: number) => string; prev?: number; invert?: boolean; featured?: boolean; spark?: number[]; note?: ReactNode; onClick?: () => void; icon?: ReactNode }) {
  const Tag = onClick ? 'button' : 'div';
  return <Tag type={onClick ? 'button' : undefined} className={`card kpi${featured ? ' kpi--featured' : ''}${onClick ? ' kpi--link' : ''}`} onClick={onClick} style={onClick ? { textAlign: 'left' } : undefined}>
    <div className="kpi__head"><span className="kpi__label">{icon}{l}</span>{prev != null && <Delta now={value} prev={prev} invert={invert} />}</div>
    <Count className="kpi__value" value={value} fmt={fmt} />
    {spark && <Sparkline values={spark} />}
    {note && <span className="kpi__note">{note}</span>}
  </Tag>;
}
export const FilterBar = ({ children }: { children: ReactNode }) => <div className="fbar" role="search">{children}</div>;
export function useQueryState(key: string, init = ''): [string, (v: string) => void] {
  const loc = useLocation(); const nav = useNavigate();
  const v = new URLSearchParams(loc.search).get(key) ?? init;
  return [v, (nv: string) => { const p = new URLSearchParams(loc.search); if (nv && nv !== init) p.set(key, nv); else p.delete(key); nav({ pathname: loc.pathname, search: p.toString() }, { replace: true }); }];
}
export { Pill };
export function SimNote({ children }: { children: ReactNode }) { return <p className="row muted" style={{ fontSize: 12, gap: 6 }}><span className="sim">Simulated</span>{children}</p>; }
export const roleTone = (r: RoleCode) => (r === 'administrator' ? 'accent' : r === 'admin' ? 'info' : r === 'warehouse_manager' ? 'warn' : 'plain') as 'accent' | 'info' | 'warn' | 'plain';
export { me, Button };

/** Connection and loading problems, shown above every page (docs/plan/PRODUCTION_READINESS.md item 3). */
function StatusBanners() {
  const up = useSyncExternalStore(onReachability, apiReachable);
  useSyncExternalStore(subscribe, dbVersion);   // re-check failed collections after every load
  const [busy, setBusy] = useState(false);
  if (!up) return <p className="banner banner--bad mb" role="status"><WifiOff size={16} />Can't reach the server. Retrying on its own… Changes can't be saved until the connection is back.</p>;
  if (!failedLive.size) return null;
  return <p className="banner banner--warn mb" role="status"><TriangleAlert size={16} />Some data didn't load ({[...failedLive].join(', ')}), so parts of this page may look empty.
    <Button size="sm" icon={<RefreshCw size={15} />} disabled={busy} onClick={() => { setBusy(true); void retryFailed().finally(() => setBusy(false)); }}>{busy ? 'Retrying…' : 'Retry'}</Button></p>;
}
