// P20 Orders, P21 Refunds (review queue W13, manual refund W14), P22 Payments & reconciliation (read-only, G-11).
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { Download, ReceiptText, Undo2, Mail, Printer, ShoppingCart, CreditCard, PackageCheck, CircleX, CircleHelp, RotateCcw, Check, X, ShieldCheck, FileJson } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { listOrders, getOrder, paidAmount, refundedAmount, manualRefund, listRefunds, reviewQueue, reviewUnknown, retryRefund, markPaymentReviewed, machineScope, all, can, L } from '../data/api';
import type { Order, Refund, Payment, OrderStatus } from '../data/types';
import { PageHeader, Tabs, FilterBar, Card, useQueryState, Link } from '../components/layout';
import { Button, Status, Pill, Empty, KV, Sim, CopyField, label } from '../components/ui';
import { SearchInput, Combobox, Select, Field, Input, MoneyInput, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { inr, num, dateTime, time, downloadCSV, ago } from '../lib/format';
import { shake } from '../motion';

const dispRatio = (o: Order) => `${o.items.reduce((a, i) => a + i.dispensed_qty, 0)} / ${o.items.reduce((a, i) => a + i.quantity, 0)}`;
const payStatus = (o: Order) => o.payments.at(-1)?.status ?? 'created';
const ORDER_ST: OrderStatus[] = ['created', 'awaiting_payment', 'paid', 'dispensing', 'completed', 'partially_completed', 'cancelled', 'expired', 'refunded'];

export function Orders() { return <><PageHeader title="Orders" sub="Every kiosk order with payment and dispense results" /><OrdersView /></>; }

export function OrdersView({ machineId }: { machineId?: number }) {
  const loc = useLocation(); const qs = new URLSearchParams(loc.search);
  const { data, loading, error, reload } = useData(listOrders);
  const [q, setQ] = useQueryState('q'); const [mid, setMid] = useState(machineId ?? 0); const [st, setSt] = useState(''); const [ps, setPs] = useState(''); const [dr, setDr] = useState('');
  const [rs, setRs] = useState<RangeState>(() => qs.get('from') ? { preset: 'custom', includeToday: true, custom: [+qs.get('from')!, +qs.get('from')!] } : { preset: q ? '30d' : '7d', includeToday: true });
  const [open, setOpen] = useState<Order | null>(null); const [receipt, setReceipt] = useState<Order | null>(null); const [refund, setRefund] = useState<Order | null>(null);
  const r = presetRange(rs.preset, rs.includeToday, rs.custom);
  const rows = useMemo(() => { if (!data) return []; const s = q.toLowerCase(); return data.filter(o => (!machineId || o.machine_id === machineId) && (!mid || o.machine_id === mid) && (s ? o.order_no.toLowerCase().includes(s) || o.payments.some(p => p.upi_ref?.includes(s) || p.razorpay_payment_id?.toLowerCase().includes(s)) : Date.parse(o.created_at) >= r.from && Date.parse(o.created_at) <= r.to) && (!st || o.status === st) && (!ps || payStatus(o) === ps) && (!dr || (dr === 'failed' ? o.items.some(i => i.failed_qty) : dr === 'unknown' ? o.items.some(i => i.unknown_qty) : o.dispense.length > 0 && o.dispense.every(d => d.result === 'success')))).reverse(); }, [data, q, mid, st, ps, dr, r.from, r.to, machineId]);
  const totals = rows.reduce((a, o) => ({ n: a.n + 1, v: a.v + (payStatus(o) === 'captured' ? o.total_paise : 0) }), { n: 0, v: 0 });
  const cols: Col<Order>[] = [
    { key: 'at', label: 'Date & time', render: o => <span className="cell__text"><b style={{ fontWeight: 500 }}>{dateTime(o.created_at)}</b><small>{ago(o.created_at)}</small></span>, sort: o => o.created_at, optional: false },
    { key: 'no', label: 'Order no', render: o => <span className="mono">{o.order_no}</span>, sort: o => o.order_no },
    { key: 'm', label: 'Machine', render: o => <span className="mono">{L.machine(o.machine_id).machine_code}</span>, sort: o => o.machine_id, hidden: !!machineId },
    { key: 'items', label: 'Items', render: o => o.item_count, num: true, sort: o => o.item_count },
    { key: 'total', label: 'Total', render: o => <b>{inr(o.total_paise)}</b>, num: true, sort: o => o.total_paise },
    { key: 'disc', label: 'Discount', render: o => (o.discount_paise ? inr(o.discount_paise) : '—'), num: true, hideMobile: true },
    { key: 'status', label: 'Status', render: o => <Status s={o.status} />, sort: o => o.status },
    { key: 'pay', label: 'Payment', render: o => <Status s={payStatus(o)} />, sort: o => payStatus(o) },
    { key: 'disp', label: 'Dispensed', render: o => <span style={{ color: o.items.some(i => i.failed_qty || i.unknown_qty) ? 'var(--bad)' : undefined }}>{dispRatio(o)}</span>, num: true },
  ];
  const exp = () => downloadCSV(`orders-${new Date().toISOString().slice(0, 10)}.csv`, [['Order', 'Created', 'Machine', 'Items', 'Total (INR)', 'Discount (INR)', 'Status', 'Payment', 'UPI ref', 'Dispensed'], ...rows.map(o => [o.order_no, o.created_at, L.machine(o.machine_id).machine_code, o.item_count, (o.total_paise / 100).toFixed(2), (o.discount_paise / 100).toFixed(2), o.status, payStatus(o), o.payments.at(-1)?.upi_ref ?? '', dispRatio(o)])]);
  return <>
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Order no, UPI ref or payment ID" />
      <DateRangePicker value={rs} onChange={setRs} />
      {!machineId && <div style={{ width: 170 }}><Combobox value={mid} onChange={setMid} options={[{ value: 0, label: 'All machines' }, ...machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))]} /></div>}
      <Select className="select--sm" style={{ width: 160 }} value={st} onChange={e => setSt(e.target.value)} aria-label="Order status"><option value="">Any status</option>{ORDER_ST.map(s => <option key={s} value={s}>{label(s)}</option>)}</Select>
      <Select className="select--sm" style={{ width: 150 }} value={ps} onChange={e => setPs(e.target.value)} aria-label="Payment status"><option value="">Any payment</option>{['captured', 'pending', 'failed', 'expired', 'created'].map(s => <option key={s} value={s}>{label(s)}</option>)}</Select>
      <Select className="select--sm" style={{ width: 150 }} value={dr} onChange={e => setDr(e.target.value)} aria-label="Dispense result"><option value="">Any dispense</option><option value="success">All dispensed</option><option value="failed">Has failed</option><option value="unknown">Has unknown</option></Select>
      <span className="fbar__grow" /><span className="muted" style={{ fontSize: 13 }}>{num(totals.n)} orders · {inr(totals.v, false)} paid</span>
      <Button size="sm" icon={<Download size={15} />} onClick={exp}>Export CSV</Button>
    </FilterBar>
    {q && <p className="muted" style={{ fontSize: 12, margin: '-6px 0 10px' }}>Searching all dates for “{q}”.</p>}
    <Card flush><DataTable id={machineId ? 'machine-orders' : 'orders'} rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} cols={cols} rowKey={o => o.id} onRowClick={setOpen} pageSize={25}
      expand={o => <OrderExpand o={o} onReceipt={() => setReceipt(o)} onRefund={() => setRefund(o)} />}
      empty={data?.length ? <Empty icon={<ShoppingCart size={22} />} title="No orders match" text="Change the date range or filters." /> : <Empty icon={<ShoppingCart size={22} />} title="No orders yet" text="Orders are created by the machines when they sell. None of your machines has connected and sold yet: pair the tablet, activate the machine and make a sale on it." />} /></Card>
    <OrderDrawer o={open} onClose={() => setOpen(null)} onReceipt={() => setReceipt(open)} onRefund={() => setRefund(open)} />
    <ReceiptModal o={receipt} onClose={() => setReceipt(null)} />
    <RefundModal o={refund} onClose={() => setRefund(null)} />
  </>;
}

