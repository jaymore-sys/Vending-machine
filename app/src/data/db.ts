// In-memory store the screens read. Database collections (LIVE_KEYS) are filled from the API by data/live.ts;
// the rest (alerts, service codes, app updates, settings, audit, report schedules) is demo data saved in this browser.
import type * as T from './types';

const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
export const NOW = Date.now();
export const iso = (ms: number) => new Date(ms).toISOString();
const dayStart = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const TODAY = dayStart(NOW);

export interface DB {
  roles: T.Role[]; permissions: T.Permission[]; role_permissions: Record<T.RoleCode, string[]>;
  users: T.User[]; sessions: T.Session[]; warehouses: T.Warehouse[]; locations: T.Location[]; groups: T.MachineGroup[];
  models: T.MachineModel[]; machines: T.Machine[]; slots: T.Slot[]; config_versions: T.ConfigVersion[]; devices: T.Device[];
  pairing_codes: T.PairingCode[]; status_history: T.StatusHistory[]; commands: T.Command[]; service_codes: T.ServiceCode[];
  service_sessions: T.ServiceSession[]; releases: T.AppRelease[]; rollouts: T.Rollout[]; brands: T.Brand[]; categories: T.Category[];
  products: T.Product[]; batches: T.Batch[]; price_history: T.PriceHistory[]; warehouse_inventory: T.WarehouseInv[];
  refiller_inventory: T.RefillerInv[]; receipts: T.Receipt[]; adjustments: T.Adjustment[]; ledger: T.Ledger[]; refill_tasks: T.RefillTask[];
  orders: T.Order[]; refunds: T.Refund[]; alerts: T.Alert[]; machine_errors: T.MachineError[]; audit: T.Audit[]; settings: T.Setting[];
  generated_reports: T.GeneratedReport[]; scheduled_reports: T.ScheduledReport[]; seq: Record<string, number>;
}

const PERMS: T.Permission[] = [
  ['dashboard.view', 'Dashboard'], ['machines.view', 'Machines'], ['machines.create', 'Machines'], ['machines.edit', 'Machines'], ['machines.suspend', 'Machines'], ['machines.command', 'Machines'], ['machines.pairing', 'Machines'],
  ['slots.view', 'Slots'], ['slots.edit', 'Slots'], ['slots.edit_price', 'Slots'], ['slots.publish', 'Slots'],
  ['refill.view', 'Refill'], ['refill.create', 'Refill'], ['refill.issue', 'Refill'], ['refill.load', 'Refill'], ['refill.complete', 'Refill'],
  ['inventory.view', 'Inventory'], ['inventory.receive', 'Inventory'], ['inventory.adjust', 'Inventory'], ['inventory.approve', 'Inventory'],
  ['products.view', 'Products'], ['products.edit', 'Products'], ['sales.view', 'Sales'], ['refunds.view', 'Refunds'], ['refunds.initiate', 'Refunds'], ['refunds.review', 'Refunds'],
  ['reports.view', 'Reports'], ['reports.schedule', 'Reports'], ['users.manage', 'Users'], ['roles.manage', 'Users'], ['settings.manage', 'Settings'], ['updates.manage', 'App updates'], ['alerts.manage', 'Dashboard'], ['audit.view', 'Settings'],
].map(([code, module]) => ({ code, module, description: code.split('.')[1].replace('_', ' ') }));
const ALL = PERMS.map(p => p.code);
const ROLE_PERMS: Record<T.RoleCode, string[]> = {
  administrator: ALL,
  admin: ['dashboard.view', 'machines.view', 'machines.edit', 'machines.command', 'slots.view', 'slots.edit', 'slots.edit_price', 'slots.publish', 'refill.view', 'refill.create', 'inventory.view', 'products.view', 'sales.view', 'refunds.view', 'reports.view', 'reports.schedule', 'alerts.manage'],
  warehouse_manager: ['dashboard.view', 'machines.view', 'slots.view', 'refill.view', 'refill.create', 'refill.issue', 'refill.load', 'refill.complete', 'inventory.view', 'inventory.receive', 'inventory.adjust', 'inventory.approve', 'products.view', 'reports.view', 'alerts.manage'],
  refiller: ['machines.view', 'slots.view', 'refill.view', 'refill.load', 'refill.complete', 'inventory.view', 'inventory.adjust'],
};

