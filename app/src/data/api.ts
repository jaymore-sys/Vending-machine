// Mock API — the single boundary between UI and data (G-31). Replace bodies with fetch() later; signatures stay.
// Every function is async with simulated latency so loading states are real. "Simulated" effects are marked in the UI.
// LIVE: sign-in, session and the signed-in user (role, permissions, access scope) come from the real API (data/auth.ts).
// MOCK: every other module below still reads and writes the browser demo data until its endpoints are published.
import { db, bump, NOW, TODAY, iso, MS, resetDemo as reset } from './db';
import type * as T from './types';
import { inr } from '../lib/format';
import type { AuthScope, AuthUser } from './auth';
import { API_BASE, authToken } from './auth';
import { send, reload, pinCache, machineExtras, codeCache, markRead } from './live';

const { MIN, HOUR, DAY } = MS;
/** The signed-in user from GET /admin/me (real), shaped like the mock User so mock modules keep working. */
export type SessionUser = T.User & { role_name: string; permissions: string[]; scope: AuthScope };
export const session: { userId: number | null; user: SessionUser | null; warehouseId: number | null; errorRate: number } = { userId: null, user: null, warehouseId: null, errorRate: 0 };
export const toSessionUser = (u: AuthUser): SessionUser => ({
  id: u.id, role: u.role as T.RoleCode, role_name: u.role_name, full_name: u.full_name, email: u.email, phone: u.phone ?? '', last_login_at: u.last_login_at,
  permissions: u.permissions, scope: u.scope, warehouse_ids: u.scope.warehouse_ids, machine_ids: u.scope.machine_ids,
  status: 'active', pin_failed_attempts: 0, pin_locked_until: null, created_at: u.last_login_at ?? '', tint: 0,
});
const wait = <X,>(v: X, ms = 250 + Math.random() * 350): Promise<X> => new Promise((res, rej) => setTimeout(() => (Math.random() < session.errorRate ? rej(new Error('Simulated server error')) : res(v)), ms));
const body = (o: Record<string, unknown>, update: boolean) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, v === '' || (typeof v === 'number' && Number.isNaN(v)) ? (update ? null : undefined) : v]).filter(([, v]) => v !== undefined));
const now = () => Date.now();
const rid = (n = 14) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
export const resetDemo = () => { reset(); };

// ---------- session & scoping ----------
export const me = () => session.user;
// The screens were built with the prototype's permission names; these map them onto the API's 29 codes (Part 1 §5).
const PERM_ALIAS: Record<string, string> = {
  'machines.create': 'machines.edit', 'machines.suspend': 'machines.change_status', 'machines.pairing': 'machines.pair', 'slots.publish': 'slots.edit',
  'refill.view': 'refills.view', 'refill.create': 'refills.manage', 'refill.issue': 'refills.manage', 'refill.load': 'refills.perform', 'refill.complete': 'refills.perform',
  'inventory.view': 'stock.view', 'inventory.receive': 'stock.receive', 'inventory.adjust': 'stock.adjust', 'inventory.approve': 'stock.approve',
  'refunds.view': 'sales.view', 'refunds.initiate': 'refunds.manage', 'refunds.review': 'refunds.manage', 'reports.schedule': 'reports.view',
  'roles.manage': 'users.manage', 'updates.manage': 'releases.manage',
};
export const can = (perm: string) => !!session.user?.permissions.includes(PERM_ALIAS[perm] ?? perm);
/** Access scope from /admin/me: scope.all sees everything, otherwise only the listed warehouses and machines. */
/** The API already limits lists to the user's warehouses and machines (Parts 3–7 §1); the switcher narrows to one warehouse. */
export function machineScope(): T.Machine[] {
  if (!me()) return [];
  return session.warehouseId ? db.machines.filter(m => m.warehouse_id === session.warehouseId) : db.machines;
}
export const warehousesForUser = () => (me() ? db.warehouses : []);
const scopeIds = () => new Set(machineScope().map(m => m.id));
const whScope = () => (session.warehouseId ? [session.warehouseId] : warehousesForUser().map(w => w.id));

function audit(action: string, entity_type: string, entity_id: string | number, old_values: Record<string, unknown> | null = null, new_values: Record<string, unknown> | null = null, reason: string | null = null) {
  db.audit.unshift({ id: db.audit.length + 1, actor_user_id: session.userId, actor_machine_id: null, action, entity_type, entity_id: String(entity_id), old_values, new_values, reason, ip_address: '49.36.10.24', created_at: iso(now()) });
}

// ---------- lookups ----------
export const L = {
  machine: (id: number) => db.machines.find(m => m.id === id)!,
  machineByCode: (c: string) => db.machines.find(m => m.machine_code === c),
  product: (id: number | null) => (id ? db.products.find(p => p.id === id) ?? null : null),
  user: (id: number | null) => (id ? db.users.find(u => u.id === id) ?? null : null),
  warehouse: (id: number) => db.warehouses.find(w => w.id === id)!,
  location: (id: number) => db.locations.find(l => l.id === id) ?? NO_LOCATION,
  model: (id: number) => db.models.find(m => m.id === id)!,
  batch: (id: number | null) => (id ? db.batches.find(b => b.id === id) ?? null : null),
  brand: (id: number) => db.brands.find(b => b.id === id) ?? NO_BRAND,
  category: (id: number) => db.categories.find(c => c.id === id)!,
  slot: (id: number) => db.slots.find(s => s.id === id)!,
  order: (id: number) => db.orders.find(o => o.id === id)!,
  groupsOf: (mid: number) => db.groups.filter(g => g.machine_ids.includes(mid)),
};
// machines may have no location and products no brand in the database
const NO_LOCATION: T.Location = { id: 0, name: 'No location', location_type: 'other', address: '', city: '', state: '', pincode: '', latitude: null, longitude: null, contact_name: '', contact_phone: '', contact_email: '', status: 'active' };
const NO_BRAND: T.Brand = { id: 0, name: '—', status: 'active' };
export const all = {
  machines: () => db.machines, warehouses: () => db.warehouses, locations: () => db.locations, groups: () => db.groups, models: () => db.models, users: () => db.users,
  products: () => db.products, brands: () => db.brands, categories: () => [...db.categories].sort((a, b) => a.sort_order - b.sort_order), roles: () => db.roles,
  settings: () => db.settings, setting: (k: string) => db.settings.find(s => s.key === k)?.value,
};

// ---------- date ranges ----------
export type Range = { from: number; to: number; label: string };
const ordersIn = (r: Range, ids = scopeIds()) => db.orders.filter(o => ids.has(o.machine_id) && Date.parse(o.created_at) >= r.from && Date.parse(o.created_at) <= r.to);
const isSale = (o: T.Order) => o.payments.some(p => p.status === 'captured');
const refundTotal = (orderIds: Set<number>) => db.refunds.filter(r => orderIds.has(r.order_id) && r.status === 'processed').reduce((a, r) => a + r.amount_paise, 0);
function kpisFor(r: Range, ids = scopeIds()) {
  const os = ordersIn(r, ids).filter(isSale);
  const gross = os.reduce((a, o) => a + o.total_paise, 0), refunded = refundTotal(new Set(os.map(o => o.id)));
  const sales = gross - refunded, txns = os.filter(o => o.status === 'completed' || o.status === 'partially_completed').length || os.length;
  const units = os.reduce((a, o) => a + o.items.reduce((b, i) => b + i.dispensed_qty, 0), 0);
  const attempted = os.reduce((a, o) => a + o.dispense.length, 0), ok = os.reduce((a, o) => a + o.dispense.filter(d => d.result === 'success').length, 0);
  const days = Math.max(1, Math.round((r.to - r.from) / DAY));
  return { sales, gross, refunded, txns, units, aov: txns ? sales / txns : 0, adpv: units ? sales / units / days : 0, success: attempted ? ok / attempted : 1, failed: attempted - ok, attempted, orders: os };
}

