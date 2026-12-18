// P02 Alerts — SCH alerts + machine_errors. AlertsView is reused (pre-filtered) on the machine detail page.
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { Check, CheckCheck, UserPlus, ExternalLink, TriangleAlert, Truck, RotateCcw, Cpu, Thermometer, Undo2, CreditCard, PackageX, Clock } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { listAlerts, alertAction, can, L, all, machineScope, resetSlotFailures, markPaymentReviewed, machineErrorsFor } from '../data/api';
import type { Alert, AlertType, Severity } from '../data/types';
import { PageHeader, Tabs, FilterBar, useGo, useQueryState, Link } from '../components/layout';
import { Button, Status, Pill, Chips, Avatar, KV, Empty, label, Switch } from '../components/ui';
import { SearchInput, MultiSelect, Combobox, DateRangePicker, presetRange, Field, type RangeState } from '../components/forms';
import { Drawer, Modal } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { ago, dateTime, num } from '../lib/format';

const TYPES: AlertType[] = ['machine_offline', 'slot_blocked', 'low_stock', 'expiry_near', 'temperature', 'payment_mismatch', 'refund_failed', 'unknown_dispense', 'machine_error'];
const SEV_TONE: Record<Severity, 'bad' | 'warn' | 'info'> = { critical: 'bad', warning: 'warn', info: 'info' };
type Tab = 'open' | 'acknowledged' | 'resolved' | 'all';

export function Alerts() {
  return <><PageHeader title="Alerts" sub="Problems that need action across your machines, stock and payments" /><AlertsView /></>;
}

