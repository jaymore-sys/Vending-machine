// Mock API — the single boundary between UI and data (G-31). Replace bodies with fetch() later; signatures stay.
// Every function is async with simulated latency so loading states are real. "Simulated" effects are marked in the UI.
// LIVE: sign-in, session and the signed-in user (role, permissions, access scope) come from the real API (data/auth.ts).
// MOCK: every other module below still reads and writes the browser demo data until its endpoints are published.
import { db, bump, NOW, TODAY, iso, nextSeq, MS, resetDemo as reset } from './db';
import type * as T from './types';
import { inr } from '../lib/format';
import type { AuthScope, AuthUser } from './auth';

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
export function machineScope(): T.Machine[] {
  const u = me(); if (!u) return [];
  let ms = db.machines;
  if (!u.scope.all) ms = ms.filter(m => u.machine_ids.includes(m.id) || u.warehouse_ids.includes(m.warehouse_id));
  if (session.warehouseId) ms = ms.filter(m => m.warehouse_id === session.warehouseId);
  return ms;
}
export const warehousesForUser = () => { const u = me(); if (!u) return []; return u.scope.all ? db.warehouses : db.warehouses.filter(w => u.warehouse_ids.includes(w.id) || db.machines.some(m => m.warehouse_id === w.id && u.machine_ids.includes(m.id))); };
const scopeIds = () => new Set(machineScope().map(m => m.id));
const whScope = () => (session.warehouseId ? [session.warehouseId] : warehousesForUser().map(w => w.id));

function audit(action: string, entity_type: string, entity_id: string | number, old_values: Record<string, unknown> | null = null, new_values: Record<string, unknown> | null = null, reason: string | null = null) {
  db.audit.unshift({ id: db.audit.length + 1, actor_user_id: session.userId, actor_machine_id: null, action, entity_type, entity_id: String(entity_id), old_values, new_values, reason, ip_address: '49.36.10.24', created_at: iso(now()) });
}
function ledger(e: Omit<T.Ledger, 'id' | 'created_at' | 'user_id'> & { user_id?: number | null }) { db.ledger.unshift({ id: db.ledger.length + 1, created_at: iso(now()), user_id: session.userId, ...e }); }

// ---------- lookups ----------
export const L = {
  machine: (id: number) => db.machines.find(m => m.id === id)!,
  machineByCode: (c: string) => db.machines.find(m => m.machine_code === c),
  product: (id: number | null) => (id ? db.products.find(p => p.id === id) ?? null : null),
  user: (id: number | null) => (id ? db.users.find(u => u.id === id) ?? null : null),
  warehouse: (id: number) => db.warehouses.find(w => w.id === id)!,
  location: (id: number) => db.locations.find(l => l.id === id)!,
  model: (id: number) => db.models.find(m => m.id === id)!,
  batch: (id: number | null) => (id ? db.batches.find(b => b.id === id) ?? null : null),
  brand: (id: number) => db.brands.find(b => b.id === id)!,
  category: (id: number) => db.categories.find(c => c.id === id)!,
  slot: (id: number) => db.slots[id - 1],
  order: (id: number) => db.orders[id - 1],
  groupsOf: (mid: number) => db.groups.filter(g => g.machine_ids.includes(mid)),
};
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
  const m = L.machineByCode(code); if (!m || !scopeIds().has(m.id)) return wait(null);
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
const pinCode = () => String(Math.floor(100000 + Math.random() * 900000));
function newPin(mid: number) {
  db.pairing_codes.filter(p => p.machine_id === mid && p.status === 'active').forEach(p => p.status = 'cancelled');
  const hrs = Number(all.setting('pairing_pin_expiry_hours') ?? 24);
  const p: T.PairingCode = { id: db.pairing_codes.length + 1, machine_id: mid, code: pinCode(), created_by: session.userId ?? 1, created_at: iso(now()), expires_at: iso(now() + hrs * HOUR), used_at: null, failed_attempts: 0, status: 'active' };
  db.pairing_codes.push(p); return p;
}
export type MachineInput = Pick<T.Machine, 'name' | 'machine_code' | 'serial_number' | 'model_id' | 'warehouse_id' | 'location_id' | 'working_start_time' | 'working_end_time' | 'refill_window_start' | 'refill_window_end'> & { installed_at: string | null; group_ids: number[]; capacities?: Record<number, number>; usable?: Record<number, boolean> };
export const codeTaken = (code: string, exceptId?: number) => db.machines.some(m => m.machine_code.toLowerCase() === code.toLowerCase() && m.id !== exceptId);
export const serialTaken = (s: string, exceptId?: number) => db.machines.some(m => m.serial_number.toLowerCase() === s.toLowerCase() && m.id !== exceptId);
export const suggestCode = () => `VM-${String(Math.max(0, ...db.machines.map(m => +m.machine_code.slice(3) || 0)) + 1).padStart(4, '0')}`;
export async function createMachine(i: MachineInput) {
  const model = L.model(i.model_id), id = db.machines.length + 1;
  const m: T.Machine = { id, machine_code: i.machine_code, name: i.name, serial_number: i.serial_number, model_id: i.model_id, warehouse_id: i.warehouse_id, location_id: i.location_id, status: 'new', connectivity: 'offline', last_seen_at: null, installed_at: i.installed_at, working_start_time: i.working_start_time, working_end_time: i.working_end_time, refill_window_start: i.refill_window_start, refill_window_end: i.refill_window_end, app_version: '—', config_version: 1, current_temperature_c: null, temperature_read_at: null, target_temperature_c: model.kind === 'snack' ? null : 6, kiosk_mode_state: 'locked', service_mode_active: false, created_at: iso(now()) };
  db.machines.push(m);
  for (const ls of model.layout) db.slots.push({ id: db.slots.length + 1, machine_id: id, tray_no: ls.tray_no, slot_no: ls.slot_no, slot_code: String(ls.tray_no * 10 + ((ls.slot_no - 1) % 8) + 1), slot_type: ls.slot_type, product_id: null, capacity: i.capacities?.[ls.slot_no] ?? ls.default_capacity, quantity_on_hand: 0, selling_price_paise: 0, is_visible: i.usable?.[ls.slot_no] ?? ls.is_usable, is_enabled: i.usable?.[ls.slot_no] ?? ls.is_usable, status: 'ok', consecutive_failures: 0, stock_verified: true, version: 1, batches: [] });
  for (const g of db.groups) if (i.group_ids.includes(g.id)) g.machine_ids.push(id);
  const u = me(); if (u && !u.scope.all) u.machine_ids.push(id);
  const pin = newPin(id);
  audit('machine.created', 'machine', m.machine_code, null, { name: m.name, model: model.name });
  bump(); return wait({ machine: m, pin });
}
export async function createMachines(n: number, base: Omit<MachineInput, 'name' | 'machine_code' | 'serial_number'>) {
  const out: T.Machine[] = [];
  for (let k = 0; k < n; k++) { const code = suggestCode(); const r = await createMachine({ ...base, name: `${L.location(base.location_id).name} — Unit ${k + 1}`, machine_code: code, serial_number: `PENDING-${code}` }); out.push(r.machine); }
  return out;
}
export async function updateMachine(id: number, patch: Partial<T.Machine>, groupIds?: number[]) {
  const m = L.machine(id), old: Record<string, unknown> = {}; for (const k of Object.keys(patch)) old[k] = (m as unknown as Record<string, unknown>)[k];
  Object.assign(m, patch);
  if (groupIds) for (const g of db.groups) { g.machine_ids = g.machine_ids.filter(x => x !== id); if (groupIds.includes(g.id)) g.machine_ids.push(id); }
  audit('machine.updated', 'machine', m.machine_code, old, patch as Record<string, unknown>); bump(); return wait(m);
}
export async function setMachineStatus(ids: number[], status: T.MachineStatus, reason: string) {
  for (const id of ids) { const m = L.machine(id); const old = m.status; m.status = status; db.status_history.push({ id: db.status_history.length + 1, machine_id: id, status: status === 'active' ? 'online' : status === 'maintenance' ? 'maintenance' : 'out_of_service', reason, started_at: iso(now()), ended_at: null }); audit(status === 'active' ? 'machine.activated' : 'machine.suspended', 'machine', m.machine_code, { status: old }, { status }, reason); }
  bump(); return wait(ids.length);
}
export async function generatePin(mid: number) { const p = newPin(mid); audit('pairing.generated', 'machine', L.machine(mid).machine_code); bump(); return wait(p); }
/** Simulated: what the screen app would do when the technician types the PIN (WF §2 steps 4–7). */
export async function simulatePairing(mid: number, code: string): Promise<{ ok: boolean; message: string }> {
  const p = [...db.pairing_codes].reverse().find(x => x.machine_id === mid && x.status === 'active');
  await wait(null, 700);
  if (!p) return { ok: false, message: 'No active PIN — generate a new one.' };
  if (Date.parse(p.expires_at) < now()) { p.status = 'expired'; bump(); return { ok: false, message: 'PIN expired — generate a new one.' }; }
  if (p.code !== code) { p.failed_attempts++; if (p.failed_attempts >= 5) p.status = 'cancelled'; bump(); return { ok: false, message: p.status === 'cancelled' ? 'Too many wrong tries — PIN locked. Generate a new one.' : `Wrong PIN (${5 - p.failed_attempts} tries left).` }; }
  const m = L.machine(mid);
  db.devices.filter(d => d.machine_id === mid && d.status === 'active').forEach(d => { d.status = 'revoked'; d.revoked_at = iso(now()); });
  const d: T.Device = { id: db.devices.length + 1, machine_id: mid, device_uid: `dev-${rid(10).toLowerCase()}`, device_model: 'Lenovo Tab M10', os_version: 'Android 14', status: 'active', paired_at: iso(now()), revoked_at: null, last_seen_at: iso(now()) };
  db.devices.push(d); p.status = 'used'; p.used_at = iso(now());
  Object.assign(m, { connectivity: 'online', last_seen_at: iso(now()), app_version: '2.3.1', status: m.status === 'new' ? 'active' : m.status, installed_at: m.installed_at ?? iso(now()).slice(0, 10) });
  db.config_versions.push({ id: db.config_versions.length + 1, machine_id: mid, version_no: m.config_version, changed_by: session.userId ?? 1, change_note: 'Initial setup downloaded', created_at: iso(now()), acknowledged_at: iso(now() + 3000), slot_count: db.slots.filter(s => s.machine_id === mid).length });
  db.status_history.push({ id: db.status_history.length + 1, machine_id: mid, status: 'online', reason: 'Device paired', started_at: iso(now()), ended_at: null });
  audit('device.paired', 'machine', m.machine_code, null, { device: d.device_uid }); bump();
  return { ok: true, message: `${m.machine_code} paired and online.` };
}
export async function revokeDevice(mid: number) { db.devices.filter(d => d.machine_id === mid && d.status === 'active').forEach(d => { d.status = 'revoked'; d.revoked_at = iso(now()); }); const m = L.machine(mid); m.connectivity = 'offline'; audit('device.revoked', 'machine', m.machine_code); const p = newPin(mid); bump(); return wait(p); }