// ---------- dashboard ----------
export interface DashFilter { groupId?: number | null; locationId?: number | null }
export async function getDashboard(r: Range, f: DashFilter = {}) {
  const span = r.to - r.from, prev: Range = { from: r.from - span - 1, to: r.from - 1, label: 'previous' };
  const ms = machineScope().filter(m => (!f.groupId || db.groups.find(g => g.id === f.groupId)?.machine_ids.includes(m.id)) && (!f.locationId || m.location_id === f.locationId));
  const ids = new Set(ms.map(m => m.id));
  const k = kpisFor(r, ids), kp = kpisFor(prev, ids);
  const daily: { day: number; sales: number; orders: number }[] = [];
  for (let d = Math.floor(r.from / DAY) * DAY; d <= r.to; d += DAY) { const ds = new Date(d); ds.setHours(0, 0, 0, 0); const s = ds.getTime(); if (daily.some(x => x.day === s)) continue; daily.push({ day: s, sales: 0, orders: 0 }); }
  for (const o of k.orders) { const ds = new Date(o.created_at); ds.setHours(0, 0, 0, 0); const row = daily.find(x => x.day === ds.getTime()); if (row) { row.sales += o.total_paise; row.orders++; } }
  const byMachine = new Map<number, number>(), byProduct = new Map<number, { qty: number; sales: number }>();
  for (const o of k.orders) { byMachine.set(o.machine_id, (byMachine.get(o.machine_id) ?? 0) + o.total_paise); for (const i of o.items) { const v = byProduct.get(i.product_id) ?? { qty: 0, sales: 0 }; v.qty += i.dispensed_qty; v.sales += i.unit_price_paise * i.dispensed_qty; byProduct.set(i.product_id, v); } }
  const topMachines = [...byMachine].sort((a, b) => b[1] - a[1]).map(([id, rev]) => { const m = L.machine(id); return { ...m, revenue: rev, location: L.location(m.location_id).name, groups: L.groupsOf(id).map(g => g.name).join(', '), model: L.model(m.model_id).name, assigned: db.users.filter(u => u.role === 'admin' && u.machine_ids.includes(id)).map(u => u.full_name).join(', ') }; });
  const topProducts = [...byProduct].sort((a, b) => b[1].sales - a[1].sales).map(([id, v]) => { const p = L.product(id)!; return { ...p, qty: v.qty, sales: v.sales, brand: L.brand(p.brand_id).name, category: L.category(p.category_id).name }; });
  const hours = Array(24).fill(0); for (const o of k.orders) hours[new Date(o.created_at).getHours()] += o.total_paise;
  const prevDaily = daily.map(d => ({ day: d.day - span - 1, sales: 0 }));
  for (const o of kp.orders) { const ds = new Date(o.created_at); ds.setHours(0, 0, 0, 0); const i = Math.round((ds.getTime() - (prevDaily[0]?.day ?? 0)) / DAY); if (prevDaily[i]) prevDaily[i].sales += o.total_paise; }
  return wait({ prevDaily,
    k, kp, daily, topMachines, topProducts, hours,
    fleet: { total: ms.length, active: ms.filter(m => m.status === 'active').length, inactive: ms.filter(m => m.status !== 'active').length, online: ms.filter(m => m.connectivity === 'online').length, offline: ms.filter(m => m.connectivity === 'offline' && m.status !== 'new' && m.status !== 'retired').length },
    alerts: db.alerts.filter(a => a.status === 'open' && (!a.machine_id || ids.has(a.machine_id))).slice(0, 5),
    refillsDue: db.refill_tasks.filter(t => ids.has(t.machine_id) && ['planned', 'issued', 'in_progress'].includes(t.status)).sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for)).slice(0, 5),
  });
}
export async function getSummary(period: 'daily' | 'weekly' | 'monthly') {
  const len = period === 'daily' ? DAY : period === 'weekly' ? 7 * DAY : 30 * DAY;
  const r: Range = { from: now() - len, to: now(), label: period }, p: Range = { from: now() - 2 * len, to: now() - len, label: 'prev' };
  const k = kpisFor(r), kp = kpisFor(p);
  const byLoc = new Map<number, number>(), byM = new Map<number, number>(), byP = new Map<number, number>(), hours = Array(24).fill(0);
  for (const o of k.orders) { const lid = L.machine(o.machine_id).location_id; byLoc.set(lid, (byLoc.get(lid) ?? 0) + o.total_paise); byM.set(o.machine_id, (byM.get(o.machine_id) ?? 0) + o.total_paise); o.items.forEach(i => byP.set(i.product_id, (byP.get(i.product_id) ?? 0) + i.dispensed_qty)); hours[new Date(o.created_at).getHours()] += 1; }
  const top = <K,>(m: Map<K, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const busiest = hours.indexOf(Math.max(...hours));
  const ms = machineScope();
  const stockouts = db.slots.filter(s => ms.some(m => m.id === s.machine_id) && s.product_id && s.quantity_on_hand === 0).length;
  const loss = k.orders.reduce((a, o) => a + o.items.reduce((b, i) => b + (i.failed_qty + i.unknown_qty) * i.unit_price_paise, 0), 0);
  return wait({ k, kp, topLocations: top(byLoc).map(([id, v]) => ({ name: L.location(id).name, v })), topMachines: top(byM).map(([id, v]) => ({ name: L.machine(id).machine_code, v })), topProducts: top(byP).map(([id, v]) => ({ name: L.product(id)!.name, v })), hours, busiest, stockouts, loss, perMachine: ms.length ? k.sales / ms.length : 0, shift: busiest < 12 ? 'Morning' : busiest < 17 ? 'Afternoon' : 'Evening' });
}

// ---------- machines ----------
export function machineStats(m: T.Machine) {
  const slots = db.slots.filter(s => s.machine_id === m.id);
  const withP = slots.filter(s => s.product_id);
  const qty = withP.reduce((a, s) => a + s.quantity_on_hand, 0), cap = withP.reduce((a, s) => a + s.capacity, 0);
  const value = withP.reduce((a, s) => a + s.quantity_on_hand * s.selling_price_paise, 0);
  const since = now() - DAY, os = db.orders.filter(o => o.machine_id === m.id && Date.parse(o.created_at) >= since && isSale(o));
  const att = os.reduce((a, o) => a + o.dispense.length, 0), ok = os.reduce((a, o) => a + o.dispense.filter(d => d.result === 'success').length, 0);
  const lowPct = Number(all.setting('low_stock_percent') ?? 25) / 100;
  return { qty, cap, fill: cap ? qty / cap : 0, value, sales24: os.reduce((a, o) => a + o.total_paise, 0), orders24: os.length, success24: att ? ok / att : 1, empty: withP.filter(s => s.quantity_on_hand === 0).length, low: withP.filter(s => s.quantity_on_hand > 0 && s.quantity_on_hand / s.capacity <= lowPct).length, faulty: slots.filter(s => s.status !== 'ok').length, unverified: slots.filter(s => !s.stock_verified).length, alerts: db.alerts.filter(a => a.machine_id === m.id && a.status === 'open').length, slots: slots.length };
}
export type MachineRow = T.Machine & ReturnType<typeof machineStats> & { location: T.Location; warehouse: T.Warehouse; model: T.MachineModel; groups: T.MachineGroup[]; assigned: string };
export async function listMachines() {
  return wait(machineScope().map(m => ({ ...m, ...machineStats(m), location: L.location(m.location_id), warehouse: L.warehouse(m.warehouse_id), model: L.model(m.model_id), groups: L.groupsOf(m.id), assigned: db.users.filter(u => u.role !== 'administrator' && u.machine_ids.includes(m.id)).map(u => u.full_name).join(', ') } as MachineRow)));
}
export async function getMachine(code: string) {
  const m = L.machineByCode(code); if (!m || !scopeIds().has(m.id)) return null;
  await machineExtras(m.id).catch(() => { /* the page still shows what loaded */ });
  const slots = db.slots.filter(s => s.machine_id === m.id).map(s => ({ ...s, product: L.product(s.product_id) }));
  const orders = db.orders.filter(o => o.machine_id === m.id);
  const daily = Array.from({ length: 7 }, (_, i) => { const d = TODAY - (6 - i) * DAY; return { day: d, sales: orders.filter(o => isSale(o) && Date.parse(o.created_at) >= d && Date.parse(o.created_at) < d + DAY).reduce((a, o) => a + o.total_paise, 0), orders: 0 }; });
  return wait({
    m: { ...m }, stats: machineStats(m), slots, model: L.model(m.model_id), location: L.location(m.location_id), warehouse: L.warehouse(m.warehouse_id), groups: L.groupsOf(m.id),
    users: db.users.filter(u => u.machine_ids.includes(m.id) || (u.role === 'warehouse_manager' && u.warehouse_ids.includes(m.warehouse_id))),
    device: db.devices.find(d => d.machine_id === m.id && d.status === 'active') ?? null, devices: db.devices.filter(d => d.machine_id === m.id),
    pin: [...db.pairing_codes].reverse().find(p => p.machine_id === m.id) ?? null,
    commands: db.commands.filter(c => c.machine_id === m.id).slice(0, 30), codes: db.service_codes.filter(c => c.machine_id === m.id), sessions: db.service_sessions.filter(s => s.machine_id === m.id),
    configs: db.config_versions.filter(c => c.machine_id === m.id).sort((a, b) => b.version_no - a.version_no), history: db.status_history.filter(h => h.machine_id === m.id).slice(-40).reverse(),
    errors: db.machine_errors.filter(e => e.machine_id === m.id).slice(-60).reverse(), alerts: db.alerts.filter(a => a.machine_id === m.id),
    orders: orders.slice(-50).reverse(), refills: db.refill_tasks.filter(t => t.machine_id === m.id).sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for)), daily,
    audit: db.audit.filter(a => a.entity_id === m.machine_code).slice(0, 40), updates: db.rollouts.flatMap(r => r.updates.filter(u => u.machine_id === m.id).map(u => ({ ...u, release: db.releases.find(x => x.id === r.release_id)! }))),
  });
}

