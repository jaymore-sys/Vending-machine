// P05 tabs 3–4: Slots (planogram editor, W8) and Live inventory (W9 / W15, G-06).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Copy, RotateCcw, Upload, Search, Trash2, TriangleAlert, ShieldCheck, Eye, EyeOff, Truck, CheckCircle2, CircleSlash } from 'lucide-react';
import { useApp, useAction, useData } from '../state/app';
import { saveSlots, copyPlanogram, resetSlotFailures, markVerified, sellable, validateSlot, startPrice, liveInventoryUpdate, listMachines, machineErrorsFor, all, can, L, type SlotDraft, type getMachine } from '../data/api';
import type { Slot, Product } from '../data/types';
import { Card, useGo } from '../components/layout';
import { Button, Switch, Stepper, Meter, fillTone, Thumb, Pill, Status, Empty, KV, Sim, Checkbox, label } from '../components/ui';
import { Field, MoneyInput, Combobox, Input } from '../components/forms';
import { Modal } from '../components/overlays';
import { DataTable } from '../components/table';
import { gsap, E, flash, floatUp, shake, reduced, fadeRows } from '../motion';
import { inr, num, date, ago, plural } from '../lib/format';

type MD = NonNullable<Awaited<ReturnType<typeof getMachine>>>;
type SlotP = MD['slots'][number];
const primary = (p: Product | null) => p?.images.find(i => i.is_primary && i.status === 'active')?.url;
const draftOf = (s: Slot): SlotDraft => ({ product_id: s.product_id, capacity: s.capacity, selling_price_paise: s.selling_price_paise, is_visible: s.is_visible, is_enabled: s.is_enabled });
const same = (a: SlotDraft, b: SlotDraft) => a.product_id === b.product_id && a.capacity === b.capacity && a.selling_price_paise === b.selling_price_paise && a.is_visible === b.is_visible && a.is_enabled === b.is_enabled;

