// P25 Warehouses, P26 Users, P27 Roles & permissions, P28 App updates, P29 System settings, P30 Audit log, P31 My profile.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { errorText } from '../data/auth';
import { useParams } from 'react-router';
import { Plus, Pencil, Users as UsersIcon, Building2, KeyRound, LogOut, Upload, Rocket, Ban, ChevronDown, Download, Mail, Phone, Sun, Moon, Monitor, Save, LayoutGrid, List, Check } from 'lucide-react';
import { useApp, useData, useAction, resolvedTheme } from '../state/app';
import { listWarehouses, saveWarehouse, warehouseCodeTaken, assignManagers, listUsers, emailTaken, saveUser, resetRefillerPin, resetUserPassword, changePassword, revokeSession, sessionsOf, setRolePermissions, rolePerms, permissions, listReleases, getRelease, updateRelease, uploadRelease, cancelRollout, rolloutTargets, startRollout, saveSettings, listAudit, updateProfile, resetDemo, listLedger, placeName, all, L, me } from '../data/api';
import type { Warehouse, User, RoleCode, AppRelease, Rollout } from '../data/types';
import { PageHeader, Tabs, FilterBar, Card, useGo, useQueryState, Link, roleName, roleTone } from '../components/layout';
import { Button, Status, Pill, Empty, KV, Avatar, Checkbox, Switch, Segmented, CopyField, SkelCard, label } from '../components/ui';
import { SearchInput, Combobox, MultiSelect, Field, Input, Select, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { DataTable } from '../components/table';
import { inr, num, date, dateTime, ago, bytes, downloadCSV, plural } from '../lib/format';
import { fadeRows, shake, useLift, switchTheme, gsap, E, reduced } from '../motion';

// ---------- P25 ----------
type WR = Awaited<ReturnType<typeof listWarehouses>>[number];
export function Warehouses() {
  const { user } = useApp(); const { data, loading, error, reload } = useData(listWarehouses); const [q, setQ] = useState(''); const [newQ, setNewQ] = useQueryState('new'); const [edit, setEditRaw] = useState<Warehouse | 'new' | null>(newQ ? 'new' : null); const setEdit = (x: Warehouse | 'new' | null) => { setEditRaw(x); if (!x && newQ) setNewQ(''); }; const [mgr, setMgr] = useState<WR | null>(null); const [open, setOpen] = useState<WR | null>(null);
  const adm = user?.role === 'administrator';
  const rows = (data ?? []).filter(w => !q || `${w.code} ${w.name} ${w.city}`.toLowerCase().includes(q.toLowerCase()));
  return <>
    <PageHeader title="Warehouses" sub="Stock locations that supply machines" actions={adm && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setEdit('new')}>Create warehouse</Button>} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Code, name or city" /></FilterBar>
    <Card flush><DataTable id="warehouses" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={w => w.id} onRowClick={setOpen} rowMenu={w => [{ label: 'Edit', icon: <Pencil size={16} />, disabled: !adm, run: () => setEdit(w) }, { label: 'Assign managers', icon: <UsersIcon size={16} />, disabled: !adm, run: () => setMgr(w) }]} cols={[
      { key: 'code', label: 'Code', render: w => <b className="mono">{w.code}</b>, sort: w => w.code, optional: false }, { key: 'name', label: 'Name', render: w => w.name, sort: w => w.name },
      { key: 'city', label: 'City', render: w => `${w.city}, ${w.state}` }, { key: 'ph', label: 'Phone', render: w => w.phone, hideMobile: true },
      { key: 'm', label: 'Machines', render: w => w.machines, num: true, sort: w => w.machines }, { key: 'u', label: 'Units', render: w => num(w.units), num: true, sort: w => w.units },
      { key: 'v', label: 'Stock value (MRP)', render: w => inr(w.value, false), num: true, sort: w => w.value },
      { key: 'mg', label: 'Managers', render: w => w.managers.length ? <span className="row" style={{ gap: -4 }}>{w.managers.map(u => <span key={u.id} data-tip={u.full_name}><Avatar name={u.full_name} tint={u.tint} size="sm" /></span>)}</span> : <span className="muted">None</span> },
      { key: 's', label: 'Status', render: w => <Status s={w.status} /> },
    ]} empty={<Empty icon={<Building2 size={22} />} title="No warehouses" />} /></Card>
    <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>Suppliers are not tracked in this version.</p>
    <WarehouseModal w={edit} onClose={() => setEdit(null)} />
    <ManagersModal w={mgr} onClose={() => setMgr(null)} />
    <WarehouseDrawer w={open} onClose={() => setOpen(null)} />
  </>;
}
function WarehouseModal({ w, onClose }: { w: Warehouse | 'new' | null; onClose: () => void }) {
  const run = useAction(); const blank = { code: '', name: '', address: '', city: '', state: '', pincode: '', phone: '', status: 'active' as const };
  const [v, setV] = useState<Omit<Warehouse, 'id' | 'created_at'>>(blank); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (w) { setV(w === 'new' ? blank : { ...w }); setErr({}); } }, [w]);
  const set = (k: string, x: string) => setV(s => ({ ...s, [k]: x }));
  const save = async () => { const id = w !== 'new' && w ? w.id : undefined; const e: Record<string, string> = {}; if (!/^WH-[A-Z]{3}-\d{2}$/.test(v.code)) e.code = 'Use the format WH-ABC-01.'; else if (warehouseCodeTaken(v.code, id)) e.code = 'This code exists.'; if (!v.name.trim()) e.name = 'Enter a name.'; if (v.pincode && !/^\d{6}$/.test(v.pincode)) e.pincode = '6 digits.'; if (v.phone && !/^[+\d\s-]{10,15}$/.test(v.phone)) e.phone = 'Enter a valid phone.'; setErr(e); if (Object.keys(e).length) return; if (await run(() => saveWarehouse({ ...v, ...(id ? { id } : {}) }), 'Warehouse saved')) onClose(); };
  return <Modal open={!!w} onClose={onClose} size="lg" title={w === 'new' ? 'Create warehouse' : 'Edit warehouse'} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
    <div className="form__grid">
      <Field label="Code" required error={err.code}><Input className="mono" value={v.code} invalid={!!err.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="WH-PUN-01" /></Field>
      <Field label="Name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => set('name', e.target.value)} /></Field>
      <Field label="Address" full><Input value={v.address} onChange={e => set('address', e.target.value)} /></Field>
      <Field label="City"><Input value={v.city} onChange={e => set('city', e.target.value)} /></Field><Field label="State"><Input value={v.state} onChange={e => set('state', e.target.value)} /></Field>
      <Field label="PIN code" error={err.pincode}><Input value={v.pincode} invalid={!!err.pincode} onChange={e => set('pincode', e.target.value)} /></Field><Field label="Phone" error={err.phone}><Input value={v.phone} invalid={!!err.phone} onChange={e => set('phone', e.target.value)} /></Field>
      <Field label="Status"><Select value={v.status} onChange={e => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
    </div>
  </Modal>;
}
function ManagersModal({ w, onClose }: { w: WR | null; onClose: () => void }) {
  const run = useAction(); const [sel, setSel] = useState<number[]>([]); useEffect(() => { if (w) setSel(w.managers.map(u => u.id)); }, [w]);
  const wms = all.users().filter(u => u.role === 'warehouse_manager');
  return <Modal open={!!w} onClose={onClose} size="lg" title={`Managers for ${w?.code}`} sub="Selected managers can see this warehouse's stock and machines" foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={async () => { await run(() => assignManagers(w!.id, sel), 'Managers updated'); onClose(); }}>Apply</Button></>}>
    <div className="stack"><div className="row row--wrap" style={{ minHeight: 34 }}><b style={{ fontSize: 13 }}>Selected:</b>{sel.length ? sel.map(id => <span key={id} className="tag">{L.user(id)?.full_name}</span>) : <span className="muted">Nobody</span>}</div>
      <div className="grid g-2">{wms.map(u => { const on = sel.includes(u.id); return <button key={u.id} type="button" className="rolecard" aria-pressed={on} onClick={() => setSel(on ? sel.filter(x => x !== u.id) : [...sel, u.id])} style={{ gridTemplateColumns: 'auto 1fr auto', display: 'grid', alignItems: 'center', gap: 10 }}><Avatar name={u.full_name} tint={u.tint} /><span className="cell__text"><b>{u.full_name}</b><small>{u.warehouse_ids.map(x => L.warehouse(x).code).join(', ') || 'No warehouse'}</small></span>{on && <Check size={16} />}</button>; })}</div></div>
  </Modal>;
}
function WarehouseDrawer({ w, onClose }: { w: WR | null; onClose: () => void }) {
  const { data: led } = useData(() => (w ? listLedger() : Promise.resolve([])), [w?.id]);
  const recent = (led ?? []).filter(l => [l.from, l.to].some(p => p?.kind === 'warehouse' && p.id === w?.id)).slice(0, 8);
  const ms = w ? machinesOf(w.id) : [];
  return <Drawer open={!!w} onClose={onClose} title={w?.name ?? ''} sub={w && `${w.code} · ${w.city}`}>
    {w && <div className="stack"><KV rows={[['Address', `${w.address}, ${w.city} ${w.pincode}`], ['Phone', w.phone], ['Units on hand', num(w.units)], ['Stock value (MRP)', inr(w.value, false)], ['Managers', w.managers.map(u => u.full_name).join(', ') || '—']]} />
      <b>Machines ({ms.length})</b><div className="row row--wrap">{ms.map(m => <Link key={m.id} to={`/machines/${m.machine_code}/overview`} className="tag">{m.machine_code}</Link>)}</div>
      <b>Recent stock movements</b>{recent.length ? recent.map(l => <div key={l.id} className="row row--between" style={{ fontSize: 13 }}><span><Pill>{l.movement_type}</Pill> {L.product(l.product_id)?.name}</span><span className="muted">{l.quantity} · {placeName(l.to)} · {ago(l.created_at)}</span></div>) : <Empty title="No recent movements" />}
      <Link to="/inventory/stock" className="btn btn--soft">Open warehouse stock</Link></div>}
  </Drawer>;
}
const machinesOf = (wid: number) => all.machines().filter(m => m.warehouse_id === wid);

