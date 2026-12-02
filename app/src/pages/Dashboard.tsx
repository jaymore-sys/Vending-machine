// P01 Dashboard / Business overview — PDF §01, KPI formulas G-14, insights G-16, filters G-15.
import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { RefreshCw, SlidersHorizontal, Sparkles, CalendarDays, ChevronDown, IndianRupee, Receipt, ShoppingBasket, PackageCheck, Cpu, TriangleAlert, Truck, ArrowRight, Wifi, WifiOff } from 'lucide-react';
import { useData, useApp } from '../state/app';
import { getDashboard, getSummary, listMachines, warehouseStock, setupProgress, all, L, type DashFilter } from '../data/api';
import { PageHeader, Card, Kpi, Link, useGo } from '../components/layout';
import { Button, Status, Pill, Empty, ErrorState, SkelCard, SkelKpis, Thumb, Segmented, label, Delta } from '../components/ui';
import { DateRangePicker, presetRange, Field, Combobox, type RangeState } from '../components/forms';
import { Modal, Drawer, Popover, MenuButton } from '../components/overlays';
import { BarChart, LineChart, Donut, SegBar, Heatmap } from '../components/charts';
import { DataTable, type Col } from '../components/table';
import { inr, inrCompact, num, pct, dayMonth, ago, date, time, plural } from '../lib/format';
import { press } from '../motion';

type Top = Awaited<ReturnType<typeof getDashboard>>['topMachines'][number];
type TopP = Awaited<ReturnType<typeof getDashboard>>['topProducts'][number];
const machineCols: Col<Top>[] = [
  { key: 'code', label: 'Machine ID', render: m => <Link to={`/machines/${m.machine_code}/overview`} className="mono">{m.machine_code}</Link>, sort: m => m.machine_code, optional: false },
  { key: 'name', label: 'Name', render: m => m.name, sort: m => m.name },
  { key: 'rev', label: 'Revenue', render: m => <b>{inr(m.revenue, false)}</b>, sort: m => m.revenue, num: true, optional: false },
  { key: 'loc', label: 'Location', render: m => m.location, sort: m => m.location, hidden: true },
  { key: 'assigned', label: 'Assigned admin', render: m => m.assigned || '—', hidden: true },
  { key: 'groups', label: 'Group', render: m => m.groups || '—', hidden: true },
  { key: 'model', label: 'Model', render: m => m.model, hidden: true },
];
const productCols: Col<TopP>[] = [
  { key: 'name', label: 'Product', render: p => <span className="cell"><Thumb color={p.color} name={p.name} size="sm" src={p.images.find(i => i.is_primary && i.status === 'active')?.url} /><span className="cell__text"><b>{p.name}</b><small>{p.size_value} {p.size_unit}</small></span></span>, sort: p => p.name, optional: false },
  { key: 'qty', label: 'Quantity', render: p => num(p.qty), sort: p => p.qty, num: true },
  { key: 'sales', label: 'Total sales', render: p => <b>{inr(p.sales, false)}</b>, sort: p => p.sales, num: true, optional: false },
  { key: 'brand', label: 'Brand', render: p => p.brand, hidden: true },
  { key: 'cat', label: 'Category', render: p => p.category, hidden: true },
  { key: 'sku', label: 'SKU', render: p => <span className="mono">{p.sku}</span>, hidden: true },
];