const CMD_LABEL: Record<T.CommandType, string> = { sync_config: 'Sync config', maintenance_on: 'Maintenance mode', set_temperature: 'Set temperature', restart_app: 'Restart app', upload_logs: 'Upload logs', motor_home: 'Motor home', test_dispense: 'Test dispense' };
export const commandLabel = (t: T.CommandType) => CMD_LABEL[t];
/** Simulated command lifecycle (D7): pending → delivered → done/failed. */
export async function issueCommand(mid: number, type: T.CommandType, payload: Record<string, unknown> = {}) {
  const m = L.machine(mid);
  const c: T.Command = { id: rid(16).toLowerCase(), machine_id: mid, command_type: type, payload, status: 'pending', issued_by: session.userId ?? 1, issued_at: iso(now()), delivered_at: null, completed_at: null, result: null };
  db.commands.unshift(c); audit('command.issued', 'machine', m.machine_code, null, { command: type, ...payload }); bump();
  const offline = m.connectivity === 'offline';
  setTimeout(() => { if (offline) { c.status = 'expired'; c.result = 'Machine offline — not delivered'; bump(); return; } c.status = 'delivered'; c.delivered_at = iso(now()); bump(); }, 900);
  if (!offline) setTimeout(() => {
    const fail = type === 'test_dispense' && Math.random() < 0.15;
    c.status = fail ? 'failed' : 'done'; c.completed_at = iso(now()); c.result = fail ? 'Motor did not reach home' : 'OK';
    if (!fail && type === 'set_temperature') { m.target_temperature_c = payload.target_c as number; m.target_temperature_set_by = session.userId; }
    if (!fail && type === 'maintenance_on') m.status = 'maintenance';
    if (!fail && type === 'sync_config') { const v = db.config_versions.filter(x => x.machine_id === mid).sort((a, b) => b.version_no - a.version_no)[0]; if (v) v.acknowledged_at = iso(now()); }
    if (!fail && type === 'test_dispense') { const s = L.slot(payload.slot_id as number); if (s && s.quantity_on_hand > 0) { s.quantity_on_hand--; if (s.batches[0]) s.batches[0].quantity = Math.max(0, s.batches[0].quantity - 1); ledger({ movement_type: 'TEST_DISPENSE', product_id: s.product_id!, batch_id: s.batches[0]?.batch_id ?? null, quantity: 1, from: { kind: 'slot', id: s.id }, to: null, balance_after: s.quantity_on_hand, reference_type: 'command', reference_id: c.id, machine_id: mid }); } }
    bump();
  }, 2200);
  return wait(c, 200);
}
export async function issueServiceCode(mid: number, purpose: T.ServiceCode['purpose'], userId: number | null) {
  const mins = Number(all.setting('service_code_expiry_minutes') ?? 120);
  const c: T.ServiceCode = { id: db.service_codes.length + 1, machine_id: mid, code: String(Math.floor(1e7 + Math.random() * 9e7)), purpose, issued_to_user_id: userId, issued_by: session.userId ?? 1, issued_at: iso(now()), expires_at: iso(now() + mins * MIN), used_at: null, revoked_at: null };
  db.service_codes.unshift(c); audit('service_code.issued', 'machine', L.machine(mid).machine_code, null, { purpose }); bump(); return wait(c);
}
export async function revokeServiceCode(id: number) { const c = db.service_codes.find(x => x.id === id)!; c.revoked_at = iso(now()); audit('service_code.revoked', 'machine', L.machine(c.machine_id).machine_code); bump(); return wait(c); }