export function AlertsView({ machineId }: { machineId?: number }) {
  const { user, confirm } = useApp(); const run = useAction(); const go = useGo(); const loc = useLocation();
  const { data, loading, error, reload } = useData(listAlerts);
  const [tab, setTab] = useState<Tab>('open');
  const [typeQ] = useQueryState('type'); const [openQ, setOpenQ] = useQueryState('open');
  const [types, setTypes] = useState<AlertType[]>(typeQ ? (typeQ.split(',') as AlertType[]) : []);
  const [sev, setSev] = useState<Severity[]>([]); const [mid, setMid] = useState<number>(machineId ?? 0); const [mine, setMine] = useState(false); const [q, setQ] = useState('');
  const [rs, setRs] = useState<RangeState>({ preset: '30d', includeToday: true });
  const [assignFor, setAssignFor] = useState<number[] | null>(null);
  const range = presetRange(rs.preset, rs.includeToday, rs.custom);
  useEffect(() => { if (typeQ) setTypes(typeQ.split(',') as AlertType[]); }, [loc.search]);
  const base = useMemo(() => (data ?? []).filter(a => (!machineId || a.machine_id === machineId) && (!mid || a.machine_id === mid) && (!types.length || types.includes(a.alert_type)) && (!sev.length || sev.includes(a.severity)) && (!mine || a.assigned_to === user?.id) && Date.parse(a.last_seen) >= range.from && Date.parse(a.last_seen) <= Math.max(range.to, Date.now()) && (!q || `${a.title} ${a.machine_id ? L.machine(a.machine_id).machine_code : ''}`.toLowerCase().includes(q.toLowerCase()))), [data, machineId, mid, types, sev, mine, q, range.from, range.to, user?.id]);
  const rows = base.filter(a => tab === 'all' || a.status === tab).sort((a, b) => b.last_seen.localeCompare(a.last_seen));
  const count = (s: Tab) => base.filter(a => s === 'all' || a.status === s).length;
  const openAlert = data?.find(a => a.id === +openQ) ?? null;
  const resolve = async (ids: number[]) => { const note = await confirm({ title: ids.length > 1 ? `Resolve ${ids.length} alerts?` : 'Resolve alert?', text: 'Resolved alerts move to the Resolved tab and stay in the audit log.', confirmLabel: 'Resolve', reason: { label: 'Resolution note', required: true, placeholder: 'What was done?' } }); if (note) await run(() => alertAction(ids, 'resolve', { note }), `${ids.length} alert${ids.length > 1 ? 's' : ''} resolved`); };
  const ack = (ids: number[]) => run(() => alertAction(ids, 'ack'), `${ids.length} alert${ids.length > 1 ? 's' : ''} acknowledged`);
  const cols: Col<Alert>[] = [
    { key: 'sev', label: 'Severity', render: a => <Pill tone={SEV_TONE[a.severity]}>{label(a.severity)}</Pill>, sort: a => ['info', 'warning', 'critical'].indexOf(a.severity), optional: false },
    { key: 'type', label: 'Type', render: a => label(a.alert_type), sort: a => a.alert_type, hideMobile: true },
    { key: 'title', label: 'Title', render: a => <span className="cell__text"><b style={{ whiteSpace: 'normal' }}>{a.title}</b>{!a.read && <small style={{ color: 'var(--accent-text)' }}>New</small>}</span>, sort: a => a.title, optional: false },
    { key: 'ref', label: 'Linked record', render: a => <RecordLink a={a} />, hidden: !!machineId },
    { key: 'occ', label: 'Occurrences', render: a => num(a.occurrence_count), sort: a => a.occurrence_count, num: true, hideMobile: true },
    { key: 'first', label: 'First seen', render: a => dateTime(a.first_seen), sort: a => a.first_seen, hidden: true },
    { key: 'last', label: 'Last seen', render: a => <span title={dateTime(a.last_seen)}>{ago(a.last_seen)}</span>, sort: a => a.last_seen },
    { key: 'assigned', label: 'Assigned to', render: a => { const u = L.user(a.assigned_to); return u ? <span className="cell"><Avatar name={u.full_name} tint={u.tint} size="sm" />{u.full_name}</span> : <span className="muted">—</span>; }, hideMobile: true },
    { key: 'status', label: 'Status', render: a => <Status s={a.status} />, sort: a => a.status },
  ];
  return <>
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'open', label: 'Open', count: count('open') }, { key: 'acknowledged', label: 'Acknowledged', count: count('acknowledged') }, { key: 'resolved', label: 'Resolved', count: count('resolved') }, { key: 'all', label: 'All', count: count('all') }]} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Search title or machine" />
      <Chips multi value={sev} onChange={setSev} options={(['critical', 'warning', 'info'] as Severity[]).map(s => ({ value: s, label: label(s), count: base.filter(a => a.severity === s && (tab === 'all' || a.status === tab)).length }))} />
      <div style={{ width: 220 }}><MultiSelect value={types} onChange={setTypes} placeholder="All types" options={TYPES.map(t => ({ value: t, label: label(t) }))} /></div>
      {!machineId && <div style={{ width: 200 }}><Combobox value={mid} onChange={setMid} options={[{ value: 0, label: 'All machines' }, ...machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))]} /></div>}
      <DateRangePicker value={rs} onChange={setRs} />
      <label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Switch checked={mine} onChange={setMine} label="Assigned to me" />Assigned to me</label>
      {(types.length > 0 || sev.length > 0 || (!machineId && mid > 0) || mine || q) && <Button size="sm" variant="ghost" onClick={() => { setTypes([]); setSev([]); setMid(machineId ?? 0); setMine(false); setQ(''); }}>Clear all</Button>}
    </FilterBar>
    <DataTable id={machineId ? 'machine-alerts' : 'alerts'} rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} cols={cols} rowKey={a => a.id}
      isFresh={a => Date.now() - Date.parse(a.last_seen) < 60000}
      onRowClick={a => { setOpenQ(String(a.id)); if (!a.read) alertAction([a.id], 'read'); }}
      rowMenu={a => [
        { label: 'Open details', icon: <ExternalLink size={16} />, run: () => setOpenQ(String(a.id)) },
        { label: 'Acknowledge', icon: <Check size={16} />, disabled: a.status !== 'open', run: () => ack([a.id]) },
        { label: 'Assign…', icon: <UserPlus size={16} />, disabled: a.status === 'resolved' || !can('users.view'), run: () => setAssignFor([a.id]) },
        { label: 'Resolve…', icon: <CheckCheck size={16} />, disabled: a.status === 'resolved', run: () => resolve([a.id]) },
      ]}
      bulk={(sel, clear) => <><button type="button" className="btn btn--sm" onClick={() => ack(sel.filter(a => a.status === 'open').map(a => a.id)).then(clear)}><Check size={15} />Acknowledge</button>{can('users.view') && <button type="button" className="btn btn--sm" onClick={() => setAssignFor(sel.map(a => a.id))}><UserPlus size={15} />Assign</button>}<button type="button" className="btn btn--sm" onClick={() => resolve(sel.filter(a => a.status !== 'resolved').map(a => a.id)).then(clear)}><CheckCheck size={15} />Resolve</button></>}
      empty={<Empty icon={<CheckCheck size={22} />} title={tab === 'open' ? 'No open alerts' : 'No alerts match'} text={tab === 'open' ? 'Everything is running normally.' : 'Try changing the filters.'} />} />
    <AlertDrawer a={openAlert} onClose={() => setOpenQ('')} onResolve={id => resolve([id])} onAck={id => ack([id])} onAssign={id => setAssignFor([id])} go={go} />
    <AssignModal ids={assignFor} onClose={() => setAssignFor(null)} />
  </>;
}