export type MachineInput = Pick<T.Machine, 'name' | 'machine_code' | 'serial_number' | 'model_id' | 'warehouse_id' | 'location_id' | 'working_start_time' | 'working_end_time' | 'refill_window_start' | 'refill_window_end'> & { installed_at: string | null; group_ids: number[]; capacities?: Record<number, number>; usable?: Record<number, boolean> };
export const codeTaken = (code: string, exceptId?: number) => db.machines.some(m => m.machine_code.toLowerCase() === code.toLowerCase() && m.id !== exceptId);
export const serialTaken = (s: string, exceptId?: number) => db.machines.some(m => m.serial_number.toLowerCase() === s.toLowerCase() && m.id !== exceptId);
export const suggestCode = () => `VM-${String(Math.max(0, ...db.machines.map(m => +m.machine_code.slice(3) || 0)) + 1).padStart(4, '0')}`;
export async function createMachine(i: MachineInput) {
  const m = await send('POST', '/machines', body({ machine_code: i.machine_code, model_id: i.model_id, warehouse_id: i.warehouse_id, name: i.name, serial_number: i.serial_number, location_id: i.location_id || '', installed_at: i.installed_at ?? '', working_start_time: i.working_start_time, working_end_time: i.working_end_time, refill_window_start: i.refill_window_start, refill_window_end: i.refill_window_end }, false));
  for (const g of db.groups.filter(x => i.group_ids.includes(x.id))) await send('PUT', `/machine-groups/${g.id}/machines`, { machine_ids: [...g.machine_ids, m.id] });
  if (i.capacities || i.usable) {   // the form's per-slot capacity / switched-off positions, applied to the slots made from the model
    for (const s of (await send('GET', `/machines/${m.id}/slots`)).data) {
      const cap = i.capacities?.[s.slot_no], off = i.usable?.[s.slot_no] === false, p: Record<string, unknown> = {};
      if (cap != null && cap !== s.capacity) p.capacity = cap; if (off) { p.is_enabled = false; p.is_visible = false; }
      if (Object.keys(p).length) await send('PATCH', `/machines/${m.id}/slots/${s.id}`, p);
    }
  }
  const pin = can('machines.pairing') ? await send('POST', `/machines/${m.id}/pairing-code`) : null;
  if (pin) pinCache.set(m.id, { code: pin.pin, expires_at: pin.expires_at });
  await reload('machines', 'groups', 'warehouses', 'locations', 'models'); await machineExtras(m.id, true);
  return { machine: L.machine(m.id), pin: db.pairing_codes.find(p => p.machine_id === m.id) ?? null };
}
export async function createMachines(n: number, base: Omit<MachineInput, 'name' | 'machine_code' | 'serial_number'>) {
  const out: T.Machine[] = [];
  for (let k = 0; k < n; k++) { const code = suggestCode(); const r = await createMachine({ ...base, name: `${L.location(base.location_id).name} — Unit ${k + 1}`, machine_code: code, serial_number: `PENDING-${code}` }); out.push(r.machine); }
  return out;
}
export async function updateMachine(id: number, patch: Partial<T.Machine>, groupIds?: number[]) {
  const keys = ['name', 'machine_code', 'serial_number', 'warehouse_id', 'location_id', 'installed_at', 'working_start_time', 'working_end_time', 'refill_window_start', 'refill_window_end'] as const;
  const p = body(Object.fromEntries(keys.filter(k => k in patch).map(k => [k, patch[k] ?? ''])), true);
  if (Object.keys(p).length) await send('PATCH', `/machines/${id}`, p);
  if (groupIds) for (const g of db.groups) { const has = g.machine_ids.includes(id), want = groupIds.includes(g.id); if (has !== want) await send('PUT', `/machine-groups/${g.id}/machines`, { machine_ids: want ? [...g.machine_ids, id] : g.machine_ids.filter(x => x !== id) }); }
  await reload('machines', 'groups'); return L.machine(id);
}
export async function setMachineStatus(ids: number[], status: T.MachineStatus, reason: string) {
  for (const id of ids) await send('POST', `/machines/${id}/status`, body({ status, reason }, false));
  await reload('machines'); return ids.length;
}
/** Part 2: the backend makes an 8-digit PIN, shown once (kept in memory for this browser tab only). */
export async function generatePin(mid: number) {
  const pin = await send('POST', `/machines/${mid}/pairing-code`); pinCache.set(mid, { code: pin.pin, expires_at: pin.expires_at });
  await reload('machines'); await machineExtras(mid, true); return db.pairing_codes.find(p => p.machine_id === mid)!;
}
/** Pairing is done by the machine's tablet (POST /machine/pair); the dashboard can't simulate it against the live API. */
export async function simulatePairing(_mid: number, _code: string): Promise<{ ok: boolean; message: string }> {
  return { ok: false, message: "Type this PIN on the machine's tablet. The dashboard shows it as paired once the tablet has used it." };
}
export async function revokeDevice(mid: number) { await send('POST', `/machines/${mid}/device/revoke`); await reload('machines'); await machineExtras(mid, true); return null; }
const CMD_LABEL: Record<T.CommandType, string> = { sync_config: 'Sync config', maintenance_on: 'Maintenance mode', set_temperature: 'Set temperature', restart_app: 'Restart app', upload_logs: 'Upload logs', motor_home: 'Motor home', test_dispense: 'Test dispense' };
export const commandLabel = (t: T.CommandType) => CMD_LABEL[t] ?? String(t).replace(/_/g, ' ');
/** Simulated command lifecycle (D7): pending → delivered → done/failed. */
/** Part 5: queued on the server; the machine collects it once it connects (until then it stays "pending"). */
export async function issueCommand(mid: number, type: T.CommandType, payload: Record<string, unknown> = {}) {
  if (type === 'sync_config') { await send('POST', `/machines/${mid}/config/publish`, {}); await reload('machines'); await machineExtras(mid, true); return db.commands.find(c => c.machine_id === mid)!; }
  const p = type === 'set_temperature' ? { temperature_c: payload.target_c ?? payload.temperature_c } : type === 'test_dispense' ? { machine_slot_id: payload.slot_id ?? payload.machine_slot_id } : undefined;
  const c = await send('POST', `/machines/${mid}/commands`, p ? { command_type: type, payload: p } : { command_type: type });
  await reload('machines'); await machineExtras(mid, true); return db.commands.find(x => x.id === String(c.id)) ?? db.commands.find(x => x.machine_id === mid)!;
}
/** Part 8: one-time 8-digit code for service mode or kiosk exit on this machine; shown once (kept for this tab only). */
export async function issueServiceCode(mid: number, purpose: T.ServiceCode['purpose'], userId: number | null) {
  const minutes = Math.min(1440, Math.max(5, Number(all.setting('service_code_expiry_minutes') ?? 60)));
  const c = await send('POST', `/machines/${mid}/service-codes`, body({ purpose, issued_to_user_id: userId || undefined, valid_minutes: minutes }, false));
  codeCache.set(c.id, c.code); await machineExtras(mid, true); bump();
  return { ...(db.service_codes.find(x => x.id === c.id) ?? c), code: c.code as string };
}
export async function revokeServiceCode(id: number) {
  const c = db.service_codes.find(x => x.id === id)!;
  await send('POST', `/machines/${c.machine_id}/service-codes/${id}/revoke`); await machineExtras(c.machine_id, true); bump();
  return db.service_codes.find(x => x.id === id)!;
}
// ---------- slots / planogram ----------
export type SlotDraft = Pick<T.Slot, 'product_id' | 'capacity' | 'selling_price_paise' | 'is_visible' | 'is_enabled'>;
/** Price a product starts at when it goes into a slot (schema: default price = starting price for new slots). */
export const startPrice = (p: T.Product) => Math.min(p.default_price_paise, p.mrp_paise);
export function validateSlot(d: SlotDraft): string | null {
  if (d.capacity < 1) return 'Capacity must be at least 1.';
  if (d.product_id) { const p = L.product(d.product_id)!; if (d.selling_price_paise <= 0) return 'Enter a selling price.'; if (d.selling_price_paise > p.mrp_paise) return `Price can't be above MRP (${inr(p.mrp_paise)}).`; }
  return null;
}
/** PATCH each changed slot, then publish (Part 5): the machine downloads the new snapshot when it connects. */
export async function saveSlots(mid: number, drafts: Record<number, SlotDraft>, note: string) {
  for (const [sid, d] of Object.entries(drafts)) {
    const s = L.slot(+sid), p: Record<string, unknown> = {};
    if (d.product_id !== s.product_id) p.product_id = d.product_id;
    if (d.product_id && d.selling_price_paise !== s.selling_price_paise) p.selling_price_paise = d.selling_price_paise;
    if (d.capacity !== s.capacity) p.capacity = d.capacity;
    if (d.is_visible !== s.is_visible) p.is_visible = d.is_visible;
    if (d.is_enabled !== s.is_enabled) p.is_enabled = d.is_enabled;
    if (Object.keys(p).length) await send('PATCH', `/machines/${mid}/slots/${s.id}`, p);
  }
  const r = await send('POST', `/machines/${mid}/config/publish`, note ? { note } : {});
  await reload('machines'); return r.version as number;
}
export async function copyPlanogram(fromMid: number, toMid: number) {   // slot_no is the motor number: copy motor to motor, same model only
  if (L.machine(fromMid).model_id !== L.machine(toMid).model_id) throw new Error('Copy only between machines of the same model.');
  const src = new Map(db.slots.filter(s => s.machine_id === fromMid).map(s => [s.slot_no, s]));
  const drafts: Record<number, SlotDraft> = {};
  for (const s of db.slots.filter(x => x.machine_id === toMid)) { const f = src.get(s.slot_no); if (f) drafts[s.id] = { product_id: f.product_id, capacity: f.capacity, selling_price_paise: f.selling_price_paise, is_visible: f.is_visible, is_enabled: f.is_enabled }; }
  return drafts;
}
export async function resetSlotFailures(sid: number) { const s = L.slot(sid); await send('POST', `/machines/${s.machine_id}/slots/${sid}/reset`); await reload('machines'); return L.slot(sid); }
export async function markVerified(sid: number) { return L.slot(sid); }   // the API has no per-slot stock check; slots load as verified
export const sellable = (s: T.Slot): { ok: boolean; reason: string } => {
  const p = L.product(s.product_id);
  if (!p) return { ok: false, reason: 'No product assigned' };
  if (p.status !== 'active') return { ok: false, reason: 'Product inactive' };
  if (!s.is_enabled) return { ok: false, reason: 'Slot disabled' };
  if (!s.is_visible) return { ok: false, reason: 'Hidden on kiosk' };
  if (s.status !== 'ok') return { ok: false, reason: `Slot ${s.status}` };
  if (s.quantity_on_hand <= 0) return { ok: false, reason: 'Out of stock' };
  return { ok: true, reason: 'Shown on screen' };
};
/** Live inventory load from a stock location (G-06: recorded as a dashboard refill; reductions go to adjustment requests). */
/** Load a machine straight from the dashboard (G-06): increases run as an urgent refill task issued from the warehouse
 *  to the signed-in user and completed at once; decreases become adjustment requests. */