const CATS = ['Cold drinks', 'Juices', 'Water', 'Energy drinks', 'Coffee & dairy', 'Chips & namkeen', 'Chocolates', 'Biscuits', 'Healthy snacks', 'Instant food', 'Mints & gum'];
const layout = (trays: number, per: number, cap: number, beltTray = -1): T.LayoutSlot[] => Array.from({ length: trays * per }, (_, k) => ({ tray_no: Math.floor(k / per) + 1, slot_no: k + 1, slot_type: Math.floor(k / per) + 1 === beltTray ? 'belt' : 'spring', default_capacity: Math.floor(k / per) + 1 === beltTray ? cap + 4 : cap, is_usable: true }));
const SETTINGS: [string, number | string, string][] = [
  ['max_cart_items', 5, 'Most items a customer can add to one order'], ['cart_timeout_seconds', 90, 'Clears an idle cart after this many seconds'], ['qr_expiry_seconds', 180, 'How long a payment QR stays valid'],
  ['helpline_number', '1800 000 0000', 'Shown on every machine screen'], ['pairing_pin_expiry_hours', 24, 'Pairing PIN lifetime (G-19)'], ['service_code_expiry_minutes', 120, 'Service / kiosk-exit code lifetime'],
  ['slot_block_after_failures', 3, 'Block a slot after this many consecutive failures'], ['expiry_warning_days', 30, 'Warn about batches expiring within this many days'],
  ['offline_after_minutes', 10, 'Mark a machine offline after this many minutes without a heartbeat'], ['low_stock_percent', 25, 'Slot counts as low below this % of capacity'],
];

function seed(): DB {
  const t = iso(Date.now());
  return {
    roles: [
      { id: 1, code: 'administrator', name: 'Administrator', description: 'VendTech24 staff. Sees and manages everything.', is_system: true },
      { id: 2, code: 'admin', name: 'Admin', description: 'Client who rents machines. Sees only machines assigned to them.', is_system: true },
      { id: 3, code: 'warehouse_manager', name: 'Warehouse manager', description: 'Runs warehouse stock, receipts and refill issuing.', is_system: true },
      { id: 4, code: 'refiller', name: 'Refiller', description: 'Loads machines. Signs in on machines with Refiller ID + PIN.', is_system: true },
    ],
    permissions: PERMS, role_permissions: JSON.parse(JSON.stringify(ROLE_PERMS)),
    users: [{ id: 1, role: 'administrator', full_name: 'Administrator', email: 'admin@vendtech24.in', phone: '', pin_failed_attempts: 0, pin_locked_until: null, status: 'active', last_login_at: null, created_at: t, tint: 0, warehouse_ids: [], machine_ids: [] }],
    sessions: [], warehouses: [], locations: [], groups: [],
    models: [
      { id: 1, name: 'Combo 48', manufacturer: 'Generic', board_type: 'MDB', tray_count: 6, total_slot_positions: 48, notes: 'Snacks on trays 1–5, drinks on belt tray 6', status: 'active', kind: 'combo', layout: layout(6, 8, 8, 6) },
      { id: 2, name: 'Cold 32', manufacturer: 'Generic', board_type: 'MDB', tray_count: 4, total_slot_positions: 32, notes: 'Refrigerated, 4–8 °C', status: 'active', kind: 'cold', layout: layout(4, 8, 7) },
      { id: 3, name: 'Snack 40', manufacturer: 'Generic', board_type: 'MDB', tray_count: 5, total_slot_positions: 40, notes: 'Ambient snacks', status: 'active', kind: 'snack', layout: layout(5, 8, 10) },
    ],
    machines: [], slots: [], devices: [], pairing_codes: [], status_history: [], config_versions: [], commands: [], service_codes: [], service_sessions: [], releases: [], rollouts: [],
    brands: [], categories: CATS.map((name, i) => ({ id: i + 1, name, sort_order: i + 1, status: 'active' })), products: [], batches: [], price_history: [],
    warehouse_inventory: [], refiller_inventory: [], receipts: [], adjustments: [], ledger: [], refill_tasks: [], orders: [], refunds: [], alerts: [], machine_errors: [], audit: [],
    settings: SETTINGS.map(([key, value, description]) => ({ key, value, description, updated_by: null, updated_at: t })),
    generated_reports: [], scheduled_reports: [], seq: {},
  } as DB;
}

