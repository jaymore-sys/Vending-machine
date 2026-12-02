// P05 Machine details — 11 tabs (PDF §03–05, SCH, WF §2). Slots / live inventory live in MachineSlots.tsx.
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Pencil, Power, PowerOff, RefreshCw, Truck, MoreHorizontal, Thermometer, KeyRound, Smartphone, Ban, Wrench, RotateCcw, FileUp, Home, Play, Send, Ticket, Download, Clock, History, Receipt, IndianRupee, Gauge, Package } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { getMachine, simulateSale, setMachineStatus, issueCommand, commandLabel, issueServiceCode, revokeServiceCode, generatePin, revokeDevice, simulatePairing, updateMachine, codeTaken, serialTaken, all, can, L, listAudit } from '../data/api';
import type { CommandType, RefillTask } from '../data/types';
import { PageHeader, Tabs, TabPanel, Card, Kpi, useGo, useQueryState, Link } from '../components/layout';
import { Button, Status, Pill, LiveDot, KV, Empty, ErrorState, SkelCard, SkelKpis, Avatar, CopyField, Countdown, Sim, Meter, fillTone, Switch, label, IconButton, Stepper, Segmented } from '../components/ui';
import { Field, Input, Combobox, MultiSelect, Select, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, MenuButton } from '../components/overlays';
import { DataTable } from '../components/table';
import { BarChart, SegBar, Ring, Gantt } from '../components/charts';
import { inr, num, pct, date, dateTime, ago, dayMonth, time, downloadCSV, bytes, plural } from '../lib/format';
import { SlotsTab, InventoryTab } from './MachineSlots';
import { AlertsView } from './Alerts';
import { OrdersView } from './Sales';
import { TaskDrawer } from './Refills';

const TABS = [['overview', 'Overview'], ['information', 'Information'], ['slots', 'Slots'], ['inventory', 'Live inventory'], ['refills', 'Refills'], ['sales', 'Sales'], ['alerts', 'Alerts & errors'], ['service', 'Service'], ['device', 'Device & pairing'], ['config', 'Config history'], ['activity', 'Activity']] as const;
type Tab = typeof TABS[number][0];
type MD = NonNullable<Awaited<ReturnType<typeof getMachine>>>;

export function MachineDetail() {
  const { code = '', tab: tp } = useParams(); const go = useGo(); const run = useAction(); const { confirm, user } = useApp();
  const tab = (TABS.some(t => t[0] === tp) ? tp : 'overview') as Tab;
  const { data: d, error, reload } = useData(() => getMachine(code), [code]);
  const [slotQ, setSlotQ] = useQueryState('slot'); const [edit, setEdit] = useState(false);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (d === null) return <><PageHeader title="Machine not found" back={{ to: '/machines', label: 'Machines' }} /><Empty title={`No machine ${code} in your scope`} text="It may belong to a warehouse or client you can't see." /></>;
  if (!d) return <div className="stack"><SkelKpis /><SkelCard chart /></div>;
  const m = d.m;
  const tabs = TABS.filter(([k]) => user?.role !== 'refiller' || ['overview', 'information', 'slots', 'inventory', 'refills'].includes(k)).filter(([k]) => k !== 'sales' || can('sales.view'));
  const suspend = async () => { const reason = await confirm({ title: `Suspend ${m.machine_code}?`, text: 'The machine moves to Out of service and stops selling.', danger: true, confirmLabel: 'Suspend', reason: { label: 'Reason', required: true } }); if (reason) run(() => setMachineStatus([m.id], 'out_of_service', reason), `${m.machine_code} suspended`); };
  return <>
    <PageHeader crumb={m.machine_code} title={m.name} back={{ to: '/machines', label: 'Machines' }} sub={<span className="row row--wrap" style={{ gap: 8 }}><b className="mono">{m.machine_code}</b>· {d.model.name} · {d.location.name}, {d.location.city} · {d.warehouse.code}<Status s={m.status} /><span className="row" style={{ gap: 6 }}><LiveDot tone={m.connectivity === 'online' ? 'good' : 'off'} pulse={m.connectivity === 'online'} />{label(m.connectivity)} · {ago(m.last_seen_at)}</span>{m.current_temperature_c != null && <span className="row" style={{ gap: 4 }}><Thermometer size={14} />{m.current_temperature_c.toFixed(1)} °C</span>}</span>}
      actions={<>
        {can('refill.create') && <Button icon={<Truck size={16} />} onClick={() => go(`/refills?new=1&machine=${m.machine_code}`)}>Create refill</Button>}
        <MenuButton items={[
          { label: 'Edit machine', icon: <Pencil size={16} />, disabled: !can('machines.edit'), run: () => setEdit(true) },
          { label: 'Send sync command', icon: <RefreshCw size={16} />, disabled: !can('machines.command'), run: () => run(() => issueCommand(m.id, 'sync_config', { version: m.config_version }), 'Sync command sent (simulated)') },
          { sep: true },
          m.status === 'active' ? { label: 'Suspend…', icon: <PowerOff size={16} />, danger: true, disabled: !can('machines.suspend'), run: suspend } : { label: 'Activate', icon: <Power size={16} />, disabled: !can('machines.suspend') || m.status === 'new' || m.status === 'retired', run: () => run(() => setMachineStatus([m.id], 'active', 'Activated from machine page'), `${m.machine_code} activated`) },
        ]}><IconButton variant="ring" label="Machine actions"><MoreHorizontal size={18} /></IconButton></MenuButton>
      </>} />
    <Tabs value={tab} onChange={k => go(`/machines/${m.machine_code}/${k}`)} tabs={tabs.map(([key, l]) => ({ key, label: l, count: key === 'alerts' ? d.alerts.filter(a => a.status === 'open').length || undefined : undefined }))} label="Machine sections" />
    <TabPanel k={tab}>
      {tab === 'overview' && <Overview d={d} />}
      {tab === 'information' && <Information d={d} onEdit={() => setEdit(true)} />}
      {tab === 'slots' && <SlotsTab d={d} slotQ={slotQ} setSlotQ={setSlotQ} />}
      {tab === 'inventory' && <InventoryTab d={d} />}
      {tab === 'refills' && <RefillsTab d={d} />}
      {tab === 'sales' && <OrdersView machineId={m.id} />}
      {tab === 'alerts' && <><AlertsView machineId={m.id} /><Card title="Machine error log" sub="Raw errors reported by the machine app" className="mt"><DataTable id="machine-errors" rows={d.errors} rowKey={e => e.id} cols={[{ key: 'code', label: 'Code', render: e => <span className="mono">{e.error_code}</span>, sort: e => e.error_code, optional: false }, { key: 'msg', label: 'Message', render: e => e.error_message }, { key: 'sev', label: 'Severity', render: e => <Status s={e.severity} />, sort: e => e.severity }, { key: 'slot', label: 'Slot', render: e => (e.slot_id ? L.slot(e.slot_id).slot_code : '—') }, { key: 'occ', label: 'Occurred', render: e => dateTime(e.occurred_at), sort: e => e.occurred_at }, { key: 'rec', label: 'Received', render: e => dateTime(e.received_at), hidden: true }]} empty={<Empty title="No machine errors" />} /></Card></>}
      {tab === 'service' && <Service d={d} />}
      {tab === 'device' && <Device d={d} />}
      {tab === 'config' && <Config d={d} />}
      {tab === 'activity' && <ActivityTab d={d} />}
    </TabPanel>
    <EditMachine d={d} open={edit} onClose={() => setEdit(false)} />
  </>;
}

