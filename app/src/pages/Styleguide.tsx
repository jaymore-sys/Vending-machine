// Living styleguide (/__styleguide): tokens, components and motion in one place for review. Not in the sidebar.
import { useState } from 'react';
import { Plus, Bell, Cpu, Trash2, Sparkles, Compass } from 'lucide-react';
import { useApp } from '../state/app';
import { PageHeader, Card, Tabs, Kpi, useGo } from '../components/layout';
import { Button, IconButton, Pill, Status, Badge, Delta, LiveDot, Avatar, Thumb, Sim, Switch, Checkbox, Segmented, Chips, Stepper, Meter, Skel, Empty, CopyField, Countdown } from '../components/ui';
import { Field, Input, Select, MoneyInput, SearchInput, Combobox, MultiSelect, DateRangePicker, TagsInput, Steps, type RangeState } from '../components/forms';
import { Modal, Drawer } from '../components/overlays';
import { BarChart, LineChart, Donut, Ring, SegBar, Heatmap, Sparkline } from '../components/charts';
import { inr, num } from '../lib/format';
import { shake, floatUp } from '../motion';

const TOKENS = ['--bg', '--side', '--panel', '--card', '--card-2', '--ink', '--ink-2', '--muted', '--line', '--accent', '--highlight', '--primary-btn', '--good', '--warn', '--bad', '--info', '--s1', '--s2', '--s3', '--s4', '--s5', '--s6'];

