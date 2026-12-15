// P03 Machines (fleet) — PDF §02. List / grid / map, schema statuses (G-04), bulk actions, bulk create.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, ChevronDown, Download, Power, PowerOff, Boxes, RefreshCw, ExternalLink, LayoutGrid, Truck, History, Receipt, Thermometer, Users, Send, List, Map as MapIcon, SlidersHorizontal, Wifi, WifiOff, Layers3 } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { listMachines, setMachineStatus, issueCommand, updateMachine, createMachines, all, can, type MachineRow } from '../data/api';
import { PageHeader, Tabs, FilterBar, useGo, useQueryState, Card, Link } from '../components/layout';
import { Button, Status, Pill, Chips, Meter, fillTone, LiveDot, Empty, Segmented, Checkbox, label, Stepper } from '../components/ui';
import { SearchInput, Combobox, MultiSelect, Field } from '../components/forms';
import { Modal, MenuButton, Popover } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { IndiaMap } from '../components/charts';
import { inr, num, pct, ago, downloadCSV, plural } from '../lib/format';
import { fadeRows, useLift } from '../motion';
import type { MachineStatus } from '../data/types';

type View = 'list' | 'grid' | 'map';
const STATUSES: ('all' | MachineStatus)[] = ['all', 'active', 'new', 'maintenance', 'out_of_service', 'retired'];
const exportRows = (ms: MachineRow[]) => [['Machine code', 'Name', 'Serial', 'Status', 'Connectivity', 'Last seen', 'Location', 'Warehouse', 'Model', 'Groups', 'Stock units', 'Capacity', 'Stock value (INR)', 'Sales 24h (INR)', 'Success 24h', 'App version'], ...ms.map(m => [m.machine_code, m.name, m.serial_number, m.status, m.connectivity, m.last_seen_at ?? '', m.location.name, m.warehouse.code, m.model.name, m.groups.map(g => g.name).join('; '), m.qty, m.cap, (m.value / 100).toFixed(2), (m.sales24 / 100).toFixed(2), pct(m.success24), m.app_version])];