function Overview({ d }: { d: MD }) {
  const go = useGo(); const m = d.m, st = d.stats;
  const today = d.daily.at(-1)?.sales ?? 0, yday = d.daily.at(-2)?.sales ?? 0;
  const ok = d.slots.filter(s => s.product_id && s.status === 'ok' && s.quantity_on_hand / s.capacity > 0.25).length;
  const hot = m.target_temperature_c != null && m.current_temperature_c != null && m.current_temperature_c > m.target_temperature_c + 4;
  return <div className="stack">
    <div className="grid g-4">
      <Kpi featured label="Today's sales" icon={<IndianRupee size={15} />} value={today} prev={yday} fmt={v => inr(v, false)} spark={d.daily.map(x => x.sales)} onClick={() => go(`/machines/${m.machine_code}/sales`)} />
      <Kpi label="Orders (24 h)" icon={<Receipt size={15} />} value={st.orders24} fmt={num} note={`${inr(st.sales24, false)} revenue`} />
      <Kpi label="Dispense success (24 h)" icon={<Gauge size={15} />} value={st.success24 * 100} fmt={v => `${v.toFixed(1)}%`} note={st.orders24 ? `${st.faulty} faulty slots` : 'No orders yet'} onClick={() => go(`/machines/${m.machine_code}/alerts`)} />
      <Kpi label="Stock level" icon={<Package size={15} />} value={st.fill * 100} fmt={v => `${v.toFixed(0)}%`} note={`${num(st.qty)} / ${plural(st.cap, 'units')} · ${inr(st.value, false)}`} onClick={() => go(`/machines/${m.machine_code}/inventory`)} />
    </div>
    <div className="grid g-2-1">
      <Card title="Sales — last 7 days"><BarChart data={d.daily.map(x => ({ label: dayMonth(x.day), values: [x.sales] }))} fmt={v => inr(v, false)} height={220} /></Card>
      <Card title="Temperature" sub={m.temperature_read_at ? `Read ${ago(m.temperature_read_at)}` : 'No reading yet'}>
        {m.current_temperature_c == null ? <Empty title={d.model.kind === 'snack' ? 'Ambient machine' : 'No temperature yet'} text={d.model.kind === 'snack' ? 'This model has no cooling unit.' : 'Readings arrive with the heartbeat.'} /> : <div className="row" style={{ gap: 20 }}>
          <Ring value={Math.min(1, Math.max(0, (m.current_temperature_c + 2) / 20))} size={120} color={hot ? 'var(--bad)' : 'var(--s6)'} label="Temperature"><b>{m.current_temperature_c.toFixed(1)}°</b><small>current</small></Ring>
          <KV rows={[['Target', m.target_temperature_c != null ? `${m.target_temperature_c} °C` : '—'], ['Status', hot ? <Pill tone="bad">Too warm</Pill> : <Pill tone="good">In range</Pill>], ['Set by', L.user(m.target_temperature_set_by ?? null)?.full_name ?? 'Default']]} />
        </div>}
        {can('machines.command') && m.current_temperature_c != null && <Button size="sm" style={{ marginTop: 12 }} icon={<Thermometer size={15} />} onClick={() => go(`/machines/${m.machine_code}/service`)}>Set temperature</Button>}
      </Card>
    </div>
    <div className="grid g-3">
      <Card title="Slot health"><SegBar parts={[{ label: 'OK', value: ok, color: 'var(--good)' }, { label: 'Low', value: st.low, color: 'var(--warn)' }, { label: 'Empty', value: st.empty, color: 'var(--s5)' }, { label: 'Faulty', value: st.faulty, color: 'var(--bad)' }, { label: 'Unverified', value: st.unverified, color: 'var(--s6)' }]} /><Button size="sm" variant="link" style={{ marginTop: 10, padding: 0 }} onClick={() => go(`/machines/${m.machine_code}/slots`)}>Open planogram</Button></Card>
      <Card title="Open alerts" tools={<Link to={`/machines/${m.machine_code}/alerts`} className="btn btn--link btn--sm">All</Link>}>{d.alerts.filter(a => a.status === 'open').length ? <div className="stack-sm">{d.alerts.filter(a => a.status === 'open').slice(0, 4).map(a => <Link key={a.id} to={`/machines/${m.machine_code}/alerts?open=${a.id}`} className="notice"><span className={`notice__ico tone--${a.severity === 'critical' ? 'bad' : 'warn'}`}><Wrench size={15} /></span><span className="cell__text"><b style={{ whiteSpace: 'normal' }}>{a.title}</b><small>{ago(a.last_seen)}</small></span></Link>)}</div> : <Empty title="No open alerts" />}</Card>
      <Card title="Recent orders" tools={can('sales.view') && <Link to={`/machines/${m.machine_code}/sales`} className="btn btn--link btn--sm">All</Link>}>{d.orders.length ? <div className="stack-sm">{d.orders.slice(0, 5).map(o => <div key={o.id} className="row row--between" style={{ fontSize: 13 }}><span className="cell__text"><b className="mono">{o.order_no}</b><small>{time(o.created_at)} · {o.item_count} item{o.item_count > 1 ? 's' : ''}</small></span><span className="row" style={{ gap: 6 }}><b>{inr(o.total_paise, false)}</b><Status s={o.status} /></span></div>)}</div> : <Empty title="No orders yet" />}</Card>
    </div>
  </div>;
}