// ---------- slots / planogram ----------
export type SlotDraft = Pick<T.Slot, 'product_id' | 'capacity' | 'selling_price_paise' | 'is_visible' | 'is_enabled'>;
export function validateSlot(d: SlotDraft): string | null {
  if (d.capacity < 1) return 'Capacity must be at least 1.';
  if (d.product_id) { const p = L.product(d.product_id)!; if (d.selling_price_paise <= 0) return 'Enter a selling price.'; if (d.selling_price_paise > p.mrp_paise) return `Price can't be above MRP (${inr(p.mrp_paise)}).`; }
  return null;
}
export async function saveSlots(mid: number, drafts: Record<number, SlotDraft>, note: string) {
  const m = L.machine(mid);
  for (const [sid, d] of Object.entries(drafts)) {
    const s = L.slot(+sid), old = { product_id: s.product_id, price: s.selling_price_paise, capacity: s.capacity };
    if (d.selling_price_paise !== s.selling_price_paise && d.product_id) db.price_history.push({ id: db.price_history.length + 1, product_id: d.product_id, machine_slot_id: s.id, mrp_paise: L.product(d.product_id)!.mrp_paise, selling_price_paise: d.selling_price_paise, effective_from: iso(now()), changed_by: session.userId ?? 1, reason: note || 'Slot price change' });
    if (d.product_id !== s.product_id && s.quantity_on_hand > 0) { ledger({ movement_type: 'REMOVED_FROM_MACHINE', product_id: s.product_id!, batch_id: s.batches[0]?.batch_id ?? null, quantity: s.quantity_on_hand, from: { kind: 'slot', id: s.id }, to: { kind: 'warehouse', id: m.warehouse_id }, balance_after: 0, reference_type: 'planogram', reference_id: m.machine_code, machine_id: mid }); s.quantity_on_hand = 0; s.batches = []; }
    Object.assign(s, d, { version: s.version + 1, quantity_on_hand: Math.min(s.quantity_on_hand, d.capacity) });
    audit('slot.updated', 'machine_slot', `${m.machine_code}/${s.slot_code}`, old, { product_id: d.product_id, price: d.selling_price_paise, capacity: d.capacity });
  }
  m.config_version++;
  db.config_versions.push({ id: db.config_versions.length + 1, machine_id: mid, version_no: m.config_version, changed_by: session.userId ?? 1, change_note: note || 'Planogram updated', created_at: iso(now()), acknowledged_at: null, slot_count: db.slots.filter(s => s.machine_id === mid).length });
  audit('config.published', 'machine', m.machine_code, null, { version: m.config_version });
  bump();
  await issueCommand(mid, 'sync_config', { version: m.config_version });
  return m.config_version;
}
export async function copyPlanogram(fromMid: number, toMid: number) {
  const src = db.slots.filter(s => s.machine_id === fromMid), dst = db.slots.filter(s => s.machine_id === toMid);
  const drafts: Record<number, SlotDraft> = {};
  dst.forEach((s, i) => { const f = src[i]; if (f) drafts[s.id] = { product_id: f.product_id, capacity: f.capacity, selling_price_paise: f.selling_price_paise, is_visible: f.is_visible, is_enabled: f.is_enabled }; });
  return wait(drafts);
}
export async function resetSlotFailures(sid: number) { const s = L.slot(sid); s.consecutive_failures = 0; s.status = 'ok'; db.alerts.filter(a => a.slot_id === sid && a.status !== 'resolved').forEach(a => { a.status = 'resolved'; a.resolved_at = iso(now()); a.resolved_by = session.userId; a.resolution_note = 'Slot failures reset'; }); audit('slot.failures_reset', 'machine_slot', `${L.machine(s.machine_id).machine_code}/${s.slot_code}`); bump(); return wait(s); }
export async function markVerified(sid: number) { const s = L.slot(sid); s.stock_verified = true; audit('slot.stock_verified', 'machine_slot', `${L.machine(s.machine_id).machine_code}/${s.slot_code}`); bump(); return wait(s); }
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
export async function liveInventoryUpdate(mid: number, target: Record<number, number>, source: { kind: 'warehouse' | 'user'; id: number }) {
  const m = L.machine(mid); const items: T.RefillItem[] = []; const reductions: number[] = [];
  for (const [sid, q] of Object.entries(target)) {
    const s = L.slot(+sid); const diff = q - s.quantity_on_hand; if (!diff || !s.product_id) continue;
    if (diff < 0) { reductions.push(s.id); db.adjustments.unshift({ id: db.adjustments.length + 1, adjustment_no: `ADJ-${nextSeq('adjustment')}`, warehouse_id: null, machine_slot_id: s.id, product_id: s.product_id, batch_id: s.batches[0]?.batch_id ?? null, qty_change: diff, reason: 'count_mismatch', note: 'From live inventory', status: 'pending', requested_by: session.userId ?? 1, approved_by: null, created_at: iso(now()), approved_at: null }); continue; }
    const batch = db.batches.filter(b => b.product_id === s.product_id).sort((a, b) => a.expiry_date.localeCompare(b.expiry_date))[0];
    const pool = source.kind === 'warehouse' ? db.warehouse_inventory.find(w => w.warehouse_id === source.id && w.product_id === s.product_id && w.qty_on_hand >= diff) : db.refiller_inventory.find(r => r.user_id === source.id && r.product_id === s.product_id && r.qty_on_hand >= diff);
    if (!pool) throw new Error(`Not enough ${L.product(s.product_id)!.name} at the selected stock location.`);
    pool.qty_on_hand -= diff; s.quantity_on_hand = q; const sb = s.batches.find(b => b.batch_id === pool.batch_id); if (sb) sb.quantity += diff; else s.batches.push({ batch_id: pool.batch_id ?? batch.id, quantity: diff });
    items.push({ id: Date.now() + s.id, machine_slot_id: s.id, product_id: s.product_id, batch_id: pool.batch_id, planned_qty: diff, issued_qty: diff, loaded_qty: diff, returned_qty: 0, damaged_qty: 0, missing_qty: 0 });
    ledger({ movement_type: 'REFILL', product_id: s.product_id, batch_id: pool.batch_id, quantity: diff, from: source, to: { kind: 'slot', id: s.id }, balance_after: q, reference_type: 'live_inventory', reference_id: m.machine_code, machine_id: mid });
  }
  if (items.length) db.refill_tasks.unshift({ id: db.refill_tasks.length + 1, task_no: `RT-${nextSeq('refill')}`, machine_id: mid, warehouse_id: m.warehouse_id, assigned_to: session.userId ?? 1, created_by: session.userId ?? 1, type: 'urgent', source: 'dashboard', status: 'completed', scheduled_for: iso(now()), started_at: iso(now()), completed_at: iso(now()), cancelled_reason: null, created_at: iso(now()), items });
  audit('inventory.updated', 'machine', m.machine_code, null, { loaded: items.length, adjustments: reductions.length }); bump();
  return wait({ loaded: items.reduce((a, i) => a + i.loaded_qty, 0), adjustments: reductions.length });
}


// ---------- machine activities (P06): audit + status changes + commands, newest first ----------
export interface Activity { id: string; at: string; machine_id: number; title: string; description: string; actor: string; platform: 'dashboard' | 'machine app'; type: 'change' | 'status' | 'command' | 'error' }
export async function listMachineActivity() {
  const ids = scopeIds(); const out: Activity[] = []; const byCode = new Map(db.machines.map(m => [m.machine_code, m.id]));
  for (const a of db.audit) { const mid = byCode.get(a.entity_id.split('/')[0]); if (mid && ids.has(mid)) out.push({ id: `a${a.id}`, at: a.created_at, machine_id: mid, title: a.action.replace(/[._]/g, ' ').replace(/^\w/, c => c.toUpperCase()), description: [a.entity_id.includes('/') ? `Slot ${a.entity_id.split('/')[1]}` : '', a.reason ?? '', a.new_values ? Object.entries(a.new_values).map(([k, v]) => `${k}: ${v}`).join(', ') : ''].filter(Boolean).join(' · '), actor: L.user(a.actor_user_id)?.full_name ?? 'System', platform: 'dashboard', type: 'change' }); }
  for (const h of db.status_history.slice(-1500)) if (ids.has(h.machine_id)) out.push({ id: `h${h.id}`, at: h.started_at, machine_id: h.machine_id, title: `Went ${h.status.replace('_', ' ')}`, description: h.reason, actor: 'Machine', platform: 'machine app', type: 'status' });
  for (const c of db.commands) if (ids.has(c.machine_id)) out.push({ id: `c${c.id}`, at: c.issued_at, machine_id: c.machine_id, title: `${CMD_LABEL[c.command_type]} — ${c.status}`, description: c.result ?? 'Waiting for machine', actor: L.user(c.issued_by)?.full_name ?? 'System', platform: 'dashboard', type: 'command' });
  for (const e of db.machine_errors.slice(-800)) if (ids.has(e.machine_id)) out.push({ id: `e${e.id}`, at: e.occurred_at, machine_id: e.machine_id, title: e.error_code, description: e.error_message, actor: 'Machine', platform: 'machine app', type: 'error' });
  return wait(out.sort((a, b) => b.at.localeCompare(a.at)));
}

// ---------- groups, locations, models ----------
export async function saveGroup(g: Partial<T.MachineGroup> & { name: string; description: string; machine_ids: number[] }) {
  if (g.id) Object.assign(db.groups.find(x => x.id === g.id)!, g); else db.groups.push({ id: db.groups.length + 1, created_at: iso(now()), ...g } as T.MachineGroup);
  audit(g.id ? 'group.updated' : 'group.created', 'machine_group', g.name); bump(); return wait(true);
}
export async function saveLocation(l: Omit<T.Location, 'id'> & { id?: number }) { if (l.id) Object.assign(db.locations.find(x => x.id === l.id)!, l); else db.locations.push({ ...l, id: db.locations.length + 1 }); audit(l.id ? 'location.updated' : 'location.created', 'location', l.name); bump(); return wait(true); }
export async function saveModel(mo: Omit<T.MachineModel, 'id'> & { id?: number }) { if (mo.id) Object.assign(db.models.find(x => x.id === mo.id)!, mo); else db.models.push({ ...mo, id: db.models.length + 1 }); audit(mo.id ? 'model.updated' : 'model.created', 'machine_model', mo.name); bump(); return wait(true); }

