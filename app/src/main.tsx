import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/tokens.css';
import './styles/app.css';
import { AppProvider, useApp } from './state/app';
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
idle(() => preloads.forEach(get => get().catch(() => {})));
// 3D preloader (index.html #boot) plays on every full page load: the machine flies in and vends one product (~2.9 s from
// page start), then the camera dives through the glass (.is-exit) and the app zooms in behind it (html.vt-reveal).
// Reduced motion: mount at once and fade the preloader out.
const boot = document.getElementById('boot');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduced';
const mount = () => createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><RouterProvider router={router} /></AppProvider></StrictMode>);
if (!calm && boot) {
  setTimeout(() => {
    boot.classList.add('is-exit');
    setTimeout(() => { document.documentElement.classList.add('vt-reveal'); mount(); }, 550);
    setTimeout(() => boot.remove(), 1350);
    setTimeout(() => document.documentElement.classList.remove('vt-reveal'), 1700);
  }, Math.max(0, 2900 - performance.now()));
} else {
  mount();
  requestAnimationFrame(() => { boot?.classList.add('is-quick'); setTimeout(() => boot?.remove(), 400); });
}
