// P06 Machine activities, P07 Groups, P08 Locations, P09 Models & layouts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Pencil, Boxes, MapPin, LayoutGrid, Activity as ActIcon, Cpu, Upload } from 'lucide-react';
import { useData, useAction, useApp } from '../state/app';
import { listMachineActivity, listMachines, saveGroup, saveModel, all, can, L, machineScope, type Activity, type MachineRow } from '../data/api';
import type { MachineGroup, MachineModel, LayoutSlot, Location } from '../data/types';
import { PageHeader, FilterBar, Card, useGo, Link, useQueryState } from '../components/layout';
import { Button, Status, Pill, Empty, KV, Segmented, Switch, Stepper, IconButton, LiveDot, label, SkelCard } from '../components/ui';
import { SearchInput, Combobox, Select, Field, Input, MultiSelect, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { DataTable } from '../components/table';
import { IndiaMap } from '../components/charts';
import { dateTime, downloadCSV, inr, num, pct, ago, plural } from '../lib/format';
import { fadeRows, useLift } from '../motion';
import { LocationModal } from './MachineNew';

// ---------- P06 ----------
export function Activities() {
  const { data, loading, error, reload } = useData(listMachineActivity);
  const [q, setQ] = useState(''); const [mid, setMid] = useState(0); const [type, setType] = useState(''); const [actor, setActor] = useState('');
  const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true }); const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = useMemo(() => (data ?? []).filter(a => Date.parse(a.at) >= r.from && Date.parse(a.at) <= Math.max(r.to, Date.now()) && (!mid || a.machine_id === mid) && (!type || a.type === type) && (!actor || (actor === 'machine' ? a.actor === 'Machine' : a.actor !== 'Machine')) && (!q || `${a.title} ${a.description} ${L.machine(a.machine_id).machine_code}`.toLowerCase().includes(q.toLowerCase()))), [data, r.from, r.to, mid, type, actor, q]);
  return <>
    <PageHeader title="Machine activities" sub="Changes, status events, commands and errors across your fleet" actions={<Button icon={<Download size={16} />} onClick={() => downloadCSV('machine-activities.csv', [['Time', 'Machine', 'Title', 'Description', 'Actor', 'Platform', 'Type'], ...rows.map(a => [a.at, L.machine(a.machine_id).machine_code, a.title, a.description, a.actor, a.platform, a.type])])}>Export</Button>} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Search title, description or machine" />
      <DateRangePicker value={rs} onChange={setRs} />
      <div style={{ width: 170 }}><Combobox value={mid} onChange={setMid} options={[{ value: 0, label: 'All machines' }, ...machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))]} /></div>
      <Select className="select--sm" style={{ width: 140 }} value={type} onChange={e => setType(e.target.value)} aria-label="Type"><option value="">All types</option><option value="change">Changes</option><option value="status">Status</option><option value="command">Commands</option><option value="error">Errors</option></Select>
      <Select className="select--sm" style={{ width: 140 }} value={actor} onChange={e => setActor(e.target.value)} aria-label="Actor"><option value="">Any actor</option><option value="user">Users</option><option value="machine">Machines</option></Select>
    </FilterBar>
    <Card flush><DataTable<Activity> id="activities" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={a => a.id} pageSize={25} isFresh={a => Date.now() - Date.parse(a.at) < 60000} cols={[
      { key: 'at', label: 'Date & time', render: a => <span className="cell__text"><b style={{ fontWeight: 500 }}>{dateTime(a.at)}</b><small>{ago(a.at)}</small></span>, sort: a => a.at, optional: false },
      { key: 'm', label: 'Machine', render: a => <Link to={`/machines/${L.machine(a.machine_id).machine_code}/activity`} className="mono">{L.machine(a.machine_id).machine_code}</Link>, sort: a => a.machine_id },
      { key: 'title', label: 'Title', render: a => <b>{a.title}</b>, optional: false },
      { key: 'desc', label: 'Description', render: a => <span style={{ whiteSpace: 'normal', display: 'block', maxWidth: 360 }}>{a.description || '—'}</span>, hideMobile: true },
      { key: 'actor', label: 'Actor', render: a => a.actor },
      { key: 'plat', label: 'Platform', render: a => <Pill tone={a.platform === 'dashboard' ? 'info' : 'plain'}>{label(a.platform)}</Pill>, hideMobile: true },
      { key: 'type', label: 'Type', render: a => <Pill tone={a.type === 'error' ? 'bad' : a.type === 'status' ? 'warn' : 'plain'}>{label(a.type)}</Pill>, sort: a => a.type },
    ]} empty={<Empty icon={<ActIcon size={22} />} title="No activity in this range" />} /></Card>
  </>;
}

