// P23 Reports catalogue + report view, P24 Generated & scheduled reports — PDF §06.
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Pin, PinOff, CalendarClock, Eye, Search, ChevronDown, FileBarChart, Download, Play, Info, RefreshCw, MoreHorizontal, Pencil, Power, FileText } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { REPORTS, runReport, requestReport, saveSchedule, listGenerated, listSchedules, machineScope, all, can, L, type ReportTemplate } from '../data/api';
import type { ScheduledReport } from '../data/types';
import { PageHeader, Tabs, Card, useGo } from '../components/layout';
import { Button, Status, Pill, Empty, Segmented, IconButton, Sim, label, Checkbox } from '../components/ui';
import { MultiSelect, Combobox, Field, Select, TagsInput, DateRangePicker, presetRange, type RangeState } from '../components/forms';
import { Modal, MenuButton } from '../components/overlays';
import { DataTable } from '../components/table';
import { BarChart } from '../components/charts';
import { dateTime, num, downloadCSV, ago, plural } from '../lib/format';
import { gsap, E, t, shake, useLift, reduced } from '../motion';

const CATS = [...new Set(REPORTS.map(r => r.category))];
const PIN_KEY = 'vt24:pins';
const readPins = (): string[] => { try { return JSON.parse(localStorage.getItem(PIN_KEY) || '[]'); } catch { return []; } };
const tpl = (id: string) => REPORTS.find(r => r.id === id);
function ReportsNav({ cur }: { cur: 'catalogue' | 'generated' | 'scheduled' }) { const go = useGo(); return <Tabs value={cur} onChange={k => go(k === 'catalogue' ? '/reports' : `/reports/${k}`)} tabs={[{ key: 'catalogue', label: 'Catalogue' }, { key: 'generated', label: 'Generated' }, { key: 'scheduled', label: 'Scheduled' }]} label="Reports sections" />; }