export function Dashboard() {
  const go = useGo(); const { warehouseId, setWarehouse } = useApp();
  const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true });
  const [f, setF] = useState<DashFilter>({});
  const [summary, setSummary] = useState<null | 'daily' | 'weekly' | 'monthly'>(null);
  const [insights, setInsights] = useState(false); const [more, setMore] = useState<null | 'machines' | 'products'>(null);
  const [fEl, setFEl] = useState<HTMLButtonElement | null>(null); const [fOpen, setFOpen] = useState(false);
  const range = useMemo(() => presetRange(rs.preset, rs.includeToday, rs.custom), [rs]);
  const { data: d, loading, error, reload } = useData(() => getDashboard(range, f), [range.from, range.to, f.groupId, f.locationId]);
  const nf = (f.groupId ? 1 : 0) + (f.locationId ? 1 : 0) + (warehouseId ? 1 : 0);
  const days = d?.daily ?? [];
  return <>
    <PageHeader title="Business overview" sub={<>{range.label} · compared with the previous {Math.max(1, Math.round((range.to - range.from) / 864e5))} days · Asia/Kolkata</>} actions={<>
      <DateRangePicker value={rs} onChange={setRs} />
      <MenuButton align="end" items={[{ heading: 'Summary' }, { label: 'Daily summary', icon: <CalendarDays size={16} />, run: () => setSummary('daily') }, { label: 'Weekly summary', icon: <CalendarDays size={16} />, run: () => setSummary('weekly') }, { label: 'Monthly summary', icon: <CalendarDays size={16} />, run: () => setSummary('monthly') }]}><Button variant="soft" iconRight={<ChevronDown size={15} />}>Summary</Button></MenuButton>
      <Button ref={setFEl} variant="soft" icon={<SlidersHorizontal size={16} />} onClick={() => setFOpen(o => !o)} aria-expanded={fOpen}>Filters{nf > 0 && <span className="badge badge--accent">{nf}</span>}</Button>
      <Button variant="soft" icon={<RefreshCw size={16} />} onClick={e => { press(e.currentTarget); reload(); }} aria-label="Refresh" />
      <Button variant="primary" icon={<Sparkles size={16} />} onClick={() => setInsights(true)}>Today's insights</Button>
    </>} />
    <Popover anchor={fEl} open={fOpen} onClose={() => setFOpen(false)} align="end" width={320}>
      <div className="stack-sm" style={{ padding: 6 }}>
        <Field label="Warehouse"><Combobox value={warehouseId ?? 0} onChange={v => setWarehouse(v || null)} options={[{ value: 0, label: 'All warehouses' }, ...all.warehouses().map(w => ({ value: w.id, label: w.name, sub: w.code }))]} /></Field>
        <Field label="Machine group"><Combobox value={f.groupId ?? 0} onChange={v => setF({ ...f, groupId: v || null })} options={[{ value: 0, label: 'All groups' }, ...all.groups().map(g => ({ value: g.id, label: g.name, sub: `${plural(g.machine_ids.length, 'machines')}` }))]} /></Field>
        <Field label="Location"><Combobox value={f.locationId ?? 0} onChange={v => setF({ ...f, locationId: v || null })} options={[{ value: 0, label: 'All locations' }, ...all.locations().map(l => ({ value: l.id, label: l.name, sub: l.city }))]} /></Field>
        <div className="row row--between"><Button size="sm" variant="ghost" onClick={() => { setF({}); setWarehouse(null); }}>Clear all</Button><Button size="sm" variant="primary" onClick={() => setFOpen(false)}>Done</Button></div>
      </div>
    </Popover>
    {error ? <ErrorState message={error} onRetry={reload} /> : <div className="stack">
      <GetStarted />
      {!d ? <SkelKpis /> : <div className="grid g-4">
        <Kpi featured label="Total sales" icon={<IndianRupee size={15} />} value={d.k.sales} prev={d.kp.sales} fmt={v => inr(v, false)} spark={days.map(x => x.sales)} note={`Captured UPI − refunds ${inrCompact(d.k.refunded)}`} onClick={() => go('/sales/orders')} />
        <Kpi label="Transactions" icon={<Receipt size={15} />} value={d.k.txns} prev={d.kp.txns} fmt={num} spark={days.map(x => x.orders)} note="Completed + partly completed orders" onClick={() => go('/sales/orders')} />
        <Kpi label="Avg order value" icon={<ShoppingBasket size={15} />} value={d.k.aov} prev={d.kp.aov} fmt={v => inr(v)} note="Also the revenue per transaction" />
        <Kpi label="Daily product value" icon={<PackageCheck size={15} />} value={d.k.adpv} prev={d.kp.adpv} fmt={v => inr(v)} note={`${num(d.k.units)} unit${d.k.units === 1 ? '' : 's'} sold`} />
      </div>}
      <div className="grid g-2-1">
        {!d ? <SkelCard chart /> : <Card title="Sales performance" sub={`${inr(d.k.sales, false)} in ${days.length} days · click a bar to see that day's orders`} tools={<span className="legend"><span><i style={{ background: 'var(--accent)' }} />Selected</span><span><i style={{ background: 'var(--bar)' }} />Daily sales</span></span>}>
          {d.k.orders.length ? <BarChart data={days.map(x => ({ label: dayMonth(x.day).replace(' ', ' '), title: date(x.day), values: [x.sales] }))} fmt={v => inr(v, false)} height={260} minCol={days.length > 20 ? 26 : 18} onPick={i => go(`/sales/orders?from=${days[i].day}&to=${days[i].day + 864e5 - 1}`)} /> : <Empty title="No sales in this period" text="Pick a longer date range or clear the filters." />}
        </Card>}
        <div className="stack">
          {!d ? <SkelCard /> : <Card title="Machines" sub="Status is set by you; online / offline is live" tools={<Link to="/machines" className="btn btn--link btn--sm">All<ArrowRight size={14} /></Link>}>
            <div className="row row--between" style={{ marginBottom: 12 }}><span className="kpi__value">{num(d.fleet.total)}</span><span className="row" style={{ gap: 6 }}><Pill tone="good"><Wifi size={12} /> {d.fleet.online} online</Pill><Pill tone="bad"><WifiOff size={12} /> {d.fleet.offline} offline</Pill></span></div>
            <SegBar parts={[{ label: 'Active', value: d.fleet.active, color: 'var(--good)' }, { label: 'Inactive', value: d.fleet.inactive, color: 'var(--bar-hi)' }]} />
          </Card>}
          {!d ? <SkelCard /> : <Card title="Machine performance" sub={`${pct(d.k.success)} dispense success`} tools={<Link to="/alerts?type=unknown_dispense,slot_blocked" className="btn btn--link btn--sm">Failures<ArrowRight size={14} /></Link>}>
            {d.k.attempted === 0 ? <Empty title="No dispenses yet" text="Success rate appears after the first sale." /> : <Donut size={140} fmt={num} parts={[{ label: 'Successful', value: d.k.attempted - d.k.failed, color: 'var(--good)' }, { label: 'Failed / unknown', value: d.k.failed, color: 'var(--bad)' }]} center={<><b>{pct(d.k.success, 0)}</b><small>success</small></>} />}
          </Card>}
        </div>
      </div>
      {d && <Card title="Sales trend" sub="This period against the previous one">
        <LineChart labels={days.map(x => dayMonth(x.day))} fmt={inrCompact} height={220} series={[{ name: 'This period', values: days.map(x => x.sales) }, { name: 'Previous period', values: d.prevDaily.map(x => x.sales), color: 'var(--muted)', dashed: true }]} />
      </Card>}
      <div className="grid g-2">
        <Card title="Top selling machines" tools={<Button size="sm" variant="ghost" onClick={() => setMore('machines')}>View more</Button>}>
          <DataTable id="dash-top-machines" rows={d?.topMachines.slice(0, 5)} loading={loading && !d} cols={machineCols} rowKey={m => m.id} onRowClick={m => go(`/machines/${m.machine_code}/overview`)} empty={<Empty title="No machine sales in this period" />} pageSize={5} />
        </Card>
        <Card title="Top selling products" tools={<Button size="sm" variant="ghost" onClick={() => setMore('products')}>View more</Button>}>
          <DataTable id="dash-top-products" rows={d?.topProducts.slice(0, 5)} loading={loading && !d} cols={productCols} rowKey={p => p.id} empty={<Empty title="No product sales in this period" />} pageSize={5} />
        </Card>
      </div>
      <div className="grid g-3">
        {!d ? <SkelCard /> : <Card title="Top payment methods" sub="UPI QR is the payment method on machines">
          <div className="row row--between"><span className="row"><span className="thumb thumb--sm" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>UPI</span><span className="cell__text"><b>UPI QR</b><small>{num(d.k.orders.length)} payments</small></span></span><b>{inr(d.k.gross, false)}</b></div>
          <div style={{ margin: '14px 0 8px' }}><SegBar parts={[{ label: 'UPI', value: 100, color: 'var(--accent)' }]} /></div>
          <p className="muted" style={{ fontSize: 12 }}>Other methods not enabled — cards, wallets and cash are not enabled in this version.</p>
        </Card>}
        {!d ? <SkelCard /> : <Card title="Open alerts" tools={<Link to="/alerts" className="btn btn--link btn--sm">All alerts<ArrowRight size={14} /></Link>}>
          {d.alerts.length ? <div className="stack-sm">{d.alerts.map(a => <Link key={a.id} to={`/alerts?open=${a.id}`} className="notice"><span className={`notice__ico tone--${a.severity === 'critical' ? 'bad' : a.severity === 'warning' ? 'warn' : 'info'}`}><TriangleAlert size={16} /></span><span className="cell__text grow"><b style={{ whiteSpace: 'normal' }}>{a.title}</b><small>{label(a.alert_type)} · {ago(a.last_seen)}</small></span></Link>)}</div> : <Empty title="No open alerts" text="Everything is running normally." />}
        </Card>}
        {!d ? <SkelCard /> : <Card title="Refills due" tools={<Link to="/refills" className="btn btn--link btn--sm">Tasks<ArrowRight size={14} /></Link>}>
          {d.refillsDue.length ? <div className="stack-sm">{d.refillsDue.map(rt => { const u = L.user(rt.assigned_to); return <Link key={rt.id} to={`/refills?task=${rt.id}`} className="notice"><span className={`notice__ico tone--${rt.type === 'urgent' ? 'bad' : 'info'}`}><Truck size={16} /></span><span className="cell__text grow"><b>{rt.task_no} · {L.machine(rt.machine_id).machine_code}</b><small>{u?.full_name} · {date(rt.scheduled_for)} {time(rt.scheduled_for)}</small></span><Status s={rt.status} /></Link>; })}</div> : <Empty title="No refills due" />}
        </Card>}
      </div>
    </div>}
    <SummaryModal period={summary} onPeriod={setSummary} />
    <InsightsDrawer open={insights} onClose={() => setInsights(false)} />
    <Modal open={!!more} onClose={() => setMore(null)} size="xl" title={more === 'machines' ? 'Top selling machines' : 'Top selling products'} sub={range.label}>
      {more === 'machines' ? <DataTable id="dash-top-machines" rows={d?.topMachines} cols={[{ key: 'rank', label: '#', render: m => d!.topMachines.indexOf(m) + 1, optional: false }, ...machineCols]} rowKey={m => m.id} onRowClick={m => { setMore(null); go(`/machines/${m.machine_code}/overview`); }} />
        : <DataTable id="dash-top-products" rows={d?.topProducts} cols={[{ key: 'rank', label: '#', render: p => d!.topProducts.indexOf(p) + 1, optional: false }, ...productCols]} rowKey={p => p.id} />}
    </Modal>
  </>;
}