// ---------- P07 ----------
export function Groups() {
  const { data } = useData(listMachines); const [view, setView] = useState<'cards' | 'table'>('cards'); const [edit, setEdit] = useState<MachineGroup | 'new' | null>(null); const [open, setOpen] = useState<MachineGroup | null>(null);
  const groups = all.groups(); const grid = useRef<HTMLDivElement>(null);
  useEffect(() => { fadeRows(grid.current ? Array.from(grid.current.children) : null, { delay: 0.1, y: 12 }); }, [view, !!data]);
  const stats = (g: MachineGroup) => { const ms = (data ?? []).filter(m => g.machine_ids.includes(m.id)); return { ms, online: ms.length ? ms.filter(m => m.connectivity === 'online').length / ms.length : 0, sales: ms.reduce((a, m) => a + m.sales24, 0) }; };
  return <>
    <PageHeader title="Machine groups" sub="Group machines for filters, reports and app-update rollouts" actions={<><Segmented label="View" value={view} onChange={setView} options={[{ value: 'cards', label: 'Cards' }, { value: 'table', label: 'Table' }]} /><Button variant="primary" icon={<Plus size={17} />} onClick={() => setEdit('new')}>New group</Button></>} />
    {!data ? <div className="grid g-3">{[0, 1, 2].map(i => <SkelCard key={i} />)}</div> : !groups.length ? <Card><Empty icon={<Boxes size={22} />} title="No groups yet" action={<Button onClick={() => setEdit('new')}>New group</Button>} /></Card>
      : view === 'cards' ? <div ref={grid} className="grid g-3">{groups.map(g => <GroupCard key={g.id} g={g} s={stats(g)} onOpen={() => setOpen(g)} onEdit={() => setEdit(g)} />)}</div>
      : <Card flush><DataTable id="groups" rows={groups} rowKey={g => g.id} onRowClick={setOpen} rowMenu={g => [{ label: 'Edit', icon: <Pencil size={16} />, run: () => setEdit(g) }]} cols={[{ key: 'n', label: 'Name', render: g => <b>{g.name}</b>, sort: g => g.name, optional: false }, { key: 'd', label: 'Description', render: g => g.description }, { key: 'c', label: 'Machines', render: g => g.machine_ids.length, num: true, sort: g => g.machine_ids.length }, { key: 'o', label: 'Online', render: g => pct(stats(g).online, 0), num: true }, { key: 's', label: 'Sales 24 h', render: g => inr(stats(g).sales, false), num: true, sort: g => stats(g).sales }]} /></Card>}
    <GroupModal g={edit} rows={data ?? []} onClose={() => setEdit(null)} />
    <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} sub={open?.description} foot={open && <Button icon={<Pencil size={16} />} onClick={() => { setEdit(open); setOpen(null); }}>Edit members</Button>}>
      {open && <div className="stack-sm">{stats(open).ms.map(m => <Link key={m.id} to={`/machines/${m.machine_code}/overview`} className="notice"><LiveDot tone={m.connectivity === 'online' ? 'good' : 'off'} pulse={false} /><span className="cell__text grow"><b>{m.machine_code} · {m.name}</b><small>{m.location.name}</small></span><Status s={m.status} /></Link>)}{!stats(open).ms.length && <Empty title="No machines in this group" />}</div>}
    </Drawer>
  </>;
}
function GroupCard({ g, s, onOpen, onEdit }: { g: MachineGroup; s: { ms: MachineRow[]; online: number; sales: number }; onOpen: () => void; onEdit: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useLift(ref);
  return <div ref={ref} className="card mcard" onClick={onOpen} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onOpen()}>
    <div className="row row--between"><span className="row"><span className="notice__ico tone--info"><Boxes size={17} /></span><b>{g.name}</b></span><IconButton size="sm" label="Edit group" onClick={e => { e.stopPropagation(); onEdit(); }}><Pencil size={15} /></IconButton></div>
    <p className="muted" style={{ fontSize: 13, minHeight: 36 }}>{g.description || 'No description'}</p>
    <KV rows={[['Machines', num(s.ms.length)], ['Online', pct(s.online, 0)], ['Sales 24 h', inr(s.sales, false)]]} />
  </div>;
}
function GroupModal({ g, rows, onClose }: { g: MachineGroup | 'new' | null; rows: MachineRow[]; onClose: () => void }) {
  const run = useAction(); const [v, setV] = useState({ name: '', description: '', machine_ids: [] as number[] }); const [err, setErr] = useState('');
  useEffect(() => { if (g) { setV(g === 'new' ? { name: '', description: '', machine_ids: [] } : { name: g.name, description: g.description, machine_ids: [...g.machine_ids] }); setErr(''); } }, [g]);
  const save = async () => { if (!v.name.trim()) { setErr('Enter a group name.'); return; } if (all.groups().some(x => x.name.toLowerCase() === v.name.trim().toLowerCase() && (g === 'new' || x.id !== g?.id))) { setErr('A group with this name exists.'); return; } if (await run(() => saveGroup({ ...(g !== 'new' && g ? { id: g.id } : {}), ...v, name: v.name.trim() }), 'Group saved')) onClose(); };
  return <Modal open={!!g} onClose={onClose} title={g === 'new' ? 'New group' : 'Edit group'} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
    <div className="form"><Field label="Name" required error={err}><Input value={v.name} invalid={!!err} onChange={e => { setV({ ...v, name: e.target.value }); setErr(''); }} /></Field>
      <Field label="Description"><Input value={v.description} onChange={e => setV({ ...v, description: e.target.value })} /></Field>
      <Field label="Machines" hint={`${v.machine_ids.length} selected`}><MultiSelect value={v.machine_ids} onChange={x => setV({ ...v, machine_ids: x })} options={rows.map(m => ({ value: m.id, label: m.machine_code, sub: `${m.name} · ${m.location.city}` }))} placeholder="No machines" /></Field></div>
  </Modal>;
}

