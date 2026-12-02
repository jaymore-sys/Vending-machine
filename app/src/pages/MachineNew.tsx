// P04 Add machine — WF §2 steps 1–3: details → slots from model layout → review → pairing PIN (simulated device).
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, KeyRound, Cpu, LayoutGrid, Smartphone } from 'lucide-react';
import { useApp, useAction } from '../state/app';
import { all, codeTaken, serialTaken, suggestCode, createMachine, simulatePairing, saveLocation, L } from '../data/api';
import type { PairingCode, Machine, Location } from '../data/types';
import { PageHeader, Card, useGo } from '../components/layout';
import { Button, Switch, Stepper, CopyField, Countdown, KV, Sim, Pill, label } from '../components/ui';
import { Field, Input, Combobox, MultiSelect, Steps, Select } from '../components/forms';
import { Modal } from '../components/overlays';
import { gsap, E, t, shake, reduced, floatUp } from '../motion';

import { date, num, plural } from '../lib/format';

interface V { name: string; machine_code: string; serial_number: string; model_id: number | null; warehouse_id: number | null; location_id: number | null; group_ids: number[]; installed_at: string; working_start_time: string; working_end_time: string; refill_window_start: string; refill_window_end: string }
const STEPS = ['Machine', 'Slots', 'Review & create'];