function SummaryModal({ period, onPeriod }: { period: null | 'daily' | 'weekly' | 'monthly'; onPeriod: (p: 'daily' | 'weekly' | 'monthly' | null) => void }) {
  const p = period ?? 'daily';
  const { data: s, error, reload } = useData(() => (period ? getSummary(p) : Promise.resolve(null)), [period]);
  const hr = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  return <Modal open={!!period} onClose={() => onPeriod(null)} size="lg" title="Business summary" sub="Compared with the period before">
    <div className="stack">
      <Segmented label="Period" value={p} onChange={v => onPeriod(v)} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} full />
      {error ? <ErrorState message={error} onRetry={reload} /> : !s ? <SkelKpis n={3} /> : <>
        <div className="grid g-3">
          <div className="card card--tint kpi"><span className="kpi__label">Total sales</span><span className="kpi__value">{inr(s.k.sales, false)}</span><Delta now={s.k.sales} prev={s.kp.sales} /></div>
          <div className="card card--tint kpi"><span className="kpi__label">Transactions</span><span className="kpi__value">{num(s.k.txns)}</span><Delta now={s.k.txns} prev={s.kp.txns} /></div>
          <div className="card card--tint kpi"><span className="kpi__label">Avg per machine</span><span className="kpi__value">{inr(s.perMachine, false)}</span><span className="kpi__note">AOV {inr(s.k.aov)}</span></div>
        </div>
        <div className="grid g-3">
          {[['Top locations', s.topLocations.map(x => [x.name, inr(x.v, false)])], ['Top machines', s.topMachines.map(x => [x.name, inr(x.v, false)])], ['Top products', s.topProducts.map(x => [x.name, `${plural(x.v, 'units')}`])]].map(([t, rows]) => <div key={t as string} className="stack-sm"><b>{t as string}</b>{(rows as string[][]).length ? (rows as string[][]).map(([a, b], i) => <div key={i} className="row row--between" style={{ fontSize: 13 }}><span className="ellipsis">{i + 1}. {a}</span><b>{b}</b></div>) : <span className="muted">No sales</span>}</div>)}
        </div>
        <div className="grid g-3">
          <div className="stack-sm"><span className="muted">Stockouts now</span><b style={{ fontSize: 20 }}>{num(s.stockouts)} slots</b></div>
          <div className="stack-sm"><span className="muted">Failed dispenses · indicated loss</span><b style={{ fontSize: 20 }}>{num(s.k.failed)} · {inr(s.loss, false)}</b></div>
          <div className="stack-sm"><span className="muted">Busiest hour · peak shift</span><b style={{ fontSize: 20 }}>{hr(s.busiest)} · {s.shift}</b></div>
        </div>
        <div className="stack-sm"><b>Orders by hour</b><Heatmap values={s.hours} fmt={v => `${plural(v, 'orders')}`} /></div>
      </>}
    </div>
  </Modal>;
}