// ---------- P08 ----------
export function Locations() {
  const go = useGo(); const { data } = useData(listMachines); const [newQ, setNewQ] = useQueryState('new'); const [edit, setEditRaw] = useState<Location | 'new' | null>(newQ ? 'new' : null); const setEdit = (x: Location | 'new' | null) => { setEditRaw(x); if (!x && newQ) setNewQ(''); }; const [open, setOpen] = useState<Location | null>(null); const [q, setQ] = useState('');
  const locs = all.locations().filter(l => !q || `${l.name} ${l.city}`.toLowerCase().includes(q.toLowerCase()));
  const at = (l: Location) => (data ?? []).filter(m => m.location_id === l.id);
  const worst = (ms: MachineRow[]) => ms.some(m => m.status === 'out_of_service' || (m.status === 'active' && m.connectivity === 'offline')) ? 'bad' : ms.some(m => m.status === 'maintenance' || m.alerts) ? 'warn' : ms.length ? 'good' : 'muted';
  return <>
    <PageHeader title="Locations" sub="Sites where machines are installed" actions={can('machines.edit') && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setEdit('new')}>Add location</Button>} />
    <div className="grid g-2-1">
      <Card title="Map" sub="Click a pin to open the site">{data ? <IndiaMap height={460} pins={all.locations().map(l => ({ id: l.id, lat: l.latitude, lon: l.longitude, label: `${l.name} · ${plural(at(l).length, 'machines')}`, tone: worst(at(l)) as 'good' }))} onPin={p => setOpen(all.locations().find(l => l.id === +String(p.id).split(',')[0]) ?? null)} /> : <div className="skel" style={{ height: 460 }} />}</Card>
      <Card title="Sites" tools={<SearchInput value={q} onChange={setQ} placeholder="Search" />}><div className="stack-sm" style={{ maxHeight: 460, overflow: 'auto' }}>{locs.map(l => <button key={l.id} type="button" className="notice" onClick={() => setOpen(l)}><span className={`notice__ico tone--${worst(at(l)) === 'muted' ? 'plain' : worst(at(l))}`}><MapPin size={16} /></span><span className="cell__text grow"><b>{l.name}</b><small>{label(l.location_type)} · {l.city} · {at(l).length} machines</small></span>{l.status === 'inactive' && <Pill>Inactive</Pill>}</button>)}</div></Card>
    </div>
    <Card flush className="mt"><DataTable id="locations" rows={locs} rowKey={l => l.id} onRowClick={setOpen} rowMenu={l => [{ label: 'Edit', icon: <Pencil size={16} />, disabled: !can('machines.edit'), run: () => setEdit(l) }]} cols={[
      { key: 'n', label: 'Name', render: l => <b>{l.name}</b>, sort: l => l.name, optional: false }, { key: 't', label: 'Type', render: l => label(l.location_type), sort: l => l.location_type },
      { key: 'c', label: 'City', render: l => `${l.city}, ${l.state}`, sort: l => l.city }, { key: 'ct', label: 'Contact', render: l => <span className="cell__text"><b style={{ fontWeight: 500 }}>{l.contact_name}</b><small>{l.contact_phone}</small></span>, hideMobile: true },
      { key: 'm', label: 'Machines', render: l => at(l).length, num: true, sort: l => at(l).length }, { key: 's', label: 'Status', render: l => <Status s={l.status} /> },
    ]} /></Card>
    <LocationModal open={!!edit} edit={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />
    <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} sub={open && `${label(open.location_type)} · ${open.city}`} foot={open && can('machines.edit') && <Button icon={<Pencil size={16} />} onClick={() => { setEdit(open); setOpen(null); }}>Edit location</Button>}>
      {open && <div className="stack"><KV rows={[['Address', `${open.address}, ${open.city}, ${open.state} ${open.pincode}`], ['Coordinates', open.latitude != null && open.longitude != null ? `${open.latitude.toFixed(4)}, ${open.longitude.toFixed(4)}` : 'Not set'], ['Contact', `${open.contact_name} · ${open.contact_phone}`], ['Email', open.contact_email || '—'], ['Status', <Status s={open.status} />]]} /><b>Machines at this site</b>{at(open).map(m => <button key={m.id} type="button" className="notice" onClick={() => go(`/machines/${m.machine_code}/overview`)}><Cpu size={16} /><span className="cell__text grow"><b>{m.machine_code} · {m.name}</b><small>{label(m.connectivity)} · {inr(m.sales24, false)} today</small></span><Status s={m.status} /></button>)}{!at(open).length && <Empty title="No machines here" />}</div>}
    </Drawer>
  </>;
}