export function MachineNew() {
  const go = useGo(); const run = useAction(); const { confirm, warehouseId } = useApp();
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false);
  const [v, setV] = useState<V>({ name: '', machine_code: suggestCode(), serial_number: '', model_id: null, warehouse_id: warehouseId, location_id: null, group_ids: [], installed_at: '', working_start_time: '08:00', working_end_time: '22:00', refill_window_start: '06:00', refill_window_end: '09:00' });
  const [cap, setCap] = useState<Record<number, number>>({}); const [usable, setUsable] = useState<Record<number, boolean>>({});
  const [err, setErr] = useState<Partial<Record<keyof V, string>>>({}); const [dirty, setDirty] = useState(false);
  const [done, setDone] = useState<{ machine: Machine; pin: PairingCode } | null>(null); const [locModal, setLocModal] = useState(false);
  const body = useRef<HTMLDivElement>(null), dir = useRef(1);
  const model = v.model_id ? L.model(v.model_id) : null;
  const set = <K extends keyof V>(k: K, x: V[K]) => { setV(s => ({ ...s, [k]: x })); setErr(e => ({ ...e, [k]: undefined })); setDirty(true); };
  useLayoutEffect(() => { if (body.current && !reduced()) gsap.fromTo(body.current, { opacity: 0, x: 40 * dir.current }, { opacity: 1, x: 0, duration: 0.55, ease: E.outStrong, clearProps: 'transform,opacity' }); }, [step, !!done]);
  const validate = () => {
    const e: Partial<Record<keyof V, string>> = {};
    if (!v.name.trim()) e.name = 'Enter a machine name.';
    if (!/^VM-\d{4}$/i.test(v.machine_code)) e.machine_code = 'Use the format VM-0000.'; else if (codeTaken(v.machine_code)) e.machine_code = 'This code is already used by another machine.';
    if (!v.serial_number.trim()) e.serial_number = 'Enter the serial number from the machine plate.'; else if (serialTaken(v.serial_number)) e.serial_number = 'This serial number is already registered.';
    if (!v.model_id) e.model_id = 'Choose a model.'; if (!v.warehouse_id) e.warehouse_id = 'Choose a warehouse.'; if (!v.location_id) e.location_id = 'Choose a location.';
    if (v.working_end_time <= v.working_start_time) e.working_end_time = 'End must be after start.';
    if (v.refill_window_end <= v.refill_window_start) e.refill_window_end = 'End must be after start.';
    setErr(e); if (Object.keys(e).length) { requestAnimationFrame(() => { const el = body.current?.querySelector<HTMLElement>('[aria-invalid=true]'); el?.focus(); shake(el?.closest('.field')); }); return false; } return true;
  };
  const next = () => { if (step === 0 && !validate()) return; dir.current = 1; setStep(s => s + 1); };
  const back = () => { dir.current = -1; setStep(s => s - 1); };
  const create = async () => { setBusy(true); const r = await run(() => createMachine({ ...v, model_id: v.model_id!, warehouse_id: v.warehouse_id!, location_id: v.location_id!, installed_at: v.installed_at || null, capacities: cap, usable }), x => `${x.machine.machine_code} created`); setBusy(false); if (r) { dir.current = 1; setDirty(false); setDone(r); } };
  const cancel = async () => { if (!dirty || await confirm({ title: 'Discard this machine?', text: 'Nothing has been saved yet.', confirmLabel: 'Discard', danger: true })) go('/machines'); };
  const layout = model?.layout ?? [];
  const trays = useMemo(() => [...new Set(layout.map(s => s.tray_no))], [model]);
  return <>
    <PageHeader title={done ? 'Machine created' : 'Add machine'} back={{ to: '/machines', label: 'Machines' }} sub={done ? 'Give the pairing PIN to the technician installing the screen.' : 'Register the machine, check its slots, then pair the screen with a one-time PIN.'} />
    {!done && <Card><Steps steps={STEPS} current={step} /></Card>}
    <div ref={body} style={{ marginTop: 16 }}>
      {done ? <Success r={done} onAnother={() => { setDone(null); setStep(0); setV({ ...v, name: '', serial_number: '', machine_code: suggestCode() }); setCap({}); setUsable({}); }} />
      : step === 0 ? <Card title="Machine details" sub="Fields marked * are required"><div className="form">
        <div className="form__grid">
          <Field label="Machine name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Infinity IT Park — Tower B lobby" /></Field>
          <Field label="Machine code" required error={err.machine_code} hint="Suggested next free code; must be unique"><Input className="mono" value={v.machine_code} invalid={!!err.machine_code} onChange={e => set('machine_code', e.target.value.toUpperCase())} /></Field>
          <Field label="Serial number" required error={err.serial_number}><Input className="mono" value={v.serial_number} invalid={!!err.serial_number} onChange={e => set('serial_number', e.target.value)} placeholder="From the machine plate" /></Field>
          <Field label="Model" required error={err.model_id}><Combobox value={v.model_id} invalid={!!err.model_id} onChange={x => { set('model_id', x); setCap({}); setUsable({}); }} options={all.models().filter(m => m.status === 'active').map(m => ({ value: m.id, label: m.name, sub: `${m.manufacturer} · ${m.tray_count} trays · ${plural(m.total_slot_positions, 'slots')}` }))} placeholder="Choose a model" /></Field>
          <Field label="Warehouse" required error={err.warehouse_id}><Combobox value={v.warehouse_id} invalid={!!err.warehouse_id} onChange={x => set('warehouse_id', x)} options={all.warehouses().filter(w => w.status === 'active').map(w => ({ value: w.id, label: w.name, sub: w.code }))} placeholder="Stock comes from" /></Field>
          <Field label="Location" required error={err.location_id} hint={<button type="button" className="btn btn--link btn--sm" style={{ padding: 0, height: 'auto' }} onClick={() => setLocModal(true)}><Plus size={13} />Add location</button>}><Combobox value={v.location_id} invalid={!!err.location_id} onChange={x => set('location_id', x)} options={all.locations().filter(l => l.status === 'active').map(l => ({ value: l.id, label: l.name, sub: `${label(l.location_type)} · ${l.city}` }))} placeholder="Where it is installed" /></Field>
          <Field label="Groups"><MultiSelect value={v.group_ids} onChange={x => set('group_ids', x)} options={all.groups().map(g => ({ value: g.id, label: g.name }))} placeholder="No group" /></Field>
          <Field label="Installed date" hint="Leave empty until the machine is on site"><Input type="date" value={v.installed_at} onChange={e => set('installed_at', e.target.value)} max={new Date().toISOString().slice(0, 10)} /></Field>
          <Field label="Working hours" error={err.working_end_time}><span className="row"><Input type="time" value={v.working_start_time} onChange={e => set('working_start_time', e.target.value)} aria-label="Working start" /><span className="muted">to</span><Input type="time" value={v.working_end_time} invalid={!!err.working_end_time} onChange={e => set('working_end_time', e.target.value)} aria-label="Working end" /></span></Field>
          <Field label="Refill window" error={err.refill_window_end} hint="When refillers can visit"><span className="row"><Input type="time" value={v.refill_window_start} onChange={e => set('refill_window_start', e.target.value)} aria-label="Refill window start" /><span className="muted">to</span><Input type="time" value={v.refill_window_end} invalid={!!err.refill_window_end} onChange={e => set('refill_window_end', e.target.value)} aria-label="Refill window end" /></span></Field>
        </div>
      </div></Card>
      : step === 1 ? <Card title="Slots" sub={`Generated from the ${model?.name} default layout. Adjust capacity or mark positions unusable (double-width products). Products and prices are set later in the Slots tab.`}>
        <div className="slotgrid">{trays.map(tr => <div key={tr} className="tray"><div className="tray__head"><span>Tray {tr}</span><span>{layout.filter(s => s.tray_no === tr && (usable[s.slot_no] ?? s.is_usable)).length} usable</span></div>
          <div className="tray__slots">{layout.filter(s => s.tray_no === tr).map(s => { const u = usable[s.slot_no] ?? s.is_usable; return <div key={s.slot_no} className={`slot${u ? '' : ' is-empty-slot'}`}><span className="slot__code">{tr * 10 + ((s.slot_no - 1) % 8) + 1} · {s.slot_type}</span><Stepper value={cap[s.slot_no] ?? s.default_capacity} onChange={x => { setCap({ ...cap, [s.slot_no]: x }); setDirty(true); }} min={1} max={30} label={`Capacity slot ${s.slot_no}`} /><label className="row" style={{ fontSize: 12, gap: 6 }}><Switch checked={u} onChange={x => setUsable({ ...usable, [s.slot_no]: x })} label={`Usable slot ${s.slot_no}`} />Usable</label></div>; })}</div></div>)}</div>
      </Card>
      : <Card title="Review & create"><div className="grid g-2">
        <KV rows={[['Name', v.name], ['Code', <span className="mono">{v.machine_code}</span>], ['Serial', <span className="mono">{v.serial_number}</span>], ['Model', model?.name], ['Warehouse', v.warehouse_id && L.warehouse(v.warehouse_id).name], ['Location', v.location_id && L.location(v.location_id).name], ['Groups', v.group_ids.map(g => all.groups().find(x => x.id === g)?.name).join(', ') || '—']]} />
        <KV rows={[['Installed', v.installed_at ? date(v.installed_at) : 'Not yet'], ['Working hours', `${v.working_start_time} – ${v.working_end_time}`], ['Refill window', `${v.refill_window_start} – ${v.refill_window_end}`], ['Usable slots', num(layout.filter(s => usable[s.slot_no] ?? s.is_usable).length)], ['Total capacity', `${plural(layout.filter(s => usable[s.slot_no] ?? s.is_usable).reduce((a, s) => a + (cap[s.slot_no] ?? s.default_capacity), 0), 'units')}`], ['Starts as', <Pill tone="info">New (not activated)</Pill>]]} />
      </div></Card>}
    </div>
    {!done && <div className="row row--between" style={{ marginTop: 16 }}><Button variant="ghost" onClick={cancel}>Cancel</Button><span className="row">{step > 0 && <Button icon={<ArrowLeft size={16} />} onClick={back}>Back</Button>}{step < 2 ? <Button variant="primary" iconRight={<ArrowRight size={16} />} onClick={next}>Continue</Button> : <Button variant="primary" icon={<Check size={16} />} loading={busy} onClick={create}>Create machine</Button>}</span></div>}
    <LocationModal open={locModal} onClose={() => setLocModal(false)} onSaved={id => set('location_id', id)} />
  </>;
}