// ---------- refills ----------
export async function listRefills() { const ids = scopeIds(); const u = me(); return wait(db.refill_tasks.filter(t => ids.has(t.machine_id) && (u?.role !== 'refiller' || t.assigned_to === u.id))); }
export function suggestRefill(mid: number) { return db.slots.filter(s => s.machine_id === mid && s.product_id && s.status === 'ok' && s.quantity_on_hand < s.capacity * 0.6).map(s => ({ slot: s, qty: s.capacity - s.quantity_on_hand })); }
export async function createRefill(i: { machine_id: number; assigned_to: number; type: T.RefillTask['type']; scheduled_for: string; items: { slot_id: number; qty: number }[] }) {
  const m = L.machine(i.machine_id);
  const t: T.RefillTask = { id: db.refill_tasks.length + 1, task_no: `RT-${nextSeq('refill')}`, machine_id: m.id, warehouse_id: m.warehouse_id, assigned_to: i.assigned_to, created_by: session.userId ?? 1, type: i.type, source: 'dashboard', status: 'planned', scheduled_for: i.scheduled_for, started_at: null, completed_at: null, cancelled_reason: null, created_at: iso(now()), items: i.items.map((x, k) => { const s = L.slot(x.slot_id); const b = db.batches.filter(bb => bb.product_id === s.product_id).sort((a, c) => a.expiry_date.localeCompare(c.expiry_date))[0]; return { id: now() + k, machine_slot_id: s.id, product_id: s.product_id!, batch_id: b?.id ?? null, planned_qty: x.qty, issued_qty: 0, loaded_qty: 0, returned_qty: 0, damaged_qty: 0, missing_qty: 0 }; }) };
  db.refill_tasks.unshift(t); audit('refill.created', 'refill_task', t.task_no, null, { machine: m.machine_code, items: t.items.length }); bump(); return wait(t);
}
const balanced = (it: T.RefillItem) => it.issued_qty === it.loaded_qty + it.returned_qty + it.damaged_qty + it.missing_qty;
export const refillBalanced = (t: T.RefillTask) => t.items.every(balanced);
export async function issueRefill(id: number, issued: Record<number, number>) {
  const t = db.refill_tasks.find(x => x.id === id)!;
  for (const it of t.items) {
    const q = issued[it.id] ?? it.planned_qty; it.issued_qty = q; if (!q) continue;
    const inv = db.warehouse_inventory.filter(w => w.warehouse_id === t.warehouse_id && w.product_id === it.product_id && w.qty_on_hand > 0).sort((a, b) => (L.batch(a.batch_id)?.expiry_date ?? '').localeCompare(L.batch(b.batch_id)?.expiry_date ?? ''))[0];
    if (inv) { inv.qty_on_hand = Math.max(0, inv.qty_on_hand - q); it.batch_id = inv.batch_id; }
    const ri = db.refiller_inventory.find(r => r.user_id === t.assigned_to && r.product_id === it.product_id && r.batch_id === it.batch_id);
    if (ri) ri.qty_on_hand += q; else db.refiller_inventory.push({ id: db.refiller_inventory.length + 1, user_id: t.assigned_to, product_id: it.product_id, batch_id: it.batch_id ?? 0, qty_on_hand: q, updated_at: iso(now()) });
    ledger({ movement_type: 'ISSUE', product_id: it.product_id, batch_id: it.batch_id, quantity: q, from: { kind: 'warehouse', id: t.warehouse_id }, to: { kind: 'user', id: t.assigned_to }, balance_after: inv?.qty_on_hand ?? null, reference_type: 'refill_task', reference_id: t.task_no, machine_id: t.machine_id });
  }
  t.status = 'issued'; audit('refill.issued', 'refill_task', t.task_no); bump(); return wait(t);
}
export async function startRefill(id: number) { const t = db.refill_tasks.find(x => x.id === id)!; t.status = 'in_progress'; t.started_at = iso(now()); audit('refill.started', 'refill_task', t.task_no); bump(); return wait(t); }
export async function recordLoading(id: number, rows: Record<number, Pick<T.RefillItem, 'loaded_qty' | 'returned_qty' | 'damaged_qty' | 'missing_qty'>>) { const t = db.refill_tasks.find(x => x.id === id)!; for (const it of t.items) if (rows[it.id]) Object.assign(it, rows[it.id]); bump(); return wait(t); }
export async function completeRefill(id: number) {
  const t = db.refill_tasks.find(x => x.id === id)!;
  if (!refillBalanced(t)) throw new Error('Issued must equal loaded + returned + damaged + missing for every item.');
  for (const it of t.items) {
    const s = L.slot(it.machine_slot_id), add = Math.min(it.loaded_qty, s.capacity - s.quantity_on_hand);
    s.quantity_on_hand += add; const sb = s.batches.find(b => b.batch_id === it.batch_id); if (sb) sb.quantity += add; else if (it.batch_id) s.batches.push({ batch_id: it.batch_id, quantity: add });
    if (!s.stock_verified) s.stock_verified = true;
    const ri = db.refiller_inventory.find(r => r.user_id === t.assigned_to && r.product_id === it.product_id && r.batch_id === it.batch_id); if (ri) ri.qty_on_hand = Math.max(0, ri.qty_on_hand - it.issued_qty);
    ledger({ movement_type: 'REFILL', product_id: it.product_id, batch_id: it.batch_id, quantity: it.loaded_qty, from: { kind: 'user', id: t.assigned_to }, to: { kind: 'slot', id: s.id }, balance_after: s.quantity_on_hand, reference_type: 'refill_task', reference_id: t.task_no, machine_id: t.machine_id });
    if (it.returned_qty) { const w = db.warehouse_inventory.find(x => x.warehouse_id === t.warehouse_id && x.product_id === it.product_id && x.batch_id === it.batch_id); if (w) w.qty_on_hand += it.returned_qty; ledger({ movement_type: 'RETURN', product_id: it.product_id, batch_id: it.batch_id, quantity: it.returned_qty, from: { kind: 'user', id: t.assigned_to }, to: { kind: 'warehouse', id: t.warehouse_id }, balance_after: w?.qty_on_hand ?? null, reference_type: 'refill_task', reference_id: t.task_no, machine_id: t.machine_id }); }
    if (it.damaged_qty) ledger({ movement_type: 'DAMAGE', product_id: it.product_id, batch_id: it.batch_id, quantity: it.damaged_qty, from: { kind: 'user', id: t.assigned_to }, to: null, balance_after: null, reference_type: 'refill_task', reference_id: t.task_no, machine_id: t.machine_id });
    if (it.missing_qty) ledger({ movement_type: 'MISSING', product_id: it.product_id, batch_id: it.batch_id, quantity: it.missing_qty, from: { kind: 'user', id: t.assigned_to }, to: null, balance_after: null, reference_type: 'refill_task', reference_id: t.task_no, machine_id: t.machine_id });
  }
  t.status = 'completed'; t.completed_at = iso(now());
  db.alerts.filter(a => a.alert_type === 'low_stock' && a.machine_id === t.machine_id && a.status !== 'resolved').forEach(a => { a.status = 'resolved'; a.resolved_at = iso(now()); a.resolution_note = `Refilled (${t.task_no})`; });
  audit('refill.completed', 'refill_task', t.task_no); bump(); return wait(t);
}
export async function cancelRefill(id: number, reason: string) { const t = db.refill_tasks.find(x => x.id === id)!; t.status = 'cancelled'; t.cancelled_reason = reason; audit('refill.cancelled', 'refill_task', t.task_no, null, null, reason); bump(); return wait(t); }