// ---------- P26 ----------
export function UsersPage() {
  const go = useGo(); const { data, loading, error, reload } = useData(listUsers); const [tab, setTab] = useQueryState('role', 'all'); const [q, setQ] = useState(''); const [view, setView] = useState<'cards' | 'table'>('cards');
  const grid = useRef<HTMLDivElement>(null);
  const base = (data ?? []).filter(u => !q || `${u.full_name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  const rows = base.filter(u => tab === 'all' || u.role === tab);
  useEffect(() => { fadeRows(grid.current ? Array.from(grid.current.children) : null, { delay: 0.05, y: 10 }); }, [tab, view, !!data]);
  const access = (u: User) => u.role === 'administrator' ? 'All warehouses' : u.role === 'warehouse_manager' ? `${u.warehouse_ids.length} warehouse${u.warehouse_ids.length === 1 ? '' : 's'}` : `${plural(u.machine_ids.length, 'machines')}`;
  return <>
    <PageHeader title="Users" sub="People who can sign in to the dashboard or service mode" actions={<><Segmented label="View" value={view} onChange={setView} options={[{ value: 'cards', label: <><LayoutGrid size={16} /><span className="sr-only">Cards</span></> }, { value: 'table', label: <><List size={16} /><span className="sr-only">Table</span></> }]} /><Button variant="primary" icon={<Plus size={17} />} onClick={() => go('/admin/users/new')}>Add user</Button></>} />
    <Tabs value={tab as 'all'} onChange={v => setTab(v)} tabs={[{ key: 'all', label: 'All', count: base.length }, ...(['administrator', 'admin', 'warehouse_manager', 'refiller'] as RoleCode[]).map(r => ({ key: r as 'all', label: `${roleName(r)}s`, count: base.filter(u => u.role === r).length }))]} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Name or email" /></FilterBar>
    {view === 'cards' ? (!data ? <div className="grid g-3">{[0, 1, 2].map(i => <SkelCard key={i} />)}</div> : rows.length ? <div ref={grid} className="grid g-3">{rows.map(u => <UserCardBig key={u.id} u={u} access={access(u)} onOpen={() => go(`/admin/users/${u.id}`)} />)}</div> : <Card><Empty icon={<UsersIcon size={22} />} title="No users match" /></Card>)
      : <Card flush><DataTable id="users" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={u => u.id} onRowClick={u => go(`/admin/users/${u.id}`)} cols={[
        { key: 'n', label: 'Name', render: u => <span className="cell"><Avatar name={u.full_name} tint={u.tint} size="sm" /><span className="cell__text"><b>{u.full_name}</b><small>{u.email}</small></span></span>, sort: u => u.full_name, optional: false },
        { key: 'ph', label: 'Phone', render: u => u.phone, hideMobile: true }, { key: 'r', label: 'Role', render: u => <Pill tone={roleTone(u.role)}>{roleName(u.role)}</Pill>, sort: u => u.role },
        { key: 's', label: 'Status', render: u => <Status s={u.status} />, sort: u => u.status }, { key: 'l', label: 'Last login', render: u => ago(u.last_login_at), sort: u => u.last_login_at ?? '' }, { key: 'a', label: 'Access', render: u => access(u) },
      ]} /></Card>}
  </>;
}
function UserCardBig({ u, access, onOpen }: { u: User; access: string; onOpen: () => void }) { const ref = useRef<HTMLButtonElement>(null); useLift(ref); return <button ref={ref} type="button" className="card user-card" onClick={onOpen}><div className="row"><Avatar name={u.full_name} tint={u.tint} size="lg" /><span className="cell__text grow"><b>{u.full_name}</b><small>{u.refiller_code ?? u.email}</small></span><Status s={u.status} /></div><div className="row row--wrap" style={{ gap: 6 }}><Pill tone={roleTone(u.role)}>{roleName(u.role)}</Pill><span className="muted" style={{ fontSize: 12 }}>{access}</span></div><div className="stack-sm muted" style={{ fontSize: 12 }}><span className="row" style={{ gap: 6 }}><Mail size={13} />{u.email}</span><span className="row" style={{ gap: 6 }}><Phone size={13} />{u.phone}</span><span>Last login {ago(u.last_login_at)}</span></div></button>; }

export function UserDetail() {
  const { id = 'new' } = useParams(); const go = useGo(); const run = useAction(); const { confirm } = useApp(); const isNew = id === 'new';
  const cur = isNew ? null : L.user(+id);
  const blank = { full_name: '', email: '', phone: '', role: 'admin' as RoleCode, status: 'active' as User['status'], refiller_code: '', warehouse_ids: [] as number[], machine_ids: [] as number[] };
  const [v, setV] = useState(blank); const [err, setErr] = useState<Record<string, string>>({}); const [pin, setPin] = useState<string | null>(null); const [creds, setCreds] = useState<null | { name: string; one_time_password: string | null; machine_pin: string | null }>(null); const [otp, setOtp] = useState<string | null>(null); const form = useRef<HTMLDivElement>(null);
  useEffect(() => { if (cur) setV({ full_name: cur.full_name, email: cur.email, phone: cur.phone, role: cur.role, status: cur.status, refiller_code: cur.refiller_code ?? '', warehouse_ids: [...cur.warehouse_ids], machine_ids: [...cur.machine_ids] }); }, [id]);
  if (!isNew && !cur) return <><PageHeader title="User not found" back={{ to: '/admin/users', label: 'Users' }} /><Empty title="No such user" /></>;
  const set = (k: string, x: unknown) => { setV(s => ({ ...s, [k]: x })); setErr(e => ({ ...e, [k]: '' })); };
  const save = async () => {
    const e: Record<string, string> = {}; if (!v.full_name.trim()) e.full_name = 'Enter the full name.'; if (v.email ? !/^\S+@\S+\.\S+$/.test(v.email) : v.role !== 'refiller') e.email = 'Enter a valid email.'; else if (v.email && emailTaken(v.email, cur?.id)) e.email = 'Another user has this email.';
    if (v.phone && !/^[+\d\s-]{10,15}$/.test(v.phone)) e.phone = 'Enter a valid phone.'; if (v.role === 'refiller' && !/^[A-Z0-9-]{3,20}$/.test(v.refiller_code)) e.refiller_code = 'Use 3–20 letters, digits or "-", e.g. RF-001.'; if (v.role === 'refiller' && all.users().some(u => u.refiller_code === v.refiller_code && u.id !== cur?.id)) e.refiller_code = 'Code already used.';
    if (v.role === 'warehouse_manager' && !v.warehouse_ids.length) e.warehouse_ids = 'Give at least one warehouse.';
    setErr(e); if (Object.keys(e).length) { requestAnimationFrame(() => { const el = form.current?.querySelector<HTMLElement>('[aria-invalid=true]'); el?.focus(); shake(el?.closest('.field')); }); return; }
    if (cur && cur.status !== 'blocked' && v.status === 'blocked' && !await confirm({ title: `Block ${cur.full_name}?`, text: 'Their active sessions are signed out immediately.', danger: true, confirmLabel: 'Block' })) return;
    const r = await run(() => saveUser({ ...v, refiller_code: v.role === 'refiller' ? v.refiller_code : undefined, ...(cur ? { id: cur.id } : {}) }), isNew ? 'User added' : 'User updated');
    if (r && (r.one_time_password || r.machine_pin)) setCreds({ ...r, name: v.full_name }); else if (r) go('/admin/users');
  };
  const sessions = cur ? sessionsOf(cur.id) : [];
  if (creds) return <><PageHeader title="User added" back={{ to: '/admin/users', label: 'Users' }} sub={`Share these with ${creds.name} now: they are shown only once.`} />
    <Card><div className="stack">
      {creds.one_time_password && <Field label="One-time password (dashboard sign-in)"><CopyField value={creds.one_time_password} label="Password" /></Field>}
      {creds.machine_pin && <div className="stack-sm"><span className="field__label">Machine PIN (with the refiller code)</span><div className="pinbox">{creds.machine_pin.split('').map((c, i) => <span key={i}>{c}</span>)}</div><CopyField value={creds.machine_pin} label="PIN" /></div>}
      <div className="row"><Button variant="primary" onClick={() => go('/admin/users')}>Done</Button></div>
    </div></Card></>;
  return <div ref={form}>
    <PageHeader crumb={cur?.full_name ?? 'New user'} title={cur ? cur.full_name : 'Add user'} back={{ to: '/admin/users', label: 'Users' }} sub={cur && <>Created {date(cur.created_at)} · last login {ago(cur.last_login_at)}</>} actions={<><Button onClick={() => go('/admin/users')}>Cancel</Button><Button variant="primary" icon={<Save size={16} />} onClick={save}>{isNew ? 'Add user' : 'Save changes'}</Button></>} />
    <div className="grid g-main-side">
      <div className="stack">
        <Card title="Details"><div className="form__grid">
          <Field label="Full name" required error={err.full_name}><Input value={v.full_name} invalid={!!err.full_name} onChange={e => set('full_name', e.target.value)} /></Field>
          <Field label="Email" required error={err.email}><Input type="email" value={v.email} invalid={!!err.email} onChange={e => set('email', e.target.value)} /></Field>
          <Field label="Phone" error={err.phone}><Input type="tel" value={v.phone} invalid={!!err.phone} onChange={e => set('phone', e.target.value)} /></Field>
          <Field label="Role" required><Select value={v.role} onChange={e => set('role', e.target.value)}>{(['administrator', 'admin', 'warehouse_manager', 'refiller'] as RoleCode[]).map(r => <option key={r} value={r}>{roleName(r)}</option>)}</Select></Field>
          <Field label="Status"><Segmented label="Status" full value={v.status} onChange={x => set('status', x)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }, { value: 'blocked', label: 'Blocked' }]} /></Field>
          {v.role === 'refiller' && <Field label="Refiller code" required error={err.refiller_code} hint="Used with the machine PIN in service mode"><Input className="mono" value={v.refiller_code} invalid={!!err.refiller_code} onChange={e => set('refiller_code', e.target.value.toUpperCase())} /></Field>}
        </div></Card>
        <Card title="Access" sub={v.role === 'administrator' ? 'Administrators see everything.' : v.role === 'warehouse_manager' ? 'Warehouse managers see machines of their warehouses.' : 'Admins and refillers see only assigned machines.'}>
          {v.role === 'administrator' ? <Pill tone="accent">Full access</Pill> : <div className="form__grid">
            <Field label="Warehouses" required={v.role === 'warehouse_manager'} error={err.warehouse_ids}><MultiSelect value={v.warehouse_ids} onChange={x => set('warehouse_ids', x)} options={all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code }))} placeholder="No warehouses" /></Field>
            {v.role !== 'warehouse_manager' && <Field label="Machines" hint={`${v.machine_ids.length} assigned`}><MultiSelect value={v.machine_ids} onChange={x => set('machine_ids', x)} options={all.machines().filter(m => m.status !== 'retired').map(m => ({ value: m.id, label: m.machine_code, sub: `${m.name} · ${L.warehouse(m.warehouse_id).code}` }))} placeholder="No machines" /></Field>}
          </div>}
        </Card>
      </div>
      <div className="stack">
        {cur?.role === 'refiller' && <Card title="Machine PIN" sub="6 digits, used with the refiller code at the machine">
          <KV rows={[['Machine PIN', cur.has_machine_pin ? <Pill tone="good">Set</Pill> : <Pill>Not set</Pill>]]} />
          {pin && <div className="stack-sm" style={{ marginTop: 12 }}><span className="field__label">One-time PIN — share it once</span><div className="pinbox">{pin.split('').map((c, i) => <span key={i}>{c}</span>)}</div><CopyField value={pin} label="PIN" /></div>}
          <div className="row row--wrap" style={{ marginTop: 12 }}><Button icon={<KeyRound size={16} />} onClick={async () => { if (await confirm({ title: 'Reset machine PIN?', text: 'The old PIN stops working on every machine.', confirmLabel: 'Reset' })) { const p = await run(() => resetRefillerPin(cur.id), 'New PIN generated'); if (p) setPin(p); } }}>Reset machine PIN</Button></div><p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Resetting also unlocks a PIN locked after wrong tries.</p>
        </Card>}
        {cur?.email && <Card title="Password" sub="Makes a one-time password and signs the user out everywhere">
          {otp && <div className="stack-sm" style={{ marginBottom: 12 }}><span className="field__label">One-time password: share it once</span><CopyField value={otp} label="Password" /></div>}
          <Button icon={<KeyRound size={16} />} onClick={async () => { if (await confirm({ title: `Reset ${cur.full_name}'s password?`, text: 'They are signed out everywhere and sign in with the one-time password.', confirmLabel: 'Reset' })) { const p = await run(() => resetUserPassword(cur.id), 'Password reset'); if (p) setOtp(p); } }}>Reset password</Button>
        </Card>}
        {cur && <Card title="Sessions">{sessions.length ? <div className="stack-sm">{sessions.map(s => <div key={s.id} className="row row--between" style={{ fontSize: 13 }}><span className="cell__text"><b style={{ fontWeight: 500 }}>{s.user_agent}</b><small>{s.ip_address} · {ago(s.created_at)}</small></span>{s.revoked_at || Date.parse(s.expires_at) < Date.now() ? <Pill>{s.revoked_at ? 'Signed out' : 'Expired'}</Pill> : <Button size="sm" variant="danger" icon={<LogOut size={14} />} onClick={() => run(() => revokeSession(s.id), 'Session signed out')}>Sign out</Button>}</div>)}</div> : <Empty title="No sessions" />}</Card>}
        <p className="muted" style={{ fontSize: 12 }}>Designation, reporting manager, username and languages come in a later version.</p>
      </div>
    </div>
  </div>;
}

