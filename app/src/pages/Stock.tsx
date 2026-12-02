// P15 Warehouse stock, P16 Stock in (W5), P17 Adjustments (W15), P18 Refiller stock, P19 Inventory ledger.
import { useEffect, useMemo, useState } from 'react';
import { PackagePlus, SlidersHorizontal, Gauge, Plus, Trash2, Check, X, Undo2, Download, ArrowRight, Truck, PackageCheck, Ban, ScrollText } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { warehouseStock, setThresholds, listReceipts, saveReceipt, receiveDraft, cancelReceipt, listAdjustments, requestAdjustment, decideAdjustment, refillerStock, returnToWarehouse, listLedger, placeName, productStock, slotsOf, warehousesForUser, machineScope, all, can, L } from '../data/api';
import type { Receipt, AdjReason, Movement, Ledger as LedgerRow } from '../data/types';
import { PageHeader, Tabs, FilterBar, Card, useGo, useQueryState, Link } from '../components/layout';
import { Button, Status, Pill, Empty, Thumb, KV, Avatar, Checkbox, Segmented, label } from '../components/ui';
import { SearchInput, Combobox, MultiSelect, Field, Input, Select, MoneyInput, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { inr, num, date, dateTime, ago, downloadCSV } from '../lib/format';
import { shake, flash } from '../motion';

const daysLeft = (d: string) => Math.ceil((Date.parse(d) - Date.now()) / 864e5);
const Expiry = ({ d }: { d: string }) => { const n = daysLeft(d), warn = Number(all.setting('expiry_warning_days') ?? 30); return <span className="cell__text"><b style={{ fontWeight: 500, color: n < 0 ? 'var(--bad)' : n <= warn ? 'var(--warn)' : undefined }}>{date(d)}</b><small>{n < 0 ? `Expired ${-n} d ago` : `${n} days left`}</small></span>; };

// ---------- P15 ----------
type WS = Awaited<ReturnType<typeof warehouseStock>>[number];
export function WarehouseStock() {
  const go = useGo(); const { data, loading, error, reload } = useData(warehouseStock); const { data: rf } = useData(refillerStock);
  const [tab, setTab] = useQueryState('tab', 'product'); const [q, setQ] = useState(''); const [cat, setCat] = useState(0); const [brand, setBrand] = useState(0); const [low, setLow] = useState(false); const [thr, setThr] = useState(false);
  const warn = Number(all.setting('expiry_warning_days') ?? 30);
  const match = (pid: number) => { const p = L.product(pid)!; return (!q || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q.toLowerCase())) && (!cat || p.category_id === cat) && (!brand || p.brand_id === brand); };
  const byProduct = useMemo(() => { const m = new Map<number, { p: WS['product']; on: number; res: number; dmg: number; upd: string }>(); for (const w of data ?? []) { const x = m.get(w.product_id) ?? { p: w.product, on: 0, res: 0, dmg: 0, upd: '' }; x.on += w.qty_on_hand; x.res += w.qty_reserved; x.dmg += w.qty_damaged; if (w.updated_at > x.upd) x.upd = w.updated_at; m.set(w.product_id, x); } return [...m.values()].map(x => ({ ...x, s: productStock(x.p.id) })); }, [data]);
  const prodRows = byProduct.filter(x => match(x.p.id) && (!low || x.on <= x.p.low_stock_threshold));
  const batchRows = (data ?? []).filter(w => w.qty_on_hand > 0 && match(w.product_id));
  const expRows = batchRows.filter(w => daysLeft(w.batch.expiry_date) <= warn).sort((a, b) => a.batch.expiry_date.localeCompare(b.batch.expiry_date));
  const moving = (rf ?? []).filter(r => match(r.product_id));
  return <>
    <PageHeader title="Warehouse stock" sub="Stock on hand by product and batch for the selected warehouse context" actions={<>
      {can('products.edit') && <Button icon={<Gauge size={16} />} onClick={() => setThr(true)}>Adjust re-order level</Button>}
      {can('inventory.adjust') && <Button icon={<SlidersHorizontal size={16} />} onClick={() => go('/inventory/adjustments?new=1')}>Adjust stock quantity</Button>}
      {can('inventory.receive') && <Button variant="primary" icon={<PackagePlus size={16} />} onClick={() => go('/inventory/stock-in?new=1')}>Receive stock</Button>}
    </>} />
    <Tabs value={tab as 'product'} onChange={v => setTab(v)} tabs={[{ key: 'product', label: 'By product', count: prodRows.length }, { key: 'batch', label: 'By batch', count: batchRows.length }, { key: 'expiring', label: 'Expiring soon', count: expRows.length }, { key: 'moving', label: 'Moving stock', count: moving.length }]} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Product, SKU or barcode" />
      <div style={{ width: 180 }}><Combobox value={cat} onChange={setCat} options={[{ value: 0, label: 'All categories' }, ...all.categories().map(c => ({ value: c.id, label: c.name }))]} /></div>
      <div style={{ width: 180 }}><Combobox value={brand} onChange={setBrand} options={[{ value: 0, label: 'All brands' }, ...all.brands().map(b => ({ value: b.id, label: b.name }))]} /></div>
      {tab === 'product' && <label className="row" style={{ fontSize: 13, fontWeight: 600 }}><Checkbox checked={low} onChange={setLow} label="Low stock only" />Low stock only</label>}
    </FilterBar>
    <Card flush>{tab === 'product' ? <DataTable id="stock-product" rows={data ? prodRows : undefined} loading={loading} error={error} onRetry={reload} rowKey={x => x.p.id} pageSize={25} cols={[
      { key: 'p', label: 'Product', render: x => <span className="cell"><Thumb color={x.p.color} name={x.p.name} size="sm" /><span className="cell__text"><b>{x.p.name}</b><small className="mono">{x.p.sku}</small></span></span>, sort: x => x.p.name, optional: false },
      { key: 'brand', label: 'Brand', render: x => L.brand(x.p.brand_id).name, hideMobile: true }, { key: 'size', label: 'Size', render: x => `${x.p.size_value} ${x.p.size_unit}`, hidden: true },
      { key: 'on', label: 'On hand', render: x => <b style={{ color: x.on <= x.p.low_stock_threshold ? 'var(--bad)' : undefined }}>{num(x.on)}</b>, num: true, sort: x => x.on },
      { key: 'res', label: 'Reserved', render: x => num(x.res), num: true, hideMobile: true }, { key: 'dmg', label: 'Damaged', render: x => num(x.dmg), num: true, hideMobile: true },
      { key: 'rf', label: 'With refillers', render: x => num(x.s.refillers), num: true }, { key: 'm', label: 'In machines', render: x => num(x.s.machines), num: true },
      { key: 'tot', label: 'Total', render: x => <b>{num(x.on + x.s.refillers + x.s.machines)}</b>, num: true, sort: x => x.on + x.s.refillers + x.s.machines },
      { key: 'low', label: 'Low stock', render: x => (x.on <= x.p.low_stock_threshold ? <Pill tone="bad">Below {x.p.low_stock_threshold}</Pill> : <span className="muted">—</span>) },
      { key: 'upd', label: 'Last updated', render: x => ago(x.upd), sort: x => x.upd, hidden: true },
    ]} empty={<Empty title="No stock matches" />} />
      : tab === 'moving' ? <DataTable id="stock-moving" rows={rf ? moving : undefined} rowKey={r => r.id} cols={[{ key: 'u', label: 'Refiller', render: r => <span className="cell"><Avatar name={r.user.full_name} tint={r.user.tint} size="sm" />{r.user.full_name}</span>, sort: r => r.user.full_name, optional: false }, { key: 'p', label: 'Product', render: r => r.product.name, sort: r => r.product.name }, { key: 'b', label: 'Batch', render: r => <span className="mono">{r.batch?.batch_no}</span> }, { key: 'q', label: 'Qty', render: r => <b>{r.qty_on_hand}</b>, num: true, sort: r => r.qty_on_hand }, { key: 'at', label: 'Since', render: r => ago(r.updated_at), sort: r => r.updated_at }]} empty={<Empty icon={<Truck size={22} />} title="No stock with refillers" />} />
      : <DataTable id={tab === 'batch' ? 'stock-batch' : 'stock-exp'} rows={data ? (tab === 'batch' ? batchRows : expRows) : undefined} loading={loading} rowKey={w => w.id} pageSize={25} defaultSort={['exp', 'asc']} cols={[
        { key: 'p', label: 'Product', render: w => <span className="cell__text"><b>{w.product.name}</b><small className="mono">{w.product.sku}</small></span>, sort: w => w.product.name, optional: false },
        { key: 'b', label: 'Batch', render: w => <span className="mono">{w.batch.batch_no}</span>, sort: w => w.batch.batch_no }, { key: 'wh', label: 'Warehouse', render: w => w.warehouse.code, hideMobile: true },
        { key: 'mfg', label: 'Mfg', render: w => date(w.batch.mfg_date), hideMobile: true }, { key: 'exp', label: 'Expiry', render: w => <Expiry d={w.batch.expiry_date} />, sort: w => w.batch.expiry_date },
        { key: 'q', label: 'Qty', render: w => <b>{num(w.qty_on_hand)}</b>, num: true, sort: w => w.qty_on_hand },
      ]} empty={<Empty title={tab === 'expiring' ? `Nothing expires within ${warn} days` : 'No batches'} />} />}</Card>
    <ThresholdModal open={thr} onClose={() => setThr(false)} rows={byProduct} />
  </>;
}
function ThresholdModal({ open, onClose, rows }: { open: boolean; onClose: () => void; rows: { p: WS['product']; on: number }[] }) {
  const run = useAction(); const [v, setV] = useState<Record<number, number>>({}); const [q, setQ] = useState(''); useEffect(() => { if (open) setV({}); }, [open]);
  const ch = Object.entries(v).filter(([id, x]) => L.product(+id)!.low_stock_threshold !== x);
  return <Modal open={open} onClose={onClose} size="lg" title="Adjust re-order level" sub="Warehouse stock at or below this level is flagged as low (products.low_stock_threshold, G-10)" foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ch.length} onClick={async () => { if (await run(() => setThresholds(Object.fromEntries(ch.map(([id, x]) => [+id, x]))), `${ch.length} re-order levels saved`)) onClose(); }}>Save changes{ch.length ? ` (${ch.length})` : ''}</Button></>}>
    <div className="stack-sm"><Input placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} aria-label="Search products" />
      <div className="table-wrap" style={{ maxHeight: 420 }}><table className="tx"><thead><tr><th>Product</th><th className="num">On hand</th><th className="num">Re-order level</th></tr></thead><tbody>{rows.filter(r => !q || r.p.name.toLowerCase().includes(q.toLowerCase())).map(r => <tr key={r.p.id} className={v[r.p.id] != null && v[r.p.id] !== r.p.low_stock_threshold ? 'is-sel' : ''}><td>{r.p.name}</td><td className="num">{num(r.on)}</td><td className="num"><Input type="number" min={0} value={v[r.p.id] ?? r.p.low_stock_threshold} onChange={e => setV({ ...v, [r.p.id]: Math.max(0, +e.target.value) })} style={{ width: 90, textAlign: 'right', height: 34 }} aria-label={`Re-order level ${r.p.name}`} /></td></tr>)}</tbody></table></div></div>
  </Modal>;
}

