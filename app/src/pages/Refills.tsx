// P10 Refill tasks (board / list / calendar), P11 Refill history, refiller "My day" (G-29). Workflow W10–W12.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus, LayoutGrid, List, CalendarDays, ChevronLeft, ChevronRight, PackageOpen, Play, CheckCheck, Ban, Save, Truck, Cpu, Smartphone, Package, TriangleAlert, History } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { listRefills, suggestRefill, createRefill, issueRefill, startRefill, recordLoading, completeRefill, cancelRefill, refillBalanced, refillerStock, refillPeople, slotsOf, listMachines, machineScope, all, can, L, me } from '../data/api';
import type { RefillTask, RefillItem, RefillStatus } from '../data/types';
import { PageHeader, Tabs, FilterBar, Card, Kpi, useGo, useQueryState, Link, roleName } from '../components/layout';
import { Button, Status, Pill, Empty, Segmented, Avatar, Checkbox, KV, Switch, Thumb, label } from "../components/ui";
import { SearchInput, Combobox, Field, Input, Select, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { gsap, E, t, flash, shake, fadeRows, flipCapture, flipPlay, reduced } from '../motion';
import { dateTime, date, time, num, dayMonth, ago, plural } from '../lib/format';

const COLS: RefillStatus[] = ['planned', 'issued', 'in_progress', 'completed'];
const NEXT: Partial<Record<RefillStatus, RefillStatus>> = { planned: 'issued', issued: 'in_progress', in_progress: 'completed' };
const sum = (t: RefillTask, k: keyof RefillItem) => t.items.reduce((a, i) => a + (i[k] as number), 0);
const DAY = 864e5;

export function RefillTasks() {
  const run = useAction(); const { toast, user } = useApp();
  const { data, loading, error, reload } = useData(listRefills);
  const [view, setView] = useQueryState('view', 'board'); const [newQ, setNewQ] = useQueryState('new'); const [taskQ, setTaskQ] = useQueryState('task');
  const [q, setQ] = useState(''); const [f, setF] = useState({ refiller: 0, machine: 0, type: '', source: '', warehouse: 0 }); const [showCancelled, setShowCancelled] = useState(false);
  const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true });
  const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = useMemo(() => (data ?? []).filter(x => (!q || `${x.task_no} ${L.machine(x.machine_id).machine_code}`.toLowerCase().includes(q.toLowerCase())) && (!f.refiller || x.assigned_to === f.refiller) && (!f.machine || x.machine_id === f.machine) && (!f.type || x.type === f.type) && (!f.source || x.source === f.source) && (!f.warehouse || x.warehouse_id === f.warehouse) && Date.parse(x.scheduled_for) >= r.from && (['planned', 'issued', 'in_progress'].includes(x.status) || Date.parse(x.scheduled_for) <= r.to)), [data, q, f, r.from, r.to]);
  const task = data?.find(x => x.id === +taskQ) ?? null;
  const move = async (tk: RefillTask, to: RefillStatus) => {
    if (NEXT[tk.status] !== to) { toast(`A ${label(tk.status).toLowerCase()} task can only move to ${label(NEXT[tk.status] ?? 'nothing')}.`, { tone: 'warn' }); return false; }
    if (to === 'issued') { if (!can('refill.issue')) { toast("You don't have permission to issue stock.", { tone: 'bad' }); return false; } return !!await run(() => issueRefill(tk.id, {}), `${tk.task_no}: stock issued to ${L.user(tk.assigned_to)?.full_name}`); }
    if (to === 'in_progress') return !!await run(() => startRefill(tk.id), `${tk.task_no} started`);
    if (!refillBalanced(tk)) { toast('Record loading first — issued must equal loaded + returned + damaged + missing.', { tone: 'warn' }); setTaskQ(String(tk.id)); return false; }
    return !!await run(() => completeRefill(tk.id), `${tk.task_no} completed — machine stock updated`);
  };
  const cols: Col<RefillTask>[] = [
    { key: 'no', label: 'Task', render: x => <span className="cell__text"><b className="mono">{x.task_no}</b><small>{x.source === 'machine' ? 'Started on machine' : 'Dashboard'}</small></span>, sort: x => x.task_no, optional: false },
    { key: 'machine', label: 'Machine', render: x => <span className="cell__text"><b className="mono">{L.machine(x.machine_id).machine_code}</b><small>{L.location(L.machine(x.machine_id).location_id).name}</small></span>, sort: x => L.machine(x.machine_id).machine_code },
    { key: 'who', label: 'Refiller', render: x => { const u = L.user(x.assigned_to); return u ? <span className="cell"><Avatar name={u.full_name} tint={u.tint} size="sm" />{u.full_name}</span> : '—'; }, sort: x => L.user(x.assigned_to)?.full_name ?? '' },
    { key: 'type', label: 'Type', render: x => <Pill tone={x.type === 'urgent' ? 'bad' : 'plain'}>{label(x.type)}</Pill>, sort: x => x.type },
    { key: 'status', label: 'Status', render: x => <Status s={x.status} />, sort: x => x.status },
    { key: 'when', label: 'Scheduled', render: x => dateTime(x.scheduled_for), sort: x => x.scheduled_for },
    { key: 'items', label: 'Items', render: x => `${plural(x.items.length, 'slots')} · ${plural(sum(x, 'planned_qty'), 'units')}`, num: true, hideMobile: true },
    { key: 'wh', label: 'Warehouse', render: x => L.warehouse(x.warehouse_id).code, hidden: true },
  ];
  const canCreate = can('refill.create');
  return <>
    <PageHeader title="Refill tasks" sub={user?.role === 'refiller' ? 'Your assigned visits' : 'Plan, issue stock, load and reconcile machine refills'} actions={<>
      <Segmented label="View" value={view as 'board'} onChange={v => setView(v)} options={[{ value: 'board', label: <><LayoutGrid size={16} /><span className="sr-only">Board</span></> }, { value: 'list', label: <><List size={16} /><span className="sr-only">List</span></> }, { value: 'calendar', label: <><CalendarDays size={16} /><span className="sr-only">Calendar</span></> }]} />
      {canCreate && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setNewQ('1')}>Create task</Button>}
    </>} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Task no or machine" />
      <DateRangePicker value={rs} onChange={setRs} />
      {user?.role !== 'refiller' && <div style={{ width: 190 }}><Combobox value={f.refiller} onChange={v => setF({ ...f, refiller: v })} options={[{ value: 0, label: 'All refillers' }, ...refillPeople().map(u => ({ value: u.id, label: u.full_name, sub: u.refiller_code }))]} /></div>}
      <div style={{ width: 170 }}><Combobox value={f.machine} onChange={v => setF({ ...f, machine: v })} options={[{ value: 0, label: 'All machines' }, ...machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))]} /></div>
      <Select className="select--sm" style={{ width: 130 }} value={f.type} onChange={e => setF({ ...f, type: e.target.value })} aria-label="Type"><option value="">Any type</option><option value="scheduled">Scheduled</option><option value="urgent">Urgent</option></Select>
      <Select className="select--sm" style={{ width: 140 }} value={f.source} onChange={e => setF({ ...f, source: e.target.value })} aria-label="Source"><option value="">Any source</option><option value="dashboard">Dashboard</option><option value="machine">Machine</option></Select>
      {view === 'board' && <label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Switch checked={showCancelled} onChange={setShowCancelled} label="Show cancelled" />Cancelled</label>}
    </FilterBar>
    {error ? <Card><Empty title="Couldn't load tasks" text={error} action={<Button onClick={reload}>Retry</Button>} /></Card>
      : view === 'list' ? <Card flush><DataTable id="refills" rows={data ? rows : undefined} loading={loading} cols={cols} rowKey={x => x.id} defaultSort={['when', 'desc']} onRowClick={x => setTaskQ(String(x.id))} empty={<Empty title="No refill tasks" text="Create a task or change the filters." />} /></Card>
      : view === 'calendar' ? <Calendar rows={rows} onOpen={x => setTaskQ(String(x.id))} />
      : <Board rows={rows} loading={!data} showCancelled={showCancelled} onMove={move} onOpen={x => setTaskQ(String(x.id))} />}
    <CreateTask open={!!newQ} onClose={() => setNewQ('')} onCreated={x => { setNewQ(''); setTaskQ(String(x.id)); }} />
    <TaskDrawer task={task} onClose={() => setTaskQ('')} />
  </>;
}