// ---------- P27 ----------
const ROLES: RoleCode[] = ['administrator', 'admin', 'warehouse_manager', 'refiller'];
export function Roles() {
  const run = useAction(); const go = useGo(); const { data: users } = useData(listUsers); const [role, setRole] = useState<RoleCode>('admin'); const [perms, setPerms] = useState<string[]>([]); const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => { setPerms([...rolePerms(role)]); }, [role]);
  const mods = useMemo(() => { const m = new Map<string, string[]>(); permissions().forEach(p => m.set(p.module, [...(m.get(p.module) ?? []), p.code])); return [...m]; }, []);
  const dirty = perms.slice().sort().join() !== rolePerms(role).slice().sort().join(); const locked = role === 'administrator';
  return <>
    <PageHeader title="Roles & permissions" sub="Four built-in roles. Custom roles come in a later version." />
    <div className="grid g-4">{ROLES.map(r => <button key={r} type="button" className="card rolecard" aria-pressed={role === r} onClick={() => setRole(r)} style={{ padding: 18, gap: 8 }}><span className="row row--between"><b>{roleName(r)}</b><Pill tone={roleTone(r)}>System</Pill></span><small>{all.roles().find(x => x.code === r)?.description}</small><span className="row row--between" style={{ fontSize: 12 }}><span>{users?.filter(u => u.role === r).length ?? '…'} users · {rolePerms(r).length} permissions</span><span className="btn btn--link btn--sm" role="link" onClick={e => { e.stopPropagation(); go(`/admin/users?role=${r}`); }}>Assign users</span></span></button>)}</div>
    <Card className="mt" title={`${roleName(role)} permissions`} sub={locked ? 'Administrator always has every permission.' : `${perms.length} of ${permissions().length} granted`} tools={!locked && <span className="row">{dirty && <Button size="sm" variant="ghost" onClick={() => setPerms([...rolePerms(role)])}>Reset</Button>}<Button size="sm" variant="primary" disabled={!dirty} onClick={() => run(() => setRolePermissions(role, perms), `${roleName(role)} permissions saved`)}>Save</Button></span>}>
      <div className="stack-sm">{mods.map(([mod, codes]) => { const on = codes.filter(c => perms.includes(c)).length, isC = closed.includes(mod); return <div key={mod} className="card card--tint" style={{ padding: 0 }}>
        <div className="row" style={{ padding: '10px 14px' }}><Checkbox checked={on === codes.length} mixed={on > 0 && on < codes.length} label={`All ${mod}`} onChange={x => !locked && setPerms(x ? [...new Set([...perms, ...codes])] : perms.filter(p => !codes.includes(p)))} /><button type="button" className="row grow" style={{ fontWeight: 700, justifyContent: 'space-between' }} aria-expanded={!isC} onClick={() => setClosed(isC ? closed.filter(x => x !== mod) : [...closed, mod])}>{mod}<span className="row muted" style={{ fontSize: 12, fontWeight: 600 }}>{on} / {codes.length}<ChevronDown size={16} style={{ transform: isC ? 'rotate(-90deg)' : undefined, transition: 'transform .3s' }} /></span></button></div>
        {!isC && <div className="row row--wrap" style={{ padding: '0 14px 12px 46px', gap: 14 }}>{codes.map(c => <label key={c} className="row" style={{ fontSize: 13, gap: 8 }}><Checkbox checked={perms.includes(c)} onChange={x => !locked && setPerms(x ? [...perms, c] : perms.filter(p => p !== c))} label={c} /><span><b style={{ fontWeight: 600 }}>{label(c.split('.')[1])}</b> <span className="mono muted" style={{ fontSize: 11 }}>{c}</span></span></label>)}</div>}
      </div>; })}</div>
    </Card>
    <Card className="mt" title="Matrix" sub="All roles at a glance"><div className="table-wrap"><table className="tx matrix"><thead><tr><th>Permission</th>{ROLES.map(r => <th key={r}>{roleName(r)}</th>)}</tr></thead><tbody>{permissions().map(p => <tr key={p.code}><td><span className="mono" style={{ fontSize: 12 }}>{p.code}</span></td>{ROLES.map(r => <td key={r}>{(r === role ? perms : rolePerms(r)).includes(p.code) ? <Check size={16} color="var(--good)" aria-label="Granted" /> : <span className="muted" aria-label="Not granted">—</span>}</td>)}</tr>)}</tbody></table></div></Card>
  </>;
}