// ---------- P16 ----------
export function StockIn() {
  const run = useAction(); const { confirm } = useApp(); const { data, loading, error, reload } = useData(listReceipts);
  const [newQ, setNewQ] = useQueryState('new'); const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [wh, setWh] = useState(0); const [open, setOpen] = useState<Receipt | null>(null);
  const [rs, setRs] = useState<RangeState>({ preset: '30d', includeToday: true }); const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = (data ?? []).filter(x => (!q || `${x.receipt_no} ${x.source_name}`.toLowerCase().includes(q.toLowerCase())) && (!st || x.status === st) && (!wh || x.warehouse_id === wh) && Date.parse(x.created_at) >= r.from);
  const tot = (x: Receipt, k: 'accepted_qty' | 'damaged_qty' | 'received_qty') => x.items.reduce((a, i) => a + i[k], 0);
  return <>
    <PageHeader title="Stock in" sub="Goods received at the warehouse (stock receipts)" actions={can('inventory.receive') && <Button variant="primary" icon={<PackagePlus size={17} />} onClick={() => setNewQ('1')}>New receipt</Button>} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Receipt no or source" /><DateRangePicker value={rs} onChange={setRs} /><div style={{ width: 190 }}><Combobox value={wh} onChange={setWh} options={[{ value: 0, label: 'All warehouses' }, ...warehousesForUser().map(w => ({ value: w.id, label: w.name }))]} /></div><Select className="select--sm" style={{ width: 140 }} value={st} onChange={e => setSt(e.target.value)} aria-label="Status"><option value="">Any status</option><option value="draft">Draft</option><option value="received">Received</option><option value="cancelled">Cancelled</option></Select></FilterBar>
    <Card flush><DataTable id="receipts" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={x => x.id} onRowClick={setOpen} cols={[
      { key: 'no', label: 'Receipt', render: x => <b className="mono">{x.receipt_no}</b>, sort: x => x.receipt_no, optional: false },
      { key: 'wh', label: 'Warehouse', render: x => L.warehouse(x.warehouse_id).code, sort: x => x.warehouse_id }, { key: 'src', label: 'Source', render: x => x.source_name },
      { key: 'at', label: 'Received at', render: x => dateTime(x.received_at), sort: x => x.received_at }, { key: 'items', label: 'Items', render: x => x.items.length, num: true },
      { key: 'acc', label: 'Accepted', render: x => <b>{num(tot(x, 'accepted_qty'))}</b>, num: true, sort: x => tot(x, 'accepted_qty') }, { key: 'dmg', label: 'Damaged', render: x => num(tot(x, 'damaged_qty')), num: true, hideMobile: true },
      { key: 'st', label: 'Status', render: x => <Status s={x.status} />, sort: x => x.status }, { key: 'by', label: 'Received by', render: x => L.user(x.received_by)?.full_name, hideMobile: true },
    ]} empty={<Empty icon={<PackagePlus size={22} />} title="No receipts" />} /></Card>
    <ReceiptForm open={!!newQ} onClose={() => setNewQ('')} />
    <Drawer wide open={!!open} onClose={() => setOpen(null)} title={open?.receipt_no ?? ''} sub={open && <Status s={open.status} />} foot={open?.status === 'draft' && can('inventory.receive') ? <><Button variant="danger" icon={<Ban size={16} />} onClick={async () => { if (await confirm({ title: `Cancel ${open.receipt_no}?`, danger: true, confirmLabel: 'Cancel receipt' })) { await run(() => cancelReceipt(open.id), 'Receipt cancelled'); setOpen(null); } }}>Cancel receipt</Button><Button variant="primary" icon={<PackageCheck size={16} />} onClick={async () => { await run(() => receiveDraft(open.id), 'Stock received — warehouse updated'); setOpen(null); }}>Receive now</Button></> : undefined}>
      {open && <div className="stack"><KV rows={[['Warehouse', L.warehouse(open.warehouse_id).name], ['Source', open.source_name], ['Received at', dateTime(open.received_at)], ['Received by', L.user(open.received_by)?.full_name], ['Notes', open.notes || '—']]} />
        <div className="table-wrap"><table className="tx"><thead><tr><th>Product</th><th>Batch</th><th>Expiry</th><th className="num">Received</th><th className="num">Accepted</th><th className="num">Damaged</th><th className="num">Unit cost</th></tr></thead><tbody>{open.items.map((i, k) => <tr key={k}><td>{L.product(i.product_id)?.name}</td><td className="mono">{L.batch(i.batch_id)?.batch_no}</td><td>{date(L.batch(i.batch_id)?.expiry_date)}</td><td className="num">{i.received_qty}</td><td className="num"><b>{i.accepted_qty}</b></td><td className="num">{i.damaged_qty}</td><td className="num">{i.unit_cost_paise ? inr(i.unit_cost_paise) : '—'}</td></tr>)}</tbody></table></div></div>}
    </Drawer>
  </>;
}
interface Line { product_id: number | null; batch_no: string; mfg_date: string; expiry_date: string; received_qty: number; accepted_qty: number; damaged_qty: number; unit_cost_paise: number | '' }
function ReceiptForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const run = useAction(); const blankLine = (): Line => ({ product_id: null, batch_no: '', mfg_date: new Date().toISOString().slice(0, 10), expiry_date: '', received_qty: 0, accepted_qty: 0, damaged_qty: 0, unit_cost_paise: '' });
  const [h, setH] = useState({ warehouse_id: 0, source_name: '', received_at: '', notes: '' }); const [lines, setLines] = useState<Line[]>([blankLine()]); const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setH({ warehouse_id: warehousesForUser()[0]?.id ?? 0, source_name: '', received_at: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16), notes: '' }); setLines([blankLine()]); setErr({}); } }, [open]);
  const setL = (i: number, p: Partial<Line>) => setLines(ls => ls.map((l, j) => { if (j !== i) return l; const n = { ...l, ...p }; if (p.product_id && !l.expiry_date) { const pr = L.product(p.product_id)!; n.expiry_date = new Date(Date.parse(n.mfg_date) + pr.shelf_life_days * 864e5).toISOString().slice(0, 10); } if (p.received_qty != null && l.accepted_qty === l.received_qty - l.damaged_qty) n.accepted_qty = Math.max(0, p.received_qty - n.damaged_qty); return n; }));
  const submit = async (receive: boolean) => {
    const e: Record<string, string> = {}; if (!h.warehouse_id) e.wh = 'Choose a warehouse.'; if (!h.source_name.trim()) e.src = 'Enter where the stock came from.';
    lines.forEach((l, i) => { if (!l.product_id) e[`p${i}`] = 'Product?'; if (!l.batch_no.trim()) e[`b${i}`] = 'Batch?'; if (!l.expiry_date) e[`e${i}`] = 'Expiry?'; else if (l.expiry_date <= l.mfg_date) e[`e${i}`] = 'After mfg'; if (!(l.received_qty > 0)) e[`r${i}`] = '> 0'; if (l.accepted_qty + l.damaged_qty > l.received_qty) e[`a${i}`] = 'Too many'; });
    setErr(e); if (Object.keys(e).length) { shake(document.querySelector('dialog[open] .modal')); return; }
    setBusy(true); const ok = await run(() => saveReceipt({ ...h, received_at: new Date(h.received_at).toISOString(), items: lines.map(l => ({ ...l, product_id: l.product_id!, unit_cost_paise: l.unit_cost_paise === '' ? null : l.unit_cost_paise })) }, receive), x => receive ? `${x.receipt_no} received — stock updated` : `${x.receipt_no} saved as draft`); setBusy(false); if (ok) onClose();
  };
  const cell = (k: string) => (err[k] ? { 'aria-invalid': true as const, title: err[k] } : {});
  return <Modal open={open} onClose={onClose} size="xl" title="New stock receipt" sub="Accepted + damaged can't exceed received. Expiry must be after the manufacturing date." foot={<><Button onClick={onClose}>Cancel</Button><Button loading={busy} onClick={() => submit(false)}>Save draft</Button><Button variant="primary" loading={busy} icon={<PackageCheck size={16} />} onClick={() => submit(true)}>Receive</Button></>}>
    <div className="form">
      <div className="form__grid form__grid--3">
        <Field label="Warehouse" required error={err.wh}><Combobox value={h.warehouse_id || null} invalid={!!err.wh} onChange={x => setH({ ...h, warehouse_id: x })} options={warehousesForUser().map(w => ({ value: w.id, label: w.name, sub: w.code }))} /></Field>
        <Field label="Source" required error={err.src}><Input value={h.source_name} invalid={!!err.src} onChange={e => setH({ ...h, source_name: e.target.value })} placeholder="e.g. Distributor name / invoice no" /></Field>
        <Field label="Received at"><Input type="datetime-local" value={h.received_at} onChange={e => setH({ ...h, received_at: e.target.value })} /></Field>
        <Field label="Notes" full><Input value={h.notes} onChange={e => setH({ ...h, notes: e.target.value })} /></Field>
      </div>
      <div className="table-wrap"><table className="tx recon"><thead><tr><th style={{ minWidth: 200 }}>Product</th><th>Batch no</th><th>Mfg</th><th>Expiry</th><th className="num">Received</th><th className="num">Accepted</th><th className="num">Damaged</th><th className="num">Unit cost</th><th /></tr></thead>
        <tbody>{lines.map((l, i) => <tr key={i}>
          <td><Combobox compact value={l.product_id} invalid={!!err[`p${i}`]} onChange={x => setL(i, { product_id: x })} options={all.products().filter(p => p.status === 'active').map(p => ({ value: p.id, label: p.name, sub: p.sku }))} placeholder="Product" /></td>
          <td><Input className="input--sm mono" style={{ width: 110 }} value={l.batch_no} {...cell(`b${i}`)} onChange={e => setL(i, { batch_no: e.target.value.toUpperCase() })} aria-label="Batch no" /></td>
          <td><Input className="input--sm" type="date" value={l.mfg_date} onChange={e => setL(i, { mfg_date: e.target.value })} aria-label="Mfg date" /></td>
          <td><Input className="input--sm" type="date" value={l.expiry_date} {...cell(`e${i}`)} onChange={e => setL(i, { expiry_date: e.target.value })} aria-label="Expiry date" /></td>
          {(['received_qty', 'accepted_qty', 'damaged_qty'] as const).map(k => <td key={k} className="num"><Input className="input--sm" type="number" min={0} style={{ width: 76, textAlign: 'right' }} value={l[k]} {...cell(k === 'received_qty' ? `r${i}` : `a${i}`)} onChange={e => setL(i, { [k]: Math.max(0, +e.target.value) })} aria-label={label(k)} /></td>)}
          <td className="num" style={{ width: 120 }}><MoneyInput value={l.unit_cost_paise} onChange={x => setL(i, { unit_cost_paise: x })} aria-label="Unit cost" /></td>
          <td><button type="button" className="ibtn ibtn--sm" aria-label="Remove line" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 size={15} /></button></td>
        </tr>)}</tbody></table></div>
      <div className="row row--between"><Button size="sm" icon={<Plus size={15} />} onClick={() => setLines([...lines, blankLine()])}>Add line</Button><span className="muted" style={{ fontSize: 13 }}>{lines.length} lines · {num(lines.reduce((a, l) => a + l.accepted_qty, 0))} units accepted</span></div>
    </div>
  </Modal>;
}