// ---------- Kanban board with pointer drag (D4) ----------
function Board({ rows, loading, showCancelled, onMove, onOpen }: { rows: RefillTask[]; loading: boolean; showCancelled: boolean; onMove: (t: RefillTask, to: RefillStatus) => Promise<boolean>; onOpen: (t: RefillTask) => void }) {
  const root = useRef<HTMLDivElement>(null); const flipState = useRef<ReturnType<typeof flipCapture>>(null); const [over, setOver] = useState<RefillStatus | null>(null);
  const cols = showCancelled ? [...COLS, 'cancelled' as RefillStatus] : COLS;
  useLayoutEffect(() => { flipPlay(flipState.current); flipState.current = null; }, [rows]);
  useEffect(() => { fadeRows(root.current?.querySelectorAll('.bcard') ?? null, { delay: 0.1, stagger: 0.02, y: 10 }); }, [loading]);
  const startDrag = (e: React.PointerEvent, tk: RefillTask) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    const card = e.currentTarget as HTMLElement, r0 = card.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let lifted = false, ph: HTMLElement | null = null, target: RefillStatus | null = null;
    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!lifted) { if (Math.hypot(dx, dy) < 6) return; lifted = true; ph = Object.assign(document.createElement('div'), { className: 'bph' }); ph.style.height = r0.height + 'px'; card.after(ph); Object.assign(card.style, { width: r0.width + 'px', left: r0.left + 'px', top: r0.top + 'px' }); card.classList.add('is-lifted'); if (!reduced()) gsap.to(card, { rotation: 2.5, scale: 1.03, duration: 0.25, ease: E.out }); }
      gsap.set(card, { x: dx, y: dy });
      const col = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-col]'); target = (col?.dataset.col as RefillStatus) ?? null; setOver(target);
    };
    const up = async () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setOver(null);
      if (!lifted) { onOpen(tk); return; }
      const ok = target && target !== tk.status ? (flipState.current = flipCapture(root.current), await onMove(tk, target)) : false;
      const reset = () => { card.classList.remove('is-lifted'); card.removeAttribute('style'); gsap.set(card, { clearProps: 'all' }); ph?.remove(); };
      if (ok) reset(); else { const pr = ph!.getBoundingClientRect(); gsap.to(card, { x: pr.left - r0.left, y: pr.top - r0.top, rotation: 0, scale: 1, duration: t(0.45), ease: 'back.out(1.4)', onComplete: () => { reset(); if (target && target !== tk.status) shake(card); } }); }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  return <div ref={root} className="board" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(240px,1fr))` }}>
    {cols.map(c => { const items = rows.filter(x => x.status === c).sort((a, b) => (c === 'completed' ? b.scheduled_for.localeCompare(a.scheduled_for) : a.scheduled_for.localeCompare(b.scheduled_for))); return <section key={c} data-col={c} className={`bcol${over === c ? ' is-target' : ''}`} aria-label={label(c)}>
      <div className="bcol__head"><Status s={c} /><span>{items.length}</span></div>
      {loading ? [0, 1, 2].map(i => <div key={i} className="bcard skel" style={{ height: 96 }} />) : items.slice(0, 25).map(x => { const m = L.machine(x.machine_id), u = L.user(x.assigned_to); const late = ['planned', 'issued'].includes(x.status) && Date.parse(x.scheduled_for) < Date.now() - 2 * 36e5; return <article key={x.id} data-flip={x.id} className="bcard" tabIndex={0} onPointerDown={e => startDrag(e, x)} onKeyDown={e => { if (e.key === 'Enter') onOpen(x); if (e.key === 'ArrowRight' && NEXT[x.status]) { flipState.current = flipCapture(root.current); onMove(x, NEXT[x.status]!); } }} aria-label={`${x.task_no}, ${m.machine_code}. Enter to open, Right arrow to advance.`}>
        <div className="row row--between"><b className="mono">{x.task_no}</b>{x.type === 'urgent' ? <Pill tone="bad">Urgent</Pill> : x.source === 'machine' ? <Pill tone="info"><Smartphone size={11} />Machine</Pill> : null}</div>
        <span className="cell__text"><b>{m.machine_code} · {m.name}</b><small>{L.location(m.location_id).city}</small></span>
        <div className="row row--between" style={{ fontSize: 12 }}><span className="row" style={{ gap: 6 }}>{u && <Avatar name={u.full_name} tint={u.tint} size="sm" />}{u?.full_name.split(' ')[0]}</span><span style={{ color: late ? 'var(--bad)' : 'var(--muted)', fontWeight: 600 }}>{x.status === 'completed' ? ago(x.completed_at) : `${dayMonth(x.scheduled_for)} ${time(x.scheduled_for)}`}</span></div>
        <span className="muted" style={{ fontSize: 12 }}>{x.items.length} slots · {sum(x, x.status === 'completed' ? 'loaded_qty' : 'planned_qty')} units</span>
      </article>; })}
      {items.length > 25 && <p className="muted" style={{ fontSize: 12, textAlign: 'center' }}>+{items.length - 25} more — use the list view</p>}
      {!loading && !items.length && <p className="muted" style={{ fontSize: 12, textAlign: 'center', padding: 20 }}>Nothing here</p>}
    </section>; })}
  </div>;
}

function Calendar({ rows, onOpen }: { rows: RefillTask[]; onOpen: (t: RefillTask) => void }) {
  const [start, setStart] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); });
  const ref = useRef<HTMLDivElement>(null), dir = useRef(0);
  useLayoutEffect(() => { if (ref.current && !reduced()) gsap.fromTo(ref.current.children, { opacity: 0, x: dir.current * 20 }, { opacity: 1, x: 0, duration: 0.45, ease: E.out, stagger: 0.03 }); }, [start]);
  const days = Array.from({ length: 7 }, (_, i) => start + i * DAY); const today = new Date().setHours(0, 0, 0, 0);
  return <Card title={`${date(start)} – ${date(start + 6 * DAY)}`} tools={<span className="row"><Button size="sm" icon={<ChevronLeft size={15} />} aria-label="Previous week" onClick={() => { dir.current = -1; setStart(start - 7 * DAY); }} /><Button size="sm" onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); dir.current = 0; setStart(d.getTime()); }}>This week</Button><Button size="sm" icon={<ChevronRight size={15} />} aria-label="Next week" onClick={() => { dir.current = 1; setStart(start + 7 * DAY); }} /></span>}>
    <div ref={ref} className="calendar">{days.map(d => { const ev = rows.filter(x => Date.parse(x.scheduled_for) >= d && Date.parse(x.scheduled_for) < d + DAY).sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for)); return <div key={d} className={`calendar__day${d === today ? ' is-today' : ''}`}><h4><span>{new Date(d).toLocaleDateString('en-IN', { weekday: 'short' })}</span><span>{new Date(d).getDate()}</span></h4>
      {ev.map(x => <button key={x.id} type="button" className={`calendar__ev${x.type === 'urgent' ? ' is-urgent' : ''}`} onClick={() => onOpen(x)}><b>{time(x.scheduled_for)} · {L.machine(x.machine_id).machine_code}</b><span className="muted">{L.user(x.assigned_to)?.full_name} · {label(x.status)}</span></button>)}
      {!ev.length && <span className="muted" style={{ fontSize: 11 }}>No visits</span>}</div>; })}</div>
  </Card>;
}

function CreateTask({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (t: RefillTask) => void }) {
  const run = useAction(); const [machineQ] = useQueryState('machine'); const { user } = useApp();
  const [mid, setMid] = useState<number | null>(null); const [who, setWho] = useState<number | null>(null); const [type, setType] = useState<'scheduled' | 'urgent'>('scheduled');
  const [when, setWhen] = useState(''); const [items, setItems] = useState<{ slot_id: number; qty: number; on: boolean }[]>([]); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (!open) return; const m = machineQ ? L.machineByCode(machineQ) : null; setMid(m?.id ?? null); setWho(user?.role === 'refiller' ? user.id : null); setType(m && machineQ ? 'urgent' : 'scheduled'); const d = new Date(Date.now() + 2 * 36e5); d.setMinutes(0); setWhen(new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)); setErr({}); }, [open]);
  useEffect(() => { setItems(mid ? suggestRefill(mid).map(x => ({ slot_id: x.slot.id, qty: x.qty, on: true })) : []); }, [mid]);
  const m = mid ? L.machine(mid) : null;
  const refillers = refillPeople().sort((a, b) => Number(!!m && b.machine_ids.includes(m.id)) - Number(!!m && a.machine_ids.includes(m.id)));
  const save = async () => { const e: Record<string, string> = {}; if (!mid) e.machine = 'Choose a machine.'; if (!who) e.who = 'Choose a refiller.'; if (!when) e.when = 'Pick a date and time.'; if (!items.some(i => i.on && i.qty > 0)) e.items = 'Add at least one slot with a quantity.'; setErr(e); if (Object.keys(e).length) { shake(document.querySelector('.modal')); return; } const x = await run(() => createRefill({ machine_id: mid!, assigned_to: who!, type, scheduled_for: new Date(when).toISOString(), items: items.filter(i => i.on && i.qty > 0).map(i => ({ slot_id: i.slot_id, qty: i.qty })) }), tk => `${tk.task_no} planned for ${L.user(tk.assigned_to)?.full_name}`); if (x) onCreated(x); };
  return <Modal open={open} onClose={onClose} size="xl" title="Create refill task" sub="Items are suggested from slots below 60% — edit quantities or untick slots." foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Create task</Button></>}>
    <div className="form">
      <div className="form__grid form__grid--3">
        <Field label="Machine" required error={err.machine}><Combobox value={mid} invalid={!!err.machine} onChange={setMid} options={machineScope().filter(x => x.status !== 'retired').map(x => ({ value: x.id, label: x.machine_code, sub: x.name }))} placeholder="Choose machine" /></Field>
        <Field label="Warehouse"><Input value={m ? `${L.warehouse(m.warehouse_id).name} (${L.warehouse(m.warehouse_id).code})` : '—'} disabled /></Field>
        <Field label="Refiller" required hint="Refillers, or anyone whose role can load machines" error={err.who}><Combobox value={who} invalid={!!err.who} onChange={setWho} options={refillers.map(u => ({ value: u.id, label: u.full_name, sub: `${u.refiller_code ?? roleName(u.role)}${m && u.machine_ids.includes(m.id) ? ' · assigned here' : ''}` }))} placeholder="Choose refiller" /></Field>
        <Field label="Type"><Segmented label="Type" full value={type} onChange={setType} options={[{ value: 'scheduled', label: 'Scheduled' }, { value: 'urgent', label: 'Urgent' }]} /></Field>
        <Field label="Scheduled for" required error={err.when}><Input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} /></Field>
      </div>
      {err.items && <span className="field__error">{err.items}</span>}
      {m ? items.length ? <div className="table-wrap"><table className="tx"><thead><tr><th /><th>Slot</th><th>Product</th><th className="num">On hand / cap</th><th className="num">Planned qty</th></tr></thead><tbody>{items.map((it, i) => { const s = L.slot(it.slot_id), p = L.product(s.product_id)!; return <tr key={it.slot_id}><td className="tx__chk"><Checkbox checked={it.on} onChange={v => setItems(items.map((x, j) => (j === i ? { ...x, on: v } : x)))} label={`Include slot ${s.slot_code}`} /></td><td className="mono">{s.slot_code}</td><td><span className="cell"><Thumb color={p.color} name={p.name} size="sm" />{p.name}</span></td><td className="num">{s.quantity_on_hand} / {s.capacity}</td><td className="num"><Input type="number" min={0} max={s.capacity - s.quantity_on_hand} value={it.qty} onChange={e => setItems(items.map((x, j) => (j === i ? { ...x, qty: Math.max(0, Math.min(s.capacity - s.quantity_on_hand, +e.target.value)) } : x)))} style={{ width: 80, textAlign: 'right' }} aria-label={`Planned quantity slot ${s.slot_code}`} /></td></tr>; })}</tbody></table></div> : <Empty title={slotsOf(m.id).some(s => s.product_id) ? 'All slots are above 60%' : 'No slot has a product yet'} text={slotsOf(m.id).some(s => s.product_id) ? 'Nothing to suggest for this machine.' : "Set products on this machine's Slots tab and publish them, then create the refill."} /> : <Empty icon={<Cpu size={22} />} title="Choose a machine" text="Low and empty slots will be suggested." />}
      {items.length > 0 && <p className="muted" style={{ fontSize: 12 }}>{items.filter(i => i.on).length} slots · {num(items.filter(i => i.on).reduce((a, i) => a + i.qty, 0))} units planned</p>}
    </div>
  </Modal>;
}

/** Task drawer with RefillReconcileTable (W11): issue → start → record loading → complete. */
export function TaskDrawer({ task, onClose, readOnly }: { task: RefillTask | null; onClose: () => void; readOnly?: boolean }) {
  const run = useAction(); const { confirm } = useApp(); const [keep, setKeep] = useState(task); useEffect(() => { if (task) setKeep(task); }, [task]);
  const [rows, setRows] = useState<Record<number, Partial<RefillItem>>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { setRows({}); }, [task?.id, task?.status]);
  const x = task ?? keep; if (!x) return null;
  const m = L.machine(x.machine_id), u = L.user(x.assigned_to);
  // the API issues the planned quantities (no per-item override), so issue quantities are shown, not edited
  const editIssue = false, editLoad = !readOnly && x.status === 'in_progress' && can('refill.load');
  const val = (it: RefillItem, k: keyof RefillItem) => (rows[it.id]?.[k] ?? it[k]) as number;
  const set = (it: RefillItem, k: keyof RefillItem, v: number, el?: Element | null) => { setRows(r => ({ ...r, [it.id]: { ...r[it.id], [k]: Math.max(0, v) } })); if (el) flash(el.closest('td') as HTMLElement); };
  const bal = (it: RefillItem) => val(it, 'issued_qty') - val(it, 'loaded_qty') - val(it, 'returned_qty') - val(it, 'damaged_qty') - val(it, 'missing_qty');
  const allBal = x.items.every(it => bal(it) === 0);
  const fill = () => setRows(Object.fromEntries(x.items.map(it => [it.id, { loaded_qty: Math.min(val(it, 'issued_qty'), L.slot(it.machine_slot_id).capacity - L.slot(it.machine_slot_id).quantity_on_hand + 0), returned_qty: Math.max(0, val(it, 'issued_qty') - (L.slot(it.machine_slot_id).capacity - L.slot(it.machine_slot_id).quantity_on_hand)), damaged_qty: 0, missing_qty: 0 }])));
  const saveLoading = () => run(() => recordLoading(x.id, Object.fromEntries(x.items.map(it => [it.id, { loaded_qty: val(it, 'loaded_qty'), returned_qty: val(it, 'returned_qty'), damaged_qty: val(it, 'damaged_qty'), missing_qty: val(it, 'missing_qty') }]))), 'Loading recorded');
  const complete = async (e: React.MouseEvent) => { if (!allBal) { shake(e.currentTarget); return; } setBusy(true); try { if ((await saveLoading()) === undefined) return; await run(() => completeRefill(x.id), `${x.task_no} completed — ${plural(x.items.reduce((a, it) => a + val(it, 'loaded_qty'), 0), 'units')} loaded`); } finally { setBusy(false); } };   // a failed save stops here: completing would use the old quantities
  const cancel = async () => { const reason = await confirm({ title: `Cancel ${x.task_no}?`, text: x.status === 'issued' ? 'Issued stock stays with the refiller until returned.' : undefined, danger: true, confirmLabel: 'Cancel task', reason: { label: 'Reason', required: true } }); if (reason) run(() => cancelRefill(x.id, reason), `${x.task_no} cancelled`); };
  const num_ = (it: RefillItem, k: keyof RefillItem, editable: boolean) => editable ? <Input type="number" min={0} value={val(it, k)} onChange={e => set(it, k, +e.target.value, e.currentTarget)} style={{ width: 66, textAlign: 'right', height: 34 }} aria-label={`${label(String(k))} slot ${L.slot(it.machine_slot_id).slot_code}`} /> : val(it, k);
  return <Drawer wide open={!!task} onClose={onClose} title={<span className="row">{x.task_no}<Status s={x.status} /></span>} sub={<span className="row row--wrap" style={{ gap: 6 }}>{m.machine_code} · {m.name}<Pill tone={x.type === 'urgent' ? 'bad' : 'plain'}>{label(x.type)}</Pill>{x.source === 'machine' && <Pill tone="info"><Smartphone size={11} />Started on machine</Pill>}</span>}
    foot={readOnly ? undefined : <>
      {['planned', 'issued'].includes(x.status) && can('refill.create') && <Button variant="danger" icon={<Ban size={16} />} onClick={cancel}>Cancel task</Button>}
      <span className="grow" />
      {x.status === 'planned' && <Button variant="primary" icon={<PackageOpen size={16} />} loading={busy} disabled={!can('refill.issue')} onClick={async () => { setBusy(true); await run(() => issueRefill(x.id, Object.fromEntries(x.items.map(it => [it.id, rows[it.id]?.issued_qty ?? it.planned_qty]))), 'Stock issued from warehouse (FEFO batches)'); setBusy(false); }}>Issue stock</Button>}
      {x.status === 'issued' && <Button variant="primary" icon={<Play size={16} />} disabled={!can('refill.load')} onClick={() => run(() => startRefill(x.id), `${x.task_no} started`)}>Start</Button>}
      {x.status === 'in_progress' && <><Button icon={<Save size={16} />} disabled={!editLoad} onClick={saveLoading}>Record loading</Button><Button variant="primary" icon={<CheckCheck size={16} />} loading={busy} disabled={!can('refill.complete')} onClick={complete} title={allBal ? undefined : 'Every row must balance first'}>Complete</Button></>}
    </>}>
    <div className="stack">
      <KV rows={[['Refiller', u ? <span className="row" style={{ gap: 8 }}><Avatar name={u.full_name} tint={u.tint} size="sm" />{u.full_name} · {u.phone}</span> : '—'], ['Warehouse', `${L.warehouse(x.warehouse_id).name}`], ['Machine', <Link to={`/machines/${m.machine_code}/overview`}>{m.machine_code} · {L.location(m.location_id).name}</Link>], ['Scheduled', dateTime(x.scheduled_for)], ['Started', dateTime(x.started_at)], ['Completed', dateTime(x.completed_at)], ...(x.cancelled_reason ? [['Cancelled because', x.cancelled_reason] as [string, string]] : [])]} />
      <div className="row row--between"><b>Items</b>{editLoad && <Button size="sm" variant="soft" onClick={fill}>Fill loaded = issued</Button>}</div>
      <div className="table-wrap"><table className="tx recon"><thead><tr><th>Slot</th><th>Product · batch</th><th className="num">Planned</th><th className="num">Issued</th><th className="num">Loaded</th><th className="num">Returned</th><th className="num">Damaged</th><th className="num">Missing</th><th className="num">Balance</th></tr></thead>
        <tbody>{x.items.map(it => { const s = L.slot(it.machine_slot_id), p = L.product(it.product_id)!, b = bal(it), show = ['in_progress', 'completed'].includes(x.status); return <tr key={it.id}>
          <td className="mono">{s.slot_code}</td><td><span className="cell__text"><b>{p.name}</b><small>{L.batch(it.batch_id)?.batch_no ?? 'Batch on issue'}{L.batch(it.batch_id) ? ` · exp ${date(L.batch(it.batch_id)!.expiry_date)}` : ''}</small></span></td>
          <td className="num">{it.planned_qty}</td><td className="num">{x.status === 'planned' ? (editIssue ? <Input type="number" min={0} value={rows[it.id]?.issued_qty ?? it.planned_qty} onChange={e => set(it, 'issued_qty', +e.target.value, e.currentTarget)} style={{ width: 66, textAlign: 'right', height: 34 }} aria-label={`Issue quantity slot ${L.slot(it.machine_slot_id).slot_code}`} /> : '—') : it.issued_qty}</td>
          {(['loaded_qty', 'returned_qty', 'damaged_qty', 'missing_qty'] as const).map(k => <td key={k} className="num">{show ? num_(it, k, editLoad) : '—'}</td>)}
          <td className="num">{show ? <Pill tone={b === 0 ? 'good' : 'bad'}>{b === 0 ? 'OK' : b > 0 ? `${b} unaccounted` : `${-b} too many`}</Pill> : '—'}</td></tr>; })}</tbody></table></div>
      {x.status === 'in_progress' && !allBal && <p className="banner banner--warn" style={{ fontSize: 13 }}><TriangleAlert size={16} />Issued must equal loaded + returned + damaged + missing for every row before you can complete.</p>}
      {x.status === 'planned' && <p className="muted" style={{ fontSize: 12 }}>Issuing moves stock from the warehouse to the refiller using the earliest-expiring batches (FEFO). Leave Issued empty to issue the planned quantity.</p>}
    </div>
  </Drawer>;
}

// ---------- P11 history ----------
export function RefillHistory() {
  const { data, loading, error, reload } = useData(listRefills); const [tab, setTab] = useState<'machines' | 'items'>('machines');
  const [rs, setRs] = useState<RangeState>({ preset: '30d', includeToday: true }); const [draft, setDraft] = useState(''); const [q, setQ] = useState(''); const [who, setWho] = useState(0); const [wh, setWh] = useState(0); const [open, setOpen] = useState<RefillTask | null>(null);
  const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = (data ?? []).filter(x => x.status === 'completed' && Date.parse(x.completed_at!) >= r.from && Date.parse(x.completed_at!) <= r.to && (!q || `${L.machine(x.machine_id).machine_code} ${L.machine(x.machine_id).serial_number}`.toLowerCase().includes(q.toLowerCase())) && (!who || x.assigned_to === who) && (!wh || x.warehouse_id === wh));
  const items = rows.flatMap(x => x.items.map(it => ({ x, it })));
  return <>
    <PageHeader title="Refill history" sub={`${num(rows.length)} completed visits · ${plural(items.reduce((a, i) => a + i.it.loaded_qty, 0), 'units')} loaded`} />
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'machines', label: 'Refilled machines', count: rows.length }, { key: 'items', label: 'Refill items', count: items.length }]} />
    <FilterBar>
      <DateRangePicker value={rs} onChange={setRs} />
      <span className="inwrap search-in"><input className="input input--sm" placeholder="Machine code or serial" aria-label="Machine code or serial" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && setQ(draft)} style={{ paddingLeft: 12 }} /></span>
      <Button size="sm" variant="primary" onClick={() => setQ(draft)}>Search</Button><Button size="sm" variant="ghost" onClick={() => { setDraft(''); setQ(''); setWho(0); setWh(0); }}>Clear</Button>
      <div style={{ width: 180 }}><Combobox value={who} onChange={setWho} options={[{ value: 0, label: 'All refillers' }, ...refillPeople().map(u => ({ value: u.id, label: u.full_name }))]} /></div>
      <div style={{ width: 180 }}><Combobox value={wh} onChange={setWh} options={[{ value: 0, label: 'All warehouses' }, ...all.warehouses().map(w => ({ value: w.id, label: w.name }))]} /></div>
    </FilterBar>
    <Card flush>{tab === 'machines' ? <DataTable id="refill-history" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={x => x.id} onRowClick={setOpen} defaultSort={['done', 'desc']} empty={<Empty icon={<History size={22} />} title="No refill history for this range" />} cols={[
      { key: 'done', label: 'Completed', render: x => dateTime(x.completed_at), sort: x => x.completed_at!, optional: false },
      { key: 'no', label: 'Task', render: x => <span className="mono">{x.task_no}</span>, sort: x => x.task_no },
      { key: 'm', label: 'Machine', render: x => <span className="cell__text"><b className="mono">{L.machine(x.machine_id).machine_code}</b><small>{L.machine(x.machine_id).name}</small></span>, sort: x => L.machine(x.machine_id).machine_code },
      { key: 'who', label: 'Refiller', render: x => L.user(x.assigned_to)?.full_name },
      { key: 'slots', label: 'Slots', render: x => x.items.length, num: true },
      { key: 'loaded', label: 'Loaded', render: x => <b>{sum(x, 'loaded_qty')}</b>, sort: x => sum(x, 'loaded_qty'), num: true },
      { key: 'ret', label: 'Returned', render: x => sum(x, 'returned_qty'), num: true, hideMobile: true },
      { key: 'dmg', label: 'Damaged', render: x => sum(x, 'damaged_qty') || '—', num: true, hideMobile: true },
      { key: 'mis', label: 'Missing', render: x => <span style={{ color: sum(x, 'missing_qty') ? 'var(--bad)' : undefined }}>{sum(x, 'missing_qty') || '—'}</span>, num: true, hideMobile: true },
      { key: 'dur', label: 'Duration', render: x => x.started_at ? `${Math.max(1, Math.round((Date.parse(x.completed_at!) - Date.parse(x.started_at)) / 6e4))} min` : '—', num: true },
    ]} /> : <DataTable id="refill-items" rows={data ? items : undefined} loading={loading} rowKey={i => `${i.x.id}-${i.it.id}`} onRowClick={i => setOpen(i.x)} cols={[
      { key: 'done', label: 'Completed', render: i => dateTime(i.x.completed_at), sort: i => i.x.completed_at!, optional: false },
      { key: 'm', label: 'Machine · slot', render: i => <span className="mono">{L.machine(i.x.machine_id).machine_code} · {L.slot(i.it.machine_slot_id).slot_code}</span> },
      { key: 'p', label: 'Product', render: i => L.product(i.it.product_id)?.name, sort: i => L.product(i.it.product_id)?.name ?? '' },
      { key: 'b', label: 'Batch', render: i => L.batch(i.it.batch_id)?.batch_no ?? '—' },
      { key: 'pl', label: 'Planned', render: i => i.it.planned_qty, num: true }, { key: 'ld', label: 'Loaded', render: i => <b>{i.it.loaded_qty}</b>, num: true, sort: i => i.it.loaded_qty },
      { key: 'rt', label: 'Returned', render: i => i.it.returned_qty, num: true }, { key: 'who', label: 'Refiller', render: i => L.user(i.x.assigned_to)?.full_name, hideMobile: true },
    ]} />}</Card>
    <TaskDrawer task={open} onClose={() => setOpen(null)} readOnly />
  </>;
}

// ---------- Refiller home ----------
export function MyDay() {
  const go = useGo(); const u = me();
  const { data } = useData(() => Promise.all([listRefills(), refillerStock(), listMachines()]));
  const [tasks, stock, machines] = data ?? [[], [], []];
  const today = new Date().setHours(0, 0, 0, 0);
  const open = tasks.filter(x => ['planned', 'issued', 'in_progress'].includes(x.status)).sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for));
  const doneToday = tasks.filter(x => x.status === 'completed' && Date.parse(x.completed_at!) >= today);
  const attention = machines.filter(m => m.empty + m.faulty > 0).sort((a, b) => b.empty - a.empty).slice(0, 5);
  return <>
    <PageHeader title={`Hi ${u?.full_name.split(' ')[0] ?? ''}`} sub={`${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · ${u?.refiller_code}`} />
    <div className="grid g-3">
      <Kpi featured label="Visits to do" icon={<Truck size={15} />} value={open.length} fmt={num} note={`${open.filter(x => x.type === 'urgent').length} urgent`} onClick={() => go('/refills')} />
      <Kpi label="Done today" icon={<CheckCheck size={15} />} value={doneToday.length} fmt={num} note={`${plural(doneToday.reduce((a, x) => a + sum(x, 'loaded_qty'), 0), 'units')} loaded`} />
      <Kpi label="Stock in hand" icon={<Package size={15} />} value={stock.reduce((a, s) => a + s.qty_on_hand, 0)} fmt={num} note={`${plural(stock.length, 'batch lines')}`} onClick={() => go('/inventory/refiller-stock')} />
    </div>
    <div className="grid g-2" style={{ marginTop: 16 }}>
      <Card title="Next visits">{open.length ? <div className="stack-sm">{open.slice(0, 6).map(x => <Link key={x.id} to={`/refills?task=${x.id}`} className="notice"><span className={`notice__ico tone--${x.type === 'urgent' ? 'bad' : 'info'}`}><Truck size={16} /></span><span className="cell__text grow"><b>{L.machine(x.machine_id).machine_code} · {L.location(L.machine(x.machine_id).location_id).name}</b><small>{x.task_no} · {dayMonth(x.scheduled_for)} {time(x.scheduled_for)} · {x.items.length} slots</small></span><Status s={x.status} /></Link>)}</div> : <Empty title="No visits planned" text="New tasks from your warehouse manager appear here." />}</Card>
      <Card title="Machines needing attention">{attention.length ? <div className="stack-sm">{attention.map(m => <Link key={m.id} to={`/machines/${m.machine_code}/inventory`} className="notice"><span className="notice__ico tone--warn"><Cpu size={16} /></span><span className="cell__text grow"><b>{m.machine_code} · {m.name}</b><small>{m.empty} empty · {m.faulty} faulty · {Math.round(m.fill * 100)}% full</small></span></Link>)}</div> : <Empty title="All your machines look fine" />}</Card>
    </div>
    <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>Tip: on a phone, use the tab bar below.</p>
  </>;
}