// ---------- P28 · App updates (Part 9, live) ----------
const targetText = (r: Rollout) => r.target_type === 'all' ? 'All machines' : `${label(r.target_type)}: ${r.target_name ?? (r.target_type === 'group' ? all.groups().find(g => g.id === r.target_group_id)?.name : r.target_type === 'warehouse' ? L.warehouse(r.target_warehouse_id!)?.code : L.machine(r.target_machine_id!)?.machine_code) ?? '—'}`;
export function AppUpdates() {
  const { data, loading } = useData(listReleases); const [upload, setUpload] = useState(false); const [roll, setRoll] = useState<AppRelease | null>(null); const [openQ, setOpenQ] = useQueryState('release');
  return <>
    <PageHeader title="App updates" sub="Upload new screen-app versions and send them to the machines over the internet. Each tablet installs when no customer is using it." actions={<Button variant="primary" icon={<Upload size={16} />} disabled={!data} onClick={() => setUpload(true)}>Upload release</Button>} />
    <Card title="Releases" sub="Tip: roll out to one test machine first, then to the rest" flush><DataTable id="releases" rows={data} loading={loading} rowKey={r => r.id} onRowClick={r => setOpenQ(String(r.id))} cols={[
      { key: 'v', label: 'Version', render: r => <span className="cell__text"><b className="mono">{r.version_name}</b><small>code {r.version_code}</small></span>, sort: r => r.version_code, optional: false },
      { key: 'n', label: 'Notes', render: r => <span style={{ whiteSpace: 'normal', display: 'block', maxWidth: 320 }}>{r.release_notes || '—'}</span> },
      { key: 'st', label: 'Status', render: r => <Status s={r.status} /> },
      { key: 'i', label: 'Installed', render: r => `${num(r.machines_installed ?? 0)} / ${num(r.machines_targeted ?? 0)}`, num: true },
      { key: 'run', label: 'Running now', render: r => num(r.machines_running ?? 0), num: true, hideMobile: true },
      { key: 's', label: 'Size', render: r => bytes(r.size_bytes), num: true, hideMobile: true },
      { key: 'by', label: 'Uploaded', render: r => <span className="cell__text">{r.created_by_name ?? '—'}<small>{date(r.created_at)}</small></span>, sort: r => r.created_at },
      { key: 'a', label: '', render: r => r.status !== 'withdrawn' && <Button size="sm" variant="primary" icon={<Rocket size={14} />} onClick={e => { e.stopPropagation(); setRoll(r); }}>Roll out</Button>, optional: false },
    ]} empty={<Empty icon={<Rocket size={22} />} title="No releases yet" text="Upload the first screen-app APK. Nothing is sent to machines until you roll it out." />} /></Card>
    <UploadRelease open={upload} onClose={() => setUpload(false)} newest={Math.max(0, ...(data ?? []).map(r => r.version_code))} />
    <RolloutModal rel={roll} onClose={() => setRoll(null)} />
    <ReleaseDrawer id={openQ ? +openQ : null} onClose={() => setOpenQ('')} onRoll={setRoll} />
  </>;
}
function ReleaseDrawer({ id, onClose, onRoll }: { id: number | null; onClose: () => void; onRoll: (r: AppRelease) => void }) {
  const run = useAction(); const { confirm } = useApp(); const { data: r, loading } = useData(() => (id ? getRelease(id) : Promise.resolve(null)), [id]); const [notes, setNotes] = useState<string | null>(null);
  useEffect(() => setNotes(null), [id]);
  return <Drawer wide open={!!id} onClose={onClose} title={r ? `Release ${r.version_name}` : 'Release'} sub={r && <span className="row" style={{ gap: 8 }}><Status s={r.status} />code {r.version_code}</span>}
    foot={r && r.status !== 'withdrawn' && <><Button variant="danger" icon={<Ban size={15} />} onClick={async () => { if (await confirm({ title: `Withdraw ${r.version_name}?`, text: "Its rollouts stop: machines that haven't started it won't get it. Machines that already installed it keep it (to undo, release a fixed version with a higher version code). A withdrawn release can't be rolled out again.", danger: true, confirmLabel: 'Withdraw' })) run(() => updateRelease(r.id, { status: 'withdrawn' }), `${r.version_name} withdrawn`); }}>Withdraw</Button><Button variant="primary" icon={<Rocket size={16} />} onClick={() => onRoll(r)}>Roll out</Button></>}>
    {!r ? (loading ? <SkelCard /> : null) : <div className="stack">
      <KV rows={[['Size', bytes(r.size_bytes)], ['SHA-256', <span className="mono" style={{ fontSize: 11, wordBreak: 'break-all' }}>{r.checksum_sha256}</span>], ['Uploaded', `${r.created_by_name ?? '—'} · ${dateTime(r.created_at)}`], ['Installed', `${num(r.machines_installed ?? r.machines.filter(m => m.status === 'installed').length)} of ${num(r.machines_targeted ?? r.machines.length)} machines sent to`], ...(r.download_url ? [['APK', <a href={r.download_url} className="btn btn--link btn--sm" download><Download size={14} />Download</a>] as [string, ReactNode]] : [])]} />
      <Field label="Release notes" hint="Up to 2000 characters"><textarea className="textarea" maxLength={2000} value={notes ?? r.release_notes ?? ''} onChange={e => setNotes(e.target.value)} disabled={r.status === 'withdrawn'} /></Field>
      {notes !== null && notes !== (r.release_notes ?? '') && <div className="row"><Button size="sm" variant="primary" icon={<Save size={14} />} onClick={async () => { if (await run(() => updateRelease(r.id, { release_notes: notes }), 'Notes saved')) setNotes(null); }}>Save notes</Button><Button size="sm" variant="ghost" onClick={() => setNotes(null)}>Discard</Button></div>}
      <Card title="Rollouts" sub="Each machine gets the update at once, or when it next comes online">{r.rollouts.length ? <div className="stack-sm">{r.rollouts.map(o => <div key={o.id} className="row row--between row--wrap"><span className="row"><Rocket size={16} /><b>{targetText(o)}</b><Status s={o.status} />{o.created_at && <span className="muted" style={{ fontSize: 12 }}>{ago(o.created_at)}</span>}</span>
        {o.status === 'active' && <Button size="sm" variant="danger" icon={<Ban size={14} />} onClick={async () => { if (await confirm({ title: 'Cancel this rollout?', text: "Machines that haven't started it won't get it; machines already installing finish.", danger: true, confirmLabel: 'Cancel rollout' })) run(() => cancelRollout(o.id), 'Rollout cancelled'); }}>Cancel rollout</Button>}</div>)}</div> : <Empty icon={<Rocket size={22} />} title="Not rolled out yet" text="It's a draft until the first rollout." />}</Card>
      <Card title="Machines" flush><DataTable id="release-machines" rows={r.machines} rowKey={m => `${m.rollout_id}-${m.machine_id}`} cols={[
        { key: 'm', label: 'Machine', render: m => <Link to={`/machines/${m.machine_code}/device`} className="mono">{m.machine_code}</Link>, sort: m => m.machine_code, optional: false }, { key: 'n', label: 'Name', render: m => m.name },
        { key: 'v', label: 'App now', render: m => <span className="mono">{m.app_version || '—'}</span> }, { key: 'c', label: 'Connection', render: m => <Status s={m.connectivity} /> },
        { key: 's', label: 'Update', render: m => <span className="cell__text"><Status s={m.status} />{m.status === 'pending' && <small>Waiting: offline, busy with a customer, or installing</small>}{m.error_message && <small style={{ color: 'var(--bad)' }}>{m.error_message}. Roll out again to retry.</small>}</span>, sort: m => m.status },
        { key: 'u', label: 'Updated', render: m => ago(m.updated_at), sort: m => m.updated_at, hideMobile: true },
      ]} empty={<Empty title="Not sent to any machine yet" />} /></Card>
    </div>}
  </Drawer>;
}
function UploadRelease({ open, onClose, newest }: { open: boolean; onClose: () => void; newest: number }) {
  const { toast } = useApp(); const [v, setV] = useState({ version_name: '', version_code: 0, release_notes: '' }); const [file, setFile] = useState<File | null>(null); const [err, setErr] = useState<Record<string, string>>({}); const [pct, setPct] = useState<number | null>(null);
  useEffect(() => { if (open) { setV({ version_name: '', version_code: newest + 1, release_notes: '' }); setFile(null); setErr({}); setPct(null); } }, [open, newest]);
  const busy = pct !== null;
  const save = async () => { const e: Record<string, string> = {}; if (!v.version_name.trim() || /\s/.test(v.version_name.trim())) e.name = "Enter the app's versionName exactly, e.g. 0.3.0."; if (!Number.isInteger(v.version_code) || v.version_code <= newest) e.code = `Must be a whole number higher than ${newest} (the newest release). Android never installs a lower one over a higher one.`; if (!file) e.file = 'Choose an APK file.'; else if (!/\.apk$/i.test(file.name)) e.file = 'Only .apk files.'; else if (file.size > 150 * 1024 * 1024) e.file = 'The file is over 150 MB.'; setErr(e); if (Object.keys(e).length) return;
    setPct(0); try { const r = await uploadRelease({ file: file!, version_name: v.version_name.trim(), version_code: v.version_code, release_notes: v.release_notes }, setPct); toast(`${r.version_name} uploaded as a draft. Roll it out when ready.`); onClose(); } catch (x) { toast(errorText(x), { tone: 'bad' }); setPct(null); } };
  return <Modal open={open} onClose={() => !busy && onClose()} title="Upload release" sub="Saved as a draft; nothing is sent to machines yet" foot={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="primary" icon={<Upload size={16} />} loading={busy} onClick={save}>Upload</Button></>}>
    <div className="form"><div className="form__grid"><Field label="Version name" required error={err.name} hint="Exactly the app's versionName"><Input className="mono" value={v.version_name} invalid={!!err.name} onChange={e => setV({ ...v, version_name: e.target.value })} placeholder="0.3.0" disabled={busy} /></Field><Field label="Version code" required error={err.code} hint={`Higher than ${newest}`}><Input type="number" min={newest + 1} step={1} value={v.version_code || ''} invalid={!!err.code} onChange={e => setV({ ...v, version_code: +e.target.value })} disabled={busy} /></Field></div>
      <Field label="APK file" required error={err.file} hint="Up to 150 MB"><label className="upload" style={{ cursor: busy ? 'default' : 'pointer', minHeight: 90 }}><Upload size={20} /><b style={{ color: 'var(--ink)' }}>{file ? `${file.name} · ${bytes(file.size)}` : 'Choose APK'}</b><input type="file" accept=".apk,application/vnd.android.package-archive" hidden disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)} /></label></Field>
      {busy && <div className="stack-sm"><span className="meter meter--info" role="progressbar" aria-label="Upload progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${pct / 100})` }} /></span><span className="muted" style={{ fontSize: 12 }}>{pct < 100 ? `Uploading… ${pct}%` : 'Checking the file on the server…'}</span></div>}
      <Field label="Release notes" hint="Optional, up to 2000 characters"><textarea className="textarea" maxLength={2000} value={v.release_notes} onChange={e => setV({ ...v, release_notes: e.target.value })} disabled={busy} /></Field></div>
  </Modal>;
}
function RolloutModal({ rel, onClose }: { rel: AppRelease | null; onClose: () => void }) {
  const run = useAction(); const [type, setType] = useState<Rollout['target_type']>('machine'); const [tid, setTid] = useState<number | null>(null);
  useEffect(() => { if (rel) { setType('machine'); setTid(null); } }, [rel]);
  const n = type === 'all' || tid ? rolloutTargets(type, tid).length : 0;
  const opts = type === 'group' ? all.groups().map(g => ({ value: g.id, label: g.name })) : type === 'warehouse' ? all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code })) : rolloutTargets('all', null).map(m => ({ value: m.id, label: m.machine_code, sub: m.name }));
  const go = () => run(() => startRollout(rel!.id, type, type === 'all' ? null : tid), x => `Sent to ${plural(x.queued, 'machines')}${x.already_installed ? ` · ${x.already_installed} already have it` : ''}${x.already_in_progress ? ` · ${x.already_in_progress} already installing` : ''}`);
  return <Modal open={!!rel} onClose={onClose} title={`Roll out ${rel?.version_name}`} sub="Start with one test machine, then widen" foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Rocket size={16} />} disabled={!n} onClick={async () => { if (await go()) onClose(); }}>Send to {plural(n, 'machines')}</Button></>}>
    <div className="form"><Field label="Send to"><Segmented label="Send to" full value={type} onChange={x => { setType(x); setTid(null); }} options={[{ value: 'machine', label: 'Machine' }, { value: 'group', label: 'Group' }, { value: 'warehouse', label: 'Warehouse' }, { value: 'all', label: 'All' }]} /></Field>
      {type !== 'all' && <Field label={label(type)} required><Combobox value={tid} onChange={setTid} options={opts} placeholder={`Choose ${type}`} /></Field>}
      <p className="muted" style={{ fontSize: 13 }}>{n} machines you can see (retired machines are skipped). Offline machines get it when they next come online; machines that already run this version are left alone.</p></div>
  </Modal>;
}