// ---------- P17 ----------
type Adj = Awaited<ReturnType<typeof listAdjustments>>[number];
const REASONS: AdjReason[] = ['count_mismatch', 'damaged', 'expired', 'missing', 'other'];
export function Adjustments() {
  const run = useAction(); const { confirm } = useApp(); const { data, loading, error, reload } = useData(listAdjustments);
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending'); const [newQ, setNewQ] = useQueryState('new');
  const rows = (data ?? []).filter(a => tab === 'all' || a.status === tab).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const decide = async (a: Adj, ok: boolean, el?: HTMLElement | null) => { const note = ok ? 'ok' : await confirm({ title: `Reject ${a.adjustment_no}?`, danger: true, confirmLabel: 'Reject', reason: { label: 'Note', required: true, placeholder: 'Why is this rejected?' } }); if (!note) return; flash(el?.closest('tr') as HTMLElement); await run(() => decideAdjustment(a.id, ok, ok ? '' : note), `${a.adjustment_no} ${ok ? 'approved — stock updated' : 'rejected'}`); };
  const canApprove = can('inventory.approve');
  const cols: Col<Adj>[] = [
    { key: 'no', label: 'Adjustment', render: a => <b className="mono">{a.adjustment_no}</b>, sort: a => a.adjustment_no, optional: false },
    { key: 't', label: 'Target', render: a => a.slot ? <Link to={`/machines/${L.machine(a.slot.machine_id).machine_code}/inventory`} className="mono">{L.machine(a.slot.machine_id).machine_code} · slot {a.slot.slot_code}</Link> : a.warehouse_id ? L.warehouse(a.warehouse_id).code : '—' },
    { key: 'p', label: 'Product', render: a => a.product.name, sort: a => a.product.name }, { key: 'b', label: 'Batch', render: a => <span className="mono">{L.batch(a.batch_id)?.batch_no ?? '—'}</span>, hideMobile: true },
    { key: 'q', label: 'Change', render: a => <b style={{ color: a.qty_change < 0 ? 'var(--bad)' : 'var(--good)' }}>{a.qty_change > 0 ? '+' : ''}{a.qty_change}</b>, num: true, sort: a => a.qty_change },
    { key: 'r', label: 'Reason', render: a => <span className="cell__text"><b style={{ fontWeight: 500 }}>{label(a.reason)}</b><small>{a.note}</small></span> },
    { key: 'by', label: 'Requested by', render: a => <span className="cell__text"><b style={{ fontWeight: 500 }}>{L.user(a.requested_by)?.full_name}</b><small>{ago(a.created_at)}</small></span>, sort: a => a.created_at },
    { key: 'ap', label: 'Approved by', render: a => (a.approved_by ? `${L.user(a.approved_by)?.full_name} · ${date(a.approved_at)}` : '—'), hidden: true },
    { key: 's', label: 'Status', render: a => a.status === 'pending' && canApprove ? <span className="row" style={{ gap: 4 }}><Button size="sm" variant="primary" icon={<Check size={14} />} onClick={e => decide(a, true, e.currentTarget)}>Approve</Button><Button size="sm" icon={<X size={14} />} onClick={e => decide(a, false, e.currentTarget)}>Reject</Button></span> : <Status s={a.status} /> },
  ];
  return <>
    <PageHeader title="Stock adjustments" sub="Corrections to warehouse or machine stock. Every change is approved and written to the ledger." actions={can('inventory.adjust') && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setNewQ('1')}>New adjustment</Button>} />
    <Tabs value={tab} onChange={setTab} tabs={(['pending', 'approved', 'rejected', 'all'] as const).map(k => ({ key: k, label: label(k), count: (data ?? []).filter(a => k === 'all' || a.status === k).length }))} />
    <Card flush><DataTable id="adjustments" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={a => a.id} cols={cols} empty={<Empty icon={<SlidersHorizontal size={22} />} title={tab === 'pending' ? 'Nothing waiting for approval' : 'No adjustments'} />} /></Card>
    <AdjustmentForm open={!!newQ} onClose={() => setNewQ('')} />
  </>;
}
function AdjustmentForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const run = useAction(); const { data: ws } = useData(() => (open ? warehouseStock() : Promise.resolve([])), [open]);
  const [kind, setKind] = useState<'warehouse' | 'slot'>('warehouse'); const [wh, setWh] = useState(0); const [mid, setMid] = useState(0); const [sid, setSid] = useState(0); const [pid, setPid] = useState(0); const [bid, setBid] = useState(0);
  const [qty, setQty] = useState(0); const [reason, setReason] = useState<AdjReason | ''>(''); const [note, setNote] = useState(''); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (open) { setKind('warehouse'); setWh(warehousesForUser()[0]?.id ?? 0); setMid(0); setSid(0); setPid(0); setBid(0); setQty(0); setReason(''); setNote(''); setErr({}); } }, [open]);
  const slot = sid ? L.slot(sid) : null; const batches = (ws ?? []).filter(w => w.warehouse_id === wh && w.product_id === pid);
  const save = async () => { const e: Record<string, string> = {}; const p = kind === 'slot' ? slot?.product_id : pid; if (kind === 'slot' && !sid) e.slot = 'Choose a slot.'; if (kind === 'warehouse' && !pid) e.p = 'Choose a product.'; if (!qty) e.q = 'Enter a change other than 0.'; if (kind === 'slot' && slot && slot.quantity_on_hand + qty < 0) e.q = `Slot has only ${slot.quantity_on_hand}.`; if (kind === 'slot' && slot && slot.quantity_on_hand + qty > slot.capacity) e.q = `Capacity is ${slot.capacity}.`; if (!reason) e.r = 'Choose a reason.'; if (reason === 'other' && !note.trim()) e.n = 'Explain the reason.'; setErr(e); if (Object.keys(e).length) return;
    if (await run(() => requestAdjustment({ warehouse_id: kind === 'warehouse' ? wh : null, machine_slot_id: kind === 'slot' ? sid : null, product_id: p!, batch_id: kind === 'slot' ? slot!.batches[0]?.batch_id ?? null : bid || null, qty_change: qty, reason: reason as AdjReason, note }), x => `${x.adjustment_no} sent for approval`)) onClose(); };
  return <Modal open={open} onClose={onClose} title="New stock adjustment" sub="Stock changes only after a warehouse manager or administrator approves." foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Request adjustment</Button></>}>
    <div className="form">
      <Field label="Target"><Segmented label="Target" full value={kind} onChange={setKind} options={[{ value: 'warehouse', label: 'Warehouse stock' }, { value: 'slot', label: 'Machine slot' }]} /></Field>
      {kind === 'warehouse' ? <div className="form__grid">
        <Field label="Warehouse"><Combobox value={wh} onChange={setWh} options={warehousesForUser().map(w => ({ value: w.id, label: w.name }))} /></Field>
        <Field label="Product" required error={err.p}><Combobox value={pid || null} invalid={!!err.p} onChange={x => { setPid(x); setBid(0); }} options={all.products().map(p => ({ value: p.id, label: p.name, sub: p.sku }))} placeholder="Choose product" /></Field>
        <Field label="Batch" full><Combobox value={bid || null} onChange={setBid} options={batches.map(b => ({ value: b.batch_id, label: b.batch.batch_no, sub: `${b.qty_on_hand} on hand · exp ${date(b.batch.expiry_date)}` }))} placeholder={pid ? 'Any batch' : 'Choose a product first'} disabled={!pid} /></Field>
      </div> : <div className="form__grid">
        <Field label="Machine"><Combobox value={mid || null} onChange={x => { setMid(x); setSid(0); }} options={machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))} placeholder="Choose machine" /></Field>
        <Field label="Slot" required error={err.slot}><Combobox value={sid || null} invalid={!!err.slot} disabled={!mid} onChange={setSid} options={mid ? slotsOf(mid).filter(x => x.product_id).map(x => ({ value: x.id, label: `Slot ${x.slot_code} · ${L.product(x.product_id)?.name}`, sub: `${x.quantity_on_hand} / ${x.capacity} on hand` })) : []} placeholder="Choose slot" /></Field>
      </div>}
      <div className="form__grid">
        <Field label="Quantity change" required error={err.q} hint="Negative to remove, positive to add"><Input type="number" value={qty || ''} invalid={!!err.q} onChange={e => setQty(Math.round(+e.target.value))} placeholder="e.g. -3" /></Field>
        <Field label="Reason" required error={err.r}><Select value={reason} aria-invalid={!!err.r || undefined} onChange={e => setReason(e.target.value as AdjReason)}><option value="">Choose…</option>{REASONS.map(r => <option key={r} value={r}>{label(r)}</option>)}</Select></Field>
        <Field label="Note" full error={err.n}><Input value={note} invalid={!!err.n} onChange={e => setNote(e.target.value)} /></Field>
      </div>
    </div>
  </Modal>;
}

