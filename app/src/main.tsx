import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/tokens.css';
import './styles/app.css';
import { AppProvider, useApp } from './state/app';
import { openGate } from './motion';
import { Shell, homeFor } from './components/layout';
import Login from './pages/Login';

// Browser routing with clean paths; the root .htaccess sends unknown paths to index.html on the static host.
// Lazy page that renders synchronously once its chunk is in memory (React.lazy alone always suspends on first use).
const preloads: (() => Promise<unknown>)[] = [];
const P = <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) => {
  let Ready: React.ComponentType | null = null;
  const get = () => load().then(m => (Ready = m[name] as React.ComponentType));
  const Lazy = lazy(() => get().then(C => ({ default: C })));
  preloads.push(get);
  return function Page() { return Ready ? <Ready /> : <Lazy />; };
};
const dash = () => import('./pages/Dashboard'), alerts = () => import('./pages/Alerts'), mach = () => import('./pages/Machines'), mnew = () => import('./pages/MachineNew'), mdet = () => import('./pages/MachineDetail'), madm = () => import('./pages/MachineAdmin');
const ref = () => import('./pages/Refills'), prod = () => import('./pages/Products'), stock = () => import('./pages/Stock'), sales = () => import('./pages/Sales'), rep = () => import('./pages/Reports'), adm = () => import('./pages/Admin'), sg = () => import('./pages/Styleguide');
const pages = {
  Dashboard: P(dash, 'Dashboard'), Alerts: P(alerts, 'Alerts'), Machines: P(mach, 'Machines'), MachineNew: P(mnew, 'MachineNew'), MachineDetail: P(mdet, 'MachineDetail'),
  Activities: P(madm, 'Activities'), Groups: P(madm, 'Groups'), Locations: P(madm, 'Locations'), Models: P(madm, 'Models'),
  RefillTasks: P(ref, 'RefillTasks'), RefillHistory: P(ref, 'RefillHistory'), MyDay: P(ref, 'MyDay'),
  Products: P(prod, 'Products'), ProductForm: P(prod, 'ProductForm'), CatalogSettings: P(prod, 'CatalogSettings'),
  WarehouseStock: P(stock, 'WarehouseStock'), StockIn: P(stock, 'StockIn'), Adjustments: P(stock, 'Adjustments'), RefillerStock: P(stock, 'RefillerStock'), Ledger: P(stock, 'Ledger'),
  Orders: P(sales, 'Orders'), Refunds: P(sales, 'Refunds'), Payments: P(sales, 'Payments'),
  ReportCatalogue: P(rep, 'ReportCatalogue'), ReportView: P(rep, 'ReportView'), GeneratedReports: P(rep, 'GeneratedReports'), ScheduledReports: P(rep, 'ScheduledReports'),
  Warehouses: P(adm, 'Warehouses'), UsersPage: P(adm, 'UsersPage'), UserDetail: P(adm, 'UserDetail'), Roles: P(adm, 'Roles'), AppUpdates: P(adm, 'AppUpdates'), SystemSettings: P(adm, 'SystemSettings'), AuditLog: P(adm, 'AuditLog'), Profile: P(adm, 'Profile'),
  Styleguide: P(sg, 'Styleguide'), NotFound: P(sg, 'NotFound'),
};
function Home() { const { user } = useApp(); return <Navigate to={user ? homeFor(user.role) : '/login'} replace />; }
const r = (path: string, C: React.ComponentType) => ({ path, Component: C });
// Clean URLs (/login, /machines/VM-0001/overview). Old hash links (/#/login) are rewritten once on load.
if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1));
const router = createBrowserRouter([
  { path: '/login', Component: Login },
  { path: '/', Component: Shell, children: [
    { index: true, Component: Home },
    r('dashboard', pages.Dashboard), r('my-day', pages.MyDay), r('alerts', pages.Alerts),
    r('machines', pages.Machines), r('machines/new', pages.MachineNew), r('machines/activity', pages.Activities), r('machines/groups', pages.Groups), r('machines/locations', pages.Locations), r('machines/models', pages.Models),
    r('machines/:code', pages.MachineDetail), r('machines/:code/:tab', pages.MachineDetail),
    r('refills', pages.RefillTasks), r('refills/history', pages.RefillHistory),
    r('inventory/products', pages.Products), r('inventory/products/new', pages.ProductForm), r('inventory/products/:id/edit', pages.ProductForm), r('inventory/catalog-settings', pages.CatalogSettings),
    r('inventory/stock', pages.WarehouseStock), r('inventory/stock-in', pages.StockIn), r('inventory/adjustments', pages.Adjustments), r('inventory/refiller-stock', pages.RefillerStock), r('inventory/ledger', pages.Ledger),
    r('warehouses', pages.Warehouses),
    r('sales/orders', pages.Orders), r('sales/refunds', pages.Refunds), r('sales/payments', pages.Payments),
    r('reports', pages.ReportCatalogue), r('reports/generated', pages.GeneratedReports), r('reports/scheduled', pages.ScheduledReports), r('reports/:template', pages.ReportView),
    r('admin/users', pages.UsersPage), r('admin/users/:id', pages.UserDetail), r('admin/roles', pages.Roles), r('admin/app-updates', pages.AppUpdates), r('admin/settings', pages.SystemSettings), r('admin/audit-log', pages.AuditLog),
    r('profile', pages.Profile), r('__styleguide', pages.Styleguide), r('*', pages.NotFound),
  ] },
]);