function OrderExpand({ o, onReceipt, onRefund }: { o: Order; onReceipt: () => void; onRefund: () => void }) {
  const refunds = useData(() => getOrder(o.order_no), [o.order_no, o.status]).data?.refunds ?? [];
  return <div className="stack">
    <div className="grid g-2-1">
      <div className="stack-sm"><b>Products</b><div className="table-wrap"><table className="tx"><thead><tr><th>Product</th><th className="num">Qty</th><th className="num">Price</th><th className="num">MRP</th><th className="num">Line total</th><th>Item status</th><th className="num">Disp / fail / unk</th><th>Refund</th></tr></thead><tbody>
        {o.items.map(i => { const rf = refunds.find(r => r.line_no === i.line_no); return <tr key={i.line_no}><td>{L.product(i.product_id)?.name}<small className="muted"> · slot {L.slot(i.machine_slot_id).slot_code}</small></td><td className="num">{i.quantity}</td><td className="num">{inr(i.unit_price_paise)}</td><td className="num">{inr(i.mrp_paise)}</td><td className="num"><b>{inr(i.line_total_paise)}</b></td><td><Status s={i.item_status} />{i.review === 'pending' && <Pill tone="warn">Review</Pill>}</td><td className="num">{i.dispensed_qty} / {i.failed_qty} / {i.unknown_qty}</td><td>{rf ? <Link to={`/sales/refunds?q=${rf.refund_no}`}>{rf.refund_no}</Link> : '—'}</td></tr>; })}
      </tbody></table></div></div>
      <div className="stack-sm"><b>Payment</b>{o.payments.map(p => <div key={p.id} className="card card--tint" style={{ padding: 12 }}><KV rows={[['Attempt', `#${p.attempt_no} · ${label(p.method).toUpperCase()}`], ['Status', <Status s={p.status} />], ['Amount', inr(p.amount_paise)], ['UPI ref', p.upi_ref ?? '—'], ['QR / order', <span className="mono" style={{ fontSize: 11 }}>{p.razorpay_qr_id} · {p.razorpay_order_id}</span>], ['Payment ID', <span className="mono" style={{ fontSize: 11 }}>{p.razorpay_payment_id ?? '—'}</span>], ['Confirmed', dateTime(p.confirmed_at)], ...(p.failure_reason ? [['Failure', p.failure_reason] as [string, string]] : []), ['Reconciliation', <Status s={p.reconciliation_status} />]]} /></div>)}</div>
    </div>
    <div className="row row--wrap"><Button size="sm" icon={<ReceiptText size={15} />} onClick={onReceipt}>Receipt</Button>{can('refunds.initiate') && paidAmount(o) - refundedAmount(o.id) > 0 && <Button size="sm" variant="danger" icon={<Undo2 size={15} />} onClick={onRefund}>Manual refund</Button>}</div>
  </div>;
}