function RecordLink({ a }: { a: Alert }) {
  if (a.order_id) return <Link to={`/sales/orders?q=${L.order(a.order_id).order_no}`} className="mono">{L.order(a.order_id).order_no}</Link>;
  if (a.machine_id) { const m = L.machine(a.machine_id); const s = a.slot_id ? L.slot(a.slot_id) : null; return <Link to={`/machines/${m.machine_code}/${s ? `slots?slot=${s.id}` : 'overview'}`} className="mono">{m.machine_code}{s ? ` · slot ${s.slot_code}` : ''}</Link>; }
  if (a.warehouse_id) return <Link to="/inventory/stock?tab=expiring">{L.warehouse(a.warehouse_id).code}</Link>;
  return <span className="muted">—</span>;
}

function AlertDrawer({ a, onClose, onResolve, onAck, onAssign, go }: { a: Alert | null; onClose: () => void; onResolve: (id: number) => void; onAck: (id: number) => void; onAssign: (id: number) => void; go: (to: string) => void }) {
  const run = useAction(); const [keep, setKeep] = useState<Alert | null>(a); useEffect(() => { if (a) setKeep(a); }, [a]);
  const x = a ?? keep; if (!x) return null;
  const m = x.machine_id ? L.machine(x.machine_id) : null, s = x.slot_id ? L.slot(x.slot_id) : null;
  const errors = m ? machineErrorsFor(m.id, x.slot_id).slice(0, 5) : [];
  const suggest: { label: string; icon: React.ReactNode; run: () => void }[] = [];
  if (m && (x.alert_type === 'low_stock')) suggest.push({ label: 'Create refill task', icon: <Truck size={16} />, run: () => go(`/refills?new=1&machine=${m.machine_code}`) });
  if (s) suggest.push({ label: 'Open slot', icon: <Cpu size={16} />, run: () => go(`/machines/${m!.machine_code}/slots?slot=${s.id}`) }, { label: 'Reset slot failures', icon: <RotateCcw size={16} />, run: () => run(() => resetSlotFailures(s.id), `Slot ${s.slot_code} reset — alert resolved`) });
  if (x.alert_type === 'unknown_dispense') suggest.push({ label: 'Review dispense', icon: <Undo2 size={16} />, run: () => go('/sales/refunds?tab=review') });
  if (x.alert_type === 'refund_failed') suggest.push({ label: 'Open failed refunds', icon: <Undo2 size={16} />, run: () => go('/sales/refunds?tab=failed') });
  if (x.alert_type === 'payment_mismatch' && x.order_id) suggest.push({ label: 'Mark payment reviewed', icon: <CreditCard size={16} />, run: () => run(() => markPaymentReviewed(x.order_id!, 'Reviewed from alert'), 'Payment marked as reviewed') });
  if (x.alert_type === 'machine_error' && m) suggest.push({ label: 'Open machine errors', icon: <Cpu size={16} />, run: () => go(`/machines/${m.machine_code}/alerts`) });
  if (x.alert_type === 'machine_offline' && m) suggest.push({ label: 'Open device & pairing', icon: <Cpu size={16} />, run: () => go(`/machines/${m.machine_code}/device`) });
  if (x.alert_type === 'temperature' && m) suggest.push({ label: 'Open service commands', icon: <Thermometer size={16} />, run: () => go(`/machines/${m.machine_code}/service`) });
  if (x.alert_type === 'expiry_near') suggest.push({ label: 'Open expiring stock', icon: <PackageX size={16} />, run: () => go('/inventory/stock?tab=expiring') });
  const steps: [string, string | null, string][] = [['First seen', x.first_seen, 'Alert raised'], ['Last seen', x.last_seen, `${x.occurrence_count} occurrence${x.occurrence_count > 1 ? 's' : ''} (deduplicated by ${x.dedupe_key})`], ['Acknowledged', x.acknowledged_at, L.user(x.acknowledged_by)?.full_name ?? ''], ['Resolved', x.resolved_at, x.resolution_note ?? '']];
  return <Drawer open={!!a} onClose={onClose} title={x.title} sub={<span className="row" style={{ gap: 6 }}><Pill tone={SEV_TONE[x.severity]}>{label(x.severity)}</Pill>{label(x.alert_type)} · <Status s={x.status} /></span>}
    foot={<>{x.status === 'open' && <Button icon={<Check size={16} />} onClick={() => onAck(x.id)}>Acknowledge</Button>}{x.status !== 'resolved' && <>{can('users.view') && <Button icon={<UserPlus size={16} />} onClick={() => onAssign(x.id)}>Assign</Button>}<Button variant="primary" icon={<CheckCheck size={16} />} onClick={() => onResolve(x.id)}>Resolve</Button></>}</>}>
    <div className="stack">
      <p>{x.details}</p>
      <KV rows={[['Machine', m ? <Link to={`/machines/${m.machine_code}/overview`}>{m.machine_code} · {m.name}</Link> : '—'], ['Slot', s ? `${s.slot_code} · ${L.product(s.product_id)?.name ?? 'empty'} · ${s.consecutive_failures} failures` : '—'], ['Order', x.order_id ? <Link to={`/sales/orders?q=${L.order(x.order_id).order_no}`}>{L.order(x.order_id).order_no}</Link> : '—'], ['Warehouse', x.warehouse_id ? L.warehouse(x.warehouse_id).name : m ? L.warehouse(m.warehouse_id).name : '—'], ['Assigned to', L.user(x.assigned_to)?.full_name ?? 'Nobody']]} />
      {suggest.length > 0 && <div className="stack-sm"><b>Suggested actions</b><div className="row row--wrap">{suggest.map(sg => <Button key={sg.label} size="sm" variant="soft" icon={sg.icon} onClick={sg.run}>{sg.label}</Button>)}</div></div>}
      <div className="stack-sm"><b>Timeline</b><div className="timeline">{steps.filter(st => st[1]).map(([t, at, d]) => <div key={t} className="timeline__item"><span className="timeline__dot"><Clock size={14} /></span><span className="cell__text"><b>{t} · {dateTime(at)}</b><small style={{ whiteSpace: 'normal' }}>{d}</small></span></div>)}</div></div>
      {errors.length > 0 && <div className="stack-sm"><b>Source machine errors</b>{errors.map(e => <div key={e.id} className="row" style={{ alignItems: 'flex-start', fontSize: 13 }}><span className={`notice__ico tone--${SEV_TONE[e.severity]}`}><TriangleAlert size={15} /></span><span className="cell__text"><b className="mono">{e.error_code}</b><small style={{ whiteSpace: 'normal' }}>{e.error_message} · {dateTime(e.occurred_at)}</small></span></div>)}</div>}
    </div>
  </Drawer>;
}

function AssignModal({ ids, onClose }: { ids: number[] | null; onClose: () => void }) {
  const run = useAction(); const [uid, setUid] = useState<number | null>(null);
  useEffect(() => { if (ids) setUid(null); }, [ids]);
  const users = all.users().filter(u => u.status === 'active' && u.role !== 'refiller');
  return <Modal open={!!ids} onClose={onClose} size="sm" title={`Assign ${ids?.length ?? 0} alert${(ids?.length ?? 0) > 1 ? 's' : ''}`} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!uid} onClick={async () => { await run(() => alertAction(ids!, 'assign', { userId: uid! }), `Assigned to ${all.users().find(u => u.id === uid)?.full_name}`); onClose(); }}>Assign</Button></>}>
    <Field label="Assign to" required><Combobox value={uid} onChange={setUid} options={users.map(u => ({ value: u.id, label: u.full_name, sub: label(u.role), lead: <Avatar name={u.full_name} tint={u.tint} size="sm" /> }))} placeholder="Choose a person" /></Field>
  </Modal>;
}