export async function liveInventoryUpdate(mid: number, target: Record<number, number>, source: { kind: 'warehouse' | 'user'; id: number }) {
  if (source.kind !== 'warehouse') throw new Error("Stock held by a refiller is loaded through that refiller's task. Choose a warehouse here.");
  const up: { machine_slot_id: number; quantity: number }[] = []; let adjustments = 0;
  for (const [sid, q] of Object.entries(target)) {
    const s = L.slot(+sid), diff = q - s.quantity_on_hand; if (!diff || !s.product_id) continue;
    if (diff > 0) { up.push({ machine_slot_id: s.id, quantity: diff }); continue; }
    const b = db.batches.filter(x => x.product_id === s.product_id).sort((a, c) => a.expiry_date.localeCompare(c.expiry_date))[0];
    await send('POST', '/stock-adjustments', { machine_slot_id: s.id, product_id: s.product_id, batch_id: b?.id, qty_change: diff, reason: 'count_mismatch' }); adjustments++;
  }
  let loaded = 0;
  if (up.length) {
    const t = await send('POST', '/refill-tasks', { machine_id: mid, assigned_to: session.userId, warehouse_id: source.id, type: 'urgent', items: up });
    if (t.shortfall?.length) { await send('POST', `/refill-tasks/${t.id}/cancel`, { reason: 'Not enough stock in the warehouse' }); throw new Error(`Not enough stock in the warehouse for slot ${t.shortfall.map((x: { slot_code: string }) => x.slot_code).join(', ')}.`); }
    await send('POST', `/refill-tasks/${t.id}/issue`); await send('POST', `/refill-tasks/${t.id}/start`);
    const full = await send('GET', `/refill-tasks/${t.id}`);
    await send('PUT', `/refill-tasks/${t.id}/items`, { items: full.items.map((i: { id: number; issued_qty: number }) => ({ id: i.id, loaded_qty: i.issued_qty, returned_qty: 0, damaged_qty: 0, missing_qty: 0 })) });
    await send('POST', `/refill-tasks/${t.id}/complete`); loaded = full.items.reduce((a: number, i: { issued_qty: number }) => a + i.issued_qty, 0);
  }
  await reload('machines', 'stock', 'refills'); return { loaded, adjustments };
}
// ---------- machine activities (P06): audit + status changes + commands, newest first ----------
export interface Activity { id: string; at: string; machine_id: number; title: string; description: string; actor: string; platform: 'dashboard' | 'machine app'; type: 'change' | 'status' | 'command' | 'error' }
export async function listMachineActivity() {
  await Promise.all(machineScope().map(m => machineExtras(m.id).catch(() => {})));
  const ids = scopeIds(); const out: Activity[] = []; const byCode = new Map(db.machines.map(m => [m.machine_code, m.id]));
  for (const a of db.audit) { const mid = byCode.get(a.entity_id.split('/')[0]); if (mid && ids.has(mid)) out.push({ id: `a${a.id}`, at: a.created_at, machine_id: mid, title: a.action.replace(/[._]/g, ' ').replace(/^\w/, c => c.toUpperCase()), description: [a.entity_id.includes('/') ? `Slot ${a.entity_id.split('/')[1]}` : '', a.reason ?? '', a.new_values ? Object.entries(a.new_values).map(([k, v]) => `${k}: ${v}`).join(', ') : ''].filter(Boolean).join(' · '), actor: L.user(a.actor_user_id)?.full_name ?? 'System', platform: 'dashboard', type: 'change' }); }
  for (const h of db.status_history.slice(-1500)) if (ids.has(h.machine_id)) out.push({ id: `h${h.id}`, at: h.started_at, machine_id: h.machine_id, title: `Went ${h.status.replace('_', ' ')}`, description: h.reason, actor: 'Machine', platform: 'machine app', type: 'status' });
  for (const c of db.commands) if (ids.has(c.machine_id)) out.push({ id: `c${c.id}`, at: c.issued_at, machine_id: c.machine_id, title: `${CMD_LABEL[c.command_type]} — ${c.status}`, description: c.result ?? 'Waiting for machine', actor: L.user(c.issued_by)?.full_name ?? 'System', platform: 'dashboard', type: 'command' });
  for (const e of db.machine_errors.slice(-800)) if (ids.has(e.machine_id)) out.push({ id: `e${e.id}`, at: e.occurred_at, machine_id: e.machine_id, title: e.error_code, description: e.error_message, actor: 'Machine', platform: 'machine app', type: 'error' });
  return wait(out.sort((a, b) => b.at.localeCompare(a.at)));
}