function Information({ d, onEdit }: { d: MD; onEdit: () => void }) {
  const m = d.m, edit = can('machines.edit') && <IconButton size="sm" label="Edit" onClick={onEdit}><Pencil size={15} /></IconButton>;
  const created = useData(listAudit).data?.find(a => a.action === 'machine.created' && a.entity_id === m.machine_code);
  return <div className="grid g-2">
    <Card title="Machine" tools={edit}><KV rows={[['Code', <CopyField value={m.machine_code} label="code" />], ['Name', m.name], ['Serial number', <span className="mono">{m.serial_number}</span>], ['Model', d.model.name], ['Created', dateTime(m.created_at)], ['Created by', L.user(created?.actor_user_id ?? null)?.full_name ?? 'Seed data'], ['Installed', m.installed_at ? date(m.installed_at) : 'Not installed'], ['Warehouse', `${d.warehouse.name} (${d.warehouse.code})`], ['Location', `${d.location.name}, ${d.location.city}`], ['Groups', d.groups.map(g => g.name).join(', ') || '—'], ['Status', <Status s={m.status} />]]} /></Card>
    <div className="stack">
      <Card title="Hours" tools={edit}><KV rows={[['Working hours', `${m.working_start_time} – ${m.working_end_time}`], ['Refill window', `${m.refill_window_start} – ${m.refill_window_end}`]]} /></Card>
      <Card title="Hardware & telemetry"><KV rows={[['Manufacturer', d.model.manufacturer], ['Board type', d.model.board_type], ['Connectivity', <span className="row" style={{ gap: 6 }}><LiveDot tone={m.connectivity === 'online' ? 'good' : 'off'} pulse={false} />{label(m.connectivity)}</span>], ['Last seen', m.last_seen_at ? `${dateTime(m.last_seen_at)} (${ago(m.last_seen_at)})` : 'Never'], ['Current temperature', m.current_temperature_c != null ? `${m.current_temperature_c.toFixed(1)} °C · ${dateTime(m.temperature_read_at)}` : '—'], ['Target temperature', m.target_temperature_c != null ? `${m.target_temperature_c} °C` : '—'], ['Kiosk mode', label(m.kiosk_mode_state)], ['Service mode active', m.service_mode_active ? 'Yes' : 'No'], ['App version', <span className="mono">{m.app_version}</span>], ['Config version', `v${m.config_version}`]]} /></Card>
    </div>
    <Card title="Assigned users" sub="Admins and refillers with access to this machine, plus warehouse managers of its warehouse" className="form__full" tools={can('users.manage') && <Link to="/admin/users" className="btn btn--link btn--sm">Manage access</Link>}>
      {d.users.length ? <div className="grid g-3">{d.users.map(u => <div key={u.id} className="row"><Avatar name={u.full_name} tint={u.tint} /><span className="cell__text"><b>{u.full_name}</b><small>{label(u.role)} · {u.phone}</small></span></div>)}</div> : <Empty title="No users assigned" />}
    </Card>
  </div>;
}