export function SlotsTab({ d, slotQ, setSlotQ }: { d: MD; slotQ: string; setSlotQ: (v: string) => void }) {
  const run = useAction(); const { confirm } = useApp();
  const [drafts, setDrafts] = useState<Record<number, SlotDraft>>({}); const [q, setQ] = useState(''); const [copyOpen, setCopyOpen] = useState(false); const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const sel = d.slots.find(s => s.id === +slotQ) ?? null;
  const cur = (s: Slot) => drafts[s.id] ?? draftOf(s);
  const changed = Object.entries(drafts).filter(([id, x]) => !same(x, draftOf(L.slot(+id))));
  const errors = changed.map(([id, x]) => [id, validateSlot(x)] as const).filter(([, e]) => e);
  const canEdit = can('slots.edit'), canPrice = can('slots.edit_price'), canPub = can('slots.publish');
  const patch = (s: Slot, p: Partial<SlotDraft>) => setDrafts(x => ({ ...x, [s.id]: { ...cur(s), ...p } }));
  useLayoutEffect(() => { if (panel.current && sel && !reduced()) gsap.fromTo(panel.current, { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.45, ease: E.out, clearProps: 'transform,opacity' }); }, [sel?.id]);
  const trays = [...new Set(d.slots.map(s => s.tray_no))];
  const products = all.products().filter(p => p.status === 'active' && (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase())));
  const assign = (p: Product) => { if (!sel) return; if (cur(sel).product_id !== p.id) patch(sel, { product_id: p.id, selling_price_paise: startPrice(p) }); requestAnimationFrame(() => flash(document.querySelector<HTMLElement>(`[data-slot="${sel.id}"]`))); };
  const publish = async () => {
    if (errors.length) { const el = document.querySelector<HTMLElement>(`[data-slot="${errors[0][0]}"]`); shake(el); setSlotQ(String(errors[0][0])); return; }
    const prices = changed.filter(([id, x]) => x.product_id && x.selling_price_paise !== L.slot(+id).selling_price_paise).map(([id, x]) => `${L.slot(+id).slot_code} ${inr(L.slot(+id).selling_price_paise, false)} → ${inr(x.selling_price_paise, false)}`);
    const note = await confirm({ title: `Publish ${changed.length} slot change${changed.length > 1 ? 's' : ''}?`, text: `${prices.length ? `Price changes: ${prices.slice(0, 8).join(', ')}${prices.length > 8 ? ` and ${prices.length - 8} more` : ''}. ` : ''}A new config version is saved and queued for the machine, which downloads it when it connects.`, confirmLabel: 'Publish', reason: { label: 'Change note', placeholder: 'e.g. Summer drinks planogram' } });
    if (!note) return; setBusy(true);
    const v = await run(() => saveSlots(d.m.id, Object.fromEntries(changed.map(([id, x]) => [+id, x])), note === 'ok' ? '' : note), x => `Config v${x} published · the machine downloads it when it connects`);
    setBusy(false); if (v) setDrafts({});
  };
  const applyDefault = async () => { if (!await confirm({ title: 'Apply model default layout?', text: `Capacities return to the ${d.model.name} defaults and unusable positions are hidden. Products stay. Publish to send it.`, confirmLabel: 'Apply' })) return; const nd: Record<number, SlotDraft> = {}; d.slots.forEach(s => { const ls = d.model.layout.find(l => l.slot_no === s.slot_no); if (ls) nd[s.id] = { ...cur(s), capacity: ls.default_capacity, is_visible: ls.is_usable && cur(s).is_visible, is_enabled: ls.is_usable && cur(s).is_enabled }; }); setDrafts(nd); };
  return <>
    <div className="row row--between row--wrap" style={{ marginBottom: 14 }}>
      <span className="row row--wrap"><Pill tone={changed.length ? 'warn' : 'plain'}>{changed.length ? `${changed.length} unpublished change${changed.length > 1 ? 's' : ''}` : `Config v${d.m.config_version} published`}</Pill>{errors.length > 0 && <Pill tone="bad">{errors.length} with errors</Pill>}</span>
      <span className="row row--wrap">
        <Button size="sm" icon={<Copy size={15} />} disabled={!canEdit} onClick={() => setCopyOpen(true)}>Copy planogram from machine</Button>
        <Button size="sm" icon={<RotateCcw size={15} />} disabled={!canEdit} onClick={applyDefault}>Apply model default layout</Button>
        {changed.length > 0 && <Button size="sm" variant="ghost" onClick={() => setDrafts({})}>Discard</Button>}
        <Button size="sm" variant="primary" icon={<Upload size={15} />} loading={busy} disabled={!canPub || !changed.length} onClick={publish}>Publish changes</Button>
      </span>
    </div>
    <div className="grid g-main-side">
      <Card>
        <div className="slotgrid">{trays.map(tr => <div key={tr} className="tray"><div className="tray__head"><span>Tray {tr}</span><span>{d.slots.filter(s => s.tray_no === tr && s.product_id).length} / {d.slots.filter(s => s.tray_no === tr).length} assigned</span></div>
          <div className="tray__slots">{d.slots.filter(s => s.tray_no === tr).map(s => { const x = cur(s), p = L.product(x.product_id), sc = sellable({ ...s, ...x }), dirty = drafts[s.id] && !same(drafts[s.id], draftOf(s)), err = drafts[s.id] ? validateSlot(drafts[s.id]) : null; return <button key={s.id} type="button" data-slot={s.id} className={['slot', sel?.id === s.id && 'is-sel', s.status === 'faulty' && 'is-faulty', s.status === 'blocked' && 'is-blocked', !s.stock_verified && 'is-unverified', !p && 'is-empty-slot'].filter(Boolean).join(' ')} onClick={() => setSlotQ(String(s.id))} aria-pressed={sel?.id === s.id} aria-label={`Slot ${s.slot_code}: ${p?.name ?? 'empty'}; ${sc.reason}${err ? `; ${err}` : dirty ? '; unpublished change' : ''}`}>
            <span className="row" style={{ gap: 6 }}>{p ? <Thumb color={p.color} name={p.name} size="sm" src={primary(p)} /> : <span className="thumb thumb--sm" style={{ background: 'var(--card-3)' }} />}<span className="slot__code">{s.slot_code}</span></span>
            <span className="slot__name">{p?.name ?? <span className="muted">Empty</span>}</span>
            <span className="slot__meta"><span>{p ? inr(x.selling_price_paise, false) : '—'}</span><span>{s.quantity_on_hand}/{x.capacity}</span></span>
            <Meter value={x.capacity ? s.quantity_on_hand / x.capacity : 0} tone={fillTone(x.capacity ? s.quantity_on_hand / x.capacity : 0)} label="Fill" />
            {(err || (p && !sc.ok)) && <span className={`slot__state${err || s.status !== 'ok' ? ' slot__state--bad' : ''}`}>{err ?? sc.reason}</span>}
            <span className="slot__flags">{dirty && <i style={{ background: err ? 'var(--bad)' : 'var(--warn)' }} title={err ?? 'Unpublished change'} />}<i style={{ background: sc.ok ? 'var(--good)' : 'var(--muted)' }} title={sc.reason} /></span>
          </button>; })}</div></div>)}</div>
        <div className="legend" style={{ marginTop: 14 }}><span><i style={{ background: 'var(--good)' }} />Sellable</span><span><i style={{ background: 'var(--muted)' }} />Not shown on screen</span><span><i style={{ background: 'var(--warn)' }} />Unpublished</span><span><i style={{ background: 'var(--bad)' }} />Faulty / error</span><span><i style={{ outline: '2px dashed var(--warn)', background: 'none' }} />Stock not verified</span></div>
      </Card>
      <div className="stack slot-panel">
        <div ref={panel}>{sel ? <SlotConfig s={sel} x={cur(sel)} canEdit={canEdit} canPrice={canPrice} onPatch={p => patch(sel, p)} onClose={() => setSlotQ('')} />
          : <Card><Empty icon={<Search size={22} />} title="Select a slot" text="Click a slot to change its product, capacity or price, then pick a product below." /></Card>}</div>
        <Card title="All products" sub={sel ? `Click to put into slot ${sel.slot_code}` : 'Select a slot first'}>
          <span className="inwrap" style={{ marginBottom: 8 }}><Search size={16} /><input className="input input--sm" placeholder="Search products" aria-label="Search products" value={q} onChange={e => setQ(e.target.value)} /></span>
          <div style={{ maxHeight: 320, overflow: 'auto' }} className="stack-sm">{products.slice(0, 60).map(p => <button key={p.id} type="button" className="menu__item" style={{ height: 'auto', padding: '6px 8px' }} disabled={!sel || !canEdit} onClick={() => assign(p)} draggable onDragStart={e => e.dataTransfer.setData('text/plain', String(p.id))}><Thumb color={p.color} name={p.name} size="sm" src={primary(p)} /><span className="cell__text grow"><b style={{ fontWeight: 600 }}>{p.name}</b><small>{p.size_value} {p.size_unit} · MRP {inr(p.mrp_paise, false)}</small></span></button>)}</div>
        </Card>
      </div>
    </div>
    <CopyModal open={copyOpen} onClose={() => setCopyOpen(false)} d={d} onCopy={x => { setDrafts(x); setCopyOpen(false); }} />
  </>;
}