function Success({ r, onAnother }: { r: { machine: Machine; pin: PairingCode }; onAnother: () => void }) {
  const go = useGo(); const { toast } = useApp(); const pinRef = useRef<HTMLDivElement>(null); const [paired, setPaired] = useState<null | string>(null); const [typed, setTyped] = useState(r.pin.code); const [busy, setBusy] = useState(false);
  useLayoutEffect(() => { const d = pinRef.current?.querySelectorAll('span'); if (d && !reduced()) gsap.fromTo(d, { rotateX: -90, opacity: 0, y: 10 }, { rotateX: 0, opacity: 1, y: 0, duration: t(0.6), ease: 'back.out(2)', stagger: 0.07, delay: 0.3 }); }, []);
  const total = Date.parse(r.pin.expires_at) - Date.parse(r.pin.created_at);
  const sim = async (e: React.MouseEvent<HTMLButtonElement>) => { const btn = e.currentTarget; setBusy(true); const x = await simulatePairing(r.machine.id, typed); setBusy(false); if (x.ok) { setPaired(x.message); floatUp(btn, 'Online'); } else { setPaired(null); toast(x.message, { tone: 'bad' }); } };
  return <div className="grid g-2">
    <Card title={<span className="row"><KeyRound size={18} />Pairing PIN</span>} sub="One-time code — the technician types it on the machine screen (WF §2 step 4).">
      <div className="stack">
        <div ref={pinRef} className="pinbox" aria-label={`PIN ${r.pin.code.split('').join(' ')}`} style={{ perspective: 400 }}>{r.pin.code.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        <div className="row row--between row--wrap"><CopyField value={r.pin.code} label="PIN" /><Countdown to={r.pin.expires_at} total={total} /></div>
        <p className="muted" style={{ fontSize: 12 }}>Expires {date(r.pin.expires_at)} · locks after 5 wrong tries · a new PIN cancels this one.</p>
      </div>
    </Card>
    <Card title={<span className="row"><Smartphone size={18} />Device status</span>} sub={<Sim what="Simulated device" />}>
      <div className="stack">
        {paired ? <div className="row"><span className="notice__ico tone--good"><Check size={18} /></span><span className="cell__text"><b>{paired}</b><small>Device registered, setup downloaded, machine now Active.</small></span></div>
          : <div className="row"><span className="spin" /><span className="cell__text"><b>Waiting for device…</b><small>{r.machine.machine_code} stays New until a screen pairs.</small></span></div>}
        {!paired && <div className="stack-sm"><span className="field__label">Simulate the technician entering this PIN on the screen</span><span className="row"><Input className="mono" value={typed} onChange={e => setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="PIN typed on the device" style={{ maxWidth: 140 }} /><Button variant="soft" loading={busy} icon={<Cpu size={16} />} onClick={sim}>Simulate device paired</Button></span></div>}
      </div>
    </Card>
    <Card title="Next steps" className="form__full"><div className="row row--wrap">
      <Button variant="primary" icon={<Cpu size={16} />} onClick={() => go(`/machines/${r.machine.machine_code}/overview`)}>Open machine</Button>
      <Button icon={<LayoutGrid size={16} />} onClick={() => go(`/machines/${r.machine.machine_code}/slots`)}>Set up slots</Button>
      <Button icon={<Plus size={16} />} onClick={onAnother}>Add another</Button>
    </div></Card>
  </div>;
}

export function LocationModal({ open, onClose, onSaved, edit }: { open: boolean; onClose: () => void; onSaved?: (id: number) => void; edit?: Location | null }) {
  const run = useAction();
  const blank: Omit<Location, 'id'> = { name: '', location_type: 'office', address: '', city: '', state: '', pincode: '', latitude: 19.07, longitude: 72.87, contact_name: '', contact_phone: '', contact_email: '', status: 'active' };
  const [v, setV] = useState<Omit<Location, 'id'> & { id?: number }>(blank); const [err, setErr] = useState<Record<string, string>>({}); const key = `${open}${edit?.id}`;
  useLayoutEffect(() => { if (open) { setV(edit ? { ...edit } : blank); setErr({}); } }, [key]);
  const set = (k: string, x: unknown) => setV(s => ({ ...s, [k]: x }));
  const save = async () => {
    const e: Record<string, string> = {}; if (!v.name.trim()) e.name = 'Enter a name.'; if (!v.city.trim()) e.city = 'Enter a city.'; if (v.pincode && !/^\d{6}$/.test(v.pincode)) e.pincode = 'PIN code has 6 digits.'; if (v.latitude < 6 || v.latitude > 37.5) e.latitude = 'Latitude must be inside India (6–37.5).'; if (v.longitude < 68 || v.longitude > 97.5) e.longitude = 'Longitude must be inside India (68–97.5).'; if (v.contact_phone && !/^[+\d\s-]{10,15}$/.test(v.contact_phone)) e.contact_phone = 'Enter a valid phone number.';
    setErr(e); if (Object.keys(e).length) return;
    if (await run(() => saveLocation(v), `Location ${v.id ? 'updated' : 'added'}`)) { onSaved?.(v.id ?? all.locations().length); onClose(); }
  };
  return <Modal open={open} onClose={onClose} size="lg" title={edit ? 'Edit location' : 'Add location'} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save location</Button></>}>
    <div className="form"><div className="form__grid">
      <Field label="Name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => set('name', e.target.value)} /></Field>
      <Field label="Type"><Select value={v.location_type} onChange={e => set('location_type', e.target.value)}>{['office', 'gym', 'college', 'hospital', 'other'].map(x => <option key={x} value={x}>{label(x)}</option>)}</Select></Field>
      <Field label="Address" full><Input value={v.address} onChange={e => set('address', e.target.value)} /></Field>
      <Field label="City" required error={err.city}><Input value={v.city} invalid={!!err.city} onChange={e => set('city', e.target.value)} /></Field>
      <Field label="State"><Input value={v.state} onChange={e => set('state', e.target.value)} /></Field>
      <Field label="PIN code" error={err.pincode}><Input inputMode="numeric" value={v.pincode} invalid={!!err.pincode} onChange={e => set('pincode', e.target.value)} /></Field>
      <Field label="Status"><Select value={v.status} onChange={e => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
      <Field label="Latitude" error={err.latitude}><Input type="number" step="0.0001" value={v.latitude} invalid={!!err.latitude} onChange={e => set('latitude', +e.target.value)} /></Field>
      <Field label="Longitude" error={err.longitude}><Input type="number" step="0.0001" value={v.longitude} invalid={!!err.longitude} onChange={e => set('longitude', +e.target.value)} /></Field>
      <Field label="Contact name"><Input value={v.contact_name} onChange={e => set('contact_name', e.target.value)} /></Field>
      <Field label="Contact phone" error={err.contact_phone}><Input type="tel" value={v.contact_phone} invalid={!!err.contact_phone} onChange={e => set('contact_phone', e.target.value)} /></Field>
      <Field label="Contact email" full><Input type="email" value={v.contact_email} onChange={e => set('contact_email', e.target.value)} /></Field>
    </div></div>
  </Modal>;
}