// ---------- products & catalogue ----------
export function productStock(pid: number) { const wh = whScope(); return { warehouse: db.warehouse_inventory.filter(w => w.product_id === pid && wh.includes(w.warehouse_id)).reduce((a, w) => a + w.qty_on_hand, 0), machines: db.slots.filter(s => s.product_id === pid).reduce((a, s) => a + s.quantity_on_hand, 0), refillers: db.refiller_inventory.filter(r => r.product_id === pid).reduce((a, r) => a + r.qty_on_hand, 0) }; }
export async function listProducts() { return wait(db.products.map(p => ({ ...p, brand: L.brand(p.brand_id).name, category: L.category(p.category_id).name, stock: productStock(p.id) }))); }
export async function getProduct(id: number) { const p = L.product(id); return wait(p ? { p: { ...p, images: p.images.map(i => ({ ...i })) }, history: db.price_history.filter(h => h.product_id === id && !h.machine_slot_id).reverse(), stock: productStock(id), slots: db.slots.filter(s => s.product_id === id).length } : null); }
export const skuTaken = (sku: string, exceptId?: number) => db.products.some(p => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== exceptId);
export async function saveProduct(p: Omit<T.Product, 'id' | 'created_at' | 'updated_at'> & { id?: number }, reason = '') {
  if (p.id) {
    const cur = L.product(p.id)!;
    if (cur.mrp_paise !== p.mrp_paise || cur.default_price_paise !== p.default_price_paise) db.price_history.push({ id: db.price_history.length + 1, product_id: cur.id, machine_slot_id: null, mrp_paise: p.mrp_paise, selling_price_paise: p.default_price_paise, effective_from: iso(now()), changed_by: session.userId ?? 1, reason: reason || 'Price updated' });
    audit('product.updated', 'product', p.sku, { mrp: cur.mrp_paise, price: cur.default_price_paise }, { mrp: p.mrp_paise, price: p.default_price_paise });
    Object.assign(cur, p, { updated_at: iso(now()) });
  } else {
    const np = { ...p, id: db.products.length + 1, created_at: iso(now()), updated_at: iso(now()) } as T.Product; db.products.push(np);
    db.price_history.push({ id: db.price_history.length + 1, product_id: np.id, machine_slot_id: null, mrp_paise: np.mrp_paise, selling_price_paise: np.default_price_paise, effective_from: iso(now()), changed_by: session.userId ?? 1, reason: 'Product created' });
    audit('product.created', 'product', np.sku);
  }
  bump(); return wait(true);
}
export const slotsAboveMrp = (pid: number, mrp: number) => db.slots.filter(s => s.product_id === pid && s.selling_price_paise > mrp);
export async function bulkProducts(ids: number[], patch: Partial<Pick<T.Product, 'status' | 'is_popular' | 'category_id'>>) { for (const id of ids) Object.assign(L.product(id)!, patch); audit('product.bulk_updated', 'product', ids.join(','), null, patch as Record<string, unknown>); bump(); return wait(ids.length); }
export async function saveCategory(c: { id?: number; name: string; status: T.Category['status'] }) { if (c.id) Object.assign(L.category(c.id), c); else db.categories.push({ id: db.categories.length + 1, sort_order: db.categories.length + 1, ...c }); audit('category.saved', 'category', c.name); bump(); return wait(true); }
export async function reorderCategories(ids: number[]) { ids.forEach((id, i) => L.category(id).sort_order = i + 1); audit('category.reordered', 'category', 'all'); bump(); return wait(true); }
export async function saveBrand(b: { id?: number; name: string; status: T.Brand['status'] }) { if (b.id) Object.assign(L.brand(b.id), b); else db.brands.push({ id: db.brands.length + 1, ...b }); audit('brand.saved', 'brand', b.name); bump(); return wait(true); }

// ---------- inventory ----------
export async function warehouseStock() { const wh = whScope(); return wait(db.warehouse_inventory.filter(w => wh.includes(w.warehouse_id)).map(w => ({ ...w, product: L.product(w.product_id)!, batch: L.batch(w.batch_id)!, warehouse: L.warehouse(w.warehouse_id) }))); }
export async function setThresholds(map: Record<number, number>) { for (const [id, v] of Object.entries(map)) L.product(+id)!.low_stock_threshold = v; audit('product.threshold_updated', 'product', Object.keys(map).join(',')); bump(); return wait(true); }
export async function listReceipts() { const wh = whScope(); return wait(db.receipts.filter(r => wh.includes(r.warehouse_id)).sort((a, b) => b.created_at.localeCompare(a.created_at))); }
export async function saveReceipt(r: { warehouse_id: number; source_name: string; received_at: string; notes: string; items: (Omit<T.ReceiptItem, 'batch_id'> & { batch_no: string; mfg_date: string; expiry_date: string })[] }, receive: boolean) {
  const items: T.ReceiptItem[] = r.items.map(it => {
    let b = db.batches.find(x => x.product_id === it.product_id && x.batch_no.toLowerCase() === it.batch_no.toLowerCase());
    if (!b) { b = { id: db.batches.length + 1, product_id: it.product_id, batch_no: it.batch_no, mfg_date: it.mfg_date, expiry_date: it.expiry_date }; db.batches.push(b); }
    return { product_id: it.product_id, batch_id: b.id, received_qty: it.received_qty, accepted_qty: it.accepted_qty, damaged_qty: it.damaged_qty, unit_cost_paise: it.unit_cost_paise };
  });
  const rc: T.Receipt = { id: db.receipts.length + 1, receipt_no: `GRN-${nextSeq('receipt')}`, warehouse_id: r.warehouse_id, source_name: r.source_name, received_at: r.received_at, status: receive ? 'received' : 'draft', received_by: session.userId ?? 1, notes: r.notes, created_at: iso(now()), items };
  db.receipts.unshift(rc);
  if (receive) receiveItems(rc);
  audit(receive ? 'stock.received' : 'receipt.drafted', 'stock_receipt', rc.receipt_no); bump(); return wait(rc);
}
function receiveItems(rc: T.Receipt) {
  for (const it of rc.items) {
    let w = db.warehouse_inventory.find(x => x.warehouse_id === rc.warehouse_id && x.product_id === it.product_id && x.batch_id === it.batch_id);
    if (!w) { w = { id: db.warehouse_inventory.length + 1, warehouse_id: rc.warehouse_id, product_id: it.product_id, batch_id: it.batch_id, qty_on_hand: 0, qty_reserved: 0, qty_damaged: 0, updated_at: iso(now()) }; db.warehouse_inventory.push(w); }
    w.qty_on_hand += it.accepted_qty; w.qty_damaged += it.damaged_qty; w.updated_at = iso(now());
    ledger({ movement_type: 'RECEIPT', product_id: it.product_id, batch_id: it.batch_id, quantity: it.accepted_qty, from: null, to: { kind: 'warehouse', id: rc.warehouse_id }, balance_after: w.qty_on_hand, reference_type: 'receipt', reference_id: rc.receipt_no, machine_id: null });
  }
}
export async function receiveDraft(id: number) { const rc = db.receipts.find(r => r.id === id)!; rc.status = 'received'; rc.received_at = iso(now()); receiveItems(rc); audit('stock.received', 'stock_receipt', rc.receipt_no); bump(); return wait(rc); }
export async function cancelReceipt(id: number) { const rc = db.receipts.find(r => r.id === id)!; rc.status = 'cancelled'; audit('receipt.cancelled', 'stock_receipt', rc.receipt_no); bump(); return wait(rc); }
export async function listAdjustments() { return wait(db.adjustments.map(a => ({ ...a, product: L.product(a.product_id)!, slot: a.machine_slot_id ? L.slot(a.machine_slot_id) : null }))); }
export async function requestAdjustment(a: { warehouse_id: number | null; machine_slot_id: number | null; product_id: number; batch_id: number | null; qty_change: number; reason: T.AdjReason; note: string }) { const x: T.Adjustment = { id: db.adjustments.length + 1, adjustment_no: `ADJ-${nextSeq('adjustment')}`, status: 'pending', requested_by: session.userId ?? 1, approved_by: null, created_at: iso(now()), approved_at: null, ...a }; db.adjustments.unshift(x); audit('adjustment.requested', 'stock_adjustment', x.adjustment_no, null, { qty: a.qty_change }, a.reason); bump(); return wait(x); }
export async function decideAdjustment(id: number, approve: boolean, note = '') {
  const a = db.adjustments.find(x => x.id === id)!; a.status = approve ? 'approved' : 'rejected'; a.approved_by = session.userId; a.approved_at = iso(now()); if (note) a.note = a.note ? `${a.note} · ${note}` : note;
  if (approve) {
    const mt: T.Movement = a.reason === 'damaged' ? 'DAMAGE' : a.reason === 'expired' ? 'EXPIRED' : a.reason === 'missing' ? 'MISSING' : 'ADJUSTMENT';
    if (a.machine_slot_id) { const s = L.slot(a.machine_slot_id); s.quantity_on_hand = Math.max(0, Math.min(s.capacity, s.quantity_on_hand + a.qty_change)); if (s.batches[0]) s.batches[0].quantity = Math.max(0, s.batches[0].quantity + a.qty_change); ledger({ movement_type: mt, product_id: a.product_id, batch_id: a.batch_id, quantity: Math.abs(a.qty_change), from: a.qty_change < 0 ? { kind: 'slot', id: s.id } : null, to: a.qty_change > 0 ? { kind: 'slot', id: s.id } : null, balance_after: s.quantity_on_hand, reference_type: 'adjustment', reference_id: a.adjustment_no, machine_id: s.machine_id }); }
    else if (a.warehouse_id) { const w = db.warehouse_inventory.find(x => x.warehouse_id === a.warehouse_id && x.product_id === a.product_id && (!a.batch_id || x.batch_id === a.batch_id)); if (w) { w.qty_on_hand = Math.max(0, w.qty_on_hand + a.qty_change); if (a.reason === 'damaged') w.qty_damaged += Math.abs(a.qty_change); } ledger({ movement_type: mt, product_id: a.product_id, batch_id: a.batch_id, quantity: Math.abs(a.qty_change), from: a.qty_change < 0 ? { kind: 'warehouse', id: a.warehouse_id } : null, to: a.qty_change > 0 ? { kind: 'warehouse', id: a.warehouse_id } : null, balance_after: w?.qty_on_hand ?? null, reference_type: 'adjustment', reference_id: a.adjustment_no, machine_id: null }); }
  }
  audit(approve ? 'adjustment.approved' : 'adjustment.rejected', 'stock_adjustment', a.adjustment_no, null, null, note || null); bump(); return wait(a);
}
export async function refillerStock() { const u = me(); return wait(db.refiller_inventory.filter(r => r.qty_on_hand > 0 && (u?.role !== 'refiller' || r.user_id === u.id)).map(r => ({ ...r, user: L.user(r.user_id)!, product: L.product(r.product_id)!, batch: L.batch(r.batch_id) }))); }
export async function returnToWarehouse(rid_: number, qty: number) {
  const r = db.refiller_inventory.find(x => x.id === rid_)!; const u = L.user(r.user_id)!; const wid = u.warehouse_ids[0] ?? 1;
  r.qty_on_hand -= qty; const w = db.warehouse_inventory.find(x => x.warehouse_id === wid && x.product_id === r.product_id && x.batch_id === r.batch_id); if (w) w.qty_on_hand += qty;
  ledger({ movement_type: 'RETURN', product_id: r.product_id, batch_id: r.batch_id, quantity: qty, from: { kind: 'user', id: r.user_id }, to: { kind: 'warehouse', id: wid }, balance_after: w?.qty_on_hand ?? null, reference_type: 'return', reference_id: `R-${r.id}`, machine_id: null });
  audit('stock.returned', 'refiller_inventory', u.full_name, null, { qty }); bump(); return wait(true);
}
export async function listLedger() { return wait(db.ledger); }
export const placeName = (p: T.Place | null) => !p ? '—' : p.kind === 'warehouse' ? L.warehouse(p.id).code : p.kind === 'user' ? L.user(p.id)?.full_name ?? 'Refiller' : (() => { const s = L.slot(p.id); return s ? `${L.machine(s.machine_id).machine_code} · slot ${s.slot_code}` : 'Slot'; })();