function OrderDrawer({ o, onClose, onReceipt, onRefund }: { o: Order | null; onClose: () => void; onReceipt: () => void; onRefund: () => void }) {
  const [keep, setKeep] = useState(o); useEffect(() => { if (o) setKeep(o); }, [o]); const x = o ?? keep;
  const { data } = useData(() => (x ? getOrder(x.order_no) : Promise.resolve(null)), [x?.order_no, x?.status]);
  if (!x) return null;
  const ev: { at: string; icon: React.ReactNode; title: string; text: string; tone: string }[] = [
    { at: x.created_at, icon: <ShoppingCart size={14} />, title: 'Cart confirmed → order created', text: `${x.item_count} item${x.item_count > 1 ? 's' : ''} · ${inr(x.total_paise)} (MRP ${inr(x.subtotal_mrp_paise)})`, tone: 'info' },
    ...x.payments.flatMap(p => [{ at: p.qr_expires_at && Date.parse(p.qr_expires_at) - Number(all.setting('qr_expiry_seconds') ?? 120) * 1000 > 0 ? new Date(Date.parse(p.qr_expires_at) - Number(all.setting('qr_expiry_seconds') ?? 120) * 1000).toISOString() : x.created_at, icon: <CreditCard size={14} />, title: `UPI QR shown (attempt ${p.attempt_no})`, text: `${p.razorpay_qr_id} · expires ${time(p.qr_expires_at)}`, tone: 'info' }, ...(p.confirmed_at || p.status !== 'pending' ? [{ at: p.confirmed_at ?? p.qr_expires_at, icon: <CreditCard size={14} />, title: `Payment ${label(p.status).toLowerCase()}`, text: p.failure_reason ?? (p.upi_ref ? `UPI ref ${p.upi_ref}` : ''), tone: p.status === 'captured' ? 'good' : 'bad' }] : [])]),
    ...x.dispense.map(d => ({ at: d.finished_at, icon: d.result === 'success' ? <PackageCheck size={14} /> : d.result === 'failed' ? <CircleX size={14} /> : <CircleHelp size={14} />, title: `Dispense line ${d.line_no} unit ${d.unit_no}: ${label(d.result)}`, text: `Slot ${L.slot(d.machine_slot_id).slot_code}${d.error_code ? ` · ${d.error_code}` : ''}`, tone: d.result === 'success' ? 'good' : d.result === 'failed' ? 'bad' : 'warn' })),
    ...(data?.refunds ?? []).map(r => ({ at: r.created_at, icon: <Undo2 size={14} />, title: `Refund ${r.refund_no} ${label(r.status).toLowerCase()}`, text: `${inr(r.amount_paise)} · ${label(r.reason)} · ${r.trigger}`, tone: r.status === 'failed' ? 'bad' : 'info' })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  return <Drawer open={!!o} onClose={onClose} title={<span className="row">{x.order_no}<Status s={x.status} /></span>} sub={`${L.machine(x.machine_id).machine_code} · ${dateTime(x.created_at)}`} foot={<><Button icon={<ReceiptText size={16} />} onClick={onReceipt}>Receipt</Button>{can('refunds.initiate') && paidAmount(x) - refundedAmount(x.id) > 0 && <Button variant="danger" icon={<Undo2 size={16} />} onClick={onRefund}>Manual refund</Button>}</>}>
    <div className="stack">
      <KV rows={[['Total', <b>{inr(x.total_paise)}</b>], ['Paid', inr(paidAmount(x))], ['Refunded', inr(refundedAmount(x.id))], ['Dispensed', dispRatio(x)], ['Completed', dateTime(x.completed_at)]]} />
      <b>Timeline</b>
      <div className="timeline">{ev.map((e, i) => <div key={i} className="timeline__item"><span className={`timeline__dot tone--${e.tone}`}>{e.icon}</span><span className="cell__text"><b style={{ whiteSpace: 'normal' }}>{e.title}</b><small style={{ whiteSpace: 'normal' }}>{time(e.at)}{e.text ? ` · ${e.text}` : ''}</small></span></div>)}</div>
    </div>
  </Drawer>;
}

function ReceiptModal({ o, onClose }: { o: Order | null; onClose: () => void }) {
  const { toast } = useApp(); const [email, setEmail] = useState(''); const [err, setErr] = useState(''); const [keep, setKeep] = useState(o); useEffect(() => { if (o) { setKeep(o); setEmail(''); setErr(''); } }, [o]); const x = o ?? keep;
  if (!x) return null; const m = L.machine(x.machine_id);
  const print = () => { const w = window.open('', '_blank', 'width=420,height=640'); if (!w) { toast('Allow pop-ups to download the receipt', { tone: 'warn' }); return; } w.document.write(`<!doctype html><title>Receipt ${x.order_no}</title><body style="font:14px system-ui;padding:24px;max-width:360px"><h2>VendTech24</h2><p>${m.machine_code} · ${L.location(m.location_id).name}<br>Order ${x.order_no}<br>${dateTime(x.created_at)}</p><hr>${x.items.map(i => `<p style="display:flex;justify-content:space-between"><span>${i.quantity} × ${L.product(i.product_id)?.name}</span><b>${inr(i.line_total_paise)}</b></p>`).join('')}<hr><p style="display:flex;justify-content:space-between"><b>Total</b><b>${inr(x.total_paise)}</b></p><p>Paid by UPI ${x.payments.at(-1)?.upi_ref ?? ''}</p><p style="color:#777">Prototype receipt — not a tax invoice.</p><script>print()</script>`); w.document.close(); };
  return <Modal open={!!o} onClose={onClose} size="sm" title="Receipt" foot={<><Button onClick={onClose}>Close</Button><Button icon={<Printer size={16} />} onClick={print}>Download PDF</Button></>}>
    <div className="stack">
      <div className="receipt"><b>VendTech24</b><span className="muted">{m.machine_code} · {L.location(m.location_id).name}</span>
        <div className="receipt__row"><span>Order</span><span className="mono">{x.order_no}</span></div><div className="receipt__row"><span>Date</span><span>{dateTime(x.created_at)}</span></div><hr style={{ border: 0, borderTop: '1px dashed var(--line-2)' }} />
        {x.items.map(i => <div key={i.line_no} className="receipt__row"><span>{i.quantity} × {L.product(i.product_id)?.name}</span><b>{inr(i.line_total_paise)}</b></div>)}
        <hr style={{ border: 0, borderTop: '1px dashed var(--line-2)' }} /><div className="receipt__row"><b>Total</b><b>{inr(x.total_paise)}</b></div><span className="muted" style={{ fontSize: 12 }}>Paid by UPI {x.payments.at(-1)?.upi_ref ?? ''}</span></div>
      <Field label={<>Send receipt to email <Sim /></>} error={err}><span className="row"><Input type="email" value={email} invalid={!!err} onChange={e => { setEmail(e.target.value); setErr(''); }} placeholder="customer@example.com" /><Button icon={<Mail size={16} />} onClick={e => { if (!/^\S+@\S+\.\S+$/.test(email)) { setErr('Enter a valid email address.'); shake(e.currentTarget); return; } toast(`Receipt queued for ${email} (simulated — no email is sent)`); setEmail(''); }}>Send</Button></span></Field>
    </div>
  </Modal>;
}

function RefundModal({ o, onClose }: { o: Order | null; onClose: () => void }) {
  const run = useAction(); const [amt, setAmt] = useState<number | ''>(''); const [reason, setReason] = useState(''); const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const max = o ? paidAmount(o) - refundedAmount(o.id) : 0;
  useEffect(() => { if (o) { setAmt(max); setReason(''); setErr({}); } }, [o?.id]);
  const go = async () => { const e: Record<string, string> = {}; if (amt === '' || amt <= 0 || amt > max) e.amt = `Enter between ₹0.01 and ${inr(max)}.`; if (!reason.trim()) e.reason = 'A reason is required.'; setErr(e); if (Object.keys(e).length) return; setBusy(true); const r = await run(() => manualRefund(o!.id, amt as number, reason), x => `Refund ${x.refund_no} of ${inr(x.amount_paise)} recorded as pending · sent to Razorpay once the gateway is connected`); setBusy(false); if (r) onClose(); };
  return <Modal open={!!o} onClose={onClose} size="sm" title={`Manual refund · ${o?.order_no ?? ''}`} sub={<>Paid {o ? inr(paidAmount(o)) : ''} · already refunded {o ? inr(refundedAmount(o.id)) : ''}. Refunds are recorded as pending until the payment gateway is connected.</>} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="danger-fill" loading={busy} onClick={go}>Refund</Button></>}>
    <div className="form"><Field label="Amount" required error={err.amt} hint={`Up to ${inr(max)}`}><MoneyInput value={amt} onChange={setAmt} invalid={!!err.amt} /></Field>
      <Field label="Reason" required error={err.reason}><textarea className="textarea" value={reason} aria-invalid={!!err.reason || undefined} onChange={e => setReason(e.target.value)} placeholder="e.g. Customer reported product stuck; confirmed on camera" /></Field></div>
  </Modal>;
}

// ---------- P21 Refunds ----------
type R = Refund & { order: Order };
export function Refunds() {
  const run = useAction(); const [tab, setTab] = useQueryState('tab', 'all'); const [q, setQ] = useQueryState('q');
  const { data, loading, error, reload } = useData(listRefunds); const { data: queue } = useData(reviewQueue);
  const rows = (data ?? []).filter(r => (tab !== 'failed' || r.status === 'failed') && (!q || `${r.refund_no} ${r.order.order_no} ${r.razorpay_refund_id ?? ''}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const cols: Col<R>[] = [
    { key: 'at', label: 'Date', render: r => dateTime(r.created_at), sort: r => r.created_at, optional: false },
    { key: 'id', label: 'Refund ID', render: r => <span className="mono">{r.refund_no}</span>, sort: r => r.refund_no },
    { key: 'o', label: 'Order', render: r => <Link to={`/sales/orders?q=${r.order.order_no}`} className="mono">{r.order.order_no}</Link> },
    { key: 'item', label: 'Item', render: r => (r.line_no ? L.product(r.order.items.find(i => i.line_no === r.line_no)?.product_id ?? null)?.name : 'Whole order') ?? '—', hideMobile: true },
    { key: 'amt', label: 'Amount', render: r => <b>{inr(r.amount_paise)}</b>, num: true, sort: r => r.amount_paise },
    { key: 'reason', label: 'Reason', render: r => label(r.reason), sort: r => r.reason },
    { key: 'trig', label: 'Trigger', render: r => <Pill tone={r.trigger === 'auto' ? 'info' : 'plain'}>{label(r.trigger)}</Pill> },
    { key: 'st', label: 'Status', render: r => <span className="row" style={{ gap: 6 }}>{r.status === 'pending' && <span className="spin" />}<Status s={r.status} /></span>, sort: r => r.status },
    { key: 'by', label: 'Initiated by', render: r => L.user(r.initiated_by)?.full_name ?? 'System', hideMobile: true },
    { key: 'rz', label: 'Razorpay refund ID', render: r => <span className="mono" style={{ fontSize: 12 }}>{r.razorpay_refund_id ?? '—'}</span>, hidden: true },
  ];
  return <>
    <PageHeader title="Refunds" sub="Automatic refunds for stuck items, reviewed unknown dispenses and manual refunds" />
    <Tabs value={tab as 'all'} onChange={v => setTab(v)} tabs={[{ key: 'all', label: 'All', count: data?.length }, { key: 'review', label: 'Review queue', count: queue?.length }, { key: 'failed', label: 'Failed', count: data?.filter(r => r.status === 'failed').length }]} />
    {tab === 'review' ? <ReviewQueue orders={queue} /> : <>
      <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Refund ID, order no or gateway ID" /></FilterBar>
      <Card flush><DataTable id="refunds" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} cols={cols} rowKey={r => r.id} pageSize={25}
        rowMenu={r => [{ label: 'Retry refund', icon: <RotateCcw size={16} />, disabled: r.status !== 'failed' || !can('refunds.initiate'), run: () => run(() => retryRefund(r.id), `${r.refund_no} back to pending`) }]}
        expand={r => <div className="grid g-2"><KV rows={[['QR ID', <span className="mono">{r.order.payments.at(-1)?.razorpay_qr_id}</span>], ['Order ID', <span className="mono">{r.order.payments.at(-1)?.razorpay_order_id}</span>], ['Payment ID', <span className="mono">{r.order.payments.at(-1)?.razorpay_payment_id ?? '—'}</span>], ['Refund ID', r.razorpay_refund_id ? <CopyField value={r.razorpay_refund_id} label="refund ID" /> : '—'], ['Requested', dateTime(r.created_at)], ['Refunded', dateTime(r.processed_at)], ['Failure reason', r.failure_reason ?? '—']]} /><div className="stack-sm"><b>Products</b>{r.order.items.map(i => <div key={i.line_no} className="row row--between" style={{ fontSize: 13 }}><span>{i.quantity} × {L.product(i.product_id)?.name}</span><span className="row" style={{ gap: 6 }}>{r.order.dispense.filter(d => d.line_no === i.line_no).map(d => <Status key={d.id} s={d.result} />)}</span></div>)}</div></div>}
        empty={<Empty icon={<Undo2 size={22} />} title={tab === 'failed' ? 'No failed refunds' : 'No refunds'} />} /></Card>
    </>}
  </>;
}

function ReviewQueue({ orders }: { orders: Order[] | undefined }) {
  const run = useAction(); const [notes, setNotes] = useState<Record<string, string>>({}); const [bad, setBad] = useState('');
  if (!orders) return <Card><div className="skel" style={{ height: 160 }} /></Card>;
  const items = orders.flatMap(o => o.items.filter(i => i.review === 'pending').map(i => ({ o, i })));
  if (!items.length) return <Card><Empty icon={<ShieldCheck size={22} />} title="Review queue is empty" text="Unknown dispense results appear here for a refund decision." /></Card>;
  return <div className="grid g-2">{items.map(({ o, i }) => { const k = `${o.id}-${i.line_no}`, s = L.slot(i.machine_slot_id), m = L.machine(o.machine_id); const ev = o.dispense.filter(d => d.line_no === i.line_no);
    return <Card key={k} title={<span className="row"><CircleHelp size={18} color="var(--warn)" />{L.product(i.product_id)?.name} · {inr(i.unit_price_paise * i.unknown_qty)}</span>} sub={<><span className="mono">{o.order_no}</span> · {m.machine_code} slot {s.slot_code} · {ago(o.created_at)}</>}>
      <div className="stack-sm">
        <KV rows={[['Dispense evidence', <span className="row row--wrap" style={{ gap: 4 }}>{ev.map(d => <Pill key={d.id} tone={d.result === 'success' ? 'good' : d.result === 'failed' ? 'bad' : 'warn'}>Unit {d.unit_no}: {label(d.result)}{d.error_code ? ` (${d.error_code})` : ''}</Pill>)}</span>], ['Unknown units', i.unknown_qty], ['Slot stock', s.stock_verified ? 'Verified' : <Pill tone="warn">Not verified — count before deciding</Pill>], ['Paid', inr(paidAmount(o))]]} />
        <Field label="Note" required error={bad === k ? 'A note is required for No refund.' : null}><Input value={notes[k] ?? ''} invalid={bad === k} onChange={e => { setNotes({ ...notes, [k]: e.target.value }); setBad(''); }} placeholder="e.g. Camera shows product dropped" /></Field>
        <div className="row"><Button variant="primary" icon={<Check size={16} />} disabled={!can('refunds.review')} onClick={() => run(() => reviewUnknown(o.id, i.line_no, true, notes[k] ?? 'Refunded after review'), 'Marked not dispensed · refund recorded as pending')}>Refund</Button><Button icon={<X size={16} />} disabled={!can('refunds.review')} onClick={e => { if (!(notes[k] ?? '').trim()) { setBad(k); shake(e.currentTarget.closest('.card')); return; } run(() => reviewUnknown(o.id, i.line_no, false, notes[k]), 'Marked as no refund'); }}>No refund</Button></div>
      </div>
    </Card>; })}</div>;
}

// ---------- P22 Payments ----------
type P = Payment & { order: Order };
export function Payments() {
  const run = useAction(); const { confirm } = useApp(); const { data: orders, loading, error, reload } = useData(listOrders);
  const [tab, setTab] = useState<'all' | 'mismatch' | 'failed'>('all'); const [q, setQ] = useState(''); const [open, setOpen] = useState<P | null>(null); const [raw, setRaw] = useState<string | null>(null);
  const rows = useMemo(() => (orders ?? []).flatMap(o => o.payments.map(p => ({ ...p, order: o }))).filter(p => (tab === 'all' || (tab === 'mismatch' ? p.reconciliation_status === 'mismatch' : p.status === 'failed' || p.status === 'expired')) && (!q || `${p.order.order_no} ${p.upi_ref ?? ''} ${p.razorpay_payment_id ?? ''}`.toLowerCase().includes(q.toLowerCase()))).reverse(), [orders, tab, q]);
  const all_ = orders?.flatMap(o => o.payments) ?? [];
  return <>
    <PageHeader title="Payments & reconciliation" sub={<>UPI payments from the gateway. Read-only. Filled by the machines once they sell.</>} />
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All', count: all_.length }, { key: 'mismatch', label: 'Mismatches', count: all_.filter(p => p.reconciliation_status === 'mismatch').length }, { key: 'failed', label: 'Failed / expired', count: all_.filter(p => p.status === 'failed' || p.status === 'expired').length }]} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Order no, UPI ref or payment ID" /></FilterBar>
    <Card flush><DataTable id="payments" rows={orders ? rows : undefined} loading={loading} error={error} onRetry={reload} rowKey={p => p.id} onRowClick={setOpen} pageSize={25} cols={[
      { key: 'at', label: 'Created', render: p => dateTime(p.order.created_at), sort: p => p.order.created_at, optional: false },
      { key: 'o', label: 'Order', render: p => <span className="mono">{p.order.order_no}</span> },
      { key: 'att', label: 'Attempt', render: p => `#${p.attempt_no}`, num: true },
      { key: 'amt', label: 'Amount', render: p => <b>{inr(p.amount_paise)}</b>, num: true, sort: p => p.amount_paise },
      { key: 'st', label: 'Status', render: p => <Status s={p.status} />, sort: p => p.status },
      { key: 'upi', label: 'UPI ref', render: p => <span className="mono">{p.upi_ref ?? '—'}</span>, hideMobile: true },
      { key: 'pid', label: 'Payment ID', render: p => <span className="mono" style={{ fontSize: 12 }}>{p.razorpay_payment_id ?? '—'}</span>, hideMobile: true },
      { key: 'qr', label: 'QR expires', render: p => time(p.qr_expires_at), hidden: true },
      { key: 'conf', label: 'Confirmed', render: p => dateTime(p.confirmed_at), hidden: true },
      { key: 'rec', label: 'Reconciliation', render: p => <Status s={p.reconciliation_status} />, sort: p => p.reconciliation_status },
    ]} empty={orders?.some(o => o.payments.length) ? <Empty icon={<CreditCard size={22} />} title="No payments match" /> : <Empty icon={<CreditCard size={22} />} title="No payments yet" text="Payments arrive with the first sale on a machine." />} /></Card>
    <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? `Payment #${open.attempt_no} · ${open.order.order_no}` : ''} sub={open && <Status s={open.status} />} foot={open?.reconciliation_status === 'mismatch' && can('settings.manage') ? <Button variant="primary" onClick={async () => { const n = await confirm({ title: 'Mark as reviewed?', confirmLabel: 'Mark reviewed', reason: { label: 'Note', required: true } }); if (n) { await run(() => markPaymentReviewed(open.order.id, n), 'Payment marked as reviewed'); setOpen(null); } }}>Mark reviewed</Button> : undefined}>
      {open && <div className="stack">
        <KV rows={[['Amount', inr(open.amount_paise)], ['Method', 'UPI'], ['QR ID', <span className="mono">{open.razorpay_qr_id}</span>], ['Gateway order', <span className="mono">{open.razorpay_order_id}</span>], ['Payment ID', <span className="mono">{open.razorpay_payment_id ?? '—'}</span>], ['UPI ref', open.upi_ref ?? '—'], ['QR expires', dateTime(open.qr_expires_at)], ['Confirmed', dateTime(open.confirmed_at)], ['Failure', open.failure_reason ?? '—'], ['Reconciliation', <Status s={open.reconciliation_status} />]]} />
        <b>Webhook events</b>
        {open.events.length ? <div className="table-wrap"><table className="tx"><thead><tr><th>Received</th><th>Event</th><th>Signature</th><th>Result</th><th /></tr></thead><tbody>{open.events.map(e => <tr key={e.id}><td>{time(e.received_at)}</td><td className="mono">{e.event_type}</td><td>{e.signature_valid ? <Pill tone="good">Valid</Pill> : <Pill tone="bad">Invalid</Pill>}</td><td><Status s={e.processing_result === 'ok' ? 'ok' : e.processing_result === 'error' ? 'failed' : 'ignored'} /></td><td><Button size="sm" variant="ghost" icon={<FileJson size={15} />} onClick={() => setRaw(JSON.stringify({ id: e.id, event: e.event_type, created_at: Math.floor(Date.parse(e.received_at) / 1000), payload: { payment: { entity: { id: open.razorpay_payment_id, order_id: open.razorpay_order_id, amount: open.amount_paise, currency: 'INR', method: 'upi', status: open.status, vpa: 'customer@upi', acquirer_data: { rrn: open.upi_ref } } }, qr_code: { entity: { id: open.razorpay_qr_id } } } }, null, 2))}>Raw</Button></td></tr>)}</tbody></table></div> : <Empty title="No webhook events received" text="The gateway hasn't confirmed this attempt yet." />}
      </div>}
    </Drawer>
    <Modal open={!!raw} onClose={() => setRaw(null)} title="Raw webhook payload" sub="Reconstructed sample payload — simulated" size="lg"><pre className="diff">{raw}</pre></Modal>
  </>;
}