// Prefetch every page chunk while the browser is idle so navigation never waits on a download.
const idle = (f: () => void) => ('requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(f) : setTimeout(f, 800));
// 3D preloader (index.html #boot), every full page load. The app mounts at once underneath (render, data, page code finish
// while the machine vends) and its entrance animations wait at the motion gate. At ~2.9 s the view moves — from the
// machine's current angle, one continuous ease — onto the Valencia logo on the machine's header sign, ending exactly where
// #boot-logo sits (screen centre, up to 460 px wide). There the sign logo cuts to #boot-logo, the preloader fades, the app zooms
// in, and the logo flies to the brand slot (top left). The dive and flight are Web Animations / CSS transitions on
// transform and opacity only, so they run on the compositor. Reduced motion: no show, the preloader just fades.
const boot = document.getElementById('boot'), logo = document.getElementById('boot-logo'), html = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || html.dataset.motion === 'reduced';
createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><RouterProvider router={router} /></AppProvider></StrictMode>);
const prefetch = () => idle(() => preloads.forEach(get => get().catch(() => {})));
const SIGN = { cy: 21.5 - 120, w: 72, z: 40 };   // sign-logo centre relative to the machine centre, its width, front-panel z (gen-preloader.py)
const PERSPECTIVE = 1000, ZOOM_MS = 1400;
if (!calm && boot && logo) {
  setTimeout(() => {
    const scene = boot.querySelector<HTMLElement>('.scene')!, stage = boot.querySelector<HTMLElement>('.stage')!, box = boot.querySelector<HTMLElement>('.box')!;
    // freeze the idle sway / bob exactly where they are, so the move starts without a jump
    const from = getComputedStyle(stage).transform, fromBox = getComputedStyle(box).transform;
    stage.style.animation = box.style.animation = 'none';
    stage.style.transform = from; box.style.transform = fromBox;
    // Zoom target: the machine turns square to the camera (3D, on .stage) while the view zooms (2D, on .scene) so that the
    // sign logo ends centred at LOGO_W px. A lens zoom instead of moving the camera close: no near-plane artefacts, cheap.
    // keep the zoomed machine front (≈2.2 × the logo width) inside the screen width: browsers skip drawing parts of a 3D
    // panel that is wider than the viewport, which showed as a clipped machine on phones and tablets
    const LOGO_W = Math.round(Math.min(460, innerWidth * 0.42));
    logo.style.setProperty('--lw', `${LOGO_W}px`); logo.style.setProperty('--lh', `${(LOGO_W * 167) / 480}px`);
    const r = scene.getBoundingClientRect(), S = r.width / scene.offsetWidth, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const p0 = PERSPECTIVE / (PERSPECTIVE - SIGN.z);                     // front-panel projection when facing the camera
    const z = LOGO_W / (S * SIGN.w * p0);
    const dx = (innerWidth / 2 - cx) / S, dy = (innerHeight / 2 - cy) / S - z * SIGN.cy * p0;
    boot.classList.add('is-exit');
    const opts = { duration: ZOOM_MS, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' as const };
    box.animate([{ transform: fromBox }, { transform: 'none' }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
    stage.animate([{ transform: from }, { transform: 'rotateX(0deg) rotateY(0deg)' }], opts);
    const dive = scene.animate([{ transform: 'translate(0px, 0px) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${z})` }], opts);
    dive.finished.then(() => {
      // match cut: the crisp logo replaces the sign logo at the same place and size
      logo.classList.add('is-on'); boot.classList.add('is-fade');
      const el = [...document.querySelectorAll<HTMLElement>('[data-brand-target]')].find(e => e.getClientRects().length && e.getBoundingClientRect().width > 0);
      const b = el?.getBoundingClientRect();   // measured before the reveal transform and the shell intro move anything
      const target = b && b.right > 0 && b.left < innerWidth ? { x: b.left, y: b.top, s: b.width / logo.offsetWidth } : { x: 16, y: 12, s: 0.36 };
      html.classList.add('vt-reveal', 'vt-brand-pending'); openGate();
      setTimeout(() => boot.remove(), 500);
      setTimeout(() => {
        logo.style.setProperty('--tx', `${target.x}px`); logo.style.setProperty('--ty', `${target.y}px`); logo.style.setProperty('--ts', String(target.s));
        logo.classList.add('is-fly');
        setTimeout(() => {
          html.classList.remove('vt-brand-pending', 'vt-reveal');
          logo.classList.add('is-gone'); setTimeout(() => logo.remove(), 300);
          prefetch();
        }, 980);
      }, 420);
    });
  }, Math.max(0, 2900 - performance.now()));
} else {
  openGate(); logo?.remove();
  requestAnimationFrame(() => { boot?.classList.add('is-quick'); setTimeout(() => boot?.remove(), 400); });
  prefetch();
}