// ---------- sales ----------
export async function listOrders() { const ids = scopeIds(); return wait(db.orders.filter(o => ids.has(o.machine_id))); }
export async function getOrder(no: string) { const o = db.orders.find(x => x.order_no === no); return wait(o ? { o, refunds: db.refunds.filter(r => r.order_id === o.id), machine: L.machine(o.machine_id) } : null); }
export const paidAmount = (o: T.Order) => o.payments.filter(p => p.status === 'captured').reduce((a, p) => a + p.amount_paise, 0);
export const refundedAmount = (oid: number) => db.refunds.filter(r => r.order_id === oid && r.status !== 'failed').reduce((a, r) => a + r.amount_paise, 0);
/** Simulated gateway refund (W14). */
export async function manualRefund(orderId: number, amount: number, reason: string, line: number | null = null) {
  const o = L.order(orderId); const max = paidAmount(o) - refundedAmount(orderId);
  if (amount <= 0 || amount > max) throw new Error(`Amount must be between ₹0.01 and ${inr(max)}.`);
  const r: T.Refund = { id: db.refunds.length + 1, refund_no: `RF-${String(9000 + db.refunds.length)}`, order_id: orderId, line_no: line, payment_id: o.payments.at(-1)!.id, razorpay_refund_id: null, amount_paise: amount, reason: 'manual', trigger: 'manual', status: 'pending', initiated_by: session.userId, created_at: iso(now()), processed_at: null, failure_reason: null };
  db.refunds.push(r); if (amount === max) o.status = 'refunded';
  audit('refund.initiated', 'order', o.order_no, null, { amount: inr(amount) }, reason); bump();
  setTimeout(() => { r.status = 'processed'; r.processed_at = iso(now()); r.razorpay_refund_id = `rfnd_${rid()}`; bump(); }, 2500);
  return wait(r);
}
export async function reviewUnknown(orderId: number, line: number, refund: boolean, note: string) {
  const o = L.order(orderId), it = o.items.find(i => i.line_no === line)!;
  it.review = refund ? 'refunded' : 'no_refund'; it.review_note = note;
  if (refund) { it.item_status = 'refunded'; db.refunds.push({ id: db.refunds.length + 1, refund_no: `RF-${String(9000 + db.refunds.length)}`, order_id: o.id, line_no: line, payment_id: o.payments.at(-1)!.id, razorpay_refund_id: null, amount_paise: it.unit_price_paise * it.unknown_qty, reason: 'unknown_reviewed', trigger: 'manual', status: 'pending', initiated_by: session.userId, created_at: iso(now()), processed_at: null, failure_reason: null }); const r = db.refunds.at(-1)!; setTimeout(() => { r.status = 'processed'; r.processed_at = iso(now()); r.razorpay_refund_id = `rfnd_${rid()}`; bump(); }, 2500); }
  db.alerts.filter(a => a.order_id === o.id && a.alert_type === 'unknown_dispense' && a.status !== 'resolved').forEach(a => { a.status = 'resolved'; a.resolved_at = iso(now()); a.resolved_by = session.userId; a.resolution_note = refund ? 'Refunded after review' : `No refund: ${note}`; });
  audit('refund.reviewed', 'order', o.order_no, null, { decision: refund ? 'refund' : 'no_refund' }, note); bump(); return wait(true);
}
export async function listRefunds() { const ids = scopeIds(); return wait(db.refunds.filter(r => ids.has(L.order(r.order_id).machine_id)).map(r => ({ ...r, order: L.order(r.order_id) }))); }
export async function reviewQueue() { const ids = scopeIds(); return wait(db.orders.filter(o => ids.has(o.machine_id) && o.items.some(i => i.review === 'pending'))); }
export async function retryRefund(id: number) { const r = db.refunds.find(x => x.id === id)!; r.status = 'pending'; r.failure_reason = null; audit('refund.retried', 'refund', r.refund_no); bump(); setTimeout(() => { r.status = 'processed'; r.processed_at = iso(now()); r.razorpay_refund_id = `rfnd_${rid()}`; db.alerts.filter(a => a.alert_type === 'refund_failed' && a.order_id === r.order_id).forEach(a => { a.status = 'resolved'; a.resolved_at = iso(now()); a.resolution_note = 'Retried successfully'; }); bump(); }, 2000); return wait(r); }
export async function markPaymentReviewed(orderId: number, note: string) { const o = L.order(orderId); o.payments.forEach(p => { if (p.reconciliation_status === 'mismatch') p.reconciliation_status = 'matched'; }); db.alerts.filter(a => a.order_id === orderId && a.alert_type === 'payment_mismatch').forEach(a => { a.status = 'resolved'; a.resolved_at = iso(now()); a.resolution_note = note; }); audit('payment.reconciled', 'order', o.order_no, null, null, note); bump(); return wait(true); }