export function Machines() {
  const go = useGo(); const run = useAction(); const { confirm, user } = useApp();
  const { data, loading, error, reload } = useData(listMachines);
  const [tab, setTab] = useQueryState('status', 'all'); const [conn, setConn] = useQueryState('conn'); const [view, setView] = useQueryState('view', 'list');
  const [q, setQ] = useState(''); const [f, setF] = useState({ warehouse: 0, group: 0, location: 0, model: 0, stock: '', alerts: false });
  const [fEl, setFEl] = useState<HTMLButtonElement | null>(null); const [fOpen, setFOpen] = useState(false);
  const [multi, setMulti] = useState(false); const [toggleMode, setToggleMode] = useState<null | 'activate' | 'suspend'>(null); const [groupsFor, setGroupsFor] = useState<MachineRow[] | null>(null);
  const base = useMemo(() => (data ?? []).filter(m => (!q || `${m.machine_code} ${m.name} ${m.serial_number}`.toLowerCase().includes(q.toLowerCase())) && (!conn || m.connectivity === conn) && (!f.warehouse || m.warehouse_id === f.warehouse) && (!f.group || m.groups.some(g => g.id === f.group)) && (!f.location || m.location_id === f.location) && (!f.model || m.model_id === f.model) && (!f.stock || (f.stock === 'empty' ? m.empty > 0 : m.low + m.empty > 0)) && (!f.alerts || m.alerts > 0)), [data, q, conn, f]);
  const rows = base.filter(m => tab === 'all' || m.status === tab);
  const nf = [f.warehouse, f.group, f.location, f.model, f.stock, f.alerts].filter(Boolean).length;
  const canEdit = can('machines.edit'), canSuspend = can('machines.suspend'), canCmd = can('machines.command');
  const suspend = async (ids: number[]) => { const reason = await confirm({ title: `Suspend ${ids.length} machine${ids.length > 1 ? 's' : ''}?`, text: 'Suspended machines move to Out of service and stop selling. The reason is saved in the audit log.', danger: true, confirmLabel: 'Suspend', reason: { label: 'Reason', required: true, placeholder: 'e.g. Site closed for renovation' } }); if (reason) await run(() => setMachineStatus(ids, 'out_of_service', reason), `${ids.length} machine${ids.length > 1 ? 's' : ''} suspended`); return !!reason; };
  const activate = (ids: number[]) => run(() => setMachineStatus(ids, 'active', 'Activated from dashboard'), `${ids.length} machine${ids.length > 1 ? 's' : ''} activated`);
  const sync = (ms: MachineRow[]) => run(async () => { for (const m of ms) await issueCommand(m.id, 'sync_config', { version: m.config_version }); return ms.length; }, n => `Config published for ${n} machine${n > 1 ? 's' : ''} · each downloads it when it connects`);
  const cols: Col<MachineRow>[] = [
    { key: 'machine', label: 'Machine', render: m => <span className="cell__text"><b className="mono">{m.machine_code}</b><small>{m.name}</small></span>, sort: m => m.machine_code, optional: false },
    { key: 'location', label: 'Location', render: m => <span className="cell__text"><b style={{ fontWeight: 500 }}>{m.location.name}</b><small>{m.location.city}</small></span>, sort: m => m.location.name, hideMobile: true },
    { key: 'status', label: 'Status', render: m => <Status s={m.status} />, sort: m => m.status },
    { key: 'conn', label: 'Connectivity', render: m => <span className="row" style={{ gap: 8 }}><LiveDot tone={m.connectivity === 'online' ? 'good' : 'off'} pulse={false} /><span className="cell__text"><b style={{ fontWeight: 500 }}>{label(m.connectivity)}</b><small>{m.last_seen_at ? ago(m.last_seen_at) : 'Never'}</small></span></span>, sort: m => m.last_seen_at ?? '' },
    { key: 'temp', label: 'Temperature', render: m => m.current_temperature_c == null ? <span className="muted">—</span> : <span className="cell__text"><b style={{ fontWeight: 500, color: m.target_temperature_c != null && m.current_temperature_c > m.target_temperature_c + 4 ? 'var(--bad)' : undefined }}>{m.current_temperature_c.toFixed(1)} °C</b><small>synced {ago(m.temperature_read_at)}</small></span>, sort: m => m.current_temperature_c ?? -99, hideMobile: true },
    { key: 'stock', label: 'Stock level', render: m => <span className="stack-sm" style={{ gap: 4, minWidth: 120 }}><span className="row row--between" style={{ fontSize: 12 }}><span>{num(m.qty)} / {num(m.cap)}</span><b>{pct(m.fill, 0)}</b></span><Meter value={m.fill} tone={fillTone(m.fill)} label="Stock level" /></span>, sort: m => m.fill },
    { key: 'value', label: 'Stock value', render: m => inr(m.value, false), sort: m => m.value, num: true, hideMobile: true },
    { key: 'sales', label: 'Sales 24 h', render: m => <b>{inr(m.sales24, false)}</b>, sort: m => m.sales24, num: true },
    { key: 'success', label: 'Success 24 h', render: m => <span style={{ color: m.success24 < 0.95 ? 'var(--bad)' : undefined }}>{m.orders24 ? pct(m.success24) : '—'}</span>, sort: m => m.success24, num: true, hideMobile: true },
    { key: 'model', label: 'Model', render: m => m.model.name, sort: m => m.model.name, hidden: true },
    { key: 'warehouse', label: 'Warehouse', render: m => m.warehouse.code, sort: m => m.warehouse.code, hidden: true },
    { key: 'groups', label: 'Groups', render: m => m.groups.map(g => g.name).join(', ') || '—', hidden: true },
    { key: 'app', label: 'App version', render: m => <span className="mono">{m.app_version}</span>, sort: m => m.app_version, hidden: true },
    { key: 'assigned', label: 'Assigned users', render: m => m.assigned || '—', hidden: true },
    { key: 'activity', label: 'Last activity', render: m => ago(m.last_seen_at), sort: m => m.last_seen_at ?? '', hidden: true },
  ];
  const menu = (m: MachineRow) => [
    { label: 'View details', icon: <ExternalLink size={16} />, run: () => go(`/machines/${m.machine_code}/overview`) },
    { label: 'Planogram', icon: <LayoutGrid size={16} />, run: () => go(`/machines/${m.machine_code}/slots`) },
    { label: 'Live inventory', icon: <Layers3 size={16} />, run: () => go(`/machines/${m.machine_code}/inventory`) },
    { label: 'Create refill task', icon: <Truck size={16} />, disabled: !can('refill.create'), run: () => go(`/refills?new=1&machine=${m.machine_code}`) },
    { label: 'Refill history', icon: <History size={16} />, run: () => go(`/machines/${m.machine_code}/refills`) },
    { label: 'Transactions', icon: <Receipt size={16} />, disabled: !can('sales.view'), run: () => go(`/machines/${m.machine_code}/sales`) },
    { label: 'Temperature chart', icon: <Thermometer size={16} />, run: () => go(`/machines/${m.machine_code}/overview`) },
    { label: 'Assign users', icon: <Users size={16} />, disabled: !can('users.manage'), run: () => go(`/machines/${m.machine_code}/information`) },
    { label: 'Change groups', icon: <Boxes size={16} />, disabled: !canEdit, run: () => setGroupsFor([m]) },
    { sep: true },
    m.status === 'active' ? { label: 'Suspend…', icon: <PowerOff size={16} />, danger: true, disabled: !canSuspend, run: () => suspend([m.id]) } : { label: m.status === 'new' ? 'Activate (mark as verified)' : 'Activate', icon: <Power size={16} />, disabled: !canSuspend || m.status === 'retired' || (m.status === 'new' && !m.paired), run: () => activate([m.id]) },
    { label: 'Send command…', icon: <Send size={16} />, disabled: !canCmd, run: () => go(`/machines/${m.machine_code}/service`) },
  ];
  const isAdm = user?.role === 'administrator';
  return <>
    <PageHeader title="Machines" sub={data ? `${plural(data.length, 'machines')} · ${num(data.filter(m => m.connectivity === 'online').length)} online` : 'Loading fleet…'} actions={<>
      <Segmented label="View" value={view as View} onChange={v => setView(v)} options={[{ value: 'list', label: <><List size={16} /><span className="sr-only">List</span></> }, { value: 'grid', label: <><LayoutGrid size={16} /><span className="sr-only">Grid</span></> }, { value: 'map', label: <><MapIcon size={16} /><span className="sr-only">Map</span></> }]} />
      {isAdm ? <span className="split"><Button variant="primary" icon={<Plus size={17} />} onClick={() => go('/machines/new')}>Add machine</Button><MenuButton items={[{ label: 'Create multiple machines', icon: <Plus size={16} />, run: () => setMulti(true) }, { label: 'Export machine data', icon: <Download size={16} />, run: () => data && downloadCSV(`machines-${new Date().toISOString().slice(0, 10)}.csv`, exportRows(rows)) }, { sep: true }, { label: 'Activate multiple', icon: <Power size={16} />, run: () => setToggleMode('activate') }, { label: 'Suspend multiple', icon: <PowerOff size={16} />, run: () => setToggleMode('suspend') }]}><Button variant="primary" aria-label="More machine actions"><ChevronDown size={16} /></Button></MenuButton></span>
        : <Button icon={<Download size={16} />} onClick={() => data && downloadCSV('machines.csv', exportRows(rows))}>Export</Button>}
    </>} />
    <Tabs value={tab as 'all'} onChange={v => setTab(v)} tabs={STATUSES.map(s => ({ key: s as 'all', label: s === 'all' ? 'All' : s === 'new' ? 'New (not activated)' : label(s), count: base.filter(m => s === 'all' || m.status === s).length }))} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Name, code or serial" />
      <Chips value={conn ? [conn] : []} onChange={v => setConn(v[0] === conn ? '' : v[0] ?? '')} options={[{ value: 'online', label: <><Wifi size={14} />Online</>, count: base.filter(m => m.connectivity === 'online').length }, { value: 'offline', label: <><WifiOff size={14} />Offline</>, count: base.filter(m => m.connectivity === 'offline').length }]} />
      <Button ref={setFEl} variant="soft" size="sm" icon={<SlidersHorizontal size={15} />} onClick={() => setFOpen(o => !o)}>Filters{nf > 0 && <span className="badge badge--accent">{nf}</span>}</Button>
      {(nf > 0 || q || conn) && <Button size="sm" variant="ghost" onClick={() => { setF({ warehouse: 0, group: 0, location: 0, model: 0, stock: '', alerts: false }); setQ(''); setConn(''); }}>Clear all</Button>}
      <span className="fbar__grow" /><span className="muted" style={{ fontSize: 13 }}>{num(rows.length)} shown</span>
    </FilterBar>
    <Popover anchor={fEl} open={fOpen} onClose={() => setFOpen(false)} width={320}>
      <div className="stack-sm" style={{ padding: 6 }}>
        <Field label="Warehouse"><Combobox value={f.warehouse} onChange={v => setF({ ...f, warehouse: v })} options={[{ value: 0, label: 'Any warehouse' }, ...all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code }))]} /></Field>
        <Field label="Machine group"><Combobox value={f.group} onChange={v => setF({ ...f, group: v })} options={[{ value: 0, label: 'Any group' }, ...all.groups().map(g => ({ value: g.id, label: g.name }))]} /></Field>
        <Field label="Location"><Combobox value={f.location} onChange={v => setF({ ...f, location: v })} options={[{ value: 0, label: 'Any location' }, ...all.locations().map(l => ({ value: l.id, label: l.name, sub: l.city }))]} /></Field>
        <Field label="Model"><Combobox value={f.model} onChange={v => setF({ ...f, model: v })} options={[{ value: 0, label: 'Any model' }, ...all.models().map(x => ({ value: x.id, label: x.name }))]} /></Field>
        <Field label="Stock level"><Segmented label="Stock level" full value={f.stock || 'any'} onChange={v => setF({ ...f, stock: v === 'any' ? '' : v })} options={[{ value: 'any', label: 'Any' }, { value: 'low', label: 'Low' }, { value: 'empty', label: 'Empty slots' }]} /></Field>
        <label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Checkbox checked={f.alerts} onChange={v => setF({ ...f, alerts: v })} label="Has open alerts" />Has open alerts</label>
      </div>
    </Popover>
    {data && data.length === 0 ? <Card><Empty icon={<Plus size={22} />} title="No machines yet" text="Add your first machine to start pairing its screen." action={isAdm && <Button variant="primary" onClick={() => go('/machines/new')}>Add machine</Button>} /></Card>
      : view === 'grid' ? <MachineGrid rows={rows} loading={loading && !data} />
      : view === 'map' ? <Card title="Map" sub="Pins are grouped by site; colour shows the worst machine status"><IndiaMap height={480} pins={rows.map(m => ({ id: m.id, lat: m.location.latitude, lon: m.location.longitude, label: `${m.machine_code} · ${m.location.name}`, tone: m.status === 'out_of_service' || (m.connectivity === 'offline' && m.status === 'active') ? 'bad' : m.status === 'maintenance' || m.alerts > 0 || m.empty > 0 ? 'warn' : m.status === 'active' ? 'good' : 'muted' }))} onPin={p => { const ids = String(p.id).split(','); if (ids.length > 1) { setF({ ...f, location: rows.find(m => m.id === +ids[0])!.location_id }); setView('list'); } else go(`/machines/${rows.find(m => m.id === +ids[0])!.machine_code}/overview`); }} /></Card>
      : <Card flush><DataTable id="machines" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} cols={cols} rowKey={m => m.id} defaultSort={['machine', 'asc']} onRowClick={m => go(`/machines/${m.machine_code}/overview`)} rowMenu={menu}
        empty={<Empty title="No machines match these filters" action={<Button size="sm" onClick={() => { setF({ warehouse: 0, group: 0, location: 0, model: 0, stock: '', alerts: false }); setQ(''); setConn(''); setTab('all'); }}>Clear filters</Button>} />}
        bulk={(sel, clear) => <>
          {canSuspend && <button type="button" className="btn btn--sm" onClick={() => activate(sel.filter(m => m.status !== 'retired' && (m.status !== 'new' || m.paired)).map(m => m.id)).then(clear)}><Power size={15} />Activate</button>}
          {canSuspend && <button type="button" className="btn btn--sm" onClick={async () => { if (await suspend(sel.map(m => m.id))) clear(); }}><PowerOff size={15} />Suspend</button>}
          {canEdit && <button type="button" className="btn btn--sm" onClick={() => setGroupsFor(sel)}><Boxes size={15} />Assign group</button>}
          {canCmd && <button type="button" className="btn btn--sm" onClick={() => sync(sel).then(clear)}><RefreshCw size={15} />Send sync</button>}
          <button type="button" className="btn btn--sm" onClick={() => downloadCSV('machines-selected.csv', exportRows(sel))}><Download size={15} />Export</button>
        </>} /></Card>}
    {!canCmd && <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>You don't have permission to run machine operations — some actions are disabled.</p>}
    <CreateMultiple open={multi} onClose={() => setMulti(false)} />
    <ToggleMany mode={toggleMode} rows={data ?? []} onClose={() => setToggleMode(null)} onSave={async (ids, mode) => { if (mode === 'activate') await activate(ids); else await suspend(ids); setToggleMode(null); }} />
    <GroupsModal rows={groupsFor} onClose={() => setGroupsFor(null)} />
  </>;
}