function RefillsTab({ d }: { d: MD }) {
  const [rs, setRs] = useState<RangeState>({ preset: '30d', includeToday: true }); const [allSlots, setAllSlots] = useState(false); const [open, setOpen] = useState<RefillTask | null>(null); const { toast } = useApp();
  const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = d.refills.filter(t => Date.parse(t.scheduled_for) >= r.from && Date.parse(t.scheduled_for) <= r.to + 864e5 * 14);
  const loaded = rows.filter(t => t.status === 'completed').reduce((a, t) => a + t.items.reduce((b, i) => b + i.loaded_qty, 0), 0);
  const items = rows.flatMap(t => t.items.map(i => ({ t, i, s: L.slot(i.machine_slot_id) })));
  const slotRows = allSlots ? d.slots.map(s => ({ s, loaded: items.filter(x => x.s.id === s.id).reduce((a, x) => a + x.i.loaded_qty, 0) })) : [];
  const exp = () => downloadCSV(`${d.m.machine_code}-refills.csv`, [['Task', 'Status', 'Type', 'Refiller', 'Scheduled', 'Completed', 'Planned', 'Loaded'], ...rows.map(t => [t.task_no, t.status, t.type, L.user(t.assigned_to)?.full_name, t.scheduled_for, t.completed_at ?? '', t.items.reduce((a, i) => a + i.planned_qty, 0), t.items.reduce((a, i) => a + i.loaded_qty, 0)])]);
  return <div className="stack">
    <div className="grid g-3">
      <div className="card kpi"><span className="kpi__label">Capacity</span><span className="kpi__value">{num(d.stats.cap)}</span><span className="kpi__note">{d.stats.slots} slots</span></div>
      <div className="card kpi"><span className="kpi__label">Utilisation now</span><span className="kpi__value">{pct(d.stats.fill, 0)}</span><Meter value={d.stats.fill} tone={fillTone(d.stats.fill)} label="Utilisation" /></div>
      <div className="card kpi"><span className="kpi__label">Units loaded in range</span><span className="kpi__value">{num(loaded)}</span><span className="kpi__note">{rows.filter(t => t.status === 'completed').length} completed visits</span></div>
    </div>
    <Card title="Refill tasks" tools={<span className="row row--wrap"><DateRangePicker value={rs} onChange={setRs} /><label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Switch checked={allSlots} onChange={setAllSlots} label="Include all slots" />All slots</label><MenuButton items={[{ label: 'Export CSV', icon: <Download size={16} />, run: exp }, { label: 'Export PDF (simulated)', icon: <Download size={16} />, run: () => toast('PDF export is simulated in this prototype', { tone: 'warn' }) }]}><Button size="sm" icon={<Download size={15} />}>Export</Button></MenuButton></span>}>
      {allSlots ? <DataTable id="machine-refill-slots" rows={slotRows} rowKey={x => x.s.id} cols={[{ key: 'slot', label: 'Slot', render: x => <b className="mono">{x.s.slot_code}</b>, sort: x => x.s.slot_code, optional: false }, { key: 'p', label: 'Product', render: x => x.s.product?.name ?? '—' }, { key: 'cap', label: 'Capacity', render: x => x.s.capacity, num: true }, { key: 'oh', label: 'On hand', render: x => x.s.quantity_on_hand, num: true }, { key: 'ld', label: 'Loaded in range', render: x => num(x.loaded), sort: x => x.loaded, num: true }]} />
        : <DataTable id="machine-refills" rows={rows} rowKey={t => t.id} onRowClick={setOpen} empty={<Empty icon={<History size={22} />} title="No refill history" text="No refill tasks in this date range." />} cols={[
          { key: 'no', label: 'Task', render: t => <b className="mono">{t.task_no}</b>, sort: t => t.task_no, optional: false },
          { key: 'status', label: 'Status', render: t => <Status s={t.status} />, sort: t => t.status },
          { key: 'type', label: 'Type', render: t => <Pill tone={t.type === 'urgent' ? 'bad' : 'plain'}>{label(t.type)}</Pill> },
          { key: 'who', label: 'Refiller', render: t => L.user(t.assigned_to)?.full_name },
          { key: 'when', label: 'Scheduled', render: t => dateTime(t.scheduled_for), sort: t => t.scheduled_for },
          { key: 'done', label: 'Completed', render: t => dateTime(t.completed_at), sort: t => t.completed_at ?? '' },
          { key: 'units', label: 'Loaded / planned', render: t => `${t.items.reduce((a, i) => a + i.loaded_qty, 0)} / ${t.items.reduce((a, i) => a + i.planned_qty, 0)}`, num: true },
        ]} defaultSort={['when', 'desc']} />}
    </Card>
    <TaskDrawer task={open} onClose={() => setOpen(null)} />
  </div>;
}