// ---------- alerts ----------
export async function listAlerts() { const ids = scopeIds(); const wh = whScope(); return wait(db.alerts.filter(a => (a.machine_id ? ids.has(a.machine_id) : a.warehouse_id ? wh.includes(a.warehouse_id) : true))); }
export async function alertAction(ids: number[], action: 'ack' | 'resolve' | 'assign' | 'read', extra: { note?: string; userId?: number } = {}) {
  for (const id of ids) { const a = db.alerts.find(x => x.id === id)!; a.read = true;
    if (action === 'ack' && a.status === 'open') { a.status = 'acknowledged'; a.acknowledged_by = session.userId; a.acknowledged_at = iso(now()); }
    if (action === 'resolve') { a.status = 'resolved'; a.resolved_by = session.userId; a.resolved_at = iso(now()); a.resolution_note = extra.note ?? ''; }
    if (action === 'assign') a.assigned_to = extra.userId ?? null; }
  if (action !== 'read') audit(`alert.${action}`, 'alert', ids.join(','), null, null, extra.note ?? null);
  bump(); return wait(ids.length, 150);
}
/** First-run checklist on the dashboard (empty start). */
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
  const ids = f.machineIds.length ? new Set(f.machineIds) : scopeIds();
  const os = db.orders.filter(o => ids.has(o.machine_id) && Date.parse(o.created_at) >= f.range.from && Date.parse(o.created_at) <= f.range.to && isSale(o));
  let cols: string[] = [], rows: (string | number)[][] = [];
  const group = <K,>(key: (o: T.Order) => K[], label: (k: K) => string) => { const m = new Map<K, { rev: number; n: number; u: number }>(); for (const o of os) for (const k of key(o)) { const v = m.get(k) ?? { rev: 0, n: 0, u: 0 }; v.rev += o.total_paise; v.n++; v.u += o.item_count; m.set(k, v); } return [...m].sort((a, b) => b[1].rev - a[1].rev).map(([k, v]) => [label(k), v.n, v.u, inr(v.rev)]); };
  if (id.startsWith('sales-by-machine') || id === 'net-sales' || id === 'machine-product-qty' || id === 'machine-product-sales') { cols = ['Machine', 'Orders', 'Units', 'Revenue']; rows = group(o => [o.machine_id], k => L.machine(k).machine_code); }
  else if (id.startsWith('sales-by-product')) { cols = ['Product', 'Orders', 'Units', 'Revenue']; rows = group(o => o.items.map(i => i.product_id), k => L.product(k)!.name); }
  else if (id.startsWith('sales-by-location')) { cols = ['Location', 'Orders', 'Units', 'Revenue']; rows = group(o => [L.machine(o.machine_id).location_id], k => L.location(k).name); }
  else if (id === 'refund' || id === 'combined-transactions') { cols = ['Refund', 'Order', 'Amount', 'Reason', 'Status', 'Date']; rows = db.refunds.filter(r => ids.has(L.order(r.order_id).machine_id) && Date.parse(r.created_at) >= f.range.from).map(r => [r.refund_no, L.order(r.order_id).order_no, inr(r.amount_paise), r.reason, r.status, r.created_at.slice(0, 10)]); }
  else if (id === 'transactions-log') { cols = ['Order', 'Machine', 'Items', 'Total', 'Status', 'Date']; rows = os.slice(-500).reverse().map(o => [o.order_no, L.machine(o.machine_id).machine_code, o.item_count, inr(o.total_paise), o.status, o.created_at.slice(0, 16).replace('T', ' ')]); }
  else if (id === 'cogs') { cols = ['Product', 'Units sold', 'Unit cost', 'COGS']; const m = new Map<number, number>(); os.forEach(o => o.items.forEach(i => m.set(i.product_id, (m.get(i.product_id) ?? 0) + i.dispensed_qty))); rows = [...m].map(([pid, u]) => { const c = db.receipts.flatMap(r => r.items).find(i => i.product_id === pid)?.unit_cost_paise ?? 0; return [L.product(pid)!.name, u, c ? inr(c) : '—', c ? inr(c * u) : 'No cost'] as (string | number)[]; }); }
  else if (id.includes('refill') || id === 'stock-replenishment' || id === 'planned-vs-actual') { cols = ['Task', 'Machine', 'Refiller', 'Planned', 'Issued', 'Loaded', 'Returned', 'Damaged', 'Missing', 'Completed']; rows = db.refill_tasks.filter(t => t.status === 'completed' && ids.has(t.machine_id) && (!f.userId || t.assigned_to === f.userId) && Date.parse(t.completed_at!) >= f.range.from).map(t => { const s = (k: keyof T.RefillItem) => t.items.reduce((a, i) => a + (i[k] as number), 0); return [t.task_no, L.machine(t.machine_id).machine_code, L.user(t.assigned_to)?.full_name ?? '', s('planned_qty'), s('issued_qty'), s('loaded_qty'), s('returned_qty'), s('damaged_qty'), s('missing_qty'), t.completed_at!.slice(0, 10)]; }); }
  else if (id === 'machine-movement' || id === 'machine-data-usage') { cols = ['Machine', 'Status', 'Reason', 'Started', 'Ended']; rows = db.status_history.filter(h => ids.has(h.machine_id) && Date.parse(h.started_at) >= f.range.from).slice(-400).reverse().map(h => [L.machine(h.machine_id).machine_code, h.status, h.reason, h.started_at.slice(0, 16).replace('T', ' '), h.ended_at?.slice(0, 16).replace('T', ' ') ?? 'ongoing']); }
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
export async function listWarehouses() { return wait(warehousesForUser().map(w => ({ ...w, machines: db.machines.filter(m => m.warehouse_id === w.id).length, units: db.warehouse_inventory.filter(i => i.warehouse_id === w.id).reduce((a, i) => a + i.qty_on_hand, 0), value: db.warehouse_inventory.filter(i => i.warehouse_id === w.id).reduce((a, i) => a + i.qty_on_hand * L.product(i.product_id)!.mrp_paise, 0), managers: db.users.filter(u => u.role === 'warehouse_manager' && u.warehouse_ids.includes(w.id)) }))); }
export async function saveWarehouse(w: Omit<T.Warehouse, 'id' | 'created_at'> & { id?: number }) { if (w.id) Object.assign(L.warehouse(w.id), w); else db.warehouses.push({ ...w, id: db.warehouses.length + 1, created_at: iso(now()) }); audit(w.id ? 'warehouse.updated' : 'warehouse.created', 'warehouse', w.code); bump(); return wait(true); }
export const warehouseCodeTaken = (c: string, except?: number) => db.warehouses.some(w => w.code.toLowerCase() === c.toLowerCase() && w.id !== except);
export async function assignManagers(wid: number, userIds: number[]) { for (const u of db.users.filter(x => x.role === 'warehouse_manager')) { u.warehouse_ids = u.warehouse_ids.filter(x => x !== wid); if (userIds.includes(u.id)) u.warehouse_ids.push(wid); } audit('warehouse.managers_assigned', 'warehouse', L.warehouse(wid).code); bump(); return wait(true); }
export async function listUsers() { return wait(db.users.map(u => ({ ...u }))); }
export const emailTaken = (e: string, except?: number) => db.users.some(u => u.email.toLowerCase() === e.toLowerCase() && u.id !== except);
export async function saveUser(u: Omit<T.User, 'id' | 'created_at' | 'last_login_at' | 'pin_failed_attempts' | 'pin_locked_until' | 'tint'> & { id?: number }) {
  if (u.id) { const cur = L.user(u.id)!; audit('user.updated', 'user', cur.email, { role: cur.role, status: cur.status }, { role: u.role, status: u.status }); Object.assign(cur, u); if (u.status === 'blocked') db.sessions.filter(s => s.user_id === u.id && !s.revoked_at).forEach(s => s.revoked_at = iso(now())); }
  else { db.users.push({ ...u, id: db.users.length + 1, created_at: iso(now()), last_login_at: null, pin_failed_attempts: 0, pin_locked_until: null, tint: db.users.length % 5 }); audit('user.created', 'user', u.email); }
  bump(); return wait(true);
}
/** Simulated: real PINs are hashed server-side; this shows a one-time PIN. */
export async function resetRefillerPin(id: number) { const u = L.user(id)!; u.pin_failed_attempts = 0; u.pin_locked_until = null; audit('user.pin_reset', 'user', u.email); bump(); return wait(String(Math.floor(1000 + Math.random() * 9000))); }
export async function revokeSession(id: string) { const s = db.sessions.find(x => x.id === id)!; s.revoked_at = iso(now()); audit('session.revoked', 'user_session', id); bump(); return wait(true); }
export const sessionsOf = (uid: number) => db.sessions.filter(s => s.user_id === uid);
export async function setRolePermissions(role: T.RoleCode, perms: string[]) { audit('role.updated', 'role', role, { count: db.role_permissions[role].length }, { count: perms.length }); db.role_permissions[role] = perms; bump(); return wait(true); }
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
export async function updateProfile(p: { full_name: string; phone: string }) { const u = me()!; Object.assign(u, p); audit('profile.updated', 'user', u.email); bump(); return wait(u); }