/** G-16: rule-based observations computed from the current data (no AI). */
function InsightsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const go = useGo();
  const { data } = useData(() => (open ? Promise.all([listMachines(), warehouseStock()]) : Promise.resolve(null)), [open]);
  const items = useMemo(() => {
    if (!data) return [];
    const [ms, stock] = data; const out: { tone: 'bad' | 'warn' | 'good' | 'info'; title: string; text: string; to?: string; cta?: string }[] = [];
    const empty = ms.filter(m => m.status === 'active' && m.empty > 0).sort((a, b) => b.empty - a.empty);
    if (empty.length) out.push({ tone: 'warn', title: `${plural(empty.length, 'machines')} have empty slots`, text: `${empty.slice(0, 3).map(m => `${m.machine_code} (${m.empty})`).join(', ')} — create refill tasks before the evening peak.`, to: '/refills?new=1', cta: 'Create refill task' });
    const off = ms.filter(m => m.connectivity === 'offline' && m.status === 'active' && m.last_seen_at && Date.now() - Date.parse(m.last_seen_at) > 36e5);
    if (off.length) out.push({ tone: 'bad', title: `${off.length} active machines offline for over an hour`, text: off.slice(0, 4).map(m => `${m.machine_code} · ${ago(m.last_seen_at)}`).join(', '), to: '/machines?conn=offline', cta: 'Show offline machines' });
    const warnDays = Number(all.setting('expiry_warning_days') ?? 30); const exp = stock.filter(s => s.qty_on_hand > 0 && Date.parse(s.batch.expiry_date) - Date.now() < warnDays * 864e5);
    if (exp.length) out.push({ tone: 'warn', title: `${exp.length} batches expire within ${warnDays} days`, text: `${plural(exp.reduce((a, s) => a + s.qty_on_hand, 0), 'units')} in the warehouse — issue these first (FEFO).`, to: '/inventory/stock?tab=expiring', cta: 'Open expiring stock' });
    const live = ms.filter(m => m.status === 'active'); const best = [...live].sort((a, b) => b.sales24 - a.sales24)[0], worst = [...live].sort((a, b) => a.success24 - b.success24)[0];
    if (best) out.push({ tone: 'good', title: `Best machine today: ${best.machine_code}`, text: `${inr(best.sales24, false)} from ${plural(best.orders24, 'orders')} at ${best.location.name}.`, to: `/machines/${best.machine_code}/overview`, cta: 'Open machine' });
    if (worst && worst.success24 < 0.97) out.push({ tone: 'bad', title: `Lowest dispense success: ${worst.machine_code}`, text: `${pct(worst.success24)} in the last 24 h · ${worst.faulty} faulty slots.`, to: `/machines/${worst.machine_code}/alerts`, cta: 'See errors' });
    return out;
  }, [data]);
  return <Drawer open={open} onClose={onClose} title="Today's insights" sub="Rule-based observations from your data — not AI">
    {!data ? <div className="stack-sm">{[0, 1, 2].map(i => <SkelCard key={i} rows={2} />)}</div> : items.length ? <div className="stack-sm">{items.map((it, i) => <div key={i} className="card" style={{ padding: 16 }}><div className="row" style={{ alignItems: 'flex-start' }}><span className={`notice__ico tone--${it.tone}`}>{it.tone === 'good' ? <Cpu size={16} /> : <TriangleAlert size={16} />}</span><span className="stack-sm grow"><b>{it.title}</b><span className="muted" style={{ fontSize: 13 }}>{it.text}</span>{it.to && <span><Button size="sm" variant="soft" iconRight={<ArrowRight size={14} />} onClick={() => { onClose(); go(it.to!); }}>{it.cta}</Button></span>}</span></div></div>)}</div> : <Empty title="Nothing unusual today" />}
  </Drawer>;
}

