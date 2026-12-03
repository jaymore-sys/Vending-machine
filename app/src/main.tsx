import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, RouterProvider, Navigate } from 'react-router';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/tokens.css';
import './styles/app.css';
import { AppProvider, useApp } from './state/app';
import { Shell, homeFor } from './components/layout';
import Login from './pages/Login';

// Hash routing keeps deep links working on static hosting without server rewrites.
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
const router = createHashRouter([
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
idle(() => preloads.forEach(get => get().catch(() => {})));
// Preloader (index.html #boot): on the first load of a browser session let one full vend cycle play (~2.4 s from page start),
// then mount the app and fade the machine out so the shell intro (S1–S4) plays in view. Later reloads and reduced motion skip the wait.
const boot = document.getElementById('boot');
const firstVisit = (() => { try { const seen = sessionStorage.getItem('vt24:booted'); sessionStorage.setItem('vt24:booted', '1'); return !seen; } catch { return false; } })();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduced';
const wait = firstVisit && !calm ? Math.max(0, 2400 - performance.now()) : 0;
setTimeout(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><RouterProvider router={router} /></AppProvider></StrictMode>);
  requestAnimationFrame(() => { boot?.classList.add('is-done'); setTimeout(() => boot?.remove(), 700); });
}, wait);