function SlotConfig({ s, x, canEdit, canPrice, onPatch, onClose }: { s: SlotP; x: SlotDraft; canEdit: boolean; canPrice: boolean; onPatch: (p: Partial<SlotDraft>) => void; onClose: () => void }) {
  const run = useAction(); const p = L.product(x.product_id); const err = validateSlot(x); const sc = sellable({ ...s, ...x });
  return <Card title={`Slot ${s.slot_code}`} sub={`Tray ${s.tray_no} · ${s.slot_type} · version ${s.version}`} tools={<Button size="sm" variant="ghost" onClick={onClose}>Close</Button>}>
    <div className="form">
      <div className="row"><Pill tone={sc.ok ? 'good' : 'plain'}>{sc.ok ? <CheckCircle2 size={12} /> : <CircleSlash size={12} />} {sc.reason}</Pill><Status s={s.status} /></div>
      <Field label="Product"><Combobox value={x.product_id} disabled={!canEdit} onChange={v => { if (v !== x.product_id) onPatch({ product_id: v, selling_price_paise: startPrice(L.product(v)!) }); }} options={all.products().filter(q => q.status === 'active').map(q => ({ value: q.id, label: q.name, sub: `${q.sku} · MRP ${inr(q.mrp_paise, false)}` }))} placeholder="No product" /></Field>
      <div className="form__grid">
        <Field label="Capacity"><Stepper value={x.capacity} onChange={v => onPatch({ capacity: v })} min={1} max={40} label="Capacity" /></Field>
        <Field label="Selling price" error={err} hint={p ? `MRP ${inr(p.mrp_paise)} · must not exceed MRP` : undefined}><MoneyInput value={x.selling_price_paise} onChange={v => onPatch({ selling_price_paise: v === '' ? 0 : v })} invalid={!!err} disabled={!canPrice || !p} /></Field>
      </div>
      <label className="row row--between"><span className="row" style={{ gap: 8 }}>{x.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}Visible on kiosk</span><Switch checked={x.is_visible} onChange={v => onPatch({ is_visible: v })} label="Visible on kiosk" disabled={!canEdit} /></label>
      <label className="row row--between"><span>Slot enabled</span><Switch checked={x.is_enabled} onChange={v => onPatch({ is_enabled: v })} label="Slot enabled" disabled={!canEdit} /></label>
      <KV rows={[['On hand', `${s.quantity_on_hand} / ${x.capacity}`], ['Consecutive failures', <span style={{ color: s.consecutive_failures ? 'var(--bad)' : undefined }}>{s.consecutive_failures}</span>], ['Stock verified', s.stock_verified ? 'Yes' : <span className="row" style={{ gap: 6 }}>No <Button size="sm" variant="link" icon={<ShieldCheck size={14} />} onClick={() => run(() => markVerified(s.id), `Slot ${s.slot_code} marked verified`)}>Mark verified</Button></span>], ['Batches in slot', s.batches.length ? s.batches.map(b => `${L.batch(b.batch_id)?.batch_no} × ${b.quantity} (exp ${date(L.batch(b.batch_id)?.expiry_date)})`).join(', ') : '—']]} />
      <div className="row row--wrap">{(s.status !== 'ok' || s.consecutive_failures > 0) && <Button size="sm" icon={<RotateCcw size={15} />} disabled={!canEdit} onClick={() => run(() => resetSlotFailures(s.id), `Slot ${s.slot_code} failures reset`)}>Reset slot failures</Button>}
        <Button size="sm" variant="danger" icon={<Trash2 size={15} />} disabled={!canEdit || !x.product_id} onClick={() => onPatch({ product_id: null, selling_price_paise: 0 })}>Clear slot</Button></div>
      {x.product_id !== s.product_id && s.quantity_on_hand > 0 && <p className="banner banner--warn" style={{ fontSize: 12 }}><TriangleAlert size={15} />Changing the product removes {s.quantity_on_hand} units from this slot back to the warehouse on publish.</p>}
    </div>
  </Card>;
}