/** First-run checklist for an empty account; disappears when done or dismissed (per browser). */
function GetStarted() {
  const go = useGo(); const { user } = useApp(); const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('vt24:setup-hidden') === '1'; } catch { return false; } });
  const p = setupProgress(); const m = p.firstMachine;
  const steps: [boolean, string, string][] = [
    [p.warehouse, 'Create a warehouse', '/warehouses?new=1'], [p.location, 'Add a location', '/machines/locations?new=1'], [p.product, 'Add products', '/inventory/products/new'], [p.stock, 'Receive stock', '/inventory/stock-in?new=1'],
    [p.machine, 'Add a machine', '/machines/new'], [p.paired, 'Pair its screen', m ? `/machines/${m}/device` : '/machines/new'], [p.loaded, 'Set slots and load stock', m ? `/machines/${m}/slots` : '/machines/new'], [p.people, 'Invite your team', '/admin/users/new'],
  ];
  const done = steps.filter(x => x[0]).length;
  if (hidden || done === steps.length || user?.role !== 'administrator') return null;
  return <Card title="Get started" sub={`${done} of ${steps.length} done · everything you add is saved in this browser`} tools={<button type="button" className="ibtn ibtn--sm" aria-label="Hide checklist" onClick={() => { setHidden(true); try { localStorage.setItem('vt24:setup-hidden', '1'); } catch { /* ignore */ } }}><X size={16} /></button>}>
    <div className="setup">{steps.map(([ok, t, to], i) => <button key={t} type="button" className={`setup__step${ok ? ' is-done' : ''}`} onClick={() => go(to)}><i>{ok ? <Check size={14} strokeWidth={3} /> : i + 1}</i>{t}</button>)}</div>
  </Card>;
}