// ---------- P29 ----------
const SETTING_TABS: { key: string; label: string; keys: { k: string; label: string; unit: string; min: number; max: number; text?: boolean }[] }[] = [
  { key: 'sales', label: 'Sales & cart', keys: [{ k: 'max_cart_items', label: 'Max cart items', unit: 'items', min: 1, max: 20 }, { k: 'cart_timeout_seconds', label: 'Cart timeout', unit: 'seconds', min: 30, max: 600 }, { k: 'qr_expiry_seconds', label: 'Payment QR expiry', unit: 'seconds', min: 60, max: 900 }] },
  { key: 'support', label: 'Support', keys: [{ k: 'helpline_number', label: 'Helpline number shown on every machine', unit: '', min: 0, max: 0, text: true }] },
  { key: 'machines', label: 'Machines', keys: [{ k: 'pairing_pin_expiry_hours', label: 'Pairing PIN expiry', unit: 'hours', min: 1, max: 72 }, { k: 'service_code_expiry_minutes', label: 'Service code expiry', unit: 'minutes', min: 5, max: 1440 }, { k: 'slot_block_after_failures', label: 'Block slot after failures', unit: 'failures', min: 1, max: 10 }] },
  { key: 'alerts', label: 'Alerts', keys: [{ k: 'low_stock_percent', label: 'Low-stock rule', unit: '% of capacity', min: 5, max: 80 }, { k: 'expiry_warning_days', label: 'Expiry warning', unit: 'days', min: 1, max: 180 }, { k: 'offline_after_minutes', label: 'Offline after', unit: 'minutes without heartbeat', min: 1, max: 120 }] },
];
export function SystemSettings() {
  const run = useAction(); const { confirm, toast } = useApp(); const [tab, setTab] = useState('sales'); const [v, setV] = useState<Record<string, string>>({}); const [note, setNote] = useState(''); const [err, setErr] = useState<Record<string, string>>({}); const panel = useRef<HTMLDivElement>(null);
  const cur = (k: string) => String(all.setting(k) ?? ''); const val = (k: string) => v[k] ?? cur(k);
  const changed = Object.keys(v).filter(k => v[k] !== cur(k));
  useEffect(() => { if (panel.current && !reduced()) gsap.fromTo(panel.current, { opacity: 0, x: 12 }, { opacity: 1, x: 0, duration: 0.4, ease: E.out }); }, [tab]);
  const save = async () => { const e: Record<string, string> = {}; for (const t of SETTING_TABS) for (const s of t.keys) { const x = val(s.k); if (s.text ? !/^[+\d\s-]{8,15}$/.test(x) : !(+x >= s.min && +x <= s.max && Number.isInteger(+x))) e[s.k] = s.text ? 'Enter a valid phone number.' : `Whole number between ${s.min} and ${s.max}.`; } setErr(e); if (Object.keys(e).length) { setTab(SETTING_TABS.find(t => t.keys.some(s => e[s.k]))!.key); return; } if (await run(() => saveSettings(Object.fromEntries(changed.map(k => [k, SETTING_TABS.flatMap(t => t.keys).find(s => s.k === k)!.text ? v[k] : +v[k]]))), `${changed.length} setting${changed.length > 1 ? 's' : ''} saved${note ? '' : ''} — machines pick them up on next sync`)) { setV({}); setNote(''); } };
  const t = SETTING_TABS.find(x => x.key === tab)!;
  return <>
    <PageHeader title="System settings" sub="Global rules for machines, payments and alerts. Every change is audited." actions={<><Button variant="ghost" disabled={!changed.length} onClick={() => { setV({}); setErr({}); }}>Discard</Button><Button variant="primary" icon={<Save size={16} />} disabled={!changed.length} onClick={save}>Save{changed.length ? ` (${changed.length})` : ''}</Button></>} />
    <div className="vtabs"><div className="vtabs__list" role="tablist" aria-orientation="vertical">{SETTING_TABS.map(x => <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}>{x.label}{x.keys.some(s => v[s.k] != null && v[s.k] !== cur(s.k)) && <span className="badge badge--accent">•</span>}</button>)}</div>
      <div ref={panel} className="stack"><Card title={t.label}><div className="form">{t.keys.map(s => { const meta = all.settings().find(x => x.key === s.k); return <Field key={s.k} label={s.label} error={err[s.k]} hint={<>{meta?.description}{meta?.updated_by ? ` · changed ${ago(meta.updated_at)} by ${L.user(meta.updated_by)?.full_name}` : ''}</>}><span className="row"><Input value={val(s.k)} invalid={!!err[s.k]} inputMode={s.text ? 'tel' : 'numeric'} onChange={e => { setV({ ...v, [s.k]: e.target.value }); setErr({ ...err, [s.k]: '' }); }} style={{ maxWidth: 240 }} /><span className="muted" style={{ fontSize: 13 }}>{s.unit}</span></span></Field>; })}
        {changed.length > 0 && <Field label="Audit note (optional)"><Input value={note} onChange={e => setNote(e.target.value)} placeholder="Why are you changing this?" /></Field>}</div></Card>
        <Card title="Demo data in this browser" sub="Alerts, service codes, app updates, settings, the audit log and report schedules are still demo data saved in this browser, until their part of the API arrives."><div className="row row--between row--wrap"><span className="muted" style={{ fontSize: 13 }}>Reset clears that demo data. Machines, products, stock, refills, sales and users are in the database and are not affected.</span><Button variant="danger" onClick={async () => { const v = await confirm({ title: 'Reset demo data?', text: 'This cannot be undone. Your sign-in is not affected.', danger: true, confirmLabel: 'Reset demo data', reason: { label: 'Type RESET to confirm', required: true } }); if (v === false) return; if (v.trim() !== 'RESET') { toast('Not reset — type RESET exactly.', { tone: 'warn' }); return; } resetDemo(); toast('Demo data reset'); }}>Reset demo data</Button></div></Card>
      </div></div>
  </>;
}