// ---------- persistence (this browser only) ----------
// Collections that come from the database (data/live.ts): filled after sign-in, never saved in the browser.
export const LIVE_KEYS = ['roles', 'permissions', 'role_permissions', 'users', 'sessions', 'warehouses', 'locations', 'groups', 'models', 'machines', 'slots', 'config_versions', 'devices', 'pairing_codes', 'status_history', 'commands', 'brands', 'categories', 'products', 'batches', 'price_history', 'warehouse_inventory', 'refiller_inventory', 'receipts', 'adjustments', 'ledger', 'refill_tasks', 'orders', 'refunds', 'alerts', 'machine_errors', 'service_codes', 'service_sessions'] as const;
const emptyLive = (): Pick<DB, (typeof LIVE_KEYS)[number]> => ({ roles: [], permissions: [], role_permissions: { administrator: [], admin: [], warehouse_manager: [], refiller: [] }, users: [], sessions: [], warehouses: [], locations: [], groups: [], models: [], machines: [], slots: [], config_versions: [], devices: [], pairing_codes: [], status_history: [], commands: [], brands: [], categories: [], products: [], batches: [], price_history: [], warehouse_inventory: [], refiller_inventory: [], receipts: [], adjustments: [], ledger: [], refill_tasks: [], orders: [], refunds: [], alerts: [], machine_errors: [], service_codes: [], service_sessions: [] });
const KEY = 'vt24:db', VERSION = 4;
function load(): DB {
  try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d.__v === VERSION) { delete d.__v; return { ...d, ...emptyLive() } as DB; } } } catch { /* corrupt or blocked storage: start fresh */ }
  try { localStorage.removeItem(KEY); } catch { /* blocked */ }   // older versions also held the demo machines, products, users …
  return { ...seed(), ...emptyLive() };
}
/** Sign-out: forget everything that came from the database. */
export function clearLive() { Object.assign(db, emptyLive()); bump(); }
const demoOnly = (d: DB) => { const o: Record<string, unknown> = { ...d }; for (const k of LIVE_KEYS) delete o[k]; return o; };
export let db: DB = load();
let saveTimer = 0; let onSaveError: ((e: Error) => void) | null = null;
export const setSaveErrorHandler = (f: (e: Error) => void) => { onSaveError = f; };
const save = () => { clearTimeout(saveTimer); saveTimer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ ...demoOnly(db), __v: VERSION })); } catch (e) { onSaveError?.(e as Error); } }, 200); };
// change notification so mounted views refetch after mutations
let version = 0; const subs = new Set<() => void>();
export const dbVersion = () => version;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const bump = () => { version++; save(); subs.forEach(f => f()); };
/** Wipes the demo data this browser saved (alerts, app updates, settings, audit, reports); database data is untouched. */
export function resetDemo() { const live = Object.fromEntries(LIVE_KEYS.map(k => [k, db[k]])); db = { ...seed(), ...live } as DB; try { localStorage.removeItem(KEY); } catch { /* ignore */ } bump(); }
export const nextSeq = (k: string, start = 1000) => (db.seq[k] = (db.seq[k] ?? start) + 1);
export const MS = { MIN, HOUR, DAY };