export function ReportCatalogue() {
  const go = useGo(); const [cat, setCat] = useState('All'); const [q, setQ] = useState(''); const [pins, setPins] = useState(readPins); const [closed, setClosed] = useState<string[]>([]); const [sched, setSched] = useState<ReportTemplate | null>(null);
  const togglePin = (id: string) => { const n = pins.includes(id) ? pins.filter(x => x !== id) : [...pins, id]; setPins(n); try { localStorage.setItem(PIN_KEY, JSON.stringify(n)); } catch { /* storage unavailable */ } };
  const list = REPORTS.filter(r => (cat === 'All' || r.category === cat) && (!q || `${r.title} ${r.description}`.toLowerCase().includes(q.toLowerCase())));
  const groups = [...(pins.length && cat === 'All' && !q ? [['Pinned', REPORTS.filter(r => pins.includes(r.id))] as const] : []), ...CATS.filter(c => cat === 'All' || c === cat).map(c => [c, list.filter(r => r.category === c)] as const)].filter(([, rs]) => rs.length);
  return <>
    <PageHeader title="Reports" sub={`${REPORTS.length} report templates · times in Asia/Kolkata`} actions={<span className="inwrap search-in"><Search size={16} /><input className="input input--sm" placeholder="Search reports" aria-label="Search reports" value={q} onChange={e => setQ(e.target.value)} /></span>} />
    <ReportsNav cur="catalogue" />
    <div className="hscroll"><Segmented label="Category" value={cat} onChange={setCat} options={['All', ...CATS].map(c => ({ value: c, label: c }))} /></div>
    <div className="stack" style={{ marginTop: 16 }}>{groups.length ? groups.map(([c, rs]) => { const isClosed = closed.includes(c); return <section key={c} className="stack-sm">
      <button type="button" className="row" style={{ fontWeight: 700 }} aria-expanded={!isClosed} onClick={() => setClosed(isClosed ? closed.filter(x => x !== c) : [...closed, c])}><ChevronDown size={18} style={{ transform: isClosed ? 'rotate(-90deg)' : undefined, transition: 'transform .3s' }} />{c} <span className="nav__count">{rs.length}</span></button>
      {!isClosed && <div className="grid g-3">{rs.map(r => <ReportCard key={`${c}-${r.id}`} r={r} pinned={pins.includes(r.id)} onPin={() => togglePin(r.id)} onSchedule={() => setSched(r)} onView={() => go(`/reports/${r.id}`)} />)}</div>}
    </section>; }) : <Card><Empty icon={<FileBarChart size={22} />} title="No reports match" /></Card>}</div>
    <p className="muted" style={{ fontSize: 12, marginTop: 16 }}>Loyalty and consumer-feedback reports come in a later version. Tax reports need GST setup.</p>
    <ScheduleModal s={sched ? { template_id: sched.id } : null} onClose={() => setSched(null)} />
  </>;
}
function ReportCard({ r, pinned, onPin, onSchedule, onView }: { r: ReportTemplate; pinned: boolean; onPin: () => void; onSchedule: () => void; onView: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useLift(ref);
  return <div ref={ref} className="card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
    <div className="row row--between" style={{ alignItems: 'flex-start' }}><span className="row" style={{ alignItems: 'flex-start' }}><span className="notice__ico tone--info"><FileText size={16} /></span><span className="cell__text"><b style={{ whiteSpace: 'normal' }}>{r.title}</b><small>{r.category}</small></span></span><IconButton size="sm" label={pinned ? 'Unpin' : 'Pin'} onClick={onPin} aria-pressed={pinned}>{pinned ? <PinOff size={15} /> : <Pin size={15} />}</IconButton></div>
    <p className="muted" style={{ fontSize: 13, minHeight: 36 }}>{r.description}</p>
    <div className="row row--wrap">{r.needs === 'tax' && <Pill tone="warn">Needs tax setup</Pill>}{r.needs === 'machine' && <Pill tone="info">Pick machines</Pill>}<span className="grow" />{can('reports.schedule') && <Button size="sm" variant="ghost" icon={<CalendarClock size={15} />} onClick={onSchedule} disabled={r.needs === 'tax'}>Schedule</Button>}<Button size="sm" variant="soft" icon={<Eye size={15} />} onClick={onView}>View</Button></div>
  </div>;
}

export function ReportView() {
  const { template = '' } = useParams(); const go = useGo(); const run = useAction(); const r = tpl(template);
  const [searchBy, setSearchBy] = useState<'none' | 'machine'>('none'); const [mids, setMids] = useState<number[]>([]); const [assigned, setAssigned] = useState(0); const [pay, setPay] = useState('all'); const [refBy, setRefBy] = useState(0);
  const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ cols: string[]; rows: (string | number)[][] } | null>(null); const out = useRef<HTMLDivElement>(null);
  useEffect(() => { setRes(null); setErr(''); setMids([]); }, [template]);
  useEffect(() => { if (res && out.current && !reduced()) gsap.fromTo(out.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: t(0.6), ease: E.outStrong }); }, [res]);
  if (!r) return <><PageHeader title="Report not found" back={{ to: '/reports', label: 'Back to overview' }} /><Empty title={`No report template “${template}”`} /></>;
  const range = presetRange(rs.preset, rs.includeToday, rs.custom);
  const request = async (e: React.MouseEvent) => {
    if (r.needs === 'tax') { setErr('Tax reports need GST setup, which is not available in this version.'); shake(e.currentTarget); return; }
    if ((r.needs === 'machine' || searchBy === 'machine') && !mids.length) { setErr('At least one machine is required.'); shake(e.currentTarget); return; }
    setErr(''); setBusy(true);
    const ids = mids.length ? mids : assigned ? all.users().find(u => u.id === assigned)!.machine_ids : [];
    if (assigned && !ids.length) { setBusy(false); setErr('This user has no machines assigned.'); return; }
    const x = await run(() => runReport(r.id, { range, machineIds: ids, payment: pay, userId: refBy || null })); setBusy(false); if (x) setRes(x);
  };
  const numIdx = res ? res.cols.findIndex((_, i) => res.rows.length > 0 && res.rows.every(row => typeof row[i] === 'number' || /^−?₹[\d,.]+$/.test(String(row[i])))) : -1;
  const lastMoney = res ? [...res.cols.keys()].reverse().find(i => res.rows.length > 0 && /^−?₹/.test(String(res.rows[0][i]))) ?? numIdx : -1;
  const toNum = (v: string | number) => (typeof v === 'number' ? v : parseFloat(String(v).replace(/[₹,−]/g, '')) * (String(v).startsWith('−') ? -1 : 1) * 100);
  const params = `${range.label} · ${mids.length ? `${plural(mids.length, 'machines')}` : 'all machines'} · ${pay === 'all' ? 'all payments' : 'UPI'}`;
  return <>
    <PageHeader title={r.title} sub={r.description} back={{ to: '/reports', label: 'Back to overview' }} crumb={r.title} actions={res && <MenuButton items={[{ label: 'Export CSV', icon: <Download size={16} />, run: () => downloadCSV(`${r.id}.csv`, [res.cols, ...res.rows]) }, { label: 'Export Excel (simulated)', icon: <Download size={16} />, run: () => run(() => requestReport(r.id, params, res.rows.length), 'Excel export queued — see Generated (simulated)') }, { label: 'Export PDF (simulated)', icon: <Download size={16} />, run: () => run(() => requestReport(r.id, params, res.rows.length), 'PDF export queued — see Generated (simulated)') }]}><Button variant="primary" icon={<Download size={16} />}>Export</Button></MenuButton>} />
    <div className="tabs" role="tablist" aria-label={`${r.category} reports`}>{REPORTS.filter(x => x.category === r.category).map(x => <button key={x.id} type="button" role="tab" aria-selected={x.id === r.id} onClick={() => go(`/reports/${x.id}`)}>{x.title}</button>)}</div>
    <Card title="Filters" sub={<span className="row" style={{ gap: 6 }}><Info size={14} />Time zone Asia/Kolkata · machines limited to your access</span>}>
      <div className="form__grid form__grid--3">
        <Field label="Search by"><Segmented label="Search by" full value={searchBy} onChange={setSearchBy} options={[{ value: 'none', label: 'None' }, { value: 'machine', label: 'Machine names / IDs / serial' }]} /></Field>
        <Field label={<>Machines{(r.needs === 'machine' || searchBy === 'machine') && <i> *</i>}</>} error={err.startsWith('At least') ? err : null}><MultiSelect value={mids} onChange={x => { setMids(x); setErr(''); }} options={machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: `${m.name} · ${m.serial_number}` }))} placeholder="All machines" /></Field>
        <Field label="Assigned user" hint="Machines assigned to this person"><Combobox value={assigned} onChange={setAssigned} options={[{ value: 0, label: 'Anyone' }, ...all.users().filter(u => u.role === 'admin' || u.role === 'refiller').map(u => ({ value: u.id, label: u.full_name, sub: label(u.role) }))]} /></Field>
        {r.filters.includes('payment') && <Field label="Payment mode"><Select value={pay} onChange={e => setPay(e.target.value)}><option value="all">All</option><option value="upi">UPI</option></Select></Field>}
        {r.filters.includes('refilled_by') && <Field label="Refilled by"><Combobox value={refBy} onChange={setRefBy} options={[{ value: 0, label: 'Any refiller' }, ...all.users().filter(u => u.role === 'refiller').map(u => ({ value: u.id, label: u.full_name }))]} /></Field>}
        <Field label="Date range"><DateRangePicker value={rs} onChange={setRs} /></Field>
      </div>
      {err && !err.startsWith('At least') && <p className="field__error" role="alert" style={{ marginTop: 10 }}>{err}</p>}
      <div className="row" style={{ marginTop: 14 }}><Button variant="primary" icon={<Play size={16} />} loading={busy} onClick={request}>Request</Button>{!res && <span className="muted" style={{ fontSize: 13 }}>Please apply a filter and request the report.</span>}</div>
    </Card>
    {res && <div ref={out} className="stack mt">
      {res.rows.length > 0 && lastMoney >= 0 && <Card title="Top 15" sub={res.cols[lastMoney]}><BarChart data={res.rows.slice(0, 15).map(row => ({ label: String(row[0]).slice(0, 10), title: String(row[0]), values: [Math.max(0, toNum(row[lastMoney]))] }))} fmt={v => (typeof res.rows[0][lastMoney] === 'number' ? num(v) : `₹${num(v / 100)}`)} height={220} /></Card>}
      <Card title={`${plural(res.rows.length, 'rows')}`} sub={params} flush><DataTable id={`report-${r.id}`} rows={res.rows} rowKey={row => res.rows.indexOf(row)} pageSize={25} cols={res.cols.map((c, i) => ({ key: String(i), label: c, render: (row: (string | number)[]) => i === 0 ? <b>{row[i]}</b> : typeof row[i] === 'number' ? num(row[i] as number) : label(String(row[i])), sort: (row: (string | number)[]) => (typeof row[i] === 'number' || /^−?₹/.test(String(row[i])) ? toNum(row[i]) : String(row[i])), num: typeof res.rows[0]?.[i] === 'number' || /^−?₹/.test(String(res.rows[0]?.[i])), optional: i === 0 ? false : undefined }))} empty={<Empty title="No data for these filters" />} /></Card>
    </div>}
  </>;
}