// ---------- P18 ----------
type RS = Awaited<ReturnType<typeof refillerStock>>[number];
export function RefillerStock() {
  const run = useAction(); const { user } = useApp(); const { data, loading, error, reload } = useData(refillerStock);
  const [who, setWho] = useState(0); const [pid, setPid] = useState(0); const [ret, setRet] = useState<RS | null>(null); const [qty, setQty] = useState(0);
  const rows = (data ?? []).filter(r => (!who || r.user_id === who) && (!pid || r.product_id === pid));
  return <>
    <PageHeader title={user?.role === 'refiller' ? 'My stock' : 'Refiller stock'} sub="Stock issued to refillers and not yet loaded or returned" actions={<Link to="/refills" className="btn btn--soft"><Truck size={16} />Related refill tasks</Link>} />
    <FilterBar>{user?.role !== 'refiller' && <div style={{ width: 200 }}><Combobox value={who} onChange={setWho} options={[{ value: 0, label: 'All refillers' }, ...all.users().filter(u => u.role === 'refiller').map(u => ({ value: u.id, label: u.full_name, sub: u.refiller_code }))]} /></div>}<div style={{ width: 220 }}><Combobox value={pid} onChange={setPid} options={[{ value: 0, label: 'All products' }, ...all.products().map(p => ({ value: p.id, label: p.name }))]} /></div><span className="fbar__grow" /><span className="muted" style={{ fontSize: 13 }}>{num(rows.reduce((a, r) => a + r.qty_on_hand, 0))} units</span></FilterBar>
    <Card flush><DataTable id="refiller-stock" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={r => r.id} cols={[
      { key: 'u', label: 'Refiller', render: r => <span className="cell"><Avatar name={r.user.full_name} tint={r.user.tint} size="sm" /><span className="cell__text"><b>{r.user.full_name}</b><small>{r.user.refiller_code}</small></span></span>, sort: r => r.user.full_name, optional: false },
      { key: 'p', label: 'Product', render: r => <span className="cell"><Thumb color={r.product.color} name={r.product.name} size="sm" />{r.product.name}</span>, sort: r => r.product.name },
      { key: 'b', label: 'Batch', render: r => r.batch ? <span className="cell__text"><b className="mono" style={{ fontWeight: 500 }}>{r.batch.batch_no}</b><small>exp {date(r.batch.expiry_date)}</small></span> : '—' },
      { key: 'q', label: 'On hand', render: r => <b>{r.qty_on_hand}</b>, num: true, sort: r => r.qty_on_hand },
      { key: 'age', label: 'Held for', render: r => ago(r.updated_at).replace(' ago', ''), sort: r => r.updated_at },
      { key: 'a', label: '', render: r => <Button size="sm" icon={<Undo2 size={14} />} disabled={!can('inventory.adjust') && !can('refill.issue')} onClick={() => { setRet(r); setQty(r.qty_on_hand); }}>Return</Button>, optional: false },
    ]} empty={<Empty icon={<Truck size={22} />} title="No stock with refillers" text="Issued stock appears here until it is loaded or returned." />} /></Card>
    <Modal open={!!ret} onClose={() => setRet(null)} size="sm" title="Return to warehouse" sub={ret ? `${ret.product.name} · ${ret.batch?.batch_no} · ${ret.user.full_name}` : ''} foot={<><Button onClick={() => setRet(null)}>Cancel</Button><Button variant="primary" disabled={!ret || qty < 1 || qty > ret.qty_on_hand} onClick={async () => { await run(() => returnToWarehouse(ret!.id, qty), `${qty} units returned (ledger RETURN)`); setRet(null); }}>Return {qty}</Button></>}>
      <Field label="Quantity" hint={`Up to ${ret?.qty_on_hand}`} error={ret && (qty < 1 || qty > ret.qty_on_hand) ? `Enter 1–${ret.qty_on_hand}.` : null}><Input type="number" min={1} max={ret?.qty_on_hand} value={qty} onChange={e => setQty(+e.target.value)} /></Field>
    </Modal>
  </>;
}