// ---------- alerts raised by events (dedupe by key) ----------
function raiseAlert(a: Pick<T.Alert, 'alert_type' | 'severity' | 'machine_id' | 'slot_id' | 'order_id' | 'title' | 'details' | 'dedupe_key'>) {
  const t = iso(now()), open = db.alerts.find(x => x.dedupe_key === a.dedupe_key && x.status !== 'resolved');
  if (open) { open.occurrence_count++; open.last_seen = t; open.read = false; return; }
  db.alerts.unshift({ id: db.alerts.length + 1, warehouse_id: a.machine_id ? L.machine(a.machine_id).warehouse_id : null, status: 'open', assigned_to: null, acknowledged_by: null, acknowledged_at: null, resolved_by: null, resolved_at: null, resolution_note: null, occurrence_count: 1, first_seen: t, last_seen: t, read: false, ...a });
}

/** Simulated kiosk sale (G-36): the dashboard has no machines sending real orders, so a tester can create one sale
 *  from a slot and choose the dispense result to exercise stock, refunds, alerts and reports. Labelled Simulated in the UI. */
export async function simulateSale(mid: number, slotId: number, qty: number, result: 'success' | 'failed' | 'unknown') {
  const m = L.machine(mid), s = L.slot(slotId), p = L.product(s.product_id);
  if (!p) throw new Error('This slot has no product.');
  if (m.status !== 'active') throw new Error('Only active machines can sell. Pair the screen first.');
  if (!sellable(s).ok) throw new Error(`Slot ${s.slot_code} can't sell: ${sellable(s).reason}.`);
  if (qty < 1 || qty > s.quantity_on_hand) throw new Error(`Slot ${s.slot_code} has ${s.quantity_on_hand} in stock.`);
  const t = now(), id = db.orders.length + 1, order_no = `${rid(3)}-${String(10000 + id)}`, price = s.selling_price_paise;
  const ok = result === 'success', disp: T.DispenseEvent[] = [];
  for (let u = 1; u <= qty; u++) { const r = u < qty || ok ? 'success' : result; disp.push({ id: rid(16), line_no: 1, unit_no: u, machine_slot_id: s.id, batch_id: s.batches[0]?.batch_id ?? null, result: r, error_code: r === 'failed' ? 'MOTOR_TIMEOUT' : r === 'unknown' ? 'DROP_SENSOR_NO_SIGNAL' : null, finished_at: iso(t + u * 4000) }); }
  const good = disp.filter(d => d.result === 'success').length, failed = disp.filter(d => d.result === 'failed').length, unknown = disp.filter(d => d.result === 'unknown').length;
  const o: T.Order = { id, order_no, machine_id: mid, status: failed || unknown ? 'partially_completed' : 'completed', subtotal_mrp_paise: p.mrp_paise * qty, discount_paise: (p.mrp_paise - price) * qty, total_paise: price * qty, item_count: qty, created_at: iso(t - 90000), paid_at: iso(t - 60000), completed_at: iso(t + qty * 4000),
    items: [{ line_no: 1, machine_slot_id: s.id, product_id: p.id, quantity: qty, mrp_paise: p.mrp_paise, unit_price_paise: price, line_total_paise: price * qty, item_status: failed ? 'stuck' : unknown ? 'unknown' : 'dispensed', dispensed_qty: good, failed_qty: failed, unknown_qty: unknown, review: unknown ? 'pending' : 'none' }],
    payments: [{ id: id * 3 + 1, attempt_no: 1, razorpay_qr_id: `qr_${rid()}`, razorpay_order_id: `order_${rid()}`, razorpay_payment_id: `pay_${rid()}`, upi_ref: String(Math.floor(1e11 + Math.random() * 9e11)), amount_paise: price * qty, method: 'upi', status: 'captured', qr_expires_at: iso(t + 90000), confirmed_at: iso(t - 60000), failure_reason: null, reconciliation_status: 'matched', events: [{ id: `evt_${rid()}`, event_type: 'payment.captured', signature_valid: true, processing_result: 'ok', received_at: iso(t - 59000) }] }], dispense: disp };
  db.orders.push(o); m.last_seen_at = iso(t);
  const out = good + unknown; s.quantity_on_hand -= out; if (s.batches[0]) s.batches[0].quantity = Math.max(0, s.batches[0].quantity - out);
  if (good) ledger({ movement_type: 'SALE', product_id: p.id, batch_id: s.batches[0]?.batch_id ?? null, quantity: good, from: { kind: 'slot', id: s.id }, to: null, balance_after: s.quantity_on_hand, reference_type: 'order', reference_id: order_no, machine_id: mid, user_id: null });
  if (failed) {
    s.consecutive_failures += failed;
    db.machine_errors.push({ id: db.machine_errors.length + 1, machine_id: mid, slot_id: s.id, order_id: id, error_code: 'MOTOR_TIMEOUT', error_message: `Slot ${s.slot_code}: motor did not complete a turn`, severity: 'warning', occurred_at: iso(t), received_at: iso(t + 1500) });
    const r: T.Refund = { id: db.refunds.length + 1, refund_no: `RF-${String(9000 + db.refunds.length)}`, order_id: id, line_no: 1, payment_id: o.payments[0].id, razorpay_refund_id: null, amount_paise: price * failed, reason: 'stuck', trigger: 'auto', status: 'pending', initiated_by: null, created_at: iso(t), processed_at: null, failure_reason: null };
    db.refunds.push(r); setTimeout(() => { r.status = 'processed'; r.processed_at = iso(now()); r.razorpay_refund_id = `rfnd_${rid()}`; bump(); }, 2500);
    if (s.consecutive_failures >= Number(all.setting('slot_block_after_failures') ?? 3)) { s.status = 'blocked'; raiseAlert({ alert_type: 'slot_blocked', severity: 'critical', machine_id: mid, slot_id: s.id, order_id: id, title: `Slot ${s.slot_code} blocked on ${m.machine_code}`, details: `${s.consecutive_failures} failed dispenses in a row. Clear the jam, test dispense, then reset slot failures.`, dedupe_key: `slot_blocked:${s.id}` }); }
  } else if (good) s.consecutive_failures = 0;
  if (unknown) {
    s.stock_verified = false;
    db.machine_errors.push({ id: db.machine_errors.length + 1, machine_id: mid, slot_id: s.id, order_id: id, error_code: 'DROP_SENSOR_NO_SIGNAL', error_message: `Slot ${s.slot_code}: drop sensor did not confirm the product`, severity: 'warning', occurred_at: iso(t), received_at: iso(t + 1500) });
    raiseAlert({ alert_type: 'unknown_dispense', severity: 'warning', machine_id: mid, slot_id: s.id, order_id: id, title: `Unknown dispense on ${m.machine_code} slot ${s.slot_code}`, details: `Order ${order_no}: decide refund or no refund in the review queue.`, dedupe_key: `unknown:${id}` });
  }
  const low = Number(all.setting('low_stock_percent') ?? 25) / 100;
  if (s.quantity_on_hand / s.capacity <= low) raiseAlert({ alert_type: 'low_stock', severity: s.quantity_on_hand ? 'warning' : 'critical', machine_id: mid, slot_id: s.id, order_id: null, title: `Low stock on ${m.machine_code} slot ${s.slot_code}`, details: `${p.name}: ${s.quantity_on_hand} of ${s.capacity} left.`, dedupe_key: `low:${s.id}` });
  bump(); return wait(o, 300);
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