export function GeneratedReports() {
  const run = useAction(); const { toast } = useApp(); const go = useGo(); const { data, loading, error, reload } = useData(listGenerated);
  return <>
    <PageHeader title="Generated reports" sub="Exports requested from report views. Files are simulated in this prototype." actions={<Button icon={<RefreshCw size={16} />} onClick={reload}>Refresh</Button>} />
    <ReportsNav cur="generated" />
    <Card flush><DataTable id="generated" rows={data} loading={loading} error={error} onRetry={reload} rowKey={x => x.id} cols={[
      { key: 'id', label: 'Report ID', render: x => <b className="mono">{x.report_no}</b>, sort: x => x.report_no, optional: false },
      { key: 't', label: 'Type', render: x => tpl(x.template_id)?.title ?? x.template_id }, { key: 'p', label: 'Parameters', render: x => x.params },
      { key: 'u', label: 'User', render: x => L.user(x.requested_by)?.full_name }, { key: 'at', label: 'Added', render: x => <span title={dateTime(x.created_at)}>{ago(x.created_at)}</span>, sort: x => x.created_at },
      { key: 'rows', label: 'Rows', render: x => num(x.rows), num: true },
      { key: 's', label: 'Status', render: x => <span className="row" style={{ gap: 6 }}>{x.status === 'queued' && <span className="spin" />}<Status s={x.status} /></span>, sort: x => x.status },
      { key: 'a', label: '', render: x => <span className="row" style={{ gap: 4 }}><Button size="sm" icon={<Download size={14} />} disabled={x.status !== 'ready'} onClick={() => toast('Download is simulated — use Export CSV in the report view for real data', { tone: 'warn' })}>Download</Button><Button size="sm" variant="ghost" onClick={() => go(`/reports/${x.template_id}`)}>View</Button>{x.status === 'failed' && <Button size="sm" variant="ghost" onClick={() => run(() => requestReport(x.template_id, x.params, x.rows), 'Report re-queued')}>Retry</Button>}</span>, optional: false },
    ]} empty={<Empty title="No generated reports" />} /></Card>
    <p className="muted" style={{ fontSize: 12, marginTop: 10 }}><Sim /> Report files are not stored; status changes are simulated.</p>
  </>;
}