// ---------- P09 ----------
export function Models() {
  const { data } = useData(listMachines); const [edit, setEdit] = useState<MachineModel | 'new' | null>(null);
  const used = (m: MachineModel) => (data ?? []).filter(x => x.model_id === m.id).length;
  return <>
    <PageHeader title="Machine models & layouts" sub="Each model has a default tray and slot layout used when a machine is created" actions={<Button variant="primary" icon={<Plus size={17} />} onClick={() => setEdit('new')}>New model</Button>} />
    <Card flush><DataTable id="models" rows={all.models()} rowKey={m => m.id} onRowClick={setEdit} cols={[
      { key: 'n', label: 'Name', render: m => <span className="cell"><span className="notice__ico tone--info"><LayoutGrid size={16} /></span><b>{m.name}</b></span>, sort: m => m.name, optional: false },
      { key: 'mf', label: 'Manufacturer', render: m => m.manufacturer }, { key: 'b', label: 'Board type', render: m => <span className="mono">{m.board_type}</span>, hideMobile: true },
      { key: 't', label: 'Trays', render: m => m.tray_count, num: true }, { key: 'p', label: 'Positions', render: m => m.total_slot_positions, num: true },
      { key: 'u', label: 'Machines using it', render: m => used(m), num: true, sort: m => used(m) }, { key: 's', label: 'Status', render: m => <Status s={m.status} /> },
    ]} /></Card>
    <ModelDrawer m={edit} inUse={edit && edit !== 'new' ? used(edit) : 0} onClose={() => setEdit(null)} />
  </>;
}
// Layout rules (API Part 3 update, 16 Dec 2026): slot_no is the motor number on the board (1 … total_slot_positions).
// Motors are numbered tray by tray: tray t, position i → (t − 1) × motorsPerTray + i. A double-coil slot runs two motors
// together and is listed by its first motor (1, 3, 5 …); the second motor is not listed. Slot names (A1, A2 …) follow
// the order of motors inside each tray.
const trayLetter = (t: number) => String.fromCharCode(64 + t);
const perOf = (total: number, trays: number, layout: LayoutSlot[]) => (trays && total % trays === 0 ? total / trays : Math.max(1, ...layout.map(s => s.slot_no - (s.tray_no - 1) * Math.ceil(total / Math.max(trays, 1)))));
const doublesOf = (layout: LayoutSlot[], per: number) => new Set([...new Set(layout.map(s => s.tray_no))].filter(t => { const own = layout.filter(s => s.tray_no === t); return own.length > 0 && own.length <= Math.ceil(per / 2) && own.every(s => (s.slot_no - (t - 1) * per - 1) % 2 === 0); }));
function buildLayout(trays: number, per: number, doubles: Set<number>, prev: LayoutSlot[] = []): LayoutSlot[] {
  const out: LayoutSlot[] = [];
  for (let t = 1; t <= trays; t++) for (let i = 0; i < per; i += doubles.has(t) ? 2 : 1) {
    const slot_no = (t - 1) * per + i + 1;
    out.push(prev.find(p => p.slot_no === slot_no && p.tray_no === t) ?? { tray_no: t, slot_no, slot_type: 'spring', default_capacity: 10, is_usable: true });
  }
  return out;
}
/** Reads a layout file such as Base_Model_Layout.json: {"slots": [{tray_no, slot_no, slot_type, default_capacity, is_usable?}]}. */
function parseLayout(text: string): { layout: LayoutSlot[]; trays: number; total: number } {
  const j = JSON.parse(text); const rows: unknown = Array.isArray(j) ? j : j?.slots;
  if (!Array.isArray(rows) || !rows.length) throw new Error('The file has no "slots" list.');
  const layout = rows.map((r: Record<string, unknown>, k: number) => {
    const tray_no = Number(r.tray_no), slot_no = Number(r.slot_no), cap = Number(r.default_capacity ?? 10);
    if (!Number.isInteger(tray_no) || tray_no < 1 || !Number.isInteger(slot_no) || slot_no < 1) throw new Error(`Row ${k + 1}: tray_no and slot_no must be whole numbers from 1.`);
    return { tray_no, slot_no, slot_type: r.slot_type === 'belt' ? 'belt' : 'spring', default_capacity: Number.isFinite(cap) && cap > 0 ? cap : 10, is_usable: r.is_usable !== false } as LayoutSlot;
  }).sort((a, b) => a.slot_no - b.slot_no);
  const dup = layout.find((s, i) => layout.findIndex(x => x.slot_no === s.slot_no) !== i); if (dup) throw new Error(`Motor ${dup.slot_no} is used twice.`);
  const trays = Math.max(...layout.map(s => s.tray_no)), maxMotor = Math.max(...layout.map(s => s.slot_no));
  return { layout, trays, total: Math.ceil(maxMotor / trays) * trays };
}
function ModelDrawer({ m, inUse, onClose }: { m: MachineModel | 'new' | null; inUse: number; onClose: () => void }) {
  const run = useAction(); const { toast } = useApp(); const file = useRef<HTMLInputElement>(null);
  const blank: Omit<MachineModel, 'id'> = { name: '', manufacturer: '', board_type: '', tray_count: 6, total_slot_positions: 60, notes: '', status: 'active', layout: [] };
  const [v, setV] = useState(blank); const [per, setPer] = useState(10); const [doubles, setDoubles] = useState<Set<number>>(new Set()); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!m) return;
    if (m === 'new') { setV({ ...blank, layout: buildLayout(6, 10, new Set()) }); setPer(10); setDoubles(new Set()); }
    else { const p = perOf(m.total_slot_positions, m.tray_count, m.layout); setV({ ...m, layout: m.layout.map(s => ({ ...s })) }); setPer(p); setDoubles(doublesOf(m.layout, p)); }
    setErr({});
  }, [m]);
  const setL = (slot_no: number, p: Partial<LayoutSlot>) => setV(s => ({ ...s, layout: s.layout.map(x => (x.slot_no === slot_no ? { ...x, ...p } : x)) }));
  const reshape = (trays: number, p: number, d: Set<number>) => { setPer(p); setDoubles(d); setV(s => ({ ...s, tray_count: trays, total_slot_positions: trays * p, layout: buildLayout(trays, p, d, s.layout) })); };
  const toggleDouble = (t: number, on: boolean) => { const d = new Set(doubles); if (on) d.add(t); else d.delete(t); reshape(v.tray_count, per, d); };
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try { const x = parseLayout(await f.text()); const p = x.total / x.trays; setV(s => ({ ...s, tray_count: x.trays, total_slot_positions: x.total, layout: x.layout })); setPer(p); setDoubles(doublesOf(x.layout, p)); toast(`Layout loaded: ${x.layout.length} slots on ${x.total} motors in ${x.trays} trays`); }
    catch (e) { toast(`Can't read this layout: ${(e as Error).message}`, { tone: 'bad' }); }
    if (file.current) file.current.value = '';
  };
  const save = async () => {
    const e: Record<string, string> = {}; if (!v.name.trim()) e.name = 'Enter a model name.'; setErr(e); if (Object.keys(e).length) return;
    if (await run(() => saveModel({ ...v, ...(m !== 'new' && m ? { id: m.id } : {}), total_slot_positions: v.tray_count * per }), 'Model saved')) onClose();
  };
  const trays = Array.from({ length: v.tray_count }, (_, i) => i + 1);
  return <Drawer wide open={!!m} onClose={onClose} title={m === 'new' ? 'New model' : v.name} sub={inUse ? `${plural(inUse, 'machines')} use this model. Layout changes apply to machines created from now on.` : 'Layout editor · slot numbers are motor numbers on the board'} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save model</Button></>}>
    <div className="stack">
      <div className="form__grid">
        <Field label="Name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="Manufacturer"><Input value={v.manufacturer} onChange={e => setV({ ...v, manufacturer: e.target.value })} /></Field>
        <Field label="Board type"><Input value={v.board_type} onChange={e => setV({ ...v, board_type: e.target.value })} /></Field>
        <Field label="Trays"><Stepper value={v.tray_count} onChange={x => reshape(x, per, new Set([...doubles].filter(t => t <= x)))} min={1} max={26} label="Trays" /></Field>
        <Field label="Motors per tray" hint={`${v.tray_count * per} motors on the board`}><Stepper value={per} onChange={x => reshape(v.tray_count, x, doubles)} min={1} max={20} label="Motors per tray" /></Field>
        <Field label="Status"><Select value={v.status} onChange={e => setV({ ...v, status: e.target.value as 'active' })}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
        <Field label="Notes" full><Input value={v.notes} onChange={e => setV({ ...v, notes: e.target.value })} /></Field>
      </div>
      <div className="row row--between row--wrap">
        <b>Layout · {v.layout.filter(s => s.is_usable).length} slots on {v.tray_count * per} motors</b>
        <span className="row"><input ref={file} type="file" accept="application/json,.json" hidden onChange={e => importFile(e.target.files?.[0])} /><Button size="sm" icon={<Upload size={15} />} onClick={() => file.current?.click()}>Import layout (JSON)</Button></span>
      </div>
      <div className="slotgrid">{trays.map(tr => { let n = 0; return <div key={tr} className="tray">
        <div className="tray__head"><span>Tray {trayLetter(tr)} ({tr})</span><label className="row" style={{ gap: 6 }}><Switch checked={doubles.has(tr)} onChange={x => toggleDouble(tr, x)} label={`Tray ${trayLetter(tr)} double coil`} />Double coil</label></div>
        <div className="tray__slots">{v.layout.filter(s => s.tray_no === tr).map(s => { if (s.is_usable) n++; return <div key={s.slot_no} className={`slot${s.is_usable ? '' : ' is-empty-slot'}`}>
          <span className="slot__code">{s.is_usable ? `${trayLetter(tr)}${n}` : '—'}</span><small className="muted">motor {s.slot_no}{doubles.has(tr) ? `+${s.slot_no + 1}` : ''}</small>
          <Select className="select--sm" value={s.slot_type} onChange={e => setL(s.slot_no, { slot_type: e.target.value as 'spring' })} aria-label={`Slot type, motor ${s.slot_no}`}><option value="spring">Spring</option><option value="belt">Belt</option></Select>
          <Stepper value={s.default_capacity} onChange={x => setL(s.slot_no, { default_capacity: x })} min={1} max={40} label={`Default capacity, motor ${s.slot_no}`} />
          <label className="row" style={{ fontSize: 12, gap: 6 }}><Switch checked={s.is_usable} onChange={x => setL(s.slot_no, { is_usable: x })} label={`Usable, motor ${s.slot_no}`} />Usable</label>
        </div>; })}</div></div>; })}</div>
      <p className="muted" style={{ fontSize: 12 }}>Double coil: two motors run one product together; the slot uses the first motor (1, 3, 5 …). Default capacity is how many items the coil holds; machines copy the layout when they are created, so set it before adding machines.</p>
    </div>
  </Drawer>;
}