function CopyModal({ open, onClose, d, onCopy }: { open: boolean; onClose: () => void; d: MD; onCopy: (x: Record<number, SlotDraft>) => void }) {
  const { data } = useData(() => (open ? listMachines() : Promise.resolve([])), [open]); const [pick, setPick] = useState<number | null>(null); const [q, setQ] = useState('');
  const rows = (data ?? []).filter(m => m.id !== d.m.id && m.model_id === d.m.model_id && (!q || `${m.machine_code} ${m.name} ${m.location.name}`.toLowerCase().includes(q.toLowerCase())));
  return <Modal open={open} onClose={onClose} size="xl" title="Copy planogram from machine" sub={`Products, capacities, prices and visibility are copied motor by motor into an unpublished draft. Only ${d.model.name} machines are listed.`} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!pick} onClick={async () => onCopy(await copyPlanogram(pick!, d.m.id))}>Copy into draft</Button></>}>
    <div className="stack-sm">
      <p className="banner banner--warn" style={{ fontSize: 13 }}><TriangleAlert size={16} />This overwrites the current draft for {d.m.machine_code}. Nothing changes on the machine until you publish.</p>
      <Input placeholder="Search name, code or location" value={q} onChange={e => setQ(e.target.value)} aria-label="Search machines" />
      <DataTable id="copy-planogram" rows={data ? rows : undefined} pageSize={10} rowKey={m => m.id} onRowClick={m => setPick(m.id)} cols={[
        { key: 'pick', label: '', render: m => <Checkbox checked={pick === m.id} onChange={() => setPick(m.id)} label={`Pick ${m.machine_code}`} />, optional: false },
        { key: 'name', label: 'Name', render: m => m.name, sort: m => m.name, optional: false },
        { key: 'code', label: 'Code', render: m => <span className="mono">{m.machine_code}</span>, sort: m => m.machine_code },
        { key: 'loc', label: 'Location', render: m => m.location.name },
        { key: 'model', label: 'Model', render: m => m.model.name },
        { key: 'status', label: 'Status', render: m => <Status s={m.status} /> },
      ]} />
    </div>
  </Modal>;
}