const CMDS: { type: CommandType; icon: typeof Send; text: string }[] = [
  { type: 'sync_config', icon: RefreshCw, text: 'Download the latest slot setup' }, { type: 'maintenance_on', icon: Wrench, text: 'Stop selling and show maintenance screen' },
  { type: 'set_temperature', icon: Thermometer, text: 'Change the cooling target' }, { type: 'restart_app', icon: RotateCcw, text: 'Restart the kiosk app' },
  { type: 'upload_logs', icon: FileUp, text: 'Send device logs for support' }, { type: 'motor_home', icon: Home, text: 'Return all motors to home' }, { type: 'test_dispense', icon: Play, text: 'Dispense one unit from a slot' },
];
function Service({ d }: { d: MD }) {
  const run = useAction(); const { confirm } = useApp(); const m = d.m; const allowed = can('machines.command');
  const [temp, setTemp] = useState<null | number>(null); const [testSlot, setTestSlot] = useState<number | null>(null); const [ask, setAsk] = useState<CommandType | null>(null);
  const [purpose, setPurpose] = useState<'service' | 'kiosk_exit'>('service'); const [who, setWho] = useState<number | null>(null);
  const send = async (type: CommandType, payload: Record<string, unknown> = {}) => { await run(() => issueCommand(m.id, type, payload), `${commandLabel(type)} sent (simulated)${m.connectivity === 'offline' ? ' — machine is offline, it will expire' : ''}`); setAsk(null); };
  const click = async (type: CommandType) => { if (type === 'set_temperature') { setTemp(m.target_temperature_c ?? 6); setAsk(type); return; } if (type === 'test_dispense') { setAsk(type); return; } if (['maintenance_on', 'restart_app', 'motor_home'].includes(type) && !await confirm({ title: `${commandLabel(type)} on ${m.machine_code}?`, text: type === 'maintenance_on' ? 'Customers can’t buy until maintenance is turned off.' : 'The kiosk is unavailable for about a minute.', confirmLabel: 'Send' })) return; send(type); };
  return <div className="stack">
    <Card title="Commands" sub={<>Commands go pending → delivered → done / failed. <Sim /></>}>
      <div className="grid g-4">{CMDS.map(c => <button key={c.type} type="button" className="card card--tint" style={{ textAlign: 'left', padding: 16, display: 'grid', gap: 6 }} disabled={!allowed || (c.type === 'set_temperature' && d.model.kind === 'snack')} onClick={() => click(c.type)}><c.icon size={20} /><b>{commandLabel(c.type)}</b><small className="muted">{c.text}</small></button>)}
        {m.status === 'maintenance' && <button type="button" className="card card--tint" style={{ textAlign: 'left', padding: 16, display: 'grid', gap: 6 }} disabled={!can('machines.suspend')} onClick={() => run(() => setMachineStatus([m.id], 'active', 'Maintenance off'), 'Maintenance turned off')}><Power size={20} /><b>Maintenance off</b><small className="muted">Resume selling</small></button>}
      </div>
      {!allowed && <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>You don't have permission to run machine operations.</p>}
    </Card>
    <SimulateSale d={d} />
    <Card title="Command history"><DataTable id="machine-commands" rows={d.commands} rowKey={c => c.id} cols={[
      { key: 'type', label: 'Command', render: c => <b>{commandLabel(c.command_type)}</b>, optional: false },
      { key: 'payload', label: 'Details', render: c => Object.keys(c.payload).length ? <span className="mono" style={{ fontSize: 12 }}>{Object.entries(c.payload).map(([k, v]) => `${k}: ${k === 'slot_id' ? L.slot(v as number).slot_code : v}`).join(', ')}</span> : '—' },
      { key: 'status', label: 'Status', render: c => <span className="row" style={{ gap: 6 }}>{(c.status === 'pending' || c.status === 'delivered') && <span className="spin" />}<Status s={c.status} /></span> },
      { key: 'by', label: 'Issued by', render: c => L.user(c.issued_by)?.full_name },
      { key: 'at', label: 'Issued', render: c => dateTime(c.issued_at), sort: c => c.issued_at },
      { key: 'res', label: 'Result', render: c => c.result ?? '—' },
    ]} empty={<Empty title="No commands sent yet" />} /></Card>
    <div className="grid g-2">
      <Card title={<span className="row"><Ticket size={18} />Service codes</span>} sub={`One-time codes for service mode or kiosk exit · expire after ${all.setting('service_code_expiry_minutes')} min`}>
        <div className="row row--wrap" style={{ alignItems: 'flex-end', marginBottom: 12 }}>
          <Field label="Purpose"><Select value={purpose} onChange={e => setPurpose(e.target.value as 'service')}><option value="service">Service mode</option><option value="kiosk_exit">Kiosk exit</option></Select></Field>
          <div style={{ width: 200 }}><Field label="Issued to"><Combobox value={who} onChange={setWho} options={d.users.map(u => ({ value: u.id, label: u.full_name, sub: label(u.role) }))} placeholder="Anyone" /></Field></div>
          <Button variant="primary" disabled={!allowed} onClick={() => run(() => issueServiceCode(m.id, purpose, who), c => `Code ${c.code} issued`)}>Issue code</Button>
        </div>
        <div className="stack-sm">{d.codes.slice(0, 6).map(c => { const live = !c.revoked_at && !c.used_at && Date.parse(c.expires_at) > Date.now(); return <div key={c.id} className="row row--between" style={{ fontSize: 13 }}><span className="cell__text"><b className="mono" style={{ letterSpacing: '.1em' }}>{live ? c.code : '••••••••'}</b><small>{label(c.purpose)} · {L.user(c.issued_to_user_id)?.full_name ?? 'Anyone'}</small></span>{live ? <span className="row"><Countdown to={c.expires_at} total={Number(all.setting('service_code_expiry_minutes')) * 60000} /><Button size="sm" variant="danger" disabled={!allowed} onClick={() => run(() => revokeServiceCode(c.id), 'Code revoked')}>Revoke</Button></span> : <Pill>{c.revoked_at ? 'Revoked' : c.used_at ? 'Used' : 'Expired'}</Pill>}</div>; })}{!d.codes.length && <Empty title="No codes issued" />}</div>
      </Card>
      <Card title="Service mode sessions"><DataTable id="service-sessions" rows={d.sessions} rowKey={s => s.id} pageSize={5} cols={[{ key: 'who', label: 'User', render: s => L.user(s.user_id)?.full_name ?? 'Access code', optional: false }, { key: 'how', label: 'Method', render: s => label(s.login_method) }, { key: 'start', label: 'Started', render: s => dateTime(s.started_at), sort: s => s.started_at }, { key: 'end', label: 'Ended', render: s => s.ended_at ? `${time(s.ended_at)} · ${label(s.end_reason ?? '')}` : <Pill tone="warn">Active</Pill> }, { key: 'acts', label: 'Actions', render: s => <span style={{ whiteSpace: 'normal' }}>{s.actions.join(', ') || '—'}</span> }]} empty={<Empty title="No service sessions" />} /></Card>
    </div>
    <Modal open={ask === 'set_temperature'} onClose={() => setAsk(null)} size="sm" title="Set temperature" sub={`Current ${m.current_temperature_c?.toFixed(1) ?? '—'} °C`} foot={<><Button onClick={() => setAsk(null)}>Cancel</Button><Button variant="primary" disabled={temp == null || temp < 2 || temp > 12} onClick={() => send('set_temperature', { target_c: temp })}>Send</Button></>}>
      <Field label="Target (°C)" required error={temp != null && (temp < 2 || temp > 12) ? 'Choose between 2 and 12 °C.' : null}><Input type="number" step="0.5" value={temp ?? ''} onChange={e => setTemp(+e.target.value)} /></Field>
    </Modal>
    <Modal open={ask === 'test_dispense'} onClose={() => setAsk(null)} size="sm" title="Test dispense" sub="One unit is dispensed and recorded as TEST_DISPENSE in the ledger." foot={<><Button onClick={() => setAsk(null)}>Cancel</Button><Button variant="primary" disabled={!testSlot} onClick={() => send('test_dispense', { slot_id: testSlot })}>Dispense</Button></>}>
      <Field label="Slot" required><Combobox value={testSlot} onChange={setTestSlot} options={d.slots.filter(s => s.product_id).map(s => ({ value: s.id, label: `${s.slot_code} · ${s.product?.name}`, sub: `${s.quantity_on_hand} on hand · ${label(s.status)}` }))} placeholder="Choose a slot" /></Field>
    </Modal>
  </div>;
}

function Device({ d }: { d: MD }) {
  const run = useAction(); const { confirm, toast } = useApp(); const m = d.m; const p = d.pin; const allowed = can('machines.pairing');
  const [typed, setTyped] = useState(''); const pinLive = p && p.status === 'active' && Date.parse(p.expires_at) > Date.now();
  useEffect(() => { if (pinLive) setTyped(p!.code); }, [p?.id]);
  return <div className="stack"><div className="grid g-2">
    <Card title={<span className="row"><KeyRound size={18} />Pairing PIN</span>} sub="Typed once on the screen app to link a tablet to this machine (WF §2)" tools={<Button size="sm" variant="primary" disabled={!allowed} onClick={async () => { if (!pinLive || await confirm({ title: 'Generate a new PIN?', text: 'The current PIN stops working.', confirmLabel: 'Generate' })) run(() => generatePin(m.id), x => `New PIN ${x.code} generated`); }}>Generate new PIN</Button>}>
      {p ? <div className="stack">
        {pinLive ? <div className="pinbox">{p.code.split('').map((c, i) => <span key={i}>{c}</span>)}</div> : <div className="pinbox" style={{ opacity: 0.4 }}>{'––––––'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>}
        <KV rows={[['Status', <Status s={pinLive ? 'active' : p.status === 'active' ? 'expired' : p.status} />], ['Code', pinLive ? <CopyField value={p.code} label="PIN" /> : 'Not shown'], ['Expires', pinLive ? <Countdown to={p.expires_at} total={Date.parse(p.expires_at) - Date.parse(p.created_at)} /> : dateTime(p.expires_at)], ['Wrong attempts', `${p.failed_attempts} / 5`], ['Created by', `${L.user(p.created_by)?.full_name} · ${ago(p.created_at)}`]]} />
        {pinLive && <div className="stack-sm"><span className="field__label">Simulate the screen entering a PIN <Sim /></span><span className="row"><Input className="mono" style={{ maxWidth: 140 }} value={typed} onChange={e => setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="PIN typed on device" /><Button size="sm" icon={<Smartphone size={15} />} onClick={async () => { const r = await simulatePairing(m.id, typed); toast(r.message, { tone: r.ok ? 'good' : 'bad' }); }}>Simulate pairing</Button></span></div>}
      </div> : <Empty title="No PIN yet" text="Generate one to pair a screen." />}
    </Card>
    <Card title={<span className="row"><Smartphone size={18} />Paired device</span>} tools={d.device && <Button size="sm" variant="danger" icon={<Ban size={15} />} disabled={!allowed} onClick={async () => { if (await confirm({ title: `Revoke ${d.device!.device_uid}?`, text: 'The tablet stops working and a new PIN is generated for the replacement.', danger: true, confirmLabel: 'Revoke' })) run(() => revokeDevice(m.id), 'Device revoked · new PIN generated'); }}>Revoke</Button>}>
      {d.device ? <KV rows={[['Device ID', <span className="mono">{d.device.device_uid}</span>], ['Model', d.device.device_model], ['OS', d.device.os_version], ['App version', <span className="mono">{m.app_version}</span>], ['Paired', dateTime(d.device.paired_at)], ['Last seen', ago(d.device.last_seen_at ?? m.last_seen_at)]]} /> : <Empty title="No device paired" text="Machine stays New / offline until a screen pairs." />}
      {d.devices.filter(x => x.status === 'revoked').length > 0 && <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>{d.devices.filter(x => x.status === 'revoked').length} earlier device(s) revoked.</p>}
    </Card>
  </div>
    <Card title="App updates for this machine" sub={<Sim what="Simulated OTA" />}><DataTable id="machine-updates" rows={d.updates} rowKey={u => `${u.release.id}-${u.machine_id}`} cols={[{ key: 'v', label: 'Release', render: u => <b className="mono">{u.release.version_name}</b>, optional: false }, { key: 'size', label: 'Size', render: u => bytes(u.release.size_bytes) }, { key: 's', label: 'Status', render: u => <Status s={u.status} /> }, { key: 'err', label: 'Error', render: u => u.error_message ?? '—' }]} empty={<Empty title="No updates sent to this machine" />} /></Card>
  </div>;
}

function Config({ d }: { d: MD }) {
  const { data: audit } = useData(listAudit); const [view, setView] = useState<number | null>(null);
  const v = d.configs.find(c => c.id === view); const prev = v ? d.configs.find(c => c.version_no === v.version_no - 1) : null;
  const changes = useMemo(() => !v || !audit ? [] : audit.filter(a => a.action === 'slot.updated' && a.entity_id.startsWith(d.m.machine_code + '/') && Date.parse(a.created_at) <= Date.parse(v.created_at) + 2000 && (!prev || Date.parse(a.created_at) > Date.parse(prev.created_at))), [v, audit]);
  const fmtV = (k: string, x: unknown) => (k === 'product_id' ? L.product(x as number)?.name ?? 'empty' : k === 'price' ? inr(x as number) : String(x));
  return <>
    <Card title="Config versions" sub="Every planogram publish creates a version; the machine acknowledges after syncing"><DataTable id="machine-configs" rows={d.configs} rowKey={c => c.id} onRowClick={c => setView(c.id)} cols={[
      { key: 'v', label: 'Version', render: c => <b>v{c.version_no}</b>, sort: c => c.version_no, optional: false },
      { key: 'by', label: 'Changed by', render: c => L.user(c.changed_by)?.full_name },
      { key: 'note', label: 'Note', render: c => c.change_note },
      { key: 'slots', label: 'Slots', render: c => c.slot_count, num: true },
      { key: 'at', label: 'Created', render: c => dateTime(c.created_at), sort: c => c.created_at },
      { key: 'ack', label: 'Acknowledged by machine', render: c => c.acknowledged_at ? <Pill tone="good">{ago(c.acknowledged_at)}</Pill> : <Pill tone="warn">Waiting</Pill> },
    ]} /></Card>
    <Modal open={!!v} onClose={() => setView(null)} size="lg" title={`Config v${v?.version_no}`} sub={v ? `${v.change_note} · ${dateTime(v.created_at)}` : ''}>
      {v && <div className="stack"><KV rows={[['Changed by', L.user(v.changed_by)?.full_name], ['Slots in snapshot', v.slot_count], ['Acknowledged', v.acknowledged_at ? dateTime(v.acknowledged_at) : 'Not yet'], ['Compared with', prev ? `v${prev.version_no}` : 'First version']]} />
        <b>Diff vs previous</b>{changes.length ? <div className="diff">{changes.map(a => <div key={a.id}><b>slot {a.entity_id.split('/')[1]}</b>{'  '}{Object.keys(a.new_values ?? {}).filter(k => String(a.old_values?.[k]) !== String(a.new_values?.[k])).map(k => <span key={k}>{k}: <del>{fmtV(k, a.old_values?.[k])}</del> → <ins>{fmtV(k, a.new_values?.[k])}</ins>{'  '}</span>)}</div>)}</div> : <p className="muted">No slot-level changes recorded for this version (seed history or initial setup).</p>}</div>}
    </Modal>
  </>;
}

function ActivityTab({ d }: { d: MD }) {
  const from = Date.now() - 7 * 864e5, to = Date.now();
  const color = { online: 'var(--good)', offline: 'var(--bad)', maintenance: 'var(--warn)', out_of_service: 'var(--muted)' } as const;
  const hist = d.history.filter(h => !h.ended_at || Date.parse(h.ended_at) > from);
  const up = hist.filter(h => h.status === 'online').reduce((a, h) => a + Math.min(to, Date.parse(h.ended_at ?? new Date().toISOString())) - Math.max(from, Date.parse(h.started_at)), 0) / (to - from);
  return <div className="stack">
    <Card title="Uptime — last 7 days" sub={`${pct(Math.min(1, up))} online`} tools={<span className="legend">{Object.entries(color).map(([k, c]) => <span key={k}><i style={{ background: c }} />{label(k)}</span>)}</span>}>
      <Gantt from={from} to={to} now={to} fmtTick={ms => dayMonth(ms)} rows={(['online', 'offline', 'maintenance', 'out_of_service'] as const).map(s => ({ label: label(s), bars: hist.filter(h => h.status === s).map(h => ({ from: Math.max(from, Date.parse(h.started_at)), to: Math.min(to, Date.parse(h.ended_at ?? new Date().toISOString())), color: color[s], text: h.reason })) }))} />
    </Card>
    <Card title="Status changes"><DataTable id="machine-history" rows={d.history} rowKey={h => h.id} cols={[{ key: 's', label: 'Status', render: h => <Status s={h.status} />, optional: false }, { key: 'r', label: 'Reason', render: h => h.reason }, { key: 'a', label: 'Started', render: h => dateTime(h.started_at), sort: h => h.started_at }, { key: 'e', label: 'Ended', render: h => h.ended_at ? dateTime(h.ended_at) : <Pill tone="info">Ongoing</Pill> }]} /></Card>
    <Card title="Audit entries"><DataTable id="machine-audit" rows={d.audit} rowKey={a => a.id} cols={[{ key: 'at', label: 'Time', render: a => dateTime(a.created_at), sort: a => a.created_at, optional: false }, { key: 'who', label: 'Actor', render: a => L.user(a.actor_user_id)?.full_name ?? 'Machine' }, { key: 'act', label: 'Action', render: a => <span className="mono">{a.action}</span> }, { key: 'why', label: 'Reason', render: a => a.reason ?? '—' }]} empty={<Empty icon={<Clock size={22} />} title="No audit entries yet" text="Changes you make to this machine appear here." />} /></Card>
  </div>;
}

function EditMachine({ d, open, onClose }: { d: MD; open: boolean; onClose: () => void }) {
  const run = useAction(); const m = d.m;
  const init = () => ({ name: m.name, machine_code: m.machine_code, serial_number: m.serial_number, warehouse_id: m.warehouse_id, location_id: m.location_id, installed_at: m.installed_at ?? '', working_start_time: m.working_start_time, working_end_time: m.working_end_time, refill_window_start: m.refill_window_start, refill_window_end: m.refill_window_end, groups: d.groups.map(g => g.id) });
  const [v, setV] = useState(init); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (open) { setV(init()); setErr({}); } }, [open]);
  const set = (k: string, x: unknown) => setV(s => ({ ...s, [k]: x }));
  const save = async () => { const e: Record<string, string> = {}; if (!v.name.trim()) e.name = 'Enter a name.'; if (codeTaken(v.machine_code, m.id)) e.machine_code = 'Code already used.'; if (serialTaken(v.serial_number, m.id)) e.serial_number = 'Serial already registered.'; if (v.working_end_time <= v.working_start_time) e.working_end_time = 'End must be after start.'; setErr(e); if (Object.keys(e).length) return; const { groups, ...patch } = v; if (await run(() => updateMachine(m.id, { ...patch, installed_at: patch.installed_at || null }, groups), `${m.machine_code} updated`)) onClose(); };
  return <Modal open={open} onClose={onClose} size="lg" title={`Edit ${m.machine_code}`} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save changes</Button></>}>
    <div className="form"><div className="form__grid">
      <Field label="Name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => set('name', e.target.value)} /></Field>
      <Field label="Machine code" error={err.machine_code}><Input className="mono" value={v.machine_code} invalid={!!err.machine_code} onChange={e => set('machine_code', e.target.value.toUpperCase())} /></Field>
      <Field label="Serial number" error={err.serial_number}><Input className="mono" value={v.serial_number} invalid={!!err.serial_number} onChange={e => set('serial_number', e.target.value)} /></Field>
      <Field label="Installed date"><Input type="date" value={v.installed_at} onChange={e => set('installed_at', e.target.value)} /></Field>
      <Field label="Warehouse"><Combobox value={v.warehouse_id} onChange={x => set('warehouse_id', x)} options={all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code }))} /></Field>
      <Field label="Location"><Combobox value={v.location_id} onChange={x => set('location_id', x)} options={all.locations().map(l => ({ value: l.id, label: l.name, sub: l.city }))} /></Field>
      <Field label="Groups" full><MultiSelect value={v.groups} onChange={x => set('groups', x)} options={all.groups().map(g => ({ value: g.id, label: g.name }))} /></Field>
      <Field label="Working hours" error={err.working_end_time}><span className="row"><Input type="time" value={v.working_start_time} onChange={e => set('working_start_time', e.target.value)} aria-label="Working start" /><Input type="time" value={v.working_end_time} onChange={e => set('working_end_time', e.target.value)} aria-label="Working end" /></span></Field>
      <Field label="Refill window"><span className="row"><Input type="time" value={v.refill_window_start} onChange={e => set('refill_window_start', e.target.value)} aria-label="Refill start" /><Input type="time" value={v.refill_window_end} onChange={e => set('refill_window_end', e.target.value)} aria-label="Refill end" /></span></Field>
    </div></div>
  </Modal>;
}

