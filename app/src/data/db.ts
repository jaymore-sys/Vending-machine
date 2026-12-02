// In-memory mock database seeded deterministically (REQUIREMENT_GAPS G-35). The ONLY place data lives.
// ponytail: memory-only store (prefs persist separately); add IndexedDB persistence if demo state must survive reloads.
import type * as T from './types';

const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
export const NOW = Date.now();
export const iso = (ms: number) => new Date(ms).toISOString();
const dayStart = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const TODAY = dayStart(NOW);

function prng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let R = prng(24);
const rnd = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));
const pick = <X,>(a: X[]) => a[Math.floor(R() * a.length)];
const chance = (p: number) => R() < p;
const hex = (n: number) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(R() * 16)]).join('');
const alnum = (n: number) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(R() * 32)]).join('');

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

const PRODUCTS: [string, string, string, number, 'ml' | 'g' | 'pcs', number, string][] = [
  // name, brand, category, size, unit, mrp ₹, colour
  ['Coca-Cola', 'Coca-Cola', 'Cold drinks', 300, 'ml', 40, '#c8102e'], ['Thums Up', 'Coca-Cola', 'Cold drinks', 300, 'ml', 40, '#1c3f94'], ['Sprite', 'Coca-Cola', 'Cold drinks', 300, 'ml', 40, '#00a650'],
  ['Pepsi', 'PepsiCo', 'Cold drinks', 250, 'ml', 35, '#004b93'], ['Mountain Dew', 'PepsiCo', 'Cold drinks', 250, 'ml', 35, '#76a12b'], ['7UP', 'PepsiCo', 'Cold drinks', 250, 'ml', 35, '#0b8f3c'],
  ['Maaza Mango', 'Coca-Cola', 'Juices', 250, 'ml', 30, '#f5a300'], ['Frooti', 'Parle Agro', 'Juices', 200, 'ml', 25, '#f7941d'], ['Real Mixed Fruit', 'Dabur', 'Juices', 180, 'ml', 30, '#e85d2a'],
  ['Paper Boat Aamras', 'Paper Boat', 'Juices', 200, 'ml', 35, '#d97b1c'], ['Tropicana Orange', 'PepsiCo', 'Juices', 200, 'ml', 30, '#ef7d00'], ['Bisleri Water', 'Bisleri', 'Water', 500, 'ml', 20, '#0a9ed8'],
  ['Kinley Water', 'Coca-Cola', 'Water', 1000, 'ml', 25, '#2f7fc1'], ['Red Bull', 'Red Bull', 'Energy drinks', 250, 'ml', 125, '#1e2a63'], ['Monster Energy', 'Monster', 'Energy drinks', 350, 'ml', 125, '#3d3d3d'],
  ['Sting Energy', 'PepsiCo', 'Energy drinks', 250, 'ml', 20, '#d4122d'], ['Nescafe Cold Coffee', 'Nestle', 'Coffee & dairy', 180, 'ml', 50, '#6b3f23'], ['Amul Kool Kesar', 'Amul', 'Coffee & dairy', 180, 'ml', 30, '#f2a900'],
  ['Amul Masti Buttermilk', 'Amul', 'Coffee & dairy', 200, 'ml', 15, '#3a8fd1'], ['Starbucks Frappuccino', 'Tata Starbucks', 'Coffee & dairy', 200, 'ml', 99, '#00704a'],
  ["Lay's Classic Salted", 'PepsiCo', 'Chips & namkeen', 52, 'g', 20, '#f4c430'], ["Lay's Magic Masala", 'PepsiCo', 'Chips & namkeen', 52, 'g', 20, '#1f5fa8'], ['Kurkure Masala Munch', 'PepsiCo', 'Chips & namkeen', 75, 'g', 20, '#f15a22'],
  ['Bingo Mad Angles', 'ITC', 'Chips & namkeen', 66, 'g', 20, '#e5007e'], ["Haldiram's Aloo Bhujia", "Haldiram's", 'Chips & namkeen', 150, 'g', 45, '#d71920'], ['Too Yumm Multigrain', 'Too Yumm', 'Chips & namkeen', 54, 'g', 25, '#7a3e98'],
  ['Pringles Original', 'Pringles', 'Chips & namkeen', 107, 'g', 110, '#c8102e'], ['Dairy Milk', 'Cadbury', 'Chocolates', 50, 'g', 50, '#4b1e78'], ['KitKat', 'Nestle', 'Chocolates', 37, 'g', 30, '#d8001d'],
  ['5 Star', 'Cadbury', 'Chocolates', 40, 'g', 25, '#f6b500'], ['Snickers', 'Mars', 'Chocolates', 50, 'g', 50, '#5b3a1e'], ['Munch', 'Nestle', 'Chocolates', 32, 'g', 20, '#e30613'],
  ['Good Day Cashew', 'Britannia', 'Biscuits', 75, 'g', 20, '#f2c200'], ['Oreo', 'Mondelez', 'Biscuits', 120, 'g', 35, '#0e3a80'], ['Dark Fantasy', 'Sunfeast', 'Biscuits', 75, 'g', 40, '#4a2511'],
  ['Hide & Seek', 'Parle', 'Biscuits', 100, 'g', 30, '#3b2a1a'], ['Yoga Bar Protein', 'Yoga Bar', 'Healthy snacks', 60, 'g', 99, '#2f7d5b'], ['RiteBite Max Protein', 'RiteBite', 'Healthy snacks', 50, 'g', 90, '#202a44'],
  ['Kellogg\'s Granola Bar', "Kellogg's", 'Healthy snacks', 30, 'g', 35, '#c8102e'], ['Maggi Cuppa Noodles', 'Nestle', 'Instant food', 70, 'g', 50, '#ffcd00'], ['Yippee Cup Noodles', 'Sunfeast', 'Instant food', 70, 'g', 45, '#f58220'],
  ['Center Fresh', 'Perfetti', 'Mints & gum', 22, 'g', 10, '#00a3e0'], ['Mentos Mint', 'Perfetti', 'Mints & gum', 37, 'g', 10, '#0076c0'], ['Tic Tac', 'Ferrero', 'Mints & gum', 7, 'g', 20, '#62b246'],
];
const CATS = ['Cold drinks', 'Juices', 'Water', 'Energy drinks', 'Coffee & dairy', 'Chips & namkeen', 'Chocolates', 'Biscuits', 'Healthy snacks', 'Instant food', 'Mints & gum'];
const COLD = new Set(['Cold drinks', 'Juices', 'Water', 'Energy drinks', 'Coffee & dairy']);
const CITIES: [string, string, number, number][] = [
  ['Mumbai', 'Maharashtra', 19.076, 72.8777], ['Pune', 'Maharashtra', 18.5204, 73.8567], ['Bengaluru', 'Karnataka', 12.9716, 77.5946], ['Hyderabad', 'Telangana', 17.385, 78.4867],
  ['New Delhi', 'Delhi', 28.6139, 77.209], ['Gurugram', 'Haryana', 28.4595, 77.0266], ['Chennai', 'Tamil Nadu', 13.0827, 80.2707], ['Ahmedabad', 'Gujarat', 23.0225, 72.5714],
  ['Kolkata', 'West Bengal', 22.5726, 88.3639], ['Jaipur', 'Rajasthan', 26.9124, 75.7873], ['Kochi', 'Kerala', 9.9312, 76.2673], ['Lucknow', 'Uttar Pradesh', 26.8467, 80.9462],
];
const SITES: [string, T.Location['location_type']][] = [
  ['Infinity IT Park', 'office'], ['Pulse Fitness Club', 'gym'], ['Greenfield Engineering College', 'college'], ['CityCare Hospital', 'hospital'], ['Orbit Business Centre', 'office'],
  ['Summit Tech Campus', 'office'], ['Iron Temple Gym', 'gym'], ['Riverside Medical Centre', 'hospital'], ['National Institute of Design Studies', 'college'], ['Metro Transit Hub', 'other'],
  ['Harbour View Towers', 'office'], ['Sunrise Mall Food Court', 'other'],
];
const FIRST = ['Aarav', 'Vivaan', 'Aditya', 'Ishaan', 'Rohan', 'Kabir', 'Arjun', 'Sai', 'Ananya', 'Diya', 'Priya', 'Kavya', 'Meera', 'Isha', 'Nisha', 'Rahul', 'Sneha', 'Vikram', 'Pooja', 'Karan', 'Neha', 'Amit', 'Riya', 'Suresh', 'Lakshmi', 'Farhan', 'Zoya', 'Manpreet', 'Deepak', 'Tanvi'];
const LAST = ['Sharma', 'Patel', 'Iyer', 'Reddy', 'Nair', 'Gupta', 'Khan', 'Singh', 'Mehta', 'Das', 'Kulkarni', 'Joshi', 'Menon', 'Rao', 'Bose', 'Chopra'];