// ---------------- Live inventory ----------------
export function InventoryTab({ d }: { d: MD }) {
  const run = useAction(); const go = useGo(); const { user } = useApp();
  const [target, setTarget] = useState<Record<number, number>>({}); const [vis, setVis] = useState<Record<number, Partial<SlotDraft>>>({});
  const [src, setSrc] = useState<string>(''); const [srcErr, setSrcErr] = useState(false); const [busy, setBusy] = useState(false);
  const faulty = d.slots.filter(s => s.status !== 'ok'); const [attention, setAttention] = useState(faulty.length > 0);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => { fadeRows(grid.current?.querySelectorAll('.inv-row') ?? null, { delay: 0.1, stagger: 0.015 }); }, []);
  const q = (s: SlotP) => target[s.id] ?? s.quantity_on_hand;
  const withP = d.slots.filter(s => s.product_id);
  const onHand = withP.reduce((a, s) => a + q(s), 0), capT = withP.reduce((a, s) => a + s.capacity, 0), value = withP.reduce((a, s) => a + q(s) * s.selling_price_paise, 0);
  const need = withP.filter(s => q(s) / s.capacity < 0.5).length;
  const setQ = (s: SlotP, v: number, el?: Element | null) => { const nv = Math.max(0, Math.min(s.capacity, v)); const diff = nv - q(s); setTarget(t0 => ({ ...t0, [s.id]: nv })); if (diff && el) floatUp(el, `${diff > 0 ? '+' : ''}${diff}`, diff < 0); };
  const bulk = (ss: SlotP[], full: boolean) => setTarget(t0 => ({ ...t0, ...Object.fromEntries(ss.filter(s => s.product_id).map(s => [s.id, full ? s.capacity : 0])) }));
  const changes = Object.entries(target).filter(([id, v]) => v !== L.slot(+id).quantity_on_hand);
  const visChanges = Object.entries(vis).filter(([id, v]) => { const s = L.slot(+id); return (v.is_visible ?? s.is_visible) !== s.is_visible || (v.is_enabled ?? s.is_enabled) !== s.is_enabled; });
  const sources = [...all.warehouses().filter(w => w.status === 'active').map(w => ({ value: `w${w.id}`, label: w.name, sub: `Warehouse · ${w.code}` })), ...all.users().filter(u => u.role === 'refiller' && u.status === 'active').map(u => ({ value: `u${u.id}`, label: u.full_name, sub: `Refiller stock · ${u.refiller_code}` }))];
  const save = async () => {
    const ups = changes.some(([id, v]) => v > L.slot(+id).quantity_on_hand);
    if (ups && !src) { setSrcErr(true); shake(document.getElementById('inv-src')); return; }
    setBusy(true);
    if (visChanges.length) await run(() => saveSlots(d.m.id, Object.fromEntries(visChanges.map(([id, v]) => [+id, { ...draftOf(L.slot(+id)), ...v }])), 'Visibility changed from live inventory'));
    if (changes.length) { const r = await run(() => liveInventoryUpdate(d.m.id, Object.fromEntries(changes.map(([id, v]) => [+id, v])), src ? { kind: src[0] === 'w' ? 'warehouse' : 'user', id: +src.slice(1) } : { kind: 'warehouse', id: d.m.warehouse_id }), x => `${plural(x.loaded, 'units')} loaded (recorded as a dashboard refill)${x.adjustments ? ` · ${x.adjustments} reduction${x.adjustments > 1 ? 's' : ''} sent for approval` : ''}`); if (r) setTarget({}); }
    setVis({}); setBusy(false);
  };
  const trays = [...new Set(d.slots.map(s => s.tray_no))];
  return <>
    <div className="grid g-4" style={{ marginBottom: 16 }}>
      <div className="card kpi"><span className="kpi__label">Items on hand</span><span className="kpi__value">{num(onHand)} <small className="muted" style={{ fontSize: 14 }}>/ {num(capT)}</small></span><Meter value={capT ? onHand / capT : 0} tone={fillTone(capT ? onHand / capT : 0)} label="Fill" /></div>
      <div className="card kpi"><span className="kpi__label">Stock value</span><span className="kpi__value">{inr(value, false)}</span><span className="kpi__note">At slot selling prices</span></div>
      <div className="card kpi"><span className="kpi__label">Slots needing refill</span><span className="kpi__value">{num(need)}</span><span className="kpi__note">Below 50% of capacity</span></div>
      <div className="card kpi"><span className="kpi__label">Faulty / blocked</span><span className="kpi__value" style={{ color: faulty.length ? 'var(--bad)' : undefined }}>{faulty.length}</span>{faulty.length > 0 && <button type="button" className="btn btn--link btn--sm" style={{ justifySelf: 'start', padding: 0 }} onClick={() => setAttention(true)}>Show details</button>}</div>
    </div>
    <Card title="Update quantities" sub="Increases load stock from the selected location and are recorded as a dashboard refill. Decreases become adjustment requests for approval." tools={<span className="row row--wrap"><Button size="sm" onClick={() => bulk(d.slots, true)}>Machine full</Button><Button size="sm" onClick={() => bulk(d.slots, false)}>Machine empty</Button></span>}>
      <div className="row row--wrap" style={{ marginBottom: 14, alignItems: 'flex-end' }}>
        <div id="inv-src" style={{ width: 320 }}><Field label="Stock location" required error={srcErr ? 'Choose where the loaded stock comes from.' : null}><Combobox value={src || null} invalid={srcErr} onChange={v => { setSrc(v); setSrcErr(false); }} options={sources} placeholder="Warehouse or refiller" /></Field></div>
        <span className="grow" />
        {(changes.length > 0 || visChanges.length > 0) && <Button variant="ghost" onClick={() => { setTarget({}); setVis({}); }}>Reset</Button>}
        <Button variant="primary" loading={busy} disabled={!changes.length && !visChanges.length} onClick={save}>Save changes{changes.length ? ` (${changes.length})` : ''}</Button>
      </div>
      <div ref={grid} className="stack">{trays.map(tr => { const ts = d.slots.filter(s => s.tray_no === tr); return <div key={tr} className="tray">
        <div className="tray__head"><span>Tray {tr}</span><span className="row" style={{ gap: 4 }}><button type="button" className="btn btn--sm btn--ghost" onClick={() => bulk(ts, true)}>Tray full</button><button type="button" className="btn btn--sm btn--ghost" onClick={() => bulk(ts, false)}>Tray empty</button></span></div>
        <div className="table-wrap"><table className="tx tx--cards"><thead><tr><th>Slot</th><th>Product</th><th>Quantity</th><th>Fill</th><th>Show on kiosk</th><th>Enabled</th></tr></thead><tbody>
          {ts.map(s => { const p = s.product; const v = vis[s.id] ?? {}; const chg = target[s.id] != null && target[s.id] !== s.quantity_on_hand; return <tr key={s.id} className={`inv-row${chg ? ' is-sel' : ''}`}>
            <td data-label="Slot"><span className="row" style={{ gap: 6 }}><b className="mono">{s.slot_code}</b>{s.status !== 'ok' && <Pill tone="bad">{label(s.status)}</Pill>}{!s.stock_verified && <Pill tone="warn">Unverified</Pill>}</span></td>
            <td data-label="Product">{p ? <span className="cell"><Thumb color={p.color} name={p.name} size="sm" src={primary(p)} /><span className="cell__text"><b>{p.name}</b><small>{inr(s.selling_price_paise)}</small></span></span> : <span className="muted">Empty</span>}</td>
            <td data-label="Quantity">{p ? <span className="qtyctl"><button type="button" onClick={e => setQ(s, 0, e.currentTarget)}>Empty</button><button type="button" aria-label="Minus one" onClick={e => setQ(s, q(s) - 1, e.currentTarget)}>−</button><output aria-live="polite">{q(s)}<small className="muted">/{s.capacity}</small></output><button type="button" aria-label="Plus one" onClick={e => setQ(s, q(s) + 1, e.currentTarget)}>+</button><button type="button" onClick={e => setQ(s, s.capacity, e.currentTarget)}>Full</button></span> : '—'}</td>
            <td data-label="Fill" style={{ minWidth: 110 }}>{p && <Meter value={q(s) / s.capacity} tone={fillTone(q(s) / s.capacity)} label="Fill" />}</td>
            <td data-label="Show on kiosk"><Switch checked={v.is_visible ?? s.is_visible} onChange={x => setVis(o => ({ ...o, [s.id]: { ...o[s.id], is_visible: x } }))} label={`Show slot ${s.slot_code} on kiosk`} /></td>
            <td data-label="Enabled"><Switch checked={v.is_enabled ?? s.is_enabled} onChange={x => setVis(o => ({ ...o, [s.id]: { ...o[s.id], is_enabled: x } }))} label={`Enable slot ${s.slot_code}`} /></td>
          </tr>; })}
        </tbody></table></div></div>; })}</div>
      <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>Saved by {user?.full_name}. Stock moves are written to the inventory ledger.</p>
    </Card>
    <Modal open={attention} onClose={() => setAttention(false)} size="lg" title={<span className="row"><TriangleAlert size={20} color="var(--bad)" />Attention required</span>} sub={`${faulty.length} slot${faulty.length > 1 ? 's' : ''} on ${d.m.machine_code} reported dispense errors`} foot={<><Button onClick={() => setAttention(false)}>Dismiss</Button><Button variant="primary" icon={<Truck size={16} />} onClick={() => { setAttention(false); go(`/refills?new=1&machine=${d.m.machine_code}`); }}>Proceed to refill</Button></>}>
      <div className="stack-sm">{faulty.map(s => { const e = machineErrorsFor(d.m.id, s.id)[0]; const lastRefill = d.refills.find(r => r.status === 'completed' && r.items.some(i => i.machine_slot_id === s.id)); return <div key={s.id} className="card card--tint" style={{ padding: 14 }}>
        <div className="row row--between"><b>Slot {s.slot_code} · {s.product?.name ?? 'Empty'}</b><Status s={s.status} /></div>
        <KV rows={[['Error type', e ? <span className="mono">{e.error_code}</span> : 'Repeated dispense failure'], ['Failure count', s.consecutive_failures], ['Diagnostic', e?.error_message ?? '—'], ['Last seen', e ? ago(e.occurred_at) : '—'], ['Last refill', lastRefill ? `${lastRefill.task_no} · ${date(lastRefill.completed_at)}` : 'No refill on record']]} />
        <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>Advice: check the spiral for a jammed product, clear it, run a test dispense from Service, then reset slot failures.</p>
      </div>; })}<Sim /></div>
    </Modal>
  </>;
}