function MachineCard({ m }: { m: MachineRow }) {
  const ref = useRef<HTMLButtonElement>(null); useLift(ref); const go = useGo();
  return <button ref={ref} type="button" className="card mcard" onClick={() => go(`/machines/${m.machine_code}/overview`)} style={{ textAlign: 'left' }}>
    <div className="row row--between"><span className="cell__text"><b className="mono">{m.machine_code}</b><small>{m.name}</small></span><Status s={m.status} /></div>
    <div className="row" style={{ gap: 8, fontSize: 13 }}><LiveDot tone={m.connectivity === 'online' ? 'good' : 'off'} pulse={m.connectivity === 'online'} />{label(m.connectivity)} · {ago(m.last_seen_at)}{m.current_temperature_c != null && <span className="muted">· {m.current_temperature_c.toFixed(1)} °C</span>}</div>
    <div className="stack-sm" style={{ gap: 4 }}><span className="row row--between" style={{ fontSize: 12 }}><span className="muted">Stock {num(m.qty)} / {num(m.cap)}</span><b>{pct(m.fill, 0)}</b></span><Meter value={m.fill} tone={fillTone(m.fill)} label="Stock level" /></div>
    <div className="row row--between" style={{ fontSize: 13 }}><span className="muted">{m.location.name}</span><b>{inr(m.sales24, false)} <small className="muted">24 h</small></b></div>
    {(m.alerts > 0 || m.empty > 0) && <div className="row" style={{ gap: 6 }}>{m.alerts > 0 && <Pill tone="bad">{m.alerts} alerts</Pill>}{m.empty > 0 && <Pill tone="warn">{m.empty} empty slots</Pill>}</div>}
  </button>;
}
function MachineGrid({ rows, loading }: { rows: MachineRow[]; loading: boolean }) {
  const ref = useRef<HTMLDivElement>(null); const [n, setN] = useState(24);
  useEffect(() => { fadeRows(ref.current ? Array.from(ref.current.children) : null, { delay: 0, stagger: 0.03, y: 12 }); }, [rows.length, loading]);
  if (loading) return <div className="grid g-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="card" style={{ height: 190 }} />)}</div>;
  if (!rows.length) return <Card><Empty title="No machines match these filters" /></Card>;
  return <><div ref={ref} className="grid g-3">{rows.slice(0, n).map(m => <MachineCard key={m.id} m={m} />)}</div>{rows.length > n && <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}><Button onClick={() => setN(n + 24)}>Show more ({rows.length - n} left)</Button></div>}</>;
}