/** Simulated kiosk sale: lets a tester create orders without a real machine (labelled; see REQUIREMENT_GAPS E-19). */
function SimulateSale({ d }: { d: MD }) {
  const run = useAction(); const [slot, setSlot] = useState<number | null>(null); const [qty, setQty] = useState(1); const [res, setRes] = useState<'success' | 'failed' | 'unknown'>('success');
  const s = d.slots.find(x => x.id === slot); const ready = d.m.status === 'active';
  return <Card title={<span className="row"><Receipt size={18} />Simulate a sale</span>} sub={<>Creates a paid UPI order from one slot so you can test stock, refunds, alerts and reports. <Sim /></>}>
    {!ready ? <p className="muted">The machine must be <b>Active</b> to sell — pair its screen in Device & pairing first.</p> : <div className="row row--wrap" style={{ alignItems: 'flex-end' }}>
      <div style={{ width: 280 }}><Field label="Slot"><Combobox value={slot} onChange={x => { setSlot(x); setQty(1); }} options={d.slots.filter(x => x.product_id && x.quantity_on_hand > 0).map(x => ({ value: x.id, label: `${x.slot_code} · ${x.product?.name}`, sub: `${x.quantity_on_hand} in stock · ${inr(x.selling_price_paise)}` }))} placeholder="Slots with stock" emptyText="No slot has stock — load products in Live inventory" /></Field></div>
      <Field label="Quantity"><Stepper value={qty} onChange={setQty} min={1} max={Math.max(1, Math.min(5, s?.quantity_on_hand ?? 1))} label="Quantity" /></Field>
      <Field label="Dispense result"><Segmented label="Dispense result" value={res} onChange={setRes} options={[{ value: 'success', label: 'Success' }, { value: 'failed', label: 'Stuck' }, { value: 'unknown', label: 'Unknown' }]} /></Field>
      <Button variant="primary" disabled={!slot} onClick={() => run(() => simulateSale(d.m.id, slot!, qty, res), o => `Order ${o.order_no} · ${inr(o.total_paise)}${res === 'failed' ? ' · auto refund started' : res === 'unknown' ? ' · sent to review queue' : ''}`)}>Simulate sale</Button>
    </div>}
  </Card>;
}