// ---------- groups, locations, models ----------
export async function saveGroup(g: Partial<T.MachineGroup> & { name: string; description: string; machine_ids: number[] }) {
  const r = g.id ? await send('PATCH', `/machine-groups/${g.id}`, body({ name: g.name, description: g.description }, true)) : await send('POST', '/machine-groups', body({ name: g.name, description: g.description }, false));
  await send('PUT', `/machine-groups/${r.id ?? g.id}/machines`, { machine_ids: g.machine_ids });
  await reload('groups'); return true;
}
export async function saveLocation(l: Omit<T.Location, 'id'> & { id?: number }) {
  const { id, ...f } = l; const b = body({ ...f, latitude: f.latitude ?? '', longitude: f.longitude ?? '' }, !!id);
  if (id) await send('PATCH', `/locations/${id}`, b); else { delete b.status; await send('POST', '/locations', b); }
  await reload('locations'); return true;
}
export async function saveModel(mo: Omit<T.MachineModel, 'id'> & { id?: number }) {
  const { id, layout, kind: _k, ...f } = mo; const b = body(f, !!id);
  let mid = id; if (id) await send('PATCH', `/machine-models/${id}`, b); else { delete b.status; mid = (await send('POST', '/machine-models', b)).id; }
  const cur = id ? db.models.find(x => x.id === id)?.layout : null;
  if (JSON.stringify(cur) !== JSON.stringify(layout)) await send('PUT', `/machine-models/${mid}/layout`, { slots: layout });
  await reload('models'); return true;
}
// ---------- refills ----------
export async function listRefills() { const ids = scopeIds(); const u = me(); return db.refill_tasks.filter(t => ids.has(t.machine_id) && (u?.role !== 'refiller' || t.assigned_to === u.id)); }
export function suggestRefill(mid: number) { return db.slots.filter(s => s.machine_id === mid && s.product_id && s.status === 'ok' && s.quantity_on_hand < s.capacity * 0.6).map(s => ({ slot: s, qty: s.capacity - s.quantity_on_hand })); }
export async function createRefill(i: { machine_id: number; assigned_to: number; type: T.RefillTask['type']; scheduled_for: string; items: { slot_id: number; qty: number }[] }) {
  const t = await send('POST', '/refill-tasks', body({ machine_id: i.machine_id, assigned_to: i.assigned_to || '', type: i.type, scheduled_for: i.scheduled_for, items: i.items.length ? i.items.map(x => ({ machine_slot_id: x.slot_id, quantity: x.qty })) : undefined }, false));
  await reload('refills');
  const task = db.refill_tasks.find(x => x.id === t.id)!;
  if (t.shortfall?.length) throw Object.assign(new Error(`${task.task_no} created, but the warehouse is short for slot ${t.shortfall.map((x: { slot_code: string; short_by: number }) => `${x.slot_code} (−${x.short_by})`).join(', ')}.`), { task });
  return task;
}
const balanced = (it: T.RefillItem) => it.issued_qty === it.loaded_qty + it.returned_qty + it.damaged_qty + it.missing_qty;
export const refillBalanced = (t: T.RefillTask) => t.items.every(balanced);
/** Issues the planned quantities (the API has no per-item override). */
export async function issueRefill(id: number, _issued: Record<number, number>) { await send('POST', `/refill-tasks/${id}/issue`); await reload('refills', 'stock'); return db.refill_tasks.find(x => x.id === id)!; }
export async function startRefill(id: number) { await send('POST', `/refill-tasks/${id}/start`); await reload('refills'); return db.refill_tasks.find(x => x.id === id)!; }
export async function recordLoading(id: number, rows: Record<number, Pick<T.RefillItem, 'loaded_qty' | 'returned_qty' | 'damaged_qty' | 'missing_qty'>>) {
  await send('PUT', `/refill-tasks/${id}/items`, { items: Object.entries(rows).map(([iid, r]) => ({ id: +iid, ...r })) });
  await reload('refills'); return db.refill_tasks.find(x => x.id === id)!;
}
export async function completeRefill(id: number) { await send('POST', `/refill-tasks/${id}/complete`); await reload('refills', 'stock', 'machines'); return db.refill_tasks.find(x => x.id === id)!; }
export async function cancelRefill(id: number, reason: string) { await send('POST', `/refill-tasks/${id}/cancel`, { reason }); await reload('refills', 'stock'); return db.refill_tasks.find(x => x.id === id)!; }
// ---------- products & catalogue ----------
export function productStock(pid: number) { const wh = whScope(); return { warehouse: db.warehouse_inventory.filter(w => w.product_id === pid && wh.includes(w.warehouse_id)).reduce((a, w) => a + w.qty_on_hand, 0), machines: db.slots.filter(s => s.product_id === pid).reduce((a, s) => a + s.quantity_on_hand, 0), refillers: db.refiller_inventory.filter(r => r.product_id === pid).reduce((a, r) => a + r.qty_on_hand, 0) }; }
export async function listProducts() { return db.products.map(p => ({ ...p, brand: L.brand(p.brand_id).name, category: L.category(p.category_id)?.name ?? '—', stock: productStock(p.id) })); }
export async function getProduct(id: number) {
  if (!L.product(id)) return null;
  const full = await send('GET', `/products/${id}`); const i = db.products.findIndex(p => p.id === id);
  if (i >= 0) db.products[i] = { ...db.products[i], images: (full.images ?? []).filter((x: { status: string }) => x.status !== 'deleted').map((x: { id: number; url: string; thumb_url: string; is_primary: boolean; status: 'active' | 'inactive'; created_at: string }) => ({ id: x.id, url: x.url, thumb_url: x.thumb_url, is_primary: x.is_primary, status: x.status, uploaded_at: x.created_at })) };
  const p = L.product(id)!;
  return { p: { ...p, images: p.images.map(x => ({ ...x })) }, history: [] as T.PriceHistory[], stock: productStock(id), slots: db.slots.filter(s => s.product_id === id).length };
}
export const skuTaken = (sku: string, exceptId?: number) => db.products.some(p => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== exceptId);
const PRODUCT_FIELDS = ['sku', 'name', 'category_id', 'mrp_paise', 'brand_id', 'description', 'size_value', 'size_unit', 'uom', 'pieces_per_uom', 'barcode', 'shelf_life_days', 'default_price_paise', 'is_popular', 'low_stock_threshold'] as const;
/** Images: new ones arrive as data URLs from the form and are uploaded (POST /products/{id}/images); removed ones are deleted. */
export async function saveProduct(p: Omit<T.Product, 'id' | 'created_at' | 'updated_at'> & { id?: number }, _reason = '') {
  const f = body(Object.fromEntries(PRODUCT_FIELDS.map(k => [k, p[k] === 0 && ['size_value', 'shelf_life_days', 'pieces_per_uom', 'brand_id'].includes(k) ? '' : p[k]])), !!p.id);
  const saved = p.id ? await send('PATCH', `/products/${p.id}`, { ...f, status: p.status }) : await send('POST', '/products', f);
  const before = p.id ? L.product(p.id)?.images ?? [] : [];
  for (const im of before) if (!p.images.some(x => x.id === im.id) && im.id) await send('PATCH', `/product-images/${im.id}`, { status: 'deleted' });
  for (const im of p.images.filter(x => x.url.startsWith('data:'))) await uploadImage(saved.id, im.url);
  const primary = p.images.find(x => x.is_primary && x.id && !x.url.startsWith('data:'));
  if (primary && !before.find(x => x.id === primary.id)?.is_primary) await send('PATCH', `/product-images/${primary.id}`, { is_primary: true });
  if (!p.id && p.status === 'inactive') await send('PATCH', `/products/${saved.id}`, { status: 'inactive' });
  await reload('products'); return true;
}
async function uploadImage(pid: number, dataUrl: string) {
  const blob = await (await fetch(dataUrl)).blob(); const form = new FormData(); form.append('file', blob, `image.${blob.type.split('/')[1] || 'jpg'}`);
  const token = authToken(); if (!token) throw new Error('Session ended. Sign in again.');
  const res = await fetch(`${API_BASE}/admin/products/${pid}/images`, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
  if (!res.ok) { const e = await res.json().catch(() => null); throw new Error(e?.error?.message ?? 'Image upload failed.'); }
}
export const slotsAboveMrp = (pid: number, mrp: number) => db.slots.filter(s => s.product_id === pid && s.selling_price_paise > mrp);
export async function bulkProducts(ids: number[], patch: Partial<Pick<T.Product, 'status' | 'is_popular' | 'category_id'>>) {
  const { status, ...rest } = patch;
  if (status) await send('POST', '/products/bulk-status', { product_ids: ids, status });
  if (Object.keys(rest).length) for (const id of ids) await send('PATCH', `/products/${id}`, rest);
  await reload('products'); return ids.length;
}
export async function saveCategory(c: { id?: number; name: string; status: T.Category['status'] }) { if (c.id) await send('PATCH', `/categories/${c.id}`, { name: c.name, status: c.status }); else await send('POST', '/categories', { name: c.name }); await reload('categories'); return true; }
export async function reorderCategories(ids: number[]) { await send('PUT', '/categories/order', { category_ids: ids }); await reload('categories'); return true; }
export async function saveBrand(b: { id?: number; name: string; status: T.Brand['status'] }) { if (b.id) await send('PATCH', `/brands/${b.id}`, { name: b.name, status: b.status }); else await send('POST', '/brands', { name: b.name }); await reload('brands'); return true; }
// ---------- inventory ----------
export async function warehouseStock() { const wh = whScope(); return db.warehouse_inventory.filter(w => wh.includes(w.warehouse_id)).map(w => ({ ...w, product: L.product(w.product_id)!, batch: L.batch(w.batch_id)!, warehouse: L.warehouse(w.warehouse_id) })).filter(w => w.product && w.batch); }
export async function setThresholds(map: Record<number, number>) { for (const [id, v] of Object.entries(map)) await send('PATCH', `/products/${id}`, { low_stock_threshold: v }); await reload('products', 'stock'); return true; }
export async function listReceipts() { const wh = whScope(); return db.receipts.filter(r => wh.includes(r.warehouse_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
/** Part 6: every receipt starts as a draft; "receive" then moves the accepted units into the warehouse. */
export async function saveReceipt(r: { warehouse_id: number; source_name: string; received_at: string; notes: string; items: (Omit<T.ReceiptItem, 'batch_id'> & { batch_no: string; mfg_date: string; expiry_date: string })[] }, receive: boolean) {
  const rc = await send('POST', '/stock-receipts', body({ warehouse_id: r.warehouse_id, source_name: r.source_name, notes: r.notes, items: r.items.map(it => body({ product_id: it.product_id, batch_no: it.batch_no, mfg_date: it.mfg_date, expiry_date: it.expiry_date, received_qty: it.received_qty, damaged_qty: it.damaged_qty, unit_cost_paise: it.unit_cost_paise ?? '' }, false)) }, false));
  if (receive) await send('POST', `/stock-receipts/${rc.id}/receive`);
  await reload('stock'); return db.receipts.find(x => x.id === rc.id)!;
}

export async function receiveDraft(id: number) { await send('POST', `/stock-receipts/${id}/receive`); await reload('stock'); return db.receipts.find(r => r.id === id)!; }
export async function cancelReceipt(id: number) { await send('POST', `/stock-receipts/${id}/cancel`); await reload('stock'); return db.receipts.find(r => r.id === id)!; }
export async function listAdjustments() { return db.adjustments.map(a => ({ ...a, product: L.product(a.product_id)!, slot: a.machine_slot_id ? L.slot(a.machine_slot_id) ?? null : null })).filter(a => a.product); }
export async function requestAdjustment(a: { warehouse_id: number | null; machine_slot_id: number | null; product_id: number; batch_id: number | null; qty_change: number; reason: T.AdjReason; note: string }) {
  const x = await send('POST', '/stock-adjustments', body({ warehouse_id: a.warehouse_id ?? undefined, machine_slot_id: a.machine_slot_id ?? undefined, product_id: a.product_id, batch_id: a.batch_id ?? undefined, qty_change: a.qty_change, reason: a.reason, note: a.note }, false));
  await reload('stock'); return db.adjustments.find(y => y.id === x.id)!;
}
export async function decideAdjustment(id: number, approve: boolean, _note = '') { await send('POST', `/stock-adjustments/${id}/${approve ? 'approve' : 'reject'}`); await reload('stock', 'machines'); return db.adjustments.find(x => x.id === id)!; }
export async function refillerStock() { const u = me(); return db.refiller_inventory.filter(r => r.qty_on_hand > 0 && (u?.role !== 'refiller' || r.user_id === u.id)).map(r => ({ ...r, user: L.user(r.user_id) ?? { ...me()!, id: r.user_id }, product: L.product(r.product_id)!, batch: L.batch(r.batch_id) })).filter(r => r.product); }
export async function returnToWarehouse(rid_: number, qty: number) {
  const r = db.refiller_inventory.find(x => x.id === rid_)!; const u = L.user(r.user_id);
  const wid = u?.warehouse_ids[0] ?? db.refill_tasks.find(t => t.assigned_to === r.user_id)?.warehouse_id ?? db.warehouses[0]?.id;
  await send('POST', '/refiller-stock/return', { user_id: r.user_id, warehouse_id: wid, items: [{ product_id: r.product_id, batch_id: r.batch_id, quantity: qty }] });
  await reload('refills', 'stock'); return true;
}
export async function listLedger() { return db.ledger; }
export const placeName = (p: T.Place | null) => !p ? '—' : p.kind === 'warehouse' ? L.warehouse(p.id).code : p.kind === 'user' ? L.user(p.id)?.full_name ?? 'Refiller' : (() => { const s = L.slot(p.id); return s ? `${L.machine(s.machine_id).machine_code} · slot ${s.slot_code}` : 'Slot'; })();

// ---------- sales ----------
export async function listOrders() { const ids = scopeIds(); return db.orders.filter(o => ids.has(o.machine_id)); }
export async function getOrder(no: string) { const o = db.orders.find(x => x.order_no === no); return o ? { o, refunds: db.refunds.filter(r => r.order_id === o.id), machine: L.machine(o.machine_id) } : null; }
export const paidAmount = (o: T.Order) => o.payments.filter(p => p.status === 'captured').reduce((a, p) => a + p.amount_paise, 0);
export const refundedAmount = (oid: number) => db.refunds.filter(r => r.order_id === oid && r.status !== 'failed').reduce((a, r) => a + r.amount_paise, 0);
/** Simulated gateway refund (W14). */
/** Recorded as "pending"; sending it to Razorpay comes with the gateway connection (Parts 3–7 §1). */
export async function manualRefund(orderId: number, amount: number, _reason: string, line: number | null = null) {
  const o = L.order(orderId), pay = o.payments.find(p => p.status === 'captured');
  if (!pay) throw new Error('This order has no captured payment to refund.');
  const item = line != null ? o.items.find(i => i.line_no === line) : null;
  const r = await send('POST', `/payments/${pay.id}/refunds`, body({ amount_paise: amount, order_item_id: item?.id, reason: 'manual' }, false));
  await reload('sales'); return db.refunds.find(x => x.id === r.id) ?? r;
}
export async function reviewUnknown(orderId: number, line: number, refund: boolean, _note: string) {
  const it = L.order(orderId).items.find(i => i.line_no === line)!;
  await send('POST', `/order-items/${it.id}/resolve-unknown`, { outcome: refund ? 'not_dispensed' : 'dispensed' });
  await reload('sales'); return true;
}
export async function listRefunds() { const ids = scopeIds(); return db.refunds.filter(r => L.order(r.order_id) && ids.has(L.order(r.order_id).machine_id)).map(r => ({ ...r, order: L.order(r.order_id) })); }
export async function reviewQueue() { const ids = scopeIds(); return db.orders.filter(o => ids.has(o.machine_id) && o.items.some(i => i.review === 'pending')); }
export async function retryRefund(id: number) { await send('POST', `/refunds/${id}/retry`); await reload('sales'); return db.refunds.find(x => x.id === id)!; }
export async function markPaymentReviewed(orderId: number, _note: string) { for (const p of L.order(orderId).payments.filter(x => x.reconciliation_status !== 'matched')) await send('POST', `/payments/${p.id}/review`, { reconciliation_status: 'matched' }); await reload('sales'); return true; }
// ---------- alerts ----------
export async function listAlerts() { const ids = scopeIds(); return db.alerts.filter(a => !a.machine_id || ids.has(a.machine_id) || !db.machines.some(m => m.id === a.machine_id)); }
/** Part 8. "read" is this browser's own flag; acknowledge only works on open alerts; a condition alert that is resolved
 *  while the condition still holds is opened again by the server's next check. */
export async function alertAction(ids: number[], action: 'ack' | 'resolve' | 'assign' | 'read', extra: { note?: string; userId?: number } = {}) {
  markRead(ids); for (const a of db.alerts.filter(x => ids.includes(x.id))) a.read = true;
  if (action === 'read') { bump(); return ids.length; }
  for (const id of ids) {
    const a = db.alerts.find(x => x.id === id); if (!a) continue;
    if (action === 'ack') { if (a.status === 'open') await send('POST', `/alerts/${id}/acknowledge`); }
    else if (action === 'resolve') { if (a.status !== 'resolved') await send('POST', `/alerts/${id}/resolve`, extra.note ? { note: extra.note } : {}); }
    else await send('POST', `/alerts/${id}/assign`, { user_id: extra.userId ?? null });
  }
  await reload('alerts'); return ids.length;
}
export const setupProgress = () => ({ warehouse: db.warehouses.length > 0, location: db.locations.length > 0, product: db.products.length > 0, stock: db.warehouse_inventory.some(w => w.qty_on_hand > 0), machine: db.machines.length > 0, paired: db.machines.some(m => m.status === 'active'), loaded: db.slots.some(s => s.quantity_on_hand > 0), people: db.users.length > 1, firstMachine: db.machines[0]?.machine_code ?? null });
export const slotsOf = (mid: number) => db.slots.filter(s => s.machine_id === mid);
export const machineErrorsFor = (mid: number, slotId: number | null = null) => db.machine_errors.filter(e => e.machine_id === mid && (!slotId || e.slot_id === slotId)).slice(-20).reverse();
export const unreadAlerts = () => { const ids = scopeIds(); return db.alerts.filter(a => !a.read && a.status === 'open' && (!a.machine_id || ids.has(a.machine_id))); };

// ---------- reports ----------
export interface ReportTemplate { id: string; category: string; title: string; description: string; needs?: 'machine' | 'tax'; filters: ('machines' | 'payment' | 'user' | 'refilled_by')[] }
const RT = (category: string, rows: [string, string, string, ReportTemplate['needs']?, ReportTemplate['filters']?][]): ReportTemplate[] => rows.map(([id, title, description, needs, filters]) => ({ id, category, title, description, needs, filters: filters ?? ['machines', 'payment'] }));
export const REPORTS: ReportTemplate[] = [
  ...RT('Sales', [['sales-by-machine', 'Sales by machine', 'Revenue, orders and units per machine.'], ['sales-by-product', 'Sales by product', 'Units and revenue per product.'], ['sales-by-location', 'Sales by location', 'Revenue per site.'], ['sales-by-machine-days', 'Sales by machine (days)', 'Day-by-day revenue per machine.'], ['sales-by-product-days', 'Sales by product (days)', 'Day-by-day units per product.'], ['sales-by-location-days', 'Sales by location (days)', 'Day-by-day revenue per site.'], ['sales-by-machine-month', 'Sales by machine (month)', 'Monthly revenue per machine.'], ['sales-by-product-month', 'Sales by product (month)', 'Monthly units per product.'], ['sales-by-location-month', 'Sales by location (month)', 'Monthly revenue per site.'], ['machine-product-sales', 'Machine-wise product sales', 'Revenue per product inside each machine.', 'machine'], ['net-sales', 'Net sales', 'Gross sales minus refunds.'], ['machine-product-qty', 'Machine-wise product sales quantity', 'Units per product per machine.', 'machine']]),
  ...RT('Machine', [['machine-movement', 'Machine movement tracking', 'Status and connectivity changes (uptime).', undefined, ['machines']], ['machine-data-usage', 'Machine data usage', 'Heartbeats and sync activity per machine (simulated).', undefined, ['machines']]]),
  ...RT('Transactions & refunds', [['product-tax', 'Product tax details', 'GST per product — requires tax setup (G-12).', 'tax'], ['refund', 'Refund', 'Every refund with reason and status.'], ['transactions-log', 'Transactions log', 'Every order with payment status.'], ['combined-transactions', 'Combined transactions log', 'Orders, payments and refunds together.'], ['cogs', 'COGS', 'Cost of goods sold from receipt unit costs.'], ['machine-product-tax', 'Machine-wise product tax details', 'Requires tax setup (G-12).', 'tax'], ['transaction-taxes', 'Transaction taxes log', 'Requires tax setup (G-12).', 'tax'], ['refund-taxes', 'Refund taxes log', 'Requires tax setup (G-12).', 'tax']]),
  ...RT('Refilling', [['consolidated-refilling', 'Consolidated refilling data', 'All refill tasks in the range.', undefined, ['machines', 'refilled_by']], ['machine-refilling', 'Machine-wise refilling', 'Units loaded per machine.', undefined, ['machines', 'refilled_by']], ['machine-refilling-all', 'Machine-wise refilling (all slots)', 'Per-slot loading detail.', 'machine', ['machines', 'refilled_by']], ['stock-replenishment', 'Stock replenishment details', 'Issued, loaded, returned, damaged and missing.', undefined, ['machines', 'refilled_by']], ['planned-vs-actual', 'Planned vs actual refilling', 'Planned quantity against loaded quantity.', undefined, ['machines', 'refilled_by']]]),
  ...RT('Out of stock', [['out-of-stock-log', 'Out of stock log', 'Slots that ran empty.', undefined, ['machines']], ['product-out-of-stock', 'Product out of stock', 'Products that ran out, by machine count.', undefined, ['machines']]]),
];
export async function runReport(id: string, f: { range: Range; machineIds: number[]; payment: string; userId: number | null }) {
  if (id.startsWith('machine-movement') || id === 'machine-data-usage') await Promise.all(machineScope().map(m => machineExtras(m.id).catch(() => {})));
  const ids = f.machineIds.length ? new Set(f.machineIds) : scopeIds();
  const os = db.orders.filter(o => ids.has(o.machine_id) && Date.parse(o.created_at) >= f.range.from && Date.parse(o.created_at) <= f.range.to && isSale(o));
  let cols: string[] = [], rows: (string | number)[][] = [];
  const IST = 5.5 * 36e5, ist = (v: string) => new Date(Date.parse(v) + IST).toISOString().slice(0, 16).replace('T', ' ');   // India has no DST
  const inRange = (v: string | null) => !!v && Date.parse(v) >= f.range.from && Date.parse(v) <= f.range.to;
  const per = id.endsWith('-days') ? (v: string) => ist(v).slice(0, 10) : id.endsWith('-month') ? (v: string) => ist(v).slice(0, 7) : null;
  type Hit = [key: string, paise: number, units: number];
  /** Each order adds its amount to each key once; an order's lines split it between products. */
  const group = (name: string, hits: (o: T.Order) => Hit[]) => {
    const m = new Map<string, { k: string; p: string; rev: number; n: number; u: number }>();
    for (const o of os) {
      const seen = new Set<string>(), p = per ? per(o.created_at) : '';
      for (const [k, rev, u] of hits(o)) { const kk = `${k}|${p}`, v = m.get(kk) ?? { k, p, rev: 0, n: 0, u: 0 }; v.rev += rev; v.u += u; if (!seen.has(kk)) { v.n++; seen.add(kk); } m.set(kk, v); }
    }
    cols = [name, ...(per ? [id.endsWith('-days') ? 'Day' : 'Month'] : []), 'Orders', 'Units', 'Revenue'];
    rows = [...m.values()].sort((a, b) => a.p.localeCompare(b.p) || b.rev - a.rev).map(v => [v.k, ...(per ? [v.p] : []), v.n, v.u, inr(v.rev)]);
  };
  const byOrder = (key: (o: T.Order) => string) => (o: T.Order): Hit[] => [[key(o), o.total_paise, o.item_count]];
  const byLine = (key: (o: T.Order, i: T.OrderItem) => string) => (o: T.Order): Hit[] => o.items.map(i => [key(o, i), i.line_total_paise, i.quantity]);
  const mc = (o: T.Order) => L.machine(o.machine_id).machine_code, pn = (i: T.OrderItem) => L.product(i.product_id)?.name ?? 'Unknown product';
  const refunded = new Map<number, number>(); for (const r of db.refunds) if (r.status === 'processed') refunded.set(r.order_id, (refunded.get(r.order_id) ?? 0) + r.amount_paise);
  if (id.startsWith('sales-by-machine')) group('Machine', byOrder(mc));
  else if (id.startsWith('sales-by-product')) group('Product', byLine((_, i) => pn(i)));
  else if (id.startsWith('sales-by-location')) group('Location', byOrder(o => L.location(L.machine(o.machine_id).location_id).name));
  else if (id === 'machine-product-sales' || id === 'machine-product-qty') group('Machine · product', byLine((o, i) => `${mc(o)} · ${pn(i)}`));
  else if (id === 'net-sales') { cols = ['Machine', 'Gross', 'Refunded', 'Net']; const m = new Map<string, { g: number; r: number }>(); for (const o of os) { const v = m.get(mc(o)) ?? { g: 0, r: 0 }; v.g += o.total_paise; v.r += refunded.get(o.id) ?? 0; m.set(mc(o), v); } rows = [...m].sort((a, b) => b[1].g - b[1].r - (a[1].g - a[1].r)).map(([k, v]) => [k, inr(v.g), inr(v.r), inr(v.g - v.r)]); }
  else if (id === 'refund') { cols = ['Refund', 'Order', 'Amount', 'Reason', 'Status', 'Date']; rows = db.refunds.filter(r => { const o = db.orders.find(x => x.id === r.order_id); return o && ids.has(o.machine_id) && inRange(r.created_at); }).map(r => [r.refund_no, L.order(r.order_id).order_no, inr(r.amount_paise), r.reason, r.status, ist(r.created_at)]); }
  else if (id === 'combined-transactions') { cols = ['Order', 'Machine', 'Total', 'Payment', 'Refunded', 'Order status', 'Date']; rows = os.slice(-500).reverse().map(o => [o.order_no, mc(o), inr(o.total_paise), o.payments.at(-1)?.status ?? '—', inr(refundedAmount(o.id)), o.status, ist(o.created_at)]); }
  else if (id === 'transactions-log') { cols = ['Order', 'Machine', 'Items', 'Total', 'Status', 'Date']; rows = os.slice(-500).reverse().map(o => [o.order_no, mc(o), o.item_count, inr(o.total_paise), o.status, ist(o.created_at)]); }
  else if (id === 'cogs') { cols = ['Product', 'Units sold', 'Unit cost', 'COGS']; const m = new Map<number, number>(); os.forEach(o => o.items.forEach(i => m.set(i.product_id, (m.get(i.product_id) ?? 0) + i.dispensed_qty))); rows = [...m].map(([pid, u]) => { const c = db.receipts.flatMap(r => r.items).find(i => i.product_id === pid)?.unit_cost_paise ?? 0; return [L.product(pid)!.name, u, c ? inr(c) : '—', c ? inr(c * u) : 'No cost'] as (string | number)[]; }); }
  else if (id.includes('refill') || id === 'stock-replenishment' || id === 'planned-vs-actual') { cols = ['Task', 'Machine', 'Refiller', 'Planned', 'Issued', 'Loaded', 'Returned', 'Damaged', 'Missing', 'Completed']; rows = db.refill_tasks.filter(t => t.status === 'completed' && ids.has(t.machine_id) && (!f.userId || t.assigned_to === f.userId) && inRange(t.completed_at)).map(t => { const s = (k: keyof T.RefillItem) => t.items.reduce((a, i) => a + (i[k] as number), 0); return [t.task_no, L.machine(t.machine_id).machine_code, L.user(t.assigned_to)?.full_name ?? '', s('planned_qty'), s('issued_qty'), s('loaded_qty'), s('returned_qty'), s('damaged_qty'), s('missing_qty'), ist(t.completed_at!).slice(0, 10)]; }); }
  else if (id === 'machine-movement' || id === 'machine-data-usage') { cols = ['Machine', 'Status', 'Reason', 'Started', 'Ended']; rows = db.status_history.filter(h => ids.has(h.machine_id) && Date.parse(h.started_at) <= f.range.to && (!h.ended_at || Date.parse(h.ended_at) >= f.range.from)).slice(-400).reverse().map(h => [L.machine(h.machine_id).machine_code, h.status, h.reason, ist(h.started_at), h.ended_at ? ist(h.ended_at) : 'ongoing']); }
  else { cols = ['Machine', 'Slot', 'Product', 'Capacity']; rows = db.slots.filter(s => ids.has(s.machine_id) && s.product_id && s.quantity_on_hand === 0).map(s => [L.machine(s.machine_id).machine_code, s.slot_code, L.product(s.product_id)!.name, s.capacity]); }
  return wait({ cols, rows }, 700);
}
export async function listGenerated() { return wait([...db.generated_reports]); }
export async function listSchedules() { return wait([...db.scheduled_reports]); }
export async function requestReport(templateId: string, params: string, rows: number) {
  const r: T.GeneratedReport = { id: db.generated_reports.length + 1, report_no: `RPT-${3400 + db.generated_reports.length}`, template_id: templateId, params, requested_by: session.userId ?? 1, created_at: iso(now()), status: 'queued', rows };
  db.generated_reports.unshift(r); bump(); setTimeout(() => { r.status = 'ready'; bump(); }, 3000); return wait(r);
}
export async function saveSchedule(s: Omit<T.ScheduledReport, 'id' | 'created_at' | 'next_trigger'> & { id?: number }) {
  const next = iso(TODAY + (s.schedule === 'daily' ? 1 : s.schedule === 'weekly' ? 7 : 30) * DAY + 8 * HOUR);
  if (s.id) Object.assign(db.scheduled_reports.find(x => x.id === s.id)!, s, { next_trigger: next }); else db.scheduled_reports.unshift({ ...s, id: db.scheduled_reports.length + 1, created_at: iso(now()), next_trigger: next } as T.ScheduledReport);
  audit('report.scheduled', 'scheduled_report', s.template_id); bump(); return wait(true);
}

// ---------- warehouses, users, roles ----------
export async function listWarehouses() { return warehousesForUser().map(w => ({ ...w, machines: db.machines.filter(m => m.warehouse_id === w.id).length, units: db.warehouse_inventory.filter(i => i.warehouse_id === w.id).reduce((a, i) => a + i.qty_on_hand, 0), value: db.warehouse_inventory.filter(i => i.warehouse_id === w.id).reduce((a, i) => a + i.qty_on_hand * (L.product(i.product_id)?.mrp_paise ?? 0), 0), managers: db.users.filter(u => u.role === 'warehouse_manager' && u.warehouse_ids.includes(w.id)) })); }
export async function saveWarehouse(w: Omit<T.Warehouse, 'id' | 'created_at'> & { id?: number }) {
  const { id, ...f } = w; const b = body(f, !!id);
  if (id) await send('PATCH', `/warehouses/${id}`, b); else { delete b.status; await send('POST', '/warehouses', b); }
  await reload('warehouses'); return true;
}
export const warehouseCodeTaken = (c: string, except?: number) => db.warehouses.some(w => w.code.toLowerCase() === c.toLowerCase() && w.id !== except);
export async function assignManagers(wid: number, userIds: number[]) {
  for (const u of db.users.filter(x => x.role === 'warehouse_manager')) { const has = u.warehouse_ids.includes(wid), want = userIds.includes(u.id); if (has !== want) await send('PUT', `/users/${u.id}/warehouses`, { warehouse_ids: want ? [...u.warehouse_ids, wid] : u.warehouse_ids.filter(x => x !== wid) }); }
  await reload('users'); return true;
}
export async function listUsers() { return db.users.map(u => ({ ...u })); }
export const emailTaken = (e: string, except?: number) => db.users.some(u => u.email.toLowerCase() === e.toLowerCase() && u.id !== except);
/** New users get a one-time password (email login) and/or a machine PIN (refiller code); both are shown once. */
export async function saveUser(u: Omit<T.User, 'id' | 'created_at' | 'last_login_at' | 'pin_failed_attempts' | 'pin_locked_until' | 'tint'> & { id?: number }): Promise<{ one_time_password: string | null; machine_pin: string | null }> {
  const f = { full_name: u.full_name, email: u.email, refiller_code: u.refiller_code ?? '', phone: u.phone, role: u.role };
  let id = u.id, out = { one_time_password: null as string | null, machine_pin: null as string | null };
  if (id) await send('PATCH', `/users/${id}`, body({ ...f, status: u.status }, true));
  else { const r = await send('POST', '/users', body(f, false)); id = r.user.id; out = { one_time_password: r.one_time_password, machine_pin: r.machine_pin }; }
  const cur = db.users.find(x => x.id === id), same = (a: number[] = [], b: number[] = []) => [...a].sort().join() === [...b].sort().join();
  if (!same(cur?.warehouse_ids, u.warehouse_ids)) await send('PUT', `/users/${id}/warehouses`, { warehouse_ids: u.warehouse_ids });
  if (!same(cur?.machine_ids, u.machine_ids)) await send('PUT', `/users/${id}/machines`, { machine_ids: u.machine_ids });
  await reload('users'); return out;
}
export async function resetRefillerPin(id: number) { const r = await send('POST', `/users/${id}/reset-pin`); await reload('users'); return String(r.machine_pin); }
export async function resetUserPassword(id: number) { const r = await send('POST', `/users/${id}/reset-password`); await reload('users'); return String(r.one_time_password); }
export async function revokeSession(id: string) { const s = db.sessions.find(x => x.id === id)!; await send('DELETE', s.user_id === session.userId ? `/me/sessions/${id}` : `/users/${s.user_id}/sessions/${id}`); await reload('users'); return true; }
export const sessionsOf = (uid: number) => db.sessions.filter(s => s.user_id === uid);
export async function setRolePermissions(role: T.RoleCode, perms: string[]) { const r = db.roles.find(x => x.code === role)!; await send('PUT', `/roles/${r.id}/permissions`, { permissions: perms }); await reload('roles'); return true; }
/** People who can be given a refill task: active users whose role has refills.perform (Refillers, and by default Administrators). */
export const refillPeople = () => db.users.filter(u => u.status === 'active' && (db.role_permissions[u.role] ?? []).includes('refills.perform'));
export const rolePerms = (r: T.RoleCode) => db.role_permissions[r];
export const permissions = () => db.permissions;

// ---------- app updates ----------
export async function listReleases() { return wait({ releases: [...db.releases].reverse(), rollouts: [...db.rollouts].reverse() }); }
export async function createRelease(r: { version_name: string; version_code: number; size_bytes: number; release_notes: string }) { if (db.releases.some(x => x.version_name === r.version_name || x.version_code === r.version_code)) throw new Error('Version name and code must be unique.'); db.releases.push({ ...r, id: db.releases.length + 1, checksum_sha256: rid(32).toLowerCase() + rid(32).toLowerCase(), status: 'draft', created_by: session.userId ?? 1, created_at: iso(now()) }); audit('release.uploaded', 'app_release', r.version_name); bump(); return wait(true); }
export async function setReleaseStatus(id: number, status: T.AppRelease['status']) { const r = db.releases.find(x => x.id === id)!; r.status = status; audit(`release.${status}`, 'app_release', r.version_name); bump(); return wait(true); }
export function rolloutTargets(type: T.Rollout['target_type'], id: number | null) { const sel = db.machines.filter(m => m.status !== 'new' && m.status !== 'retired'); return type === 'all' ? sel : type === 'group' ? sel.filter(m => db.groups.find(g => g.id === id)?.machine_ids.includes(m.id)) : type === 'warehouse' ? sel.filter(m => m.warehouse_id === id) : sel.filter(m => m.id === id); }
export async function startRollout(release_id: number, target_type: T.Rollout['target_type'], target_id: number | null) {
  const ms = rolloutTargets(target_type, target_id);
  const r: T.Rollout = { id: db.rollouts.length + 1, release_id, target_type, target_id, status: 'active', started_by: session.userId ?? 1, started_at: iso(now()), updates: ms.map(m => ({ machine_id: m.id, status: 'pending', error_message: null })) };
  db.rollouts.push(r); audit('rollout.started', 'app_rollout', String(r.id), null, { machines: ms.length }); bump(); return wait(r);
}
export async function setRolloutStatus(id: number, status: T.Rollout['status']) { db.rollouts.find(x => x.id === id)!.status = status; audit(`rollout.${status}`, 'app_rollout', String(id)); bump(); return wait(true); }

// ---------- settings, audit, profile ----------
export async function saveSettings(vals: Record<string, string | number>) { for (const [k, v] of Object.entries(vals)) { const s = db.settings.find(x => x.key === k)!; if (s.value !== v) { audit('setting.updated', 'system_setting', k, { value: s.value }, { value: v }); s.value = v; s.updated_by = session.userId; s.updated_at = iso(now()); } } bump(); return wait(true); }
export async function listAudit() { return wait(db.audit); }
export async function updateProfile(p: { full_name: string; phone: string }) { const r = await send('PATCH', '/me', body(p, true)); Object.assign(me()!, { full_name: r.full_name, phone: r.phone ?? '' }); await reload('users'); return me()!; }
/** Ends every session, this one included: the caller sends the user to the login page. */
export async function changePassword(current_password: string, new_password: string) { await send('POST', '/me/password', { current_password, new_password }); return true; }
// ---------- alerts raised by events (dedupe by key) ----------

export async function simulateSale(_mid: number, _slotId: number, _qty: number, _result: 'success' | 'failed' | 'unknown'): Promise<T.Order> {
  throw new Error('Sales come from the machines. Test sales are no longer made from the dashboard.');
}
// ---------- background progress for user-started OTA rollouts (simulated) ----------
let timer: number | null = null;
export function startSimulation() {
  if (timer) return;
  timer = window.setInterval(() => {
    let changed = false;
    for (const r of db.rollouts.filter(x => x.status === 'active')) { for (const u of r.updates) if (u.status === 'pending' && Math.random() < 0.3) { u.status = 'downloading'; changed = true; } else if (u.status === 'downloading' && Math.random() < 0.4) { changed = true; u.status = Math.random() < 0.08 ? 'failed' : 'installed'; if (u.status === 'installed') L.machine(u.machine_id).app_version = db.releases.find(x => x.id === r.release_id)!.version_name; else u.error_message = 'Checksum mismatch'; } if (r.updates.every(u => u.status === 'installed' || u.status === 'failed')) r.status = 'completed'; }
    if (changed) bump();
  }, 15000);
}
export const liveFeed = { get on() { return timer != null; }, stop() { if (timer) clearInterval(timer); timer = null; } };
export { NOW, TODAY, DAY, HOUR, MIN };