function seed(): DB {
  R = prng(24);
  const seq: Record<string, number> = {};
  const db = {} as DB;
  db.seq = seq;
  db.roles = [
    { id: 1, code: 'administrator', name: 'Administrator', description: 'VendTech24 staff. Sees and manages everything.', is_system: true },
    { id: 2, code: 'admin', name: 'Admin', description: 'Client who rents machines. Sees only machines assigned to them.', is_system: true },
    { id: 3, code: 'warehouse_manager', name: 'Warehouse manager', description: 'Runs warehouse stock, receipts and refill issuing.', is_system: true },
    { id: 4, code: 'refiller', name: 'Refiller', description: 'Loads machines. Signs in on machines with Refiller ID + PIN.', is_system: true },
  ];
  db.permissions = PERMS; db.role_permissions = JSON.parse(JSON.stringify(ROLE_PERMS));
  db.warehouses = [
    { id: 1, code: 'WH-MUM-01', name: 'Mumbai Central Warehouse', address: 'Unit 4, Andheri Industrial Estate', city: 'Mumbai', state: 'Maharashtra', pincode: '400093', phone: '+91 22 4000 1100', status: 'active', created_at: iso(NOW - 400 * DAY) },
    { id: 2, code: 'WH-BLR-01', name: 'Bengaluru South Warehouse', address: 'Plot 12, Bommasandra Phase 2', city: 'Bengaluru', state: 'Karnataka', pincode: '560099', phone: '+91 80 4100 2200', status: 'active', created_at: iso(NOW - 300 * DAY) },
    { id: 3, code: 'WH-DEL-01', name: 'Delhi NCR Warehouse', address: 'Shed 7, Udyog Vihar Phase 4', city: 'Gurugram', state: 'Haryana', pincode: '122015', phone: '+91 124 420 3300', status: 'active', created_at: iso(NOW - 200 * DAY) },
  ];
  const whOfCity = (c: string) => (['Mumbai', 'Pune', 'Ahmedabad'].includes(c) ? 1 : ['Bengaluru', 'Hyderabad', 'Chennai', 'Kochi'].includes(c) ? 2 : 3);
  db.locations = SITES.map(([name, type], i) => {
    const [city, state, lat, lon] = CITIES[i];
    return { id: i + 1, name, location_type: type, address: `${rnd(1, 120)}, ${pick(['MG Road', 'Ring Road', 'Station Road', 'Link Road', 'Outer Ring Road'])}`, city, state, pincode: String(400000 + rnd(1000, 99999)).slice(0, 6), latitude: lat + (R() - 0.5) * 0.08, longitude: lon + (R() - 0.5) * 0.08, contact_name: `${pick(FIRST)} ${pick(LAST)}`, contact_phone: `+91 9${rnd(100000000, 999999999)}`, contact_email: `facility${i + 1}@example.in`, status: 'active' };
  });
  const layout = (trays: number, per: number, cap: number, beltTray = -1): T.LayoutSlot[] => Array.from({ length: trays * per }, (_, k) => ({ tray_no: Math.floor(k / per) + 1, slot_no: k + 1, slot_type: Math.floor(k / per) + 1 === beltTray ? 'belt' : 'spring', default_capacity: Math.floor(k / per) + 1 === beltTray ? cap + 4 : cap, is_usable: true }));
  db.models = [
    { id: 1, name: 'Orion 60 Combo', manufacturer: 'Kiosko Systems', board_type: 'KS-MDB v3', tray_count: 6, total_slot_positions: 48, notes: 'Snacks on top trays, drinks on belt tray 6', status: 'active', kind: 'combo', layout: layout(6, 8, 8, 6) },
    { id: 2, name: 'ChillTower 32', manufacturer: 'FrostVend', board_type: 'FV-Ctrl 2', tray_count: 4, total_slot_positions: 32, notes: 'Refrigerated, 4–8 °C', status: 'active', kind: 'cold', layout: layout(4, 8, 7) },
    { id: 3, name: 'SnackBox 40', manufacturer: 'Kiosko Systems', board_type: 'KS-MDB v2', tray_count: 5, total_slot_positions: 40, notes: 'Ambient snacks', status: 'active', kind: 'snack', layout: layout(5, 8, 10) },
  ];
  db.brands = [...new Set(PRODUCTS.map(p => p[1]))].map((name, i) => ({ id: i + 1, name, status: 'active' }));
  db.categories = CATS.map((name, i) => ({ id: i + 1, name, sort_order: i + 1, status: 'active' }));
  db.products = PRODUCTS.map(([name, brand, cat, size, unit, mrp, color], i) => {
    const mrpP = mrp * 100, created = NOW - rnd(30, 300) * DAY;
    return { id: i + 1, sku: `SKU-${String(1001 + i)}`, name, brand_id: db.brands.find(b => b.name === brand)!.id, category_id: CATS.indexOf(cat) + 1, description: `${name} ${size} ${unit}`, size_value: size, size_unit: unit, uom: unit === 'ml' ? 'case' : 'box', pieces_per_uom: unit === 'ml' ? 24 : 30, barcode: `890${rnd(1000000000, 9999999999)}`, shelf_life_days: COLD.has(cat) ? 180 : 120, mrp_paise: mrpP, default_price_paise: mrpP, is_popular: chance(0.18), low_stock_threshold: 3, status: i === 26 ? 'inactive' : 'active', created_at: iso(created), updated_at: iso(created), color, images: [] };
  });
  db.batches = []; db.price_history = [];
  for (const p of db.products) {
    for (let b = 0; b < 3; b++) {
      const mfg = NOW - (b * 40 + rnd(10, 30)) * DAY;
      const exp = b === 0 && chance(0.25) ? NOW + rnd(3, 25) * DAY : mfg + p.shelf_life_days * DAY;
      db.batches.push({ id: db.batches.length + 1, product_id: p.id, batch_no: `B${String(p.id).padStart(3, '0')}-${String.fromCharCode(65 + b)}${rnd(10, 99)}`, mfg_date: iso(mfg).slice(0, 10), expiry_date: iso(exp).slice(0, 10) });
    }
    db.price_history.push({ id: db.price_history.length + 1, product_id: p.id, machine_slot_id: null, mrp_paise: p.mrp_paise, selling_price_paise: p.default_price_paise, effective_from: p.created_at, changed_by: 1, reason: 'Product created' });
  }
  const batchesOf = (pid: number) => db.batches.filter(b => b.product_id === pid);
  // users
  db.users = []; let uid = 0;
  const mkUser = (role: T.RoleCode, wh: number[] = []): T.User => {
    const fn = FIRST[uid % FIRST.length], ln = LAST[(uid * 7) % LAST.length]; uid++;
    const u: T.User = { id: uid, role, full_name: `${fn} ${ln}`, email: `${fn}.${ln}${uid}`.toLowerCase() + '@vendtech24.in', phone: `+91 9${rnd(100000000, 999999999)}`, pin_failed_attempts: 0, pin_locked_until: null, status: 'active', last_login_at: iso(NOW - rnd(1, 6000) * MIN), created_at: iso(NOW - rnd(40, 400) * DAY), tint: uid % 5, warehouse_ids: wh, machine_ids: [] };
    if (role === 'refiller') u.refiller_code = `RF${String(100 + uid)}`;
    db.users.push(u); return u;
  };
  mkUser('administrator'); mkUser('administrator'); mkUser('administrator');
  const clients = [mkUser('admin'), mkUser('admin'), mkUser('admin'), mkUser('admin'), mkUser('admin'), mkUser('admin')];
  for (const w of db.warehouses) { mkUser('warehouse_manager', [w.id]); mkUser('warehouse_manager', [w.id]); }
  const refillers = db.warehouses.flatMap(w => Array.from({ length: 4 }, () => mkUser('refiller', [w.id])));
  while (db.users.length < 30) mkUser(pick(['admin', 'refiller', 'warehouse_manager']) as T.RoleCode, [rnd(1, 3)]);
  db.users[25].status = 'inactive'; db.users[27].status = 'blocked'; refillers[3].pin_failed_attempts = 5; refillers[3].pin_locked_until = iso(NOW + 25 * MIN);
  db.sessions = db.users.slice(0, 12).map((u, i) => ({ id: hex(12), user_id: u.id, ip_address: `49.36.${rnd(1, 254)}.${rnd(1, 254)}`, user_agent: pick(['Chrome 141 · Windows', 'Safari 19 · macOS', 'Chrome 141 · Android', 'Safari · iPhone']), created_at: iso(NOW - rnd(1, 3000) * MIN), expires_at: iso(NOW + 7 * DAY), revoked_at: i === 4 ? iso(NOW - HOUR) : null }));
  // machines
  db.machines = []; db.slots = []; db.devices = []; db.pairing_codes = []; db.status_history = []; db.config_versions = [];
  const spots = ['Lobby', 'Cafeteria', 'Floor 3 pantry', 'Reception', 'Gym floor', 'Block B', 'Library', 'OPD waiting area', 'Food court', 'Ground floor'];
  for (let i = 0; i < 48; i++) {
    const loc = db.locations[i % 12], model = db.models[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2];
    const status: T.MachineStatus = i === 45 || i === 46 ? 'new' : i === 47 ? 'retired' : i % 17 === 5 ? 'maintenance' : i % 23 === 7 ? 'out_of_service' : 'active';
    const online = status === 'active' ? !(i % 9 === 4) : status === 'maintenance' ? chance(0.5) : false;
    const installed = status === 'new' ? null : NOW - rnd(70, 400) * DAY;
    const m: T.Machine = {
      id: i + 1, machine_code: `VM-${String(101 + i).padStart(4, '0')}`, name: `${loc.name.split(' ').slice(0, 2).join(' ')} — ${spots[i % spots.length]}`, serial_number: `${model.manufacturer.slice(0, 2).toUpperCase()}${rnd(100000, 999999)}`, model_id: model.id, warehouse_id: whOfCity(loc.city), location_id: loc.id,
      status, connectivity: online ? 'online' : 'offline', last_seen_at: status === 'new' ? null : iso(online ? NOW - rnd(5, 90) * 1000 : NOW - rnd(70, 3000) * MIN), installed_at: installed ? iso(installed).slice(0, 10) : null,
      working_start_time: '07:00', working_end_time: pick(['22:00', '23:00', '23:59']), refill_window_start: '06:00', refill_window_end: '09:00', app_version: status === 'new' ? '—' : pick(['2.3.1', '2.3.1', '2.3.1', '2.2.4']), config_version: rnd(3, 18),
      current_temperature_c: model.kind === 'snack' || status === 'new' ? null : +(model.kind === 'cold' ? 4 + R() * 4 + (i % 13 === 3 ? 7 : 0) : 6 + R() * 3).toFixed(1), temperature_read_at: status === 'new' ? null : iso(NOW - rnd(1, 30) * MIN),
      target_temperature_c: model.kind === 'snack' ? null : 6, kiosk_mode_state: 'locked', service_mode_active: i === 12, created_at: iso((installed ?? NOW) - 2 * DAY),
    };
    db.machines.push(m);
    const kindCats = model.kind === 'cold' ? [...COLD] : model.kind === 'snack' ? CATS.filter(c => !COLD.has(c)) : CATS;
    const pool = db.products.filter(p => kindCats.includes(CATS[p.category_id - 1]) && p.status === 'active');
    for (const ls of model.layout) {
      const pr = model.kind === 'combo' ? db.products.filter(p => (ls.tray_no === 6) === COLD.has(CATS[p.category_id - 1]) && p.status === 'active') : pool;
      const prod = status === 'new' && chance(0.6) ? null : pick(pr);
      const cap = ls.default_capacity;
      const q = !prod ? 0 : status === 'new' ? 0 : chance(0.1) ? 0 : chance(0.2) ? rnd(1, 2) : rnd(3, cap);
      const bt = prod ? batchesOf(prod.id) : [];
      const s: T.Slot = { id: db.slots.length + 1, machine_id: m.id, tray_no: ls.tray_no, slot_no: ls.slot_no, slot_code: String(ls.tray_no * 10 + ((ls.slot_no - 1) % 8) + 1), slot_type: ls.slot_type, product_id: prod?.id ?? null, capacity: cap, quantity_on_hand: q, selling_price_paise: prod ? prod.mrp_paise - (chance(0.2) ? 500 : 0) : 0, is_visible: true, is_enabled: true, status: 'ok', consecutive_failures: 0, stock_verified: true, version: 1, batches: q ? (q > 2 && bt.length > 1 ? [{ batch_id: bt[0].id, quantity: Math.floor(q / 2) }, { batch_id: bt[1].id, quantity: q - Math.floor(q / 2) }] : [{ batch_id: bt[0].id, quantity: q }]) : [] };
      db.slots.push(s);
    }
    if (status !== 'new') {
      db.devices.push({ id: db.devices.length + 1, machine_id: m.id, device_uid: `dev-${hex(10)}`, device_model: pick(['Lenovo Tab M10', 'Samsung Galaxy Tab A8', 'Rugged Android 15"']), os_version: pick(['Android 12', 'Android 13', 'Android 14']), status: 'active', paired_at: iso(installed!), revoked_at: null, last_seen_at: m.last_seen_at });
      for (let v = Math.max(1, m.config_version - 3); v <= m.config_version; v++) db.config_versions.push({ id: db.config_versions.length + 1, machine_id: m.id, version_no: v, changed_by: pick([1, 2, 4]), change_note: v === m.config_version ? 'Price update' : pick(['Planogram change', 'Capacity tweak', 'Product swap', 'Slot disabled']), created_at: iso(NOW - (m.config_version - v + 1) * rnd(2, 6) * DAY), acknowledged_at: iso(NOW - (m.config_version - v + 1) * rnd(1, 5) * DAY), slot_count: model.layout.length });
      // status history (uptime)
      let t = NOW - 14 * DAY;
      while (t < NOW) { const off = chance(online ? 0.15 : 0.4); const len = off ? rnd(20, 400) * MIN : rnd(8, 60) * HOUR; db.status_history.push({ id: db.status_history.length + 1, machine_id: m.id, status: off ? 'offline' : 'online', reason: off ? pick(['Network lost', 'Power cut', 'Heartbeat timeout']) : 'Heartbeat resumed', started_at: iso(t), ended_at: t + len < NOW ? iso(t + len) : null }); t += len; }
      if (!online) db.status_history.push({ id: db.status_history.length + 1, machine_id: m.id, status: status === 'active' ? 'offline' : status === 'maintenance' ? 'maintenance' : 'out_of_service', reason: status === 'active' ? 'Heartbeat timeout' : 'Set by administrator', started_at: m.last_seen_at!, ended_at: null });
    } else {
      db.pairing_codes.push({ id: db.pairing_codes.length + 1, machine_id: m.id, code: String(rnd(100000, 999999)), created_by: 1, created_at: iso(NOW - rnd(1, 6) * HOUR), expires_at: iso(NOW + rnd(10, 20) * HOUR), used_at: null, failed_attempts: 0, status: 'active' });
    }
  }
  // faults
  for (const s of db.slots) { if (s.product_id && chance(0.012)) { s.status = 'faulty'; s.consecutive_failures = rnd(2, 4); } else if (s.product_id && chance(0.008)) { s.status = 'blocked'; s.consecutive_failures = 3; } else if (s.product_id && chance(0.006)) s.stock_verified = false; }
  db.slots.filter(s => s.machine_id === 3).slice(0, 2).forEach(s => s.is_visible = false);
  // access: clients get machines, refillers get machines of their warehouse
  db.machines.forEach((m, i) => { clients[i % clients.length].machine_ids.push(m.id); });
  for (const r of refillers) r.machine_ids = db.machines.filter(m => m.warehouse_id === r.warehouse_ids[0]).filter((_, k) => k % 4 === refillers.indexOf(r) % 4).map(m => m.id);
  db.groups = [
    { id: 1, name: 'Mumbai offices', description: 'Corporate sites in Mumbai', machine_ids: db.machines.filter(m => db.locations[m.location_id - 1].city === 'Mumbai').map(m => m.id), created_at: iso(NOW - 90 * DAY) },
    { id: 2, name: 'Gyms', description: 'Fitness centres — energy & protein heavy', machine_ids: db.machines.filter(m => db.locations[m.location_id - 1].location_type === 'gym').map(m => m.id), created_at: iso(NOW - 80 * DAY) },
    { id: 3, name: 'Hospitals 24×7', description: 'Round-the-clock sites', machine_ids: db.machines.filter(m => db.locations[m.location_id - 1].location_type === 'hospital').map(m => m.id), created_at: iso(NOW - 60 * DAY) },
    { id: 4, name: 'Campus pilot', description: 'College machines in the pilot', machine_ids: db.machines.filter(m => db.locations[m.location_id - 1].location_type === 'college').map(m => m.id), created_at: iso(NOW - 40 * DAY) },
    { id: 5, name: 'Cold chain', description: 'Refrigerated machines (temperature alerts)', machine_ids: db.machines.filter(m => m.model_id === 2).map(m => m.id), created_at: iso(NOW - 30 * DAY) },
  ];
  // inventory
  db.warehouse_inventory = []; db.refiller_inventory = []; db.ledger = []; db.receipts = [];
  for (const w of db.warehouses) for (const p of db.products) for (const b of batchesOf(p.id).slice(0, 2)) {
    const q = chance(0.08) ? rnd(0, 5) : rnd(20, 180);
    db.warehouse_inventory.push({ id: db.warehouse_inventory.length + 1, warehouse_id: w.id, product_id: p.id, batch_id: b.id, qty_on_hand: q, qty_reserved: chance(0.2) ? rnd(2, 12) : 0, qty_damaged: chance(0.1) ? rnd(1, 4) : 0, updated_at: iso(NOW - rnd(1, 200) * HOUR) });
  }
  for (const r of refillers.slice(0, 7)) for (let k = 0; k < rnd(2, 5); k++) { const p = pick(db.products), b = batchesOf(p.id)[0]; db.refiller_inventory.push({ id: db.refiller_inventory.length + 1, user_id: r.id, product_id: p.id, batch_id: b.id, qty_on_hand: rnd(2, 18), updated_at: iso(NOW - rnd(1, 30) * HOUR) }); }
  for (let k = 0; k < 18; k++) {
    const w = db.warehouses[k % 3], t = NOW - (k * 3 + rnd(0, 2)) * DAY - rnd(1, 8) * HOUR;
    const items = Array.from({ length: rnd(2, 6) }, () => { const p = pick(db.products); const rq = rnd(2, 10) * p.pieces_per_uom / 2; const dmg = chance(0.2) ? rnd(1, 4) : 0; return { product_id: p.id, batch_id: batchesOf(p.id)[0].id, received_qty: rq, accepted_qty: rq - dmg, damaged_qty: dmg, unit_cost_paise: Math.round(p.mrp_paise * 0.62) }; });
    const rc: T.Receipt = { id: k + 1, receipt_no: `GRN-${String(2400 + 18 - k)}`, warehouse_id: w.id, source_name: pick(['Hindustan Distributors', 'Coca-Cola Bottlers (HCCB)', 'PepsiCo Depot', 'Local cash & carry', 'Nestle Stockist']), received_at: iso(t), status: k === 0 ? 'draft' : k === 7 ? 'cancelled' : 'received', received_by: db.users.find(u => u.role === 'warehouse_manager' && u.warehouse_ids[0] === w.id)!.id, notes: k === 3 ? 'Two cartons dented' : '', created_at: iso(t), items };
    db.receipts.push(rc);
    if (rc.status === 'received') for (const it of items) db.ledger.push({ id: db.ledger.length + 1, movement_type: 'RECEIPT', product_id: it.product_id, batch_id: it.batch_id, quantity: it.accepted_qty, from: null, to: { kind: 'warehouse', id: w.id }, balance_after: rnd(40, 200), reference_type: 'receipt', reference_id: rc.receipt_no, user_id: rc.received_by, machine_id: null, created_at: rc.received_at });
  }
  db.seq.receipt = 2418;
  // refill tasks
  db.refill_tasks = [];
  const activeMachines = db.machines.filter(m => m.status === 'active' || m.status === 'maintenance');
  for (let k = 0; k < 150; k++) {
    const m = pick(activeMachines), ref = refillers.find(r => r.machine_ids.includes(m.id)) ?? pick(refillers.filter(r => r.warehouse_ids[0] === m.warehouse_id));
    const age = k < 130 ? rnd(1, 60) : 0;
    const status: T.RefillStatus = k < 128 ? (chance(0.04) ? 'cancelled' : 'completed') : (['planned', 'planned', 'issued', 'in_progress'] as T.RefillStatus[])[k % 4];
    const when = status === 'completed' || status === 'cancelled' ? NOW - age * DAY + rnd(-3, 3) * HOUR : TODAY + rnd(6, 20) * HOUR + (k % 3) * DAY;
    const slots = db.slots.filter(s => s.machine_id === m.id && s.product_id);
    const items: T.RefillItem[] = slots.filter(() => chance(0.35)).slice(0, 9).map((s, j) => {
      const planned = rnd(2, s.capacity); const issued = status === 'planned' ? 0 : planned; const done = status === 'completed';
      const dmg = done && chance(0.05) ? 1 : 0, miss = done && chance(0.03) ? 1 : 0, ret = done && chance(0.2) ? rnd(1, 2) : 0;
      return { id: k * 100 + j + 1, machine_slot_id: s.id, product_id: s.product_id!, batch_id: batchesOf(s.product_id!)[0].id, planned_qty: planned, issued_qty: issued + (done ? 0 : 0), loaded_qty: done ? Math.max(0, issued - dmg - miss - ret) : 0, returned_qty: ret, damaged_qty: dmg, missing_qty: miss };
    });
    if (!items.length) continue;
    const t: T.RefillTask = { id: db.refill_tasks.length + 1, task_no: `RT-${String(5000 + k)}`, machine_id: m.id, warehouse_id: m.warehouse_id, assigned_to: ref.id, created_by: chance(0.3) ? ref.id : db.users.find(u => u.role === 'warehouse_manager' && u.warehouse_ids[0] === m.warehouse_id)!.id, type: chance(0.2) ? 'urgent' : 'scheduled', source: chance(0.25) ? 'machine' : 'dashboard', status, scheduled_for: iso(when), started_at: status === 'in_progress' || status === 'completed' ? iso(when + 10 * MIN) : null, completed_at: status === 'completed' ? iso(when + rnd(25, 70) * MIN) : null, cancelled_reason: status === 'cancelled' ? 'Machine site closed' : null, created_at: iso(when - DAY), items };
    db.refill_tasks.push(t);
    if (status === 'completed') for (const it of items) {
      db.ledger.push({ id: db.ledger.length + 1, movement_type: 'ISSUE', product_id: it.product_id, batch_id: it.batch_id, quantity: it.issued_qty, from: { kind: 'warehouse', id: m.warehouse_id }, to: { kind: 'user', id: ref.id }, balance_after: null, reference_type: 'refill_task', reference_id: t.task_no, user_id: t.created_by, machine_id: m.id, created_at: t.started_at! });
      db.ledger.push({ id: db.ledger.length + 1, movement_type: 'REFILL', product_id: it.product_id, batch_id: it.batch_id, quantity: it.loaded_qty, from: { kind: 'user', id: ref.id }, to: { kind: 'slot', id: it.machine_slot_id }, balance_after: null, reference_type: 'refill_task', reference_id: t.task_no, user_id: ref.id, machine_id: m.id, created_at: t.completed_at! });
    }
  }
  db.seq.refill = 5150;
  // orders (60 days)
  db.orders = []; db.refunds = []; db.machine_errors = [];
  const selling = db.machines.filter(m => m.status !== 'new' && m.installed_at);
  const hourW = [0, 0, 0, 0, 0, 0, 1, 2, 4, 6, 6, 7, 10, 11, 8, 6, 7, 9, 10, 8, 5, 3, 2, 1];
  const hourSum = hourW.reduce((a, b) => a + b, 0);
  const pickHour = () => { let x = R() * hourSum; for (let h = 0; h < 24; h++) { x -= hourW[h]; if (x <= 0) return h; } return 13; };
  let ordNo = 20000;
  for (let d = 59; d >= 0; d--) {
    const day = TODAY - d * DAY, dow = new Date(day).getDay();
    for (const m of selling) {
      const loc = db.locations[m.location_id - 1];
      const base = { office: 8, gym: 7, college: 9, hospital: 8, other: 11 }[loc.location_type] * (dow === 0 || dow === 6 ? (loc.location_type === 'office' ? 0.35 : 1.2) : 1) * (m.status === 'active' ? 1 : 0.3);
      const n = Math.max(0, Math.round(base + (R() - 0.5) * 4));
      const mslots = db.slots.filter(s => s.machine_id === m.id && s.product_id);
      if (!mslots.length) continue;
      for (let k = 0; k < n; k++) {
        const ts = day + pickHour() * HOUR + rnd(0, 59) * MIN + rnd(0, 59) * 1000;
        if (ts > NOW - 2 * MIN) continue;
        const lines = Array.from({ length: chance(0.75) ? 1 : chance(0.7) ? 2 : 3 }, () => pick(mslots));
        const items: T.OrderItem[] = lines.map((s, j) => { const p = db.products[s.product_id! - 1]; const qty = chance(0.88) ? 1 : 2; return { line_no: j + 1, machine_slot_id: s.id, product_id: p.id, quantity: qty, mrp_paise: p.mrp_paise, unit_price_paise: s.selling_price_paise, line_total_paise: s.selling_price_paise * qty, item_status: 'dispensed', dispensed_qty: qty, failed_qty: 0, unknown_qty: 0, review: 'none' }; });
        const total = items.reduce((a, b) => a + b.line_total_paise, 0), mrpTot = items.reduce((a, b) => a + b.mrp_paise * b.quantity, 0);
        const outcome = R();
        const o: T.Order = { id: db.orders.length + 1, order_no: `${alnum(3)}-${ordNo++}`, machine_id: m.id, status: 'completed', subtotal_mrp_paise: mrpTot, discount_paise: mrpTot - total, total_paise: total, item_count: items.reduce((a, b) => a + b.quantity, 0), created_at: iso(ts), paid_at: iso(ts + rnd(15, 70) * 1000), completed_at: iso(ts + rnd(80, 140) * 1000), items, payments: [], dispense: [] };
        const pay = (n: number, st: T.Payment['status']): T.Payment => ({ id: db.orders.length * 3 + n, attempt_no: n, razorpay_qr_id: `qr_${alnum(14)}`, razorpay_order_id: `order_${alnum(14)}`, razorpay_payment_id: st === 'captured' ? `pay_${alnum(14)}` : null, upi_ref: st === 'captured' ? String(rnd(100000000000, 999999999999)) : null, amount_paise: total, method: 'upi', status: st, qr_expires_at: iso(ts + 180000), confirmed_at: st === 'captured' ? o.paid_at : null, failure_reason: st === 'failed' ? pick(['Payer declined', 'Bank timeout']) : st === 'expired' ? 'QR expired before payment' : null, reconciliation_status: st === 'captured' ? (chance(0.006) ? 'mismatch' : d < 1 && chance(0.4) ? 'pending' : 'matched') : 'matched', events: st === 'captured' ? [{ id: `evt_${alnum(12)}`, event_type: 'qr_code.credited', signature_valid: true, processing_result: 'ok', received_at: o.paid_at! }, { id: `evt_${alnum(12)}`, event_type: 'payment.captured', signature_valid: true, processing_result: 'ok', received_at: o.paid_at! }] : [{ id: `evt_${alnum(12)}`, event_type: st === 'failed' ? 'payment.failed' : 'qr_code.closed', signature_valid: true, processing_result: 'ok', received_at: iso(ts + 180000) }] });
        if (outcome < 0.04) { o.status = 'expired'; o.paid_at = null; o.completed_at = null; o.payments = [pay(1, 'expired')]; items.forEach(i => { i.item_status = 'pending'; i.dispensed_qty = 0; }); }
        else if (outcome < 0.06) { o.status = 'cancelled'; o.paid_at = null; o.completed_at = null; o.payments = [pay(1, 'failed')]; items.forEach(i => { i.item_status = 'pending'; i.dispensed_qty = 0; }); }
        else {
          o.payments = chance(0.05) ? [pay(1, 'expired'), pay(2, 'captured')] : [pay(1, 'captured')];
          const it = items[0];
          if (outcome < 0.085) { it.item_status = 'stuck'; it.dispensed_qty = it.quantity - 1; it.failed_qty = 1; o.status = items.length > 1 || it.quantity > 1 ? 'partially_completed' : 'refunded'; }
          else if (outcome < 0.092) { it.item_status = 'unknown'; it.dispensed_qty = it.quantity - 1; it.unknown_qty = 1; it.review = d < 3 ? 'pending' : chance(0.6) ? 'refunded' : 'no_refund'; o.status = 'partially_completed'; }
          for (const li of items) for (let u = 1; u <= li.quantity; u++) {
            const res: T.DispenseEvent['result'] = u <= li.dispensed_qty ? 'success' : li.item_status === 'unknown' ? 'unknown' : 'failed';
            const sl = db.slots[li.machine_slot_id - 1];
            o.dispense.push({ id: hex(16), line_no: li.line_no, unit_no: u, machine_slot_id: li.machine_slot_id, batch_id: sl.batches[0]?.batch_id ?? null, result: res, error_code: res === 'failed' ? pick(['E-NUDGE-MAX', 'E-MOTOR-STALL', 'E-DROP-SENSOR']) : res === 'unknown' ? 'E-NO-CONFIRM' : null, finished_at: iso(ts + 90000 + u * 4000) });
            if (res !== 'success') db.machine_errors.push({ id: db.machine_errors.length + 1, machine_id: m.id, slot_id: li.machine_slot_id, order_id: o.id, error_code: res === 'failed' ? 'E-NUDGE-MAX' : 'E-NO-CONFIRM', error_message: res === 'failed' ? `Item stuck on slot ${sl.slot_code} (nudge max reached)` : `No drop confirmation on slot ${sl.slot_code}`, severity: res === 'failed' ? 'warning' : 'critical', occurred_at: iso(ts + 95000), received_at: iso(ts + 97000) });
            if (res === 'failed' || (res === 'unknown' && li.review === 'refunded')) {
              const fail = res === 'failed' && chance(0.03);
              db.refunds.push({ id: db.refunds.length + 1, refund_no: `RF-${String(9000 + db.refunds.length)}`, order_id: o.id, line_no: li.line_no, payment_id: o.payments.at(-1)!.id, razorpay_refund_id: fail ? null : `rfnd_${alnum(14)}`, amount_paise: li.unit_price_paise, reason: res === 'failed' ? 'stuck' : 'unknown_reviewed', trigger: res === 'failed' ? 'auto' : 'manual', status: fail ? 'failed' : d < 1 && chance(0.5) ? 'pending' : 'processed', initiated_by: res === 'failed' ? null : 1, created_at: iso(ts + 100000), processed_at: fail ? null : iso(ts + rnd(2, 40) * HOUR), failure_reason: fail ? 'Gateway timeout' : null });
              if (res === 'unknown') li.item_status = 'refunded';
            }
          }
        }
        db.orders.push(o);
      }
    }
  }
  db.orders.sort((a, b) => a.created_at.localeCompare(b.created_at));
  const remap = new Map<number, number>(); db.orders.forEach((o, i) => { remap.set(o.id, i + 1); o.id = i + 1; });
  db.refunds.forEach(r => r.order_id = remap.get(r.order_id)!); db.machine_errors.forEach(e => { if (e.order_id) e.order_id = remap.get(e.order_id)!; });
  // adjustments
  db.adjustments = Array.from({ length: 22 }, (_, k): T.Adjustment => {
    const slotAdj = k % 3 === 0, s = slotAdj ? pick(db.slots.filter(x => x.product_id)) : null, p = s ? db.products[s.product_id! - 1] : pick(db.products);
    const st: T.Adjustment['status'] = k < 6 ? 'pending' : k % 7 === 0 ? 'rejected' : 'approved';
    return { id: k + 1, adjustment_no: `ADJ-${String(700 + 22 - k)}`, warehouse_id: slotAdj ? null : rnd(1, 3), machine_slot_id: s?.id ?? null, product_id: p.id, batch_id: batchesOf(p.id)[0].id, qty_change: pick([-1, -2, -3, -5, 2, 4, -12]), reason: pick(['count_mismatch', 'damaged', 'expired', 'missing', 'other']) as T.AdjReason, note: pick(['Found during weekly count', 'Crushed carton', 'Past expiry', 'Short delivery', '']), status: st, requested_by: pick(db.users.filter(u => u.role === 'warehouse_manager' || u.role === 'refiller')).id, approved_by: st === 'pending' ? null : 7, created_at: iso(NOW - k * 2 * DAY - rnd(1, 20) * HOUR), approved_at: st === 'pending' ? null : iso(NOW - k * 2 * DAY + 3 * HOUR) };
  });
  db.seq.adjustment = 723;
  // commands, service
  db.commands = []; db.service_codes = []; db.service_sessions = [];
  const types: T.CommandType[] = ['sync_config', 'set_temperature', 'restart_app', 'upload_logs', 'motor_home', 'test_dispense', 'maintenance_on'];
  for (let k = 0; k < 120; k++) { const m = pick(selling), ty = pick(types), t = NOW - rnd(10, 20000) * MIN; const st = chance(0.9) ? 'done' : chance(0.5) ? 'failed' : 'expired'; db.commands.push({ id: hex(16), machine_id: m.id, command_type: ty, payload: ty === 'set_temperature' ? { target_c: 6 } : ty === 'test_dispense' ? { slot: rnd(11, 48) } : {}, status: st, issued_by: pick([1, 2, 4, 5]), issued_at: iso(t), delivered_at: iso(t + 4000), completed_at: iso(t + rnd(5, 60) * 1000), result: st === 'done' ? 'OK' : st === 'failed' ? 'Board did not respond' : null }); }
  db.commands.sort((a, b) => b.issued_at.localeCompare(a.issued_at));
  for (let k = 0; k < 40; k++) { const m = pick(selling), ref = pick(refillers), t = NOW - rnd(1, 20) * DAY - rnd(1, 10) * HOUR; db.service_sessions.push({ id: k + 1, machine_id: m.id, user_id: ref.id, login_method: chance(0.85) ? 'refiller_pin' : 'access_code', started_at: iso(t), ended_at: iso(t + rnd(8, 45) * MIN), end_reason: chance(0.8) ? 'logout' : 'timeout', actions: [pick(['Refill confirmed', 'Test dispense slot 23', 'Opened door', 'Motor home']), 'Exit service mode'] }); }
  for (let k = 0; k < 8; k++) { const m = pick(selling), t = NOW - rnd(1, 600) * MIN; db.service_codes.push({ id: k + 1, machine_id: m.id, code: String(rnd(10000000, 99999999)), purpose: chance(0.7) ? 'service' : 'kiosk_exit', issued_to_user_id: pick(refillers).id, issued_by: 1, issued_at: iso(t), expires_at: iso(t + 2 * HOUR), used_at: chance(0.5) ? iso(t + 20 * MIN) : null, revoked_at: null }); }
  // app releases & rollouts
  db.releases = [
    { id: 1, version_name: '2.2.4', version_code: 224, size_bytes: 38_200_000, checksum_sha256: hex(64), release_notes: 'Payment retry fixes.', status: 'released', created_by: 1, created_at: iso(NOW - 70 * DAY) },
    { id: 2, version_name: '2.3.1', version_code: 231, size_bytes: 39_900_000, checksum_sha256: hex(64), release_notes: 'Faster QR screen, cart timeout setting, nearest-expiry batch picking.', status: 'released', created_by: 1, created_at: iso(NOW - 21 * DAY) },
    { id: 3, version_name: '2.4.0-rc1', version_code: 240, size_bytes: 41_100_000, checksum_sha256: hex(64), release_notes: 'Release candidate: service-mode redesign, temperature target sync.', status: 'draft', created_by: 2, created_at: iso(NOW - 2 * DAY) },
  ];
  const upd = (ms: T.Machine[], done: boolean) => ms.map(m => ({ machine_id: m.id, status: (done ? (m.app_version === '2.3.1' ? 'installed' : 'failed') : pick(['installed', 'installed', 'downloading', 'pending'])) as T.UpdateStatus, error_message: done && m.app_version !== '2.3.1' ? 'Install timed out' : null }));
  db.rollouts = [
    { id: 1, release_id: 2, target_type: 'warehouse', target_id: 1, status: 'completed', started_by: 1, started_at: iso(NOW - 20 * DAY), updates: upd(selling.filter(m => m.warehouse_id === 1), true) },
    { id: 2, release_id: 2, target_type: 'group', target_id: 2, status: 'active', started_by: 1, started_at: iso(NOW - 3 * DAY), updates: upd(selling.filter(m => db.groups[1].machine_ids.includes(m.id)), false) },
  ];
  // alerts derived from state
  db.alerts = []; const A = (a: Partial<T.Alert> & Pick<T.Alert, 'alert_type' | 'severity' | 'title' | 'details' | 'dedupe_key'>, hoursAgo: number) => { const first = NOW - hoursAgo * HOUR; db.alerts.push({ id: db.alerts.length + 1, status: 'open', machine_id: null, warehouse_id: null, slot_id: null, order_id: null, assigned_to: null, acknowledged_by: null, acknowledged_at: null, resolved_by: null, resolved_at: null, resolution_note: null, occurrence_count: 1, first_seen: iso(first), last_seen: iso(Math.min(NOW, first + rnd(0, 3) * HOUR)), read: hoursAgo > 6, ...a }); };
  for (const m of db.machines.filter(x => x.status === 'active' && x.connectivity === 'offline')) A({ alert_type: 'machine_offline', severity: 'critical', machine_id: m.id, warehouse_id: m.warehouse_id, title: `${m.machine_code} is offline`, details: `No heartbeat since ${new Date(m.last_seen_at!).toLocaleString('en-IN')}.`, dedupe_key: `offline:${m.id}`, occurrence_count: rnd(1, 6) }, (NOW - Date.parse(m.last_seen_at!)) / HOUR);
  for (const s of db.slots.filter(x => x.status !== 'ok')) { const m = db.machines[s.machine_id - 1]; A({ alert_type: 'slot_blocked', severity: s.status === 'faulty' ? 'critical' : 'warning', machine_id: m.id, warehouse_id: m.warehouse_id, slot_id: s.id, title: `Slot ${s.slot_code} ${s.status === 'faulty' ? 'faulty' : 'blocked'} on ${m.machine_code}`, details: `${s.consecutive_failures} consecutive dispense failures (Nudge Max Error).`, dedupe_key: `slot:${s.id}`, occurrence_count: s.consecutive_failures }, rnd(1, 50)); }
  for (const m of selling.filter((_, i) => i % 5 === 1)) A({ alert_type: 'low_stock', severity: 'warning', machine_id: m.id, warehouse_id: m.warehouse_id, title: `Low stock on ${m.machine_code}`, details: `${rnd(4, 11)} slots at or below the low-stock threshold.`, dedupe_key: `low:${m.id}` }, rnd(1, 30));
  for (const b of db.batches.filter(x => Date.parse(x.expiry_date) < NOW + 30 * DAY).slice(0, 8)) A({ alert_type: 'expiry_near', severity: Date.parse(b.expiry_date) < NOW + 7 * DAY ? 'warning' : 'info', warehouse_id: 1, title: `Batch ${b.batch_no} expires ${b.expiry_date}`, details: `${db.products[b.product_id - 1].name} — move or write off before expiry.`, dedupe_key: `exp:${b.id}` }, rnd(2, 70));
  for (const m of db.machines.filter(x => (x.current_temperature_c ?? 0) > 10)) A({ alert_type: 'temperature', severity: 'critical', machine_id: m.id, warehouse_id: m.warehouse_id, title: `${m.machine_code} temperature ${m.current_temperature_c} °C`, details: `Above target ${m.target_temperature_c} °C for over 30 minutes.`, dedupe_key: `temp:${m.id}`, occurrence_count: rnd(2, 9) }, rnd(1, 8));
  for (const o of db.orders.filter(x => x.items.some(i => i.review === 'pending'))) A({ alert_type: 'unknown_dispense', severity: 'warning', machine_id: o.machine_id, order_id: o.id, title: `Unknown dispense — order ${o.order_no}`, details: 'Machine could not confirm the drop. Review and decide on a refund.', dedupe_key: `unk:${o.id}` }, (NOW - Date.parse(o.created_at)) / HOUR);
  for (const o of db.orders.filter(x => x.payments.some(p => p.reconciliation_status === 'mismatch')).slice(0, 4)) A({ alert_type: 'payment_mismatch', severity: 'warning', order_id: o.id, machine_id: o.machine_id, title: `Payment mismatch — order ${o.order_no}`, details: 'Captured amount differs from the settlement report.', dedupe_key: `pay:${o.id}` }, (NOW - Date.parse(o.created_at)) / HOUR);
  for (const r of db.refunds.filter(x => x.status === 'failed')) A({ alert_type: 'refund_failed', severity: 'critical', order_id: r.order_id, title: `Refund ${r.refund_no} failed`, details: r.failure_reason ?? 'Gateway error', dedupe_key: `rf:${r.id}` }, rnd(2, 200));
  // older resolved / acknowledged alerts for history
  for (let k = 0; k < 40; k++) { const m = pick(selling); A({ alert_type: pick(['machine_offline', 'low_stock', 'slot_blocked', 'temperature']), severity: pick(['info', 'warning', 'critical']), machine_id: m.id, warehouse_id: m.warehouse_id, title: `${m.machine_code} — ${pick(['heartbeat lost', 'low stock', 'slot blocked', 'temperature high'])}`, details: 'Auto-resolved history entry.', dedupe_key: `old:${k}`, status: k % 5 === 0 ? 'acknowledged' : 'resolved', resolved_by: k % 5 === 0 ? null : 1, resolved_at: k % 5 === 0 ? null : iso(NOW - k * 9 * HOUR), acknowledged_by: 1, acknowledged_at: iso(NOW - k * 10 * HOUR), resolution_note: k % 5 === 0 ? null : pick(['Refilled', 'Reset slot failures', 'Network restored by site']), read: true }, k * 11 + 12); }
  db.alerts.sort((a, b) => b.last_seen.localeCompare(a.last_seen)); db.alerts.forEach((a, i) => a.id = i + 1);
  // audit
  db.audit = [];
  const acts = ['machine.updated', 'price.changed', 'slot.updated', 'refill.completed', 'stock.received', 'adjustment.approved', 'user.updated', 'refund.initiated', 'command.issued', 'config.published', 'role.updated'];
  for (let k = 0; k < 160; k++) { const a = pick(acts), t = NOW - k * rnd(40, 160) * MIN; db.audit.push({ id: k + 1, actor_user_id: chance(0.9) ? pick(db.users).id : null, actor_machine_id: null, action: a, entity_type: a.split('.')[0], entity_id: a.startsWith('machine') || a.startsWith('command') || a.startsWith('config') ? pick(db.machines).machine_code : String(rnd(1, 900)), old_values: a === 'price.changed' ? { selling_price: '₹40.00' } : null, new_values: a === 'price.changed' ? { selling_price: '₹35.00' } : { status: 'ok' }, reason: a === 'refund.initiated' ? 'Customer complaint' : null, ip_address: `49.36.${rnd(1, 254)}.${rnd(1, 254)}`, created_at: iso(t) }); }
  db.settings = [
    { key: 'max_cart_items', value: 5, description: 'Most items a customer can add to one order', updated_by: 1, updated_at: iso(NOW - 40 * DAY) },
    { key: 'cart_timeout_seconds', value: 90, description: 'Clears an idle cart after this many seconds', updated_by: 1, updated_at: iso(NOW - 40 * DAY) },
    { key: 'qr_expiry_seconds', value: 180, description: 'How long a payment QR stays valid', updated_by: 1, updated_at: iso(NOW - 40 * DAY) },
    { key: 'helpline_number', value: '1800 120 2424', description: 'Shown on every machine screen', updated_by: 1, updated_at: iso(NOW - 40 * DAY) },
    { key: 'pairing_pin_expiry_hours', value: 24, description: 'Pairing PIN lifetime (G-19)', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
    { key: 'service_code_expiry_minutes', value: 120, description: 'Service / kiosk-exit code lifetime', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
    { key: 'slot_block_after_failures', value: 3, description: 'Block a slot after this many consecutive failures', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
    { key: 'expiry_warning_days', value: 30, description: 'Warn about batches expiring within this many days', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
    { key: 'offline_after_minutes', value: 10, description: 'Mark a machine offline after this many minutes without a heartbeat', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
    { key: 'low_stock_percent', value: 25, description: 'Slot counts as low below this % of capacity', updated_by: 1, updated_at: iso(NOW - 10 * DAY) },
  ];
  db.generated_reports = Array.from({ length: 9 }, (_, k) => ({ id: k + 1, report_no: `RPT-${3300 + 9 - k}`, template_id: pick(['sales-by-machine', 'sales-by-product', 'refund', 'consolidated-refilling', 'out-of-stock-log', 'transactions-log']), params: pick(['Last 7 days · all machines', 'This month · Mumbai offices', 'Yesterday · VM-0104']), requested_by: pick([1, 4, 5, 10]), created_at: iso(NOW - k * 31 * HOUR), status: k === 0 ? 'queued' : k === 4 ? 'failed' : 'ready', rows: rnd(40, 2400) }));
  db.scheduled_reports = [
    { id: 1, template_id: 'sales-by-machine', schedule: 'weekly', file_type: 'excel', recipients: ['ops@vendtech24.in'], user_id: 1, next_trigger: iso(TODAY + 3 * DAY + 8 * HOUR), created_at: iso(NOW - 30 * DAY), status: 'active' },
    { id: 2, template_id: 'consolidated-refilling', schedule: 'daily', file_type: 'csv', recipients: ['warehouse.mum@vendtech24.in', 'supervisor@vendtech24.in'], user_id: 7, next_trigger: iso(TODAY + DAY + 7 * HOUR), created_at: iso(NOW - 12 * DAY), status: 'active' },
    { id: 3, template_id: 'sales-by-location-month', schedule: 'monthly', file_type: 'pdf', recipients: ['finance@client.example'], user_id: 4, next_trigger: iso(TODAY + 18 * DAY), created_at: iso(NOW - 60 * DAY), status: 'disabled' },
  ];
  return db;
}

export let db: DB = seed();
// change notification so mounted views refetch after mutations
let version = 0; const subs = new Set<() => void>();
export const dbVersion = () => version;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const bump = () => { version++; subs.forEach(f => f()); };
export function resetDemo() { db = seed(); bump(); }
export const nextSeq = (k: string, start = 1000) => (db.seq[k] = (db.seq[k] ?? start) + 1);
export const MS = { MIN, HOUR, DAY };
