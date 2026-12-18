// Live data from the backend (Dashboard API Parts 1–7). After sign-in every connected collection of the in-memory
// store (data/db.ts) is filled from https://api.vendtech24.com/api/v1/admin; the screens keep reading the store, and
// every change goes to the API and then re-reads the affected collections (`reload`). Collections listed in LIVE_KEYS
// are never written to browser storage. Alerts, service codes, app updates, settings and the audit log (Parts 8–9,
// not published yet) stay on demo data.
import { api, ApiError, apiReachable, onReachability, API_BASE, authToken, onToken, refresh, getMe } from './auth';
import { db, bump, type DB } from './db';
import type * as T from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;   // raw API rows; mapped to the schema-shaped types below
const A = (path: string, init?: RequestInit) => api<J>('/admin' + path, init);
export const send = (method: string, path: string, body?: unknown) => A(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

/** Every page of a list ({data, total}; short lists answer {data} only). */
async function list(path: string): Promise<J[]> {
  const out: J[] = []; const sep = path.includes('?') ? '&' : '?';
  for (let page = 1; page <= 25; page++) {   // ponytail: 5,000 rows per list at sign-in; page per screen when lists outgrow that
    const r = await A(`${path}${sep}page=${page}&limit=200`);
    out.push(...r.data);
    if (r.total == null || out.length >= r.total || !r.data.length) break;
  }
  return out;
}
const each = <X,>(xs: X[], f: (x: X) => Promise<J>) => Promise.all(xs.map(f));
const str = (v: string | null | undefined) => v ?? '';
/** Free-form JSON from the API (a command's result or payload) as display text, e.g. {version: 1} → "version: 1". */
const flat = (x: unknown) => (typeof x === 'object' && x !== null ? JSON.stringify(x) : x);
const text = (v: unknown): string | null => (v == null ? null : typeof v === 'object' ? Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${flat(x)}`).join(', ') : String(v));

// ---------- mappers (API row → store type) ----------
const user = (u: J): T.User => ({ id: u.id, role: u.role, full_name: u.full_name, email: str(u.email), phone: str(u.phone), refiller_code: u.refiller_code ?? undefined, pin_failed_attempts: 0, pin_locked_until: null, status: u.status, last_login_at: u.last_login_at, created_at: u.created_at, tint: u.id % 5, has_machine_pin: !!u.has_machine_pin, warehouse_ids: u.warehouse_ids ?? [], machine_ids: u.machine_ids ?? [] });
const warehouse = (w: J): T.Warehouse => ({ id: w.id, code: w.code, name: w.name, address: str(w.address), city: str(w.city), state: str(w.state), pincode: str(w.pincode), phone: str(w.phone), status: w.status, created_at: w.created_at });
const location = (l: J): T.Location => ({ id: l.id, name: l.name, location_type: l.location_type ?? 'other', address: str(l.address), city: str(l.city), state: str(l.state), pincode: str(l.pincode), latitude: l.latitude, longitude: l.longitude, contact_name: str(l.contact_name), contact_phone: str(l.contact_phone), contact_email: str(l.contact_email), status: l.status });
const model = (m: J): T.MachineModel => ({ id: m.id, name: m.name, manufacturer: str(m.manufacturer), board_type: str(m.board_type), tray_count: m.tray_count, total_slot_positions: m.total_slot_positions, notes: str(m.notes), status: m.status, layout: (m.layout ?? []).map((s: J) => ({ tray_no: s.tray_no, slot_no: s.slot_no, slot_type: s.slot_type, default_capacity: s.default_capacity, is_usable: s.is_usable !== false })) });
const machine = (m: J): T.Machine => ({ id: m.id, machine_code: m.machine_code, name: str(m.name), serial_number: str(m.serial_number), model_id: m.model_id, warehouse_id: m.warehouse_id, location_id: m.location_id, status: m.status, connectivity: m.connectivity ?? 'offline', last_seen_at: m.last_seen_at, installed_at: m.installed_at, working_start_time: str(m.working_start_time), working_end_time: str(m.working_end_time), refill_window_start: str(m.refill_window_start), refill_window_end: str(m.refill_window_end), app_version: m.app_version ?? '—', config_version: m.config_version ?? 0, current_temperature_c: m.current_temperature_c, temperature_read_at: m.temperature_read_at, target_temperature_c: m.target_temperature_c, target_temperature_set_by: m.target_temperature_set_by, paired: !!m.paired, kiosk_mode_state: m.kiosk_mode_state ?? 'locked', service_mode_active: !!m.service_mode_active, created_at: m.created_at });
const slot = (mid: number) => (s: J): T.Slot => ({ id: s.id, machine_id: mid, tray_no: s.tray_no, slot_no: s.slot_no, slot_code: s.slot_code, slot_type: s.slot_type, product_id: s.product_id, capacity: s.capacity, quantity_on_hand: s.quantity_on_hand, selling_price_paise: s.selling_price_paise ?? 0, is_visible: s.is_visible, is_enabled: s.is_enabled, status: s.status, consecutive_failures: s.consecutive_failures, stock_verified: true, version: s.version, batches: [] });
const product = (p: J): T.Product => ({ id: p.id, sku: p.sku, name: p.name, brand_id: p.brand_id, category_id: p.category_id, description: str(p.description), size_value: p.size_value ?? 0, size_unit: p.size_unit ?? 'pcs', uom: str(p.uom), pieces_per_uom: p.pieces_per_uom ?? 1, barcode: str(p.barcode), shelf_life_days: p.shelf_life_days ?? 0, mrp_paise: p.mrp_paise, default_price_paise: p.default_price_paise ?? p.mrp_paise, is_popular: !!p.is_popular, low_stock_threshold: p.low_stock_threshold ?? 0, status: p.status, created_at: p.created_at, updated_at: p.updated_at, color: '', thumb_url: p.image_thumb_url ?? null,
  images: p.images?.length ? p.images.filter((i: J) => i.status !== 'deleted').map((i: J) => ({ id: i.id, url: i.url, thumb_url: i.thumb_url, is_primary: i.is_primary, status: i.status, uploaded_at: i.created_at ?? '' })) : p.image_url ? [{ id: 0, url: p.image_url, thumb_url: p.image_thumb_url, is_primary: true, status: 'active', uploaded_at: '' }] : [] });
const place = (w: number | null, u: number | null, s: number | null): T.Place | null => (w ? { kind: 'warehouse', id: w } : u ? { kind: 'user', id: u } : s ? { kind: 'slot', id: s } : null);
const refillItem = (i: J): T.RefillItem => ({ id: i.id, machine_slot_id: i.machine_slot_id, product_id: i.product_id, batch_id: i.batch_id, planned_qty: i.planned_qty, issued_qty: i.issued_qty, loaded_qty: i.loaded_qty, returned_qty: i.returned_qty, damaged_qty: i.damaged_qty, missing_qty: i.missing_qty });
const refill = (t: J): T.RefillTask => ({ id: t.id, task_no: t.task_no, machine_id: t.machine_id, warehouse_id: t.warehouse_id, assigned_to: t.assigned_to, created_by: t.created_by, type: t.type, source: t.source ?? 'dashboard', status: t.status, scheduled_for: t.scheduled_for ?? t.created_at, started_at: t.started_at, completed_at: t.completed_at, cancelled_reason: t.cancelled_reason, created_at: t.created_at, items: (t.items ?? []).map(refillItem) });
const orderItem = (o: J) => (i: J): T.OrderItem => {
  const s = db.slots.find(x => x.id === i.machine_slot_id) ?? db.slots.find(x => x.machine_id === o.machine_id && x.slot_code === i.slot_code);
  const pid = i.product_id ?? db.products.find(p => p.name === i.product_name)?.id ?? s?.product_id ?? 0;
  return { id: i.id, line_no: i.line_no, machine_slot_id: i.machine_slot_id ?? s?.id ?? 0, product_id: pid, quantity: i.quantity, mrp_paise: i.mrp_paise ?? i.unit_price_paise, unit_price_paise: i.unit_price_paise, line_total_paise: i.line_total_paise, item_status: i.item_status, dispensed_qty: i.dispensed_qty ?? 0, failed_qty: i.failed_qty ?? 0, unknown_qty: i.unknown_qty ?? 0, review: i.item_status === 'unknown' && i.unknown_qty > 0 ? 'pending' : 'none' };
};
const payment = (p: J): T.Payment => ({ id: p.id, attempt_no: p.attempt_no, razorpay_qr_id: str(p.razorpay_qr_id), razorpay_order_id: str(p.razorpay_order_id), razorpay_payment_id: p.razorpay_payment_id ?? null, upi_ref: p.upi_ref ?? null, amount_paise: p.amount_paise, method: 'upi', status: p.status, qr_expires_at: p.qr_expires_at ?? '', confirmed_at: p.confirmed_at ?? null, failure_reason: p.failure_reason ?? null, reconciliation_status: p.reconciliation_status ?? 'pending', events: [] });
const order = (o: J): T.Order => ({ id: o.id, order_no: o.order_no, machine_id: o.machine_id, status: o.status, subtotal_mrp_paise: o.subtotal_mrp_paise, discount_paise: o.discount_paise, total_paise: o.total_paise, item_count: o.item_count, created_at: o.created_at, paid_at: o.paid_at, completed_at: o.completed_at, items: (o.items ?? []).map(orderItem(o)), payments: (o.payments ?? []).map(payment),
  dispense: (o.dispense_events ?? []).map((d: J) => ({ id: String(d.id), line_no: d.line_no, unit_no: d.unit_no, machine_slot_id: d.machine_slot_id, batch_id: d.batch_id ?? null, result: d.result, error_code: d.error_code ?? null, finished_at: d.finished_at ?? d.created_at })) });
const refund = (r: J): T.Refund => ({ id: r.id, refund_no: r.refund_no ?? `RF-${String(r.id).padStart(6, '0')}`, order_id: r.order_id, line_no: r.line_no ?? null, order_item_id: r.order_item_id ?? null, payment_id: r.payment_id, razorpay_refund_id: r.razorpay_refund_id ?? null, amount_paise: r.amount_paise, reason: r.reason, trigger: r.initiated_by ? 'manual' : 'auto', status: r.status, initiated_by: r.initiated_by ?? null, created_at: r.created_at, processed_at: r.processed_at ?? null, failure_reason: r.failure_reason ?? null });

// ---------- loaders: each fills its collections; a 403 (role lacks the view permission) leaves them empty ----------
/** One machine's pairing, config versions, commands and status history: fetched when its page (or a screen that needs
 *  them) opens, once per load of the machines; a change to the machine reloads them. */
const extras = new Map<number, Promise<void>>();
const without = <X extends { machine_id: number }>(xs: X[], mid: number) => xs.filter(x => x.machine_id !== mid);
export function machineExtras(mid: number, fresh = false): Promise<void> {
  if (fresh) extras.delete(mid);
  let p = extras.get(mid);
  if (!p) {
    const may = (x: Promise<J[]>) => x.catch((e: unknown) => { if (e instanceof ApiError && (e.code === 'forbidden' || e.code === 'not_found')) return [] as J[]; throw e; });
    p = Promise.all([A(`/machines/${mid}/pairing`), list(`/machines/${mid}/config/versions`), list(`/machines/${mid}/commands`), list(`/machines/${mid}/status-history`), (allowed('machines.service_codes') ? may(list(`/machines/${mid}/service-codes`)) : Promise.resolve([] as J[])), may(list(`/machines/${mid}/service-sessions`))]).then(([pairing, versions, commands, history, codes, sessions]) => {
      db.devices = [...without(db.devices, mid), ...(pairing.device ? [{ ...pairing.device, machine_id: mid, status: 'active', revoked_at: null }] : [])];
      const pin = pairing.pending_pin, cached = pinCache.get(mid);
      db.pairing_codes = [...without(db.pairing_codes, mid), ...(pin ? [{ id: mid, machine_id: mid, code: cached && cached.expires_at === pin.expires_at ? cached.code : '', created_by: 0, created_at: pin.created_at, expires_at: pin.expires_at, used_at: null, failed_attempts: 0, status: 'active' as const }] : [])];
      db.config_versions = [...without(db.config_versions, mid), ...versions.map((v: J) => ({ id: v.id ?? v.version, machine_id: mid, version_no: v.version ?? v.version_no, changed_by: v.changed_by ?? 0, changed_by_name: v.changed_by_name, change_note: str(v.change_note), created_at: v.created_at, acknowledged_at: v.acknowledged_at, slot_count: v.slot_count ?? 0 }))];
      db.commands = [...without(db.commands, mid), ...commands.map((c: J) => ({ id: String(c.id), machine_id: mid, command_type: c.command_type, payload: Object.fromEntries(Object.entries(c.payload ?? {}).map(([k, x]) => [k, flat(x)])), status: c.status, issued_by: c.issued_by ?? 0, issued_at: c.issued_at ?? c.created_at, delivered_at: c.delivered_at ?? null, completed_at: c.completed_at ?? null, result: text(c.result) }))];
      db.status_history = [...without(db.status_history, mid), ...history.map((h: J, k: number) => ({ id: h.id ?? mid * 1e5 + k, machine_id: mid, status: h.status, reason: str(h.reason), started_at: h.started_at, ended_at: h.ended_at }))];
      // Part 8: the code itself is never returned again; one issued in this tab is kept in codeCache
      db.service_codes = [...without(db.service_codes, mid), ...codes.map((c: J) => ({ id: c.id, machine_id: mid, code: codeCache.get(c.id) ?? '', purpose: c.purpose, issued_to_user_id: c.issued_to_user_id ?? null, issued_by: c.issued_by ?? 0, issued_at: c.issued_at, expires_at: c.expires_at, used_at: c.used_at ?? (c.status === 'used' ? c.issued_at : null), revoked_at: c.revoked_at ?? (c.status === 'revoked' ? c.issued_at : null) }))];
      db.service_sessions = [...without(db.service_sessions, mid), ...sessions.map((x: J) => ({ id: x.id, machine_id: mid, user_id: x.user_id ?? null, user_name: x.user_name ?? null, login_method: x.login_method, started_at: x.started_at, ended_at: x.ended_at ?? null, end_reason: x.end_reason ?? null, actions: (x.actions ?? []).map((a: J) => (typeof a === 'string' ? a : `${String(a.action ?? a.type ?? '').replace(/_/g, ' ')}${a.at ? ' ' + new Date(a.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : ''}`)) }))];
    }, (e: unknown) => { extras.delete(mid); throw e; });
    extras.set(mid, p);
  }
  return p;
}
/** PINs made in this tab (Part 2 shows each PIN once; the server never returns it again). */
export const pinCache = new Map<number, { code: string; expires_at: string }>();
/** Service codes issued in this tab (Part 8 shows each code once). */
export const codeCache = new Map<number, string>();
/** Alerts this browser has opened (read is a per-viewer flag, not stored by the API). */
const READ_KEY = 'vt24:alerts-read';
export const readAlerts: Set<number> = (() => { try { return new Set<number>(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch { return new Set<number>(); } })();
export const markRead = (ids: number[]) => { ids.forEach(i => readAlerts.add(i)); try { localStorage.setItem(READ_KEY, JSON.stringify([...readAlerts].slice(-2000))); } catch { /* storage blocked */ } };
const orderCache = new Map<number, { updated_at: string; full: J }>();
const batchSeen = (b: J) => { if (b.batch_id && !db.batches.some(x => x.id === b.batch_id)) db.batches.push({ id: b.batch_id, product_id: b.product_id, batch_no: b.batch_no, mfg_date: str(b.mfg_date), expiry_date: str(b.expiry_date) }); };
type Need = (k: LiveKey) => Promise<void>;
const LOADERS: Record<string, (need: Need) => Promise<void>> = {
  roles: async () => { const r = await A('/roles'); db.roles = r.roles.map((x: J) => ({ id: x.id, code: x.code, name: x.name, description: str(x.description), is_system: x.is_system })); db.permissions = r.permissions; db.role_permissions = Object.fromEntries(r.roles.map((x: J) => [x.code, x.permissions])) as DB['role_permissions']; },
  users: async () => {
    const us = await list('/users');
    const [full, sessions] = await Promise.all([each(us, u => A(`/users/${u.id}`)), each(us, async u => (await A(`/users/${u.id}/sessions`)).data.map((s: J) => ({ ...s, user_id: u.id, revoked_at: null })))]);
    db.users = full.map(user); db.sessions = sessions.flat();
  },
  warehouses: async () => { db.warehouses = (await list('/warehouses')).map(warehouse); },
  locations: async () => { db.locations = (await list('/locations')).map(location); },
  groups: async () => { db.groups = (await list('/machine-groups')).map((g: J) => ({ id: g.id, name: g.name, description: str(g.description), machine_ids: g.machine_ids ?? [], created_at: g.created_at })); },
  models: async () => { db.models = (await each(await list('/machine-models'), m => A(`/machine-models/${m.id}`))).map(model); },
  machines: async () => {   // list + detail + slots per machine; the rest of a machine's page loads when it opens (machineExtras)
    const ms = await each(await list('/machines'), m => A(`/machines/${m.id}`));
    const slots = await each(ms, m => A(`/machines/${m.id}/slots`));
    db.machines = ms.map(machine);   // machines and their slots change together, so a screen never mixes old and new
    db.slots = ms.flatMap((m, i) => slots[i].data.map(slot(m.id)));
    extras.clear();
  },
  brands: async () => { db.brands = (await list('/brands')).map((b: J) => ({ id: b.id, name: b.name, status: b.status })); },
  categories: async () => { db.categories = (await list('/categories')).map((c: J) => ({ id: c.id, name: c.name, sort_order: c.sort_order, status: c.status })); },
  products: async () => { db.products = (await list('/products')).map(product); },
  stock: async need => {   // inventory, receipts, adjustments and ledger load side by side
    const [inv, receipts, adjustments, ledger] = await Promise.all([
      need('warehouses').then(() => each(db.warehouses, async w => (await A(`/warehouses/${w.id}/inventory?by=batch`)).data.map((r: J) => ({ ...r, warehouse_id: w.id })))),
      list('/stock-receipts').then(rs => each(rs, r => A(`/stock-receipts/${r.id}`))), list('/stock-adjustments'), list('/inventory-ledger')]);
    inv.flat().forEach(batchSeen);
    db.warehouse_inventory = inv.flat().map((r: J, k: number) => ({ id: k + 1, warehouse_id: r.warehouse_id, product_id: r.product_id, batch_id: r.batch_id, qty_on_hand: r.qty_on_hand, qty_reserved: r.qty_reserved, qty_damaged: r.qty_damaged, updated_at: '' }));
    db.receipts = receipts.map((r: J) => { r.items.forEach(batchSeen); return { id: r.id, receipt_no: r.receipt_no, warehouse_id: r.warehouse_id, source_name: str(r.source_name), received_at: r.received_at ?? r.created_at, status: r.status, received_by: r.received_by ?? r.created_by ?? 0, notes: str(r.notes), created_at: r.created_at, items: r.items.map((i: J) => ({ id: i.id, product_id: i.product_id, batch_id: i.batch_id, received_qty: i.received_qty, accepted_qty: i.accepted_qty, damaged_qty: i.damaged_qty, unit_cost_paise: i.unit_cost_paise })) }; });
    db.adjustments = adjustments.map((a: J) => ({ id: a.id, adjustment_no: a.adjustment_no, warehouse_id: a.warehouse_id, machine_slot_id: a.machine_slot_id, product_id: a.product_id, batch_id: a.batch_id, qty_change: a.qty_change, reason: a.reason, note: str(a.note ?? a.notes), status: a.status, requested_by: a.requested_by, approved_by: a.approved_by, created_at: a.created_at, approved_at: a.approved_at }));
    db.ledger = ledger.map((l: J) => ({ id: l.id, movement_type: l.movement_type, product_id: l.product_id, batch_id: l.batch_id, quantity: l.quantity, from: place(l.from_warehouse_id, l.from_user_id, l.from_slot_id), to: place(l.to_warehouse_id, l.to_user_id, l.to_slot_id), balance_after: l.balance_after, reference_type: str(l.reference_type), reference_id: String(l.reference_id ?? ''), user_id: l.user_id, machine_id: l.machine_id, created_at: l.created_at }));
  },
  refills: async need => {   // refiller stock names its product and batch; the tasks' items carry the batch ids
    const [tasks, held] = await Promise.all([list('/refill-tasks').then(ts => each(ts, t => A(`/refill-tasks/${t.id}`))), list('/refiller-stock'), need('products')]);
    db.refill_tasks = tasks.map(t => { t.items.forEach(batchSeen); return refill(t); });
    db.refiller_inventory = held.map((r: J, k: number) => {
      const pid = r.product_id ?? db.products.find(p => p.name === r.product_name)?.id ?? 0;
      const bid = r.batch_id ?? db.batches.find(b => b.product_id === pid && b.batch_no === r.batch_no)?.id ?? 0;
      return { id: k + 1, user_id: r.user_id, product_id: pid, batch_id: bid, qty_on_hand: r.qty_on_hand, updated_at: '' };
    });
  },
  alerts: async () => {
    const may = (x: Promise<J>) => x.catch((e: unknown) => { if (e instanceof ApiError && e.code === 'forbidden') return { data: [] }; throw e; });
    const [active, resolved, errors] = await Promise.all([list('/alerts?status=active'), may(A('/alerts?status=resolved&limit=200')), may(A('/machine-errors?limit=200'))]);
    db.alerts = [...active, ...resolved.data].map((a: J) => ({ id: a.id, alert_type: a.alert_type, severity: a.severity, status: a.status, machine_id: a.machine_id, warehouse_id: a.warehouse_id, slot_id: a.slot_id, order_id: a.order_id, title: a.title, details: str(a.details), dedupe_key: str(a.dedupe_key), assigned_to: a.assigned_to, acknowledged_by: a.acknowledged_by, acknowledged_at: a.acknowledged_at, resolved_by: a.resolved_by, resolved_at: a.resolved_at, resolution_note: a.resolution_note, occurrence_count: a.occurrence_count ?? 1, first_seen: a.first_seen, last_seen: a.last_seen, read: a.status !== 'open' || readAlerts.has(a.id) }));
    db.machine_errors = errors.data.map((e: J) => ({ id: e.id, machine_id: e.machine_id, slot_id: e.slot_id, order_id: e.order_id, error_code: e.error_code, error_message: str(e.error_message), severity: e.severity, occurred_at: e.occurred_at, received_at: e.received_at }));
  },
  sales: async need => {
    await Promise.all([need('products'), need('machines')]);   // order lines look up products and slots
    const [rows, refunds] = await Promise.all([list('/orders'), list('/refunds')]);
    // ponytail: item detail for the newest 200 orders (cached until the order changes); older ones keep their totals only.
    // Swap for GET /dashboard/summary and per-report queries when Part 9 arrives.
    const recent = [...rows].sort((a: J, b: J) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 200);
    await each(recent.filter((o: J) => orderCache.get(o.id)?.updated_at !== o.updated_at), async (o: J) => { orderCache.set(o.id, { updated_at: o.updated_at, full: await A(`/orders/${o.id}`) }); });
    db.orders = rows.map((o: J) => order(orderCache.get(o.id)?.full ?? { ...o, payments: o.payment_status ? [{ id: -o.id, attempt_no: 1, amount_paise: o.total_paise, status: o.payment_status }] : [] })); const byNo = new Map(db.orders.map(o => [o.order_no, o.id]));
    db.refunds = refunds.map((r: J) => refund({ ...r, order_id: r.order_id ?? byNo.get(r.order_no) }));
  },
};
export type LiveKey = 'roles' | 'users' | 'warehouses' | 'locations' | 'groups' | 'models' | 'machines' | 'brands' | 'categories' | 'products' | 'stock' | 'refills' | 'sales' | 'alerts';
const ALL_KEYS: LiveKey[] = ['roles', 'users', 'warehouses', 'locations', 'groups', 'models', 'machines', 'brands', 'categories', 'products', 'stock', 'refills', 'sales', 'alerts'];
const loaded = new Set<LiveKey>();
let perms = new Set<string>();
const allowed = (p: string) => !perms.size || perms.has(p);

export let lastLoadError: string | null = null;
/** Collections whose last load failed for a reason other than permission (connection, server error). The shell shows a Retry banner. */
export const failedLive = new Set<LiveKey>();
/** Runs the loaders for `keys` in parallel; a loader that needs another collection waits for it (and loads it once if it
 *  was never loaded). A 403 / 404 means the role can't see that part: it stays empty. */
async function run(keys: LiveKey[]) {
  const errs: string[] = [], cur: Partial<Record<LiveKey, Promise<void>>> = {};
  const need: Need = k => (cur[k] ??= keys.includes(k) || !loaded.has(k) ? LOADERS[k](need).then(() => { loaded.add(k); }) : Promise.resolve());
  await Promise.all(keys.map(k => need(k).then(() => { failedLive.delete(k); }, (e: unknown) => {
    if (e instanceof ApiError && (e.code === 'forbidden' || e.code === 'not_found')) { failedLive.delete(k); return; }
    failedLive.add(k); errs.push(`${k}: ${e instanceof Error ? e.message : String(e)}`);
  })));
  lastLoadError = errs.length ? errs.join('; ') : null;
  if (errs.length) console.warn('Live data not fully loaded:', lastLoadError);
}
let readyP: Promise<void> = Promise.resolve();
/** Screens wait for this before reading the store (useData), so they show their loading state until the data is in. */
export const liveReady = () => readyP;
/** Fill the store from the database after sign-in, in the background. Never throws; problems are in lastLoadError. */
/** `permissions` from the signed-in user: collections the role can't view are not requested (no 403s). */
export function loadAll(permissions: string[] = []) {
  perms = new Set(permissions); loaded.clear(); failedLive.clear();
  readyP = run(ALL_KEYS.filter(k => (k !== 'users' && k !== 'roles') || allowed('users.view'))).then(bump); return readyP;
}
// ---------- live updates: admin WebSocket (Part 5) ----------
// The server pushes small events; each one makes us re-read the collection it is about (debounced), so screens stay current
// without polling. Events missed while disconnected are not resent: after every reconnect the open collections are re-read.
type LiveEvent = { event: string; data: J };
const eventSubs = new Set<(e: LiveEvent) => void>();
/** Screens / the shell can react to events too (toasts for new alerts). */
export const onLiveEvent = (fn: (e: LiveEvent) => void) => { eventSubs.add(fn); return () => { eventSubs.delete(fn); }; };
const wsUrl = () => new URL(API_BASE + '/admin/ws', window.location.href).href.replace(/^http/, 'ws');
let ws: WebSocket | null = null, wsOn = false, wsTries = 0, wsTimer = 0, backupT = 0, connectedOnce = false, flushT = 0, offToken: (() => void) | null = null;
const due = new Set<LiveKey>();
const queue = (...keys: LiveKey[]) => { keys.forEach(k => due.add(k)); clearTimeout(flushT); flushT = window.setTimeout(() => { const ks = [...due]; due.clear(); void reload(...ks); }, 1200); };
const REACT: Record<string, (d: J) => void> = {
  machine: () => queue('machines'),
  alert: () => queue('alerts'),
  order: () => queue('sales'),
  refill_task: () => queue('refills'),
  command: d => { if (d.machine_id && extras.has(d.machine_id)) void machineExtras(d.machine_id, true).then(bump); },
  app_update: () => bump(),   // the App updates page re-reads its release
};
function wsConnect() {
  if (!wsOn || !authToken()) return;
  const s = new WebSocket(wsUrl()); ws = s;
  s.onopen = () => s.send(JSON.stringify({ type: 'auth', access_token: authToken() }));
  s.onmessage = m => {
    let msg: J; try { msg = JSON.parse(m.data); } catch { return; }
    if (msg.type === 'ready') { if (connectedOnce) queue('alerts', 'machines', 'sales', 'refills'); connectedOnce = true; wsTries = 0; }
    else if (msg.type === 'event') { REACT[String(msg.event).split('.')[0]]?.(msg.data ?? {}); eventSubs.forEach(f => f({ event: msg.event, data: msg.data ?? {} })); }
  };
  s.onclose = e => {
    if (ws !== s) return; ws = null; if (!wsOn) return;
    if (e.code === 4401) {   // login problem on the socket
      if (e.reason === 'session_ended') { void getMe().catch(() => { /* the 401 path ends the session and shows the login page */ }); return; }
      void refresh().then(() => wsLater(500), () => { void getMe().catch(() => {}); });
      return;
    }
    wsLater(e.code === 1001 ? 1500 : [1, 2, 5, 10, 30][Math.min(wsTries, 4)] * 1000);
  };
}
const wsLater = (ms: number) => { wsTries++; clearTimeout(wsTimer); wsTimer = window.setTimeout(wsConnect, ms); };
/** Start after sign-in. Also re-reads alerts every 5 minutes as a backup in case the socket silently stops (doc, Part 5). */
export function startLive() {
  stopLive(); wsOn = true; connectedOnce = false; wsTries = 0; wsConnect();
  offToken = onToken(t => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'auth', access_token: t })); });
  backupT = window.setInterval(() => { if (document.visibilityState === 'visible') void reload('alerts'); }, 5 * 60_000);
}
export function stopLive() { wsOn = false; clearTimeout(wsTimer); clearInterval(backupT); offToken?.(); offToken = null; const s = ws; ws = null; s?.close(1000); }
/** For the status banner / tests: is the live connection up? */
export const liveConnected = () => ws?.readyState === WebSocket.OPEN && connectedOnce;
/** Load again whatever failed (Retry button, and automatically when the server is reachable again). */
export const retryFailed = () => (failedLive.size ? reload(...failedLive) : Promise.resolve());
onReachability(() => { if (apiReachable()) void retryFailed(); });
/** Re-read collections after a change, then refresh the screens. */
export async function reload(...keys: LiveKey[]) { await run(keys); bump(); }
/** Run a change, then re-read what it touched. */
export async function write<X>(fn: () => Promise<X>, ...keys: LiveKey[]): Promise<X> { const x = await fn(); await reload(...keys); return x; }