function CreateMultiple({ open, onClose }: { open: boolean; onClose: () => void }) {
  const run = useAction(); const [n, setN] = useState(5); const [v, setV] = useState({ model: 1, warehouse: 1, location: 1, groups: [] as number[] }); const [busy, setBusy] = useState(false);
  return <Modal open={open} onClose={onClose} title="Create multiple machines" sub="Each machine gets the next free code and its own pairing PIN. Serial numbers can be added later." foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={async () => { setBusy(true); const r = await run(() => createMachines(n, { model_id: v.model, warehouse_id: v.warehouse, location_id: v.location, group_ids: v.groups, installed_at: null, working_start_time: '08:00', working_end_time: '22:00', refill_window_start: '06:00', refill_window_end: '09:00' }), x => `${plural(x.length, 'machines')} created (${x[0].machine_code} – ${x.at(-1)!.machine_code})`); setBusy(false); if (r) onClose(); }}>Create {n} machines</Button></>}>
    <div className="form">
      <Field label="How many" hint="Up to 50 at a time"><Stepper value={n} onChange={setN} min={1} max={50} label="Number of machines" /></Field>
      <div className="form__grid">
        <Field label="Model" required><Combobox value={v.model} onChange={x => setV({ ...v, model: x })} options={all.models().map(x => ({ value: x.id, label: x.name, sub: `${plural(x.total_slot_positions, 'slots')}` }))} /></Field>
        <Field label="Warehouse" required><Combobox value={v.warehouse} onChange={x => setV({ ...v, warehouse: x })} options={all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code }))} /></Field>
        <Field label="Location" required><Combobox value={v.location} onChange={x => setV({ ...v, location: x })} options={all.locations().map(l => ({ value: l.id, label: l.name, sub: l.city }))} /></Field>
        <Field label="Groups"><MultiSelect value={v.groups} onChange={x => setV({ ...v, groups: x })} options={all.groups().map(g => ({ value: g.id, label: g.name }))} placeholder="No group" /></Field>
      </div>
      <p className="muted" style={{ fontSize: 12 }}>New machines start as <b>New (not activated)</b>. After the tablet is paired and the slots are loaded, use <b>Activate (mark as verified)</b> so the machine can sell.</p>
    </div>
  </Modal>;
}