// ---------- P19 ----------
const MOVES: Movement[] = ['RECEIPT', 'ISSUE', 'REFILL', 'RETURN', 'SALE', 'DAMAGE', 'EXPIRED', 'MISSING', 'ADJUSTMENT', 'TEST_DISPENSE', 'REMOVED_FROM_MACHINE'];
const MOVE_TONE: Partial<Record<Movement, 'good' | 'bad' | 'info' | 'warn'>> = { RECEIPT: 'good', ISSUE: 'info', REFILL: 'info', RETURN: 'good', DAMAGE: 'bad', EXPIRED: 'bad', MISSING: 'bad', ADJUSTMENT: 'warn' };
export function Ledger() {
  const { data, loading, error, reload } = useData(listLedger); const [types, setTypes] = useState<Movement[]>([]); const [pid, setPid] = useState(0); const [wh, setWh] = useState(0); const [mid, setMid] = useState(0);
  const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true }); const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = useMemo(() => (data ?? []).filter(l => Date.parse(l.created_at) >= r.from && Date.parse(l.created_at) <= Math.max(r.to, Date.now()) && (!types.length || types.includes(l.movement_type)) && (!pid || l.product_id === pid) && (!mid || l.machine_id === mid) && (!wh || [l.from, l.to].some(p => p?.kind === 'warehouse' && p.id === wh))), [data, r.from, r.to, types, pid, wh, mid]);
  const ref = (l: LedgerRow) => l.reference_type === 'refill_task' ? <Link to="/refills/history" className="mono">{l.reference_id}</Link> : l.reference_type === 'order' ? <Link to={`/sales/orders?q=${l.reference_id}`} className="mono">{l.reference_id}</Link> : l.reference_type === 'receipt' ? <Link to="/inventory/stock-in" className="mono">{l.reference_id}</Link> : l.reference_type === 'adjustment' ? <Link to="/inventory/adjustments" className="mono">{l.reference_id}</Link> : <span className="mono">{l.reference_id}</span>;
  return <>
    <PageHeader title="Inventory ledger" sub="Every stock movement, read-only" actions={<Button icon={<Download size={16} />} onClick={() => downloadCSV('inventory-ledger.csv', [['Time', 'Movement', 'Product', 'Batch', 'Qty', 'From', 'To', 'Balance after', 'Reference', 'User'], ...rows.map(l => [l.created_at, l.movement_type, L.product(l.product_id)?.name, L.batch(l.batch_id)?.batch_no, l.quantity, placeName(l.from), placeName(l.to), l.balance_after, `${l.reference_type}:${l.reference_id}`, L.user(l.user_id)?.full_name ?? 'System'])])}>Export CSV</Button>} />
    <FilterBar><DateRangePicker value={rs} onChange={setRs} /><div style={{ width: 230 }}><MultiSelect value={types} onChange={setTypes} options={MOVES.map(m => ({ value: m, label: m.replace(/_/g, ' ') }))} placeholder="All movement types" /></div><div style={{ width: 200 }}><Combobox value={pid} onChange={setPid} options={[{ value: 0, label: 'All products' }, ...all.products().map(p => ({ value: p.id, label: p.name }))]} /></div><div style={{ width: 170 }}><Combobox value={wh} onChange={setWh} options={[{ value: 0, label: 'All warehouses' }, ...all.warehouses().map(w => ({ value: w.id, label: w.code }))]} /></div><div style={{ width: 160 }}><Combobox value={mid} onChange={setMid} options={[{ value: 0, label: 'All machines' }, ...machineScope().map(m => ({ value: m.id, label: m.machine_code }))]} /></div></FilterBar>
    <Card flush><DataTable id="ledger" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={l => l.id} pageSize={25} isFresh={l => Date.now() - Date.parse(l.created_at) < 60000} cols={[
      { key: 'at', label: 'Time', render: l => dateTime(l.created_at), sort: l => l.created_at, optional: false },
      { key: 'mt', label: 'Movement', render: l => <Pill tone={MOVE_TONE[l.movement_type] ?? 'plain'}>{l.movement_type.replace(/_/g, ' ')}</Pill>, sort: l => l.movement_type },
      { key: 'p', label: 'Product', render: l => L.product(l.product_id)?.name, sort: l => L.product(l.product_id)?.name ?? '' }, { key: 'b', label: 'Batch', render: l => <span className="mono">{L.batch(l.batch_id)?.batch_no ?? '—'}</span>, hideMobile: true },
      { key: 'q', label: 'Qty', render: l => <b>{l.quantity}</b>, num: true, sort: l => l.quantity },
      { key: 'ft', label: 'From → to', render: l => <span className="row" style={{ gap: 6, fontSize: 12 }}>{placeName(l.from)}<ArrowRight size={13} />{placeName(l.to)}</span> },
      { key: 'bal', label: 'Balance after', render: l => l.balance_after ?? '—', num: true, hideMobile: true }, { key: 'ref', label: 'Reference', render: ref },
      { key: 'u', label: 'User', render: l => L.user(l.user_id)?.full_name ?? 'System', hidden: true },
    ]} empty={<Empty icon={<ScrollText size={22} />} title="No movements in this range" />} /></Card>
  </>;
}