export function ScheduledReports() {
  const run = useAction(); const { data, loading, error, reload } = useData(listSchedules); const [edit, setEdit] = useState<Partial<ScheduledReport> | null>(null);
  return <>
    <PageHeader title="Scheduled reports" sub="Recurring reports sent by email (simulated)" actions={<><Button icon={<RefreshCw size={16} />} onClick={reload}>Refresh</Button>{can('reports.schedule') && <Button variant="primary" icon={<CalendarClock size={16} />} onClick={() => setEdit({})}>New schedule</Button>}</>} />
    <ReportsNav cur="scheduled" />
    <Card flush><DataTable id="scheduled" rows={data} loading={loading} error={error} onRetry={reload} rowKey={x => x.id} onRowClick={x => setEdit(x)} cols={[
      { key: 's', label: 'Schedule', render: x => <Pill tone="info">{label(x.schedule)}</Pill>, sort: x => x.schedule, optional: false },
      { key: 't', label: 'Report', render: x => <b>{tpl(x.template_id)?.title ?? x.template_id}</b> }, { key: 'f', label: 'File', render: x => x.file_type.toUpperCase() },
      { key: 'r', label: 'Recipients', render: x => <span className="cell__text"><b style={{ fontWeight: 500 }}>{x.recipients[0]}</b>{x.recipients.length > 1 && <small>+{x.recipients.length - 1} more</small>}</span> },
      { key: 'u', label: 'User', render: x => L.user(x.user_id)?.full_name, hideMobile: true }, { key: 'n', label: 'Next trigger', render: x => dateTime(x.next_trigger), sort: x => x.next_trigger },
      { key: 'at', label: 'Added', render: x => ago(x.created_at), hidden: true }, { key: 'st', label: 'Status', render: x => <Status s={x.status} /> },
      { key: 'm', label: '', render: x => <MenuButton items={[{ label: 'Edit', icon: <Pencil size={16} />, run: () => setEdit(x) }, { label: x.status === 'active' ? 'Disable' : 'Enable', icon: <Power size={16} />, run: () => run(() => saveSchedule({ ...x, status: x.status === 'active' ? 'disabled' : 'active' }), `Schedule ${x.status === 'active' ? 'disabled' : 'enabled'}`) }]}><IconButton size="sm" label="Schedule actions"><MoreHorizontal size={16} /></IconButton></MenuButton>, optional: false },
    ]} empty={<Empty icon={<CalendarClock size={22} />} title="No schedules" text="Schedule a report from the catalogue." />} /></Card>
    <ScheduleModal s={edit} onClose={() => setEdit(null)} />
  </>;
}