function ToggleMany({ mode, rows, onClose, onSave }: { mode: null | 'activate' | 'suspend'; rows: MachineRow[]; onClose: () => void; onSave: (ids: number[], mode: 'activate' | 'suspend') => void }) {
  const [sel, setSel] = useState<number[]>([]); const [q, setQ] = useState('');
  const list = rows.filter(m => (mode === 'activate' ? ['maintenance', 'out_of_service'].includes(m.status) : m.status === 'active') && (!q || `${m.machine_code} ${m.name}`.toLowerCase().includes(q.toLowerCase())));
  return <Modal open={!!mode} onClose={() => { setSel([]); onClose(); }} size="lg" title={mode === 'activate' ? 'Activate multiple machines' : 'Suspend multiple machines'} sub={mode === 'activate' ? 'Machines in maintenance or out of service' : 'Active machines'} foot={<><Button onClick={() => { setSel([]); onClose(); }}>Cancel</Button><Button variant={mode === 'suspend' ? 'danger-fill' : 'primary'} disabled={!sel.length} onClick={() => { onSave(sel, mode!); setSel([]); }}>Save ({sel.length})</Button></>}>
    <div className="stack-sm"><SearchInput value={q} onChange={setQ} placeholder="Search machines" className="search-in" />
      <div className="row row--between"><label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Checkbox checked={list.length > 0 && list.every(m => sel.includes(m.id))} mixed={sel.length > 0 && !list.every(m => sel.includes(m.id))} onChange={v => setSel(v ? list.map(m => m.id) : [])} label="Select all" />Select all</label><span className="muted">{sel.length} selected</span></div>
      <div style={{ maxHeight: 360, overflow: 'auto' }}>{list.length ? list.map(m => <label key={m.id} className="colcfg__item" style={{ cursor: 'pointer', height: 48 }}><Checkbox checked={sel.includes(m.id)} onChange={v => setSel(v ? [...sel, m.id] : sel.filter(x => x !== m.id))} label={m.machine_code} /><span className="cell__text grow"><b className="mono">{m.machine_code}</b><small>{m.name} · {m.location.name}</small></span><Status s={m.status} /></label>) : <Empty title="No machines to change" />}</div>
    </div>
  </Modal>;
}

function GroupsModal({ rows, onClose }: { rows: MachineRow[] | null; onClose: () => void }) {
  const run = useAction(); const [g, setG] = useState<number[]>([]); const key = rows?.map(r => r.id).join();
  useEffect(() => { setG(rows?.length === 1 ? rows[0].groups.map(x => x.id) : []); }, [key]);
  return <Modal open={!!rows} onClose={onClose} size="sm" title={rows?.length === 1 ? `Groups for ${rows[0].machine_code}` : `Assign group to ${plural(rows?.length ?? 0, 'machines')}`} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={async () => { await run(async () => { for (const m of rows!) await updateMachine(m.id, {}, rows!.length === 1 ? g : [...new Set([...m.groups.map(x => x.id), ...g])]); }, 'Groups updated'); onClose(); }}>Save</Button></>}>
    <Field label="Groups" hint={rows && rows.length > 1 ? 'Selected groups are added; existing memberships stay.' : undefined}><MultiSelect value={g} onChange={setG} options={all.groups().map(x => ({ value: x.id, label: x.name, sub: x.description }))} placeholder="No group" /></Field>
    <p style={{ marginTop: 10 }}><Link to="/machines/groups">Manage groups</Link></p>
  </Modal>;
}