export function Styleguide() {
  const { toast, confirm } = useApp(); const [tab, setTab] = useState<'a' | 'b' | 'c'>('a'); const [sw, setSw] = useState(true); const [ck, setCk] = useState(false); const [seg, setSeg] = useState<'d' | 'w' | 'm'>('w'); const [chips, setChips] = useState<string[]>(['a']); const [st, setSt] = useState(3);
  const [money, setMoney] = useState<number | ''>(4500); const [q, setQ] = useState(''); const [cb, setCb] = useState<number | null>(1); const [ms, setMs] = useState<number[]>([1]); const [rs, setRs] = useState<RangeState>({ preset: '7d', includeToday: true }); const [tags, setTags] = useState(['ops@example.com']); const [step, setStep] = useState(1);
  const [modal, setModal] = useState(false); const [drawer, setDrawer] = useState(false);
  const opts = [1, 2, 3, 4].map(i => ({ value: i, label: `Option ${i}`, sub: `Detail ${i}` }));
  return <>
    <PageHeader title="Styleguide" sub="Tokens, components and motion of the VendTech24 design language (temporary branding)" />
    <div className="stack">
      <Card title="Colour tokens" sub="Switch theme from the top bar to compare light and dark"><div className="grid g-4">{TOKENS.map(t => <div key={t} className="row"><span className="styleguide-swatch" style={{ background: `var(${t})` }} /><span className="mono" style={{ fontSize: 12 }}>{t}</span></div>)}</div></Card>
      <Card title="Buttons"><div className="row row--wrap"><Button variant="primary" icon={<Plus size={16} />}>Primary</Button><Button variant="accent">Accent</Button><Button>Default</Button><Button variant="soft">Soft</Button><Button variant="ghost">Ghost</Button><Button variant="danger" icon={<Trash2 size={16} />}>Danger</Button><Button variant="danger-fill">Danger fill</Button><Button variant="link">Link</Button><Button loading>Loading</Button><Button disabled>Disabled</Button><Button size="sm">Small</Button><Button size="lg">Large</Button><IconButton variant="ring" label="Bell" badge={3}><Bell size={18} /></IconButton><IconButton variant="sq" label="Machine"><Cpu size={18} /></IconButton></div></Card>
      <Card title="Status & identity"><div className="row row--wrap"><Pill tone="good">Good</Pill><Pill tone="warn">Warn</Pill><Pill tone="bad">Bad</Pill><Pill tone="info">Info</Pill><Pill tone="accent">Accent</Pill><Pill>Plain</Pill><Status s="out_of_service" /><Badge>12</Badge><Badge tone="accent">New</Badge><Delta now={120} prev={100} /><Delta now={80} prev={100} /><LiveDot /><LiveDot tone="off" /><Avatar name="Aarav Sharma" /><Avatar name="Riya Kulkarni" tint={2} size="lg" /><Thumb color="#c8102e" name="Coca Cola" /><Sim /></div></Card>
      <Card title="Controls"><div className="row row--wrap" style={{ gap: 18 }}><Switch checked={sw} onChange={setSw} label="Switch" /><Checkbox checked={ck} onChange={setCk} label="Checkbox" /><Segmented label="Period" value={seg} onChange={setSeg} options={[{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week' }, { value: 'm', label: 'Month' }]} /><Chips multi value={chips} onChange={setChips} options={[{ value: 'a', label: 'Snacks', count: 12 }, { value: 'b', label: 'Drinks', count: 8 }]} /><Stepper value={st} onChange={setSt} label="Stepper" /><div style={{ width: 160 }}><Meter value={0.62} tone="good" label="Meter" /></div><CopyField value="482913" label="PIN" /><Countdown to={new Date(Date.now() + 36e5).toISOString()} total={2 * 36e5} /></div></Card>
      <Card title="Forms"><div className="form__grid form__grid--3">
        <Field label="Input" required hint="Hint text"><Input placeholder="Type here" /></Field><Field label="Invalid" error="This field has an error."><Input invalid defaultValue="Bad value" /></Field><Field label="Select"><Select><option>One</option><option>Two</option></Select></Field>
        <Field label="Money"><MoneyInput value={money} onChange={setMoney} /></Field><Field label="Search"><SearchInput value={q} onChange={setQ} /></Field><Field label="Combobox"><Combobox value={cb} onChange={setCb} options={opts} /></Field>
        <Field label="Multi-select"><MultiSelect value={ms} onChange={setMs} options={opts} /></Field><Field label="Date range"><DateRangePicker value={rs} onChange={setRs} /></Field><Field label="Tags"><TagsInput value={tags} onChange={setTags} validate={x => x.includes('@')} /></Field>
      </div><div style={{ marginTop: 16 }}><Steps steps={['Machine', 'Slots', 'Review']} current={step} /><div className="row" style={{ marginTop: 10 }}><Button size="sm" onClick={() => setStep(Math.max(0, step - 1))}>Back</Button><Button size="sm" onClick={() => setStep(Math.min(2, step + 1))}>Next</Button></div></div></Card>
      <Card title="Tabs & overlays"><Tabs value={tab} onChange={setTab} tabs={[{ key: 'a', label: 'Overview', count: 4 }, { key: 'b', label: 'Details' }, { key: 'c', label: 'Activity' }]} /><div className="row row--wrap"><Button onClick={e => setModal(!!e)}>Modal</Button><Button onClick={() => setDrawer(true)}>Drawer</Button><Button onClick={() => toast('Saved')}>Toast</Button><Button onClick={() => toast('Something failed', { tone: 'bad' })}>Error toast</Button><Button onClick={() => confirm({ title: 'Delete this?', danger: true, confirmLabel: 'Delete', reason: { label: 'Reason', required: true } })}>Confirm with reason</Button><Button onClick={e => shake(e.currentTarget)}>Shake</Button><Button onClick={e => floatUp(e.currentTarget, '+3')}>Float up</Button></div></Card>
      <div className="grid g-4"><Kpi featured label="Featured KPI" value={1234567} fmt={v => inr(v, false)} prev={1100000} spark={[3, 5, 4, 7, 6, 8, 9]} /><Kpi label="KPI" value={1990} fmt={num} prev={2100} spark={[9, 7, 8, 6, 7, 5, 6]} /><Card title="Ring"><Ring value={0.72} label="Fill"><b>72%</b></Ring></Card><Card title="Sparkline"><Sparkline values={[2, 6, 3, 8, 5, 9]} /></Card></div>
      <div className="grid g-2"><Card title="Bar chart"><BarChart data={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, i) => ({ label: l, values: [3000 + i * 700, 1200 + i * 200] }))} names={['UPI', 'Refunds']} fmt={v => inr(v, false)} height={200} /></Card><Card title="Line chart"><LineChart labels={['1', '2', '3', '4', '5', '6', '7']} fmt={num} height={200} series={[{ name: 'This', values: [4, 6, 5, 8, 7, 9, 11] }, { name: 'Prev', values: [3, 5, 6, 6, 7, 6, 8], dashed: true, color: 'var(--muted)' }]} /></Card></div>
      <div className="grid g-3"><Card title="Donut"><Donut fmt={num} parts={[{ label: 'Success', value: 97 }, { label: 'Failed', value: 3, color: 'var(--bad)' }]} size={120} /></Card><Card title="Segment bar"><SegBar parts={[{ label: 'OK', value: 30, color: 'var(--good)' }, { label: 'Low', value: 6, color: 'var(--warn)' }, { label: 'Empty', value: 2, color: 'var(--bad)' }]} /></Card><Card title="Heatmap"><Heatmap values={Array.from({ length: 24 }, (_, h) => Math.round(10 + 40 * Math.sin((h - 6) / 4) ** 2))} fmt={num} /></Card></div>
      <Card title="Loading & empty"><div className="grid g-3"><div className="stack-sm"><Skel w="60%" /><Skel /><Skel w="80%" /></div><Empty icon={<Sparkles size={22} />} title="Empty state" text="With a short explanation." action={<Button size="sm">Action</Button>} /><Empty title="Default empty" /></div></Card>
    </div>
    <Modal open={modal} onClose={() => setModal(false)} title="Modal" sub="Origin-aware scale; bottom sheet on phones" foot={<Button variant="primary" onClick={() => setModal(false)}>Done</Button>}><p>Modal body.</p></Modal>
    <Drawer open={drawer} onClose={() => setDrawer(false)} title="Drawer" sub="Slides from the right with staggered content"><div className="stack">{[1, 2, 3].map(i => <Card key={i} title={`Section ${i}`}><p className="muted">Content</p></Card>)}</div></Drawer>
  </>;
}

export function NotFound() {
  const go = useGo();
  return <Card><Empty icon={<Compass size={22} />} title="Page not found" text="The link may be old or mistyped." action={<Button variant="primary" onClick={() => go('/')}>Go home</Button>} /></Card>;
}