// ---------- P30 ----------
export function AuditLog() {
  const { data, loading, error, reload } = useData(listAudit); const [actor, setActor] = useState(0); const [action, setAction] = useState(''); const [ent, setEnt] = useState(''); const [q, setQ] = useState('');
  const [rs, setRs] = useState<RangeState>({ preset: '30d', includeToday: true }); const r = presetRange(rs.preset, rs.includeToday, rs.custom); const [open, setOpen] = useState<number | null>(null);
  const rows = (data ?? []).filter(a => Date.parse(a.created_at) >= r.from && (!actor || a.actor_user_id === actor) && (!action || a.action.startsWith(action)) && (!ent || a.entity_type === ent) && (!q || `${a.action} ${a.entity_id} ${a.reason ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  const ents = [...new Set((data ?? []).map(a => a.entity_type))].sort(); const acts = [...new Set((data ?? []).map(a => a.action.split('.')[0]))].sort();
  const fmt = (x: unknown) => (x == null ? '—' : typeof x === 'object' ? JSON.stringify(x) : String(x));
  const sel = data?.find(a => a.id === open);
  return <>
    <PageHeader title="Audit log" sub="Who changed what, when — read-only" actions={<Button icon={<Download size={16} />} onClick={() => downloadCSV('audit-log.csv', [['Time', 'Actor', 'Action', 'Entity', 'Entity ID', 'Before', 'After', 'Reason', 'IP'], ...rows.map(a => [a.created_at, L.user(a.actor_user_id)?.full_name ?? 'Machine', a.action, a.entity_type, a.entity_id, fmt(a.old_values), fmt(a.new_values), a.reason ?? '', a.ip_address])])}>Export</Button>} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Action, entity or reason" /><DateRangePicker value={rs} onChange={setRs} /><div style={{ width: 190 }}><Combobox value={actor} onChange={setActor} options={[{ value: 0, label: 'Any actor' }, ...all.users().map(u => ({ value: u.id, label: u.full_name }))]} /></div><Select className="select--sm" style={{ width: 150 }} value={action} onChange={e => setAction(e.target.value)} aria-label="Action"><option value="">Any action</option>{acts.map(a => <option key={a}>{a}</option>)}</Select><Select className="select--sm" style={{ width: 170 }} value={ent} onChange={e => setEnt(e.target.value)} aria-label="Entity type"><option value="">Any entity</option>{ents.map(a => <option key={a}>{a}</option>)}</Select></FilterBar>
    <Card flush><DataTable id="audit" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={a => a.id} pageSize={25} onRowClick={a => setOpen(a.id)} isFresh={a => Date.now() - Date.parse(a.created_at) < 60000} cols={[
      { key: 'at', label: 'Time', render: a => dateTime(a.created_at), sort: a => a.created_at, optional: false },
      { key: 'who', label: 'Actor', render: a => { const u = L.user(a.actor_user_id); return u ? <span className="cell"><Avatar name={u.full_name} tint={u.tint} size="sm" />{u.full_name}</span> : 'Machine'; } },
      { key: 'act', label: 'Action', render: a => <span className="mono">{a.action}</span>, sort: a => a.action }, { key: 'ent', label: 'Entity', render: a => <span className="cell__text"><b style={{ fontWeight: 500 }}>{a.entity_type}</b><small className="mono">{a.entity_id}</small></span> },
      { key: 'diff', label: 'Before → after', render: a => a.new_values ? <span className="mono" style={{ fontSize: 11, display: 'block', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>{Object.keys(a.new_values).map(k => `${k}: ${fmt(a.old_values?.[k])}→${fmt(a.new_values![k])}`).join('; ')}</span> : '—', hideMobile: true },
      { key: 'why', label: 'Reason', render: a => a.reason ?? '—', hideMobile: true }, { key: 'ip', label: 'IP', render: a => <span className="mono">{a.ip_address}</span>, hidden: true }, { key: 'rid', label: 'Request ID', render: a => <span className="mono">req_{(a.id * 7919).toString(36)}</span>, hidden: true },
    ]} /></Card>
    <Modal open={!!sel} onClose={() => setOpen(null)} size="lg" title={sel?.action ?? ''} sub={sel && `${sel.entity_type} ${sel.entity_id} · ${dateTime(sel.created_at)}`}>{sel && <div className="stack"><KV rows={[['Actor', L.user(sel.actor_user_id)?.full_name ?? 'Machine'], ['Reason', sel.reason ?? '—'], ['IP', sel.ip_address], ['Request ID', `req_${(sel.id * 7919).toString(36)}`]]} /><b>Changes</b>{sel.new_values || sel.old_values ? <div className="diff">{[...new Set([...Object.keys(sel.old_values ?? {}), ...Object.keys(sel.new_values ?? {})])].map(k => <div key={k}>{k}: <del>{fmt(sel.old_values?.[k])}</del> → <ins>{fmt(sel.new_values?.[k])}</ins></div>)}</div> : <p className="muted">No field values recorded for this action.</p>}</div>}</Modal>
  </>;
}

// ---------- P31 ----------
export function Profile() {
  const run = useAction(); const { prefs, setPrefs, toast, signOut } = useApp(); const u = me()!;
  const [v, setV] = useState({ full_name: u.full_name, phone: u.phone }); const [err, setErr] = useState<Record<string, string>>({}); const [pw, setPw] = useState({ cur: '', next: '', confirm: '' }); const [pwErr, setPwErr] = useState<Record<string, string>>({}); const [notify, setNotify] = useState(true);
  const themeRef = useRef<HTMLDivElement>(null);
  const save = async () => { const e: Record<string, string> = {}; if (!v.full_name.trim()) e.full_name = 'Enter your name.'; if (v.phone && !/^[+\d\s-]{10,15}$/.test(v.phone)) e.phone = 'Enter a valid phone.'; setErr(e); if (!Object.keys(e).length) run(() => updateProfile(v), 'Profile updated'); };
  const changePw = (e: React.MouseEvent) => { const x: Record<string, string> = {}; if (!pw.cur) x.cur = 'Enter your current password.'; if (pw.next.length < 10) x.next = 'At least 10 characters.'; else if (!/\d/.test(pw.next) || !/[A-Za-z]/.test(pw.next)) x.next = 'Use letters and numbers.'; if (pw.confirm !== pw.next) x.confirm = "Passwords don't match."; setPwErr(x); if (Object.keys(x).length) { shake(e.currentTarget); return; } const cur_ = pw.cur, next_ = pw.next; setPw({ cur: '', next: '', confirm: '' }); run(() => changePassword(cur_, next_)).then(r => { if (r !== undefined) { toast('Password changed. Sign in with the new password.'); void signOut(); } }); };
  return <>
    <PageHeader title="My profile" sub="Your details and preferences on this device" />
    <div className="grid g-main-side">
      <div className="stack">
        <Card><div className="row" style={{ gap: 16 }}><Avatar name={u.full_name} tint={u.tint} size="lg" /><span className="cell__text grow"><b style={{ fontSize: 18 }}>{u.full_name}</b><small>{u.email}</small></span><Pill tone={roleTone(u.role)}>{roleName(u.role)}</Pill></div></Card>
        <Card title="Basic details" tools={<Button size="sm" variant="primary" onClick={save}>Save</Button>}><div className="form__grid">
          <Field label="Full name" required error={err.full_name}><Input value={v.full_name} invalid={!!err.full_name} onChange={e => setV({ ...v, full_name: e.target.value })} /></Field>
          <Field label="Email" hint="Ask an Administrator to change it"><Input value={u.email} disabled /></Field>
          <Field label="Phone" error={err.phone}><Input value={v.phone} invalid={!!err.phone} onChange={e => setV({ ...v, phone: e.target.value })} /></Field>
        </div></Card>
        <Card title="Change password" sub="Signs you out on every device, including this one"><div className="form__grid form__grid--3">
          <Field label="Current password" error={pwErr.cur}><Input type="password" autoComplete="current-password" value={pw.cur} invalid={!!pwErr.cur} onChange={e => setPw({ ...pw, cur: e.target.value })} /></Field>
          <Field label="New password" error={pwErr.next}><Input type="password" autoComplete="new-password" value={pw.next} invalid={!!pwErr.next} onChange={e => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="Confirm" error={pwErr.confirm}><Input type="password" autoComplete="new-password" value={pw.confirm} invalid={!!pwErr.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></Field>
        </div><Button style={{ marginTop: 12 }} onClick={changePw}>Change password</Button></Card>
        <Card title="Active sessions">{sessionsOf(u.id).length ? sessionsOf(u.id).map(s => <div key={s.id} className="row row--between" style={{ fontSize: 13, padding: '6px 0' }}><span className="cell__text"><b style={{ fontWeight: 500 }}>{s.user_agent}</b><small>{s.ip_address} · {ago(s.created_at)}</small></span>{s.revoked_at ? <Pill>Signed out</Pill> : <Button size="sm" variant="danger" onClick={() => run(() => revokeSession(s.id), 'Session signed out')}>Sign out</Button>}</div>) : <p className="muted">Only this browser.</p>}</Card>
      </div>
      <div className="stack">
        <Card title="Appearance"><div className="form" ref={themeRef}>
          <Field label="Theme"><Segmented label="Theme" full value={prefs.theme} onChange={th => switchTheme(() => setPrefs({ theme: th }), themeRef.current?.querySelector('[aria-checked=true]'))} options={[{ value: 'light', label: <><Sun size={15} />Light</> }, { value: 'dark', label: <><Moon size={15} />Dark</> }, { value: 'system', label: <><Monitor size={15} />System</> }]} /></Field>
          <label className="row row--between"><span className="cell__text"><b style={{ fontWeight: 600 }}>Reduce motion</b><small>Turns off animations in addition to your OS setting</small></span><Switch checked={prefs.reduceMotion} onChange={x => setPrefs({ reduceMotion: x })} label="Reduce motion" /></label>
          <label className="row row--between"><span className="cell__text"><b style={{ fontWeight: 600 }}>Collapsed sidebar</b><small>Shortcut [</small></span><Switch checked={prefs.rail} onChange={x => setPrefs({ rail: x })} label="Collapsed sidebar" /></label>
          <p className="muted" style={{ fontSize: 12 }}>Currently {resolvedTheme(prefs.theme)}.</p>
        </div></Card>
        <Card title="Notifications"><label className="row row--between"><span className="cell__text"><b style={{ fontWeight: 600 }}>In-app alert sounds & badge</b><small>Email and SMS alerts come in a later version</small></span><Switch checked={notify} onChange={setNotify} label="In-app notifications" /></label></Card>
        <Card title="Access"><KV rows={[['Role', roleName(u.role)], ['Warehouses', u.role === 'administrator' ? 'All' : u.warehouse_ids.map(w => L.warehouse(w).code).join(', ') || '—'], ['Machines', u.role === 'administrator' ? 'All' : u.role === 'warehouse_manager' ? 'Via warehouses' : String(u.machine_ids.length)]]} /></Card>
      </div>
    </div>
  </>;
}