function ScheduleModal({ s, onClose }: { s: Partial<ScheduledReport> | null; onClose: () => void }) {
  const run = useAction(); const { user } = useApp();
  const [v, setV] = useState({ template_id: '', schedule: 'daily' as ScheduledReport['schedule'], file_type: 'excel' as ScheduledReport['file_type'], recipients: [] as string[], user_id: 0, status: 'active' as ScheduledReport['status'], searchBy: 'none', machines: [] as number[] });
  const [open, setOpen] = useState<string[]>(['recipients']); const [cols, setCols] = useState<string[]>([]); const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (s) { setV({ template_id: s.template_id ?? REPORTS[0].id, schedule: s.schedule ?? 'daily', file_type: s.file_type ?? 'excel', recipients: s.recipients ?? (user ? [user.email] : []), user_id: s.user_id ?? user?.id ?? 0, status: s.status ?? 'active', searchBy: 'none', machines: [] }); setOpen(['recipients']); setErr({}); setCols(['Machine', 'Orders', 'Units', 'Revenue']); } }, [s]);
  const sect = (id: string, title: string, body: React.ReactNode) => <div className="card card--tint" style={{ padding: 0 }}><button type="button" className="row row--between" style={{ width: '100%', padding: '14px 16px', fontWeight: 700 }} aria-expanded={open.includes(id)} onClick={() => setOpen(open.includes(id) ? open.filter(x => x !== id) : [...open, id])}>{title}<ChevronDown size={17} style={{ transform: open.includes(id) ? 'rotate(180deg)' : undefined, transition: 'transform .3s' }} /></button>{open.includes(id) && <div style={{ padding: '0 16px 16px' }}>{body}</div>}</div>;
  const save = async (e: React.MouseEvent) => { const x: Record<string, string> = {}; if (!v.recipients.length) x.rec = 'Add at least one email address.'; if (v.searchBy === 'machine' && !v.machines.length) x.m = 'At least one machine is required.'; setErr(x); if (Object.keys(x).length) { shake(e.currentTarget); if (x.rec && !open.includes('recipients')) setOpen([...open, 'recipients']); if (x.m && !open.includes('filters')) setOpen([...open, 'filters']); return; } if (await run(() => saveSchedule({ ...(s?.id ? { id: s.id } : {}), template_id: v.template_id, schedule: v.schedule, file_type: v.file_type, recipients: v.recipients, user_id: v.user_id, status: v.status }), s?.id ? 'Schedule updated' : 'Schedule created — emails are simulated')) onClose(); };
  return <Modal open={!!s} onClose={onClose} size="lg" title={s?.id ? 'Edit schedule' : 'Schedule report'} sub={<Sim what="Simulated email delivery" />} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{s?.id ? 'Update schedule' : 'Create schedule'}</Button></>}>
    <div className="stack">
      <div className="form__grid">
        <Field label="Report"><Combobox value={v.template_id} onChange={x => setV({ ...v, template_id: x })} options={REPORTS.filter(r => r.needs !== 'tax').map(r => ({ value: r.id, label: r.title, sub: r.category }))} /></Field>
        <Field label="Schedule type"><Segmented label="Schedule" full value={v.schedule} onChange={x => setV({ ...v, schedule: x })} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} /></Field>
        <Field label="File type"><Select value={v.file_type} onChange={e => setV({ ...v, file_type: e.target.value as 'csv' })}><option value="excel">Excel</option><option value="csv">CSV</option><option value="pdf">PDF</option></Select></Field>
        <Field label="User"><Combobox value={v.user_id} onChange={x => setV({ ...v, user_id: x })} options={all.users().filter(u => u.role !== 'refiller').map(u => ({ value: u.id, label: u.full_name, sub: label(u.role) }))} /></Field>
      </div>
      {sect('recipients', 'Recipient email addresses', <Field label="Emails" error={err.rec} hint="Press Enter after each address"><TagsInput value={v.recipients} onChange={x => { setV({ ...v, recipients: x }); setErr({ ...err, rec: '' }); }} validate={x => /^\S+@\S+\.\S+$/.test(x)} placeholder="name@company.com" /></Field>)}
      {sect('filters', 'Report filters', <div className="form__grid"><Field label="Search by"><Segmented label="Search by" full value={v.searchBy} onChange={x => setV({ ...v, searchBy: x })} options={[{ value: 'none', label: 'None' }, { value: 'machine', label: 'Machines' }]} /></Field>{v.searchBy === 'machine' && <Field label="Machines" required error={err.m}><MultiSelect value={v.machines} onChange={x => setV({ ...v, machines: x })} options={machineScope().map(m => ({ value: m.id, label: m.machine_code, sub: m.name }))} /></Field>}</div>)}
      {sect('columns', 'Manage column visibility and order', <div className="stack-sm">{['Machine', 'Orders', 'Units', 'Revenue', 'Location', 'Refunds'].map(c => <label key={c} className="colcfg__item"><Checkbox checked={cols.includes(c)} onChange={x => setCols(x ? [...cols, c] : cols.filter(y => y !== c))} label={c} />{c}</label>)}</div>)}
    </div>
  </Modal>;
}
