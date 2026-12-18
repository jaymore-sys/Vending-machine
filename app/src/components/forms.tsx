// Forms (MASTER_COMPONENTS §3): fields, money input, combobox, date range picker with presets, tags, image upload, wizard steps, useForm.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes, type MouseEvent as RMouseEvent, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Search, X, ChevronDown, Calendar, ImagePlus, Star, Trash2, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover } from './overlays';
import { Button, Checkbox } from './ui';
import { gsap, t, E, shake, press, reduced } from '../motion';
import { TODAY, MS } from '../data/db';
const DAY = MS.DAY;
import type { Range } from '../data/api';

/** A click on a field's label text or empty space makes the browser "click" the first control inside the label. That is right for
 *  one input or one dropdown, but wrong when the first control is one of several buttons (stepper −, first segmented option):
 *  those label clicks do nothing instead. Clicks on a control itself are untouched. */
function labelClick(e: RMouseEvent<HTMLLabelElement>) {
  if ((e.target as Element).closest('button, input, select, textarea, a')) return;
  const ctrls = e.currentTarget.querySelectorAll('button, input, select, textarea');
  if (ctrls.length > 1 && ctrls[0].tagName === 'BUTTON') e.preventDefault();
}
export function Field({ label, required, hint, error, children, full }: { label: ReactNode; required?: boolean; hint?: ReactNode; error?: string | null; children: ReactNode; full?: boolean }) {
  const ref = useRef<HTMLLabelElement>(null);
  useEffect(() => { if (error && ref.current && !reduced()) gsap.fromTo(ref.current.querySelector('.field__error'), { opacity: 0, y: -4 }, { opacity: 1, y: 0, duration: 0.25 }); }, [error]);
  return <label ref={ref} className={`field${full ? ' form__full' : ''}`} onClick={labelClick}><span className="field__label">{label}{required && <i> *</i>}</span>{children}{error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}</label>;
}
export const Input = ({ invalid, className = '', ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) => <input className={`input ${className}`} aria-invalid={invalid || undefined} {...p} />;
export const Select = ({ invalid, className = '', children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) => <select className={`select ${className}`} aria-invalid={invalid || undefined} {...p}>{children}</select>;
export function MoneyInput({ value, onChange, invalid, ...p }: { value: number | ''; onChange: (paise: number | '') => void; invalid?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [txt, setTxt] = useState(value === '' ? '' : (value / 100).toFixed(2));
  useEffect(() => { const cur = txt === '' ? '' : Math.round(parseFloat(txt) * 100); if (cur !== value) setTxt(value === '' ? '' : (value / 100).toFixed(2)); }, [value]);
  return <span className="inwrap"><b>₹</b><input className="input" inputMode="decimal" aria-invalid={invalid || undefined} value={txt} onChange={e => { const v = e.target.value.replace(/[^\d.]/g, ''); if (!/^\d*\.?\d{0,2}$/.test(v)) return; setTxt(v); onChange(v === '' || v === '.' ? '' : Math.round(parseFloat(v) * 100)); }} {...p} /></span>;
}
export function SearchInput({ value, onChange, placeholder = 'Search', className = 'search-in', autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; autoFocus?: boolean }) {
  const [v, setV] = useState(value); const tm = useRef(0);
  useEffect(() => setV(value), [value]);
  return <span className={`inwrap ${className}`}><Search size={16} /><input className="input input--sm" type="search" value={v} placeholder={placeholder} aria-label={placeholder} autoFocus={autoFocus} onChange={e => { setV(e.target.value); clearTimeout(tm.current); const x = e.target.value; tm.current = window.setTimeout(() => onChange(x), 200); }} style={{ paddingRight: 34 }} />{v && <button type="button" className="inwrap__clear" aria-label="Clear search" onClick={() => { setV(''); onChange(''); }}><X size={15} /></button>}</span>;
}

/** Searchable select (machines, products, users …). */
export interface Opt<V = number> { value: V; label: string; sub?: string; lead?: ReactNode }
export function Combobox<V extends string | number>({ value, onChange, options, placeholder = 'Choose…', invalid, disabled, emptyText = 'No options', compact }: { value: V | null; onChange: (v: V) => void; options: Opt<V>[]; placeholder?: string; invalid?: boolean; disabled?: boolean; emptyText?: string; compact?: boolean }) {
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [hi, setHi] = useState(0);
  const cur = options.find(o => o.value === value);
  const list = useMemo(() => { const s = q.toLowerCase(); return options.filter(o => !s || o.label.toLowerCase().includes(s) || o.sub?.toLowerCase().includes(s)).slice(0, 60); }, [q, options]);
  useEffect(() => { if (open) { setQ(''); setHi(0); } }, [open]);
  const choose = (o: Opt<V>) => { onChange(o.value); setOpen(false); el?.focus(); };
  return <>
    <button ref={setEl} type="button" className={`select${compact ? ' select--sm' : ''}`} aria-haspopup="listbox" aria-expanded={open} aria-invalid={invalid || undefined} disabled={disabled} onClick={() => setOpen(o => !o)} style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden', whiteSpace: 'nowrap' }}>{cur?.lead}<span className={`ellipsis${cur ? '' : ' muted'}`}>{cur ? cur.label : placeholder}</span></button>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} width={Math.max(260, el?.offsetWidth ?? 0)}>
      <div className="inwrap" style={{ marginBottom: 6 }}><Search size={16} /><input className="input input--sm" value={q} placeholder="Search…" aria-label="Search options" onChange={e => { setQ(e.target.value); setHi(0); }} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, list.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); } if (e.key === 'Enter' && list[hi]) { e.preventDefault(); choose(list[hi]); } }} /></div>
      <div className="combo__list" role="listbox">{list.length ? list.map((o, i) => <button key={String(o.value)} type="button" role="option" aria-selected={o.value === value} className="menu__item" style={{ height: 'auto', minHeight: 38, padding: '6px 10px', background: i === hi ? 'var(--card-3)' : undefined }} onMouseEnter={() => setHi(i)} onClick={() => choose(o)}>{o.lead}<span className="cell__text grow"><b style={{ fontWeight: 500 }}>{o.label}</b>{o.sub && <small>{o.sub}</small>}</span>{o.value === value && <Check size={15} />}</button>) : <p className="muted" style={{ padding: 14, textAlign: 'center' }}>{emptyText}</p>}</div>
    </Popover>
  </>;
}
export function MultiSelect<V extends string | number>({ value, onChange, options, placeholder = 'Choose…' }: { value: V[]; onChange: (v: V[]) => void; options: Opt<V>[]; placeholder?: string }) {
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const [q, setQ] = useState('');
  const list = options.filter(o => !q || o.label.toLowerCase().includes(q.toLowerCase()) || o.sub?.toLowerCase().includes(q.toLowerCase())).slice(0, 80);
  return <>
    <button ref={setEl} type="button" className="select" style={{ height: 'auto', minHeight: 'var(--ms-h, 42px)', padding: '6px 34px 6px 8px', display: 'flex', flexWrap: 'wrap', gap: 6, textAlign: 'left' }} onClick={() => setOpen(o => !o)} aria-haspopup="listbox">
      {value.length ? value.map(v => { const o = options.find(x => x.value === v); return <span key={String(v)} className="tag">{o?.label ?? v}<span role="button" aria-label={`Remove ${o?.label}`} onClick={e => { e.stopPropagation(); onChange(value.filter(x => x !== v)); }} style={{ display: 'grid', color: 'var(--muted)' }}><X size={13} /></span></span>; }) : <span className="muted" style={{ padding: '0 4px' }}>{placeholder}</span>}
    </button>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} width={Math.max(280, el?.offsetWidth ?? 0)}>
      <div className="inwrap" style={{ marginBottom: 6 }}><Search size={16} /><input className="input input--sm" value={q} placeholder="Search…" aria-label="Search options" onChange={e => setQ(e.target.value)} /></div>
      <div className="combo__list" role="listbox" aria-multiselectable>{list.map(o => { const on = value.includes(o.value); return <button key={String(o.value)} type="button" role="option" aria-selected={on} className="menu__item" style={{ height: 'auto', minHeight: 38, padding: '6px 10px' }} onClick={() => onChange(on ? value.filter(x => x !== o.value) : [...value, o.value])}><Checkbox checked={on} onChange={() => onChange(on ? value.filter(x => x !== o.value) : [...value, o.value])} label={o.label} /><span className="cell__text grow"><b style={{ fontWeight: 500 }}>{o.label}</b>{o.sub && <small>{o.sub}</small>}</span></button>; })}</div>
      <div className="row row--between" style={{ padding: '8px 4px 2px' }}><span className="muted" style={{ fontSize: 12 }}>{value.length} selected</span><span className="row"><Button size="sm" variant="ghost" onClick={() => onChange([])}>Clear</Button><Button size="sm" variant="primary" onClick={() => setOpen(false)}>Done</Button></span></div>
    </Popover>
  </>;
}

// ---------- Date range picker (PDF presets) ----------
export type Preset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'last_month' | 'custom';
const PRESETS: [Preset, string][] = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['month', 'This month'], ['last_month', 'Last month'], ['custom', 'Custom date']];
export function presetRange(p: Preset, includeToday = true, custom?: [number, number]): Range {
  const end = (d: number) => d + DAY - 1, t0 = TODAY, d = new Date(t0);
  const lastEnd = includeToday ? Date.now() : t0 - 1;
  switch (p) {
    case 'today': return { from: t0, to: Date.now(), label: 'Today' };
    case 'yesterday': return { from: t0 - DAY, to: t0 - 1, label: 'Yesterday' };
    case '7d': return { from: (includeToday ? t0 - 6 * DAY : t0 - 7 * DAY), to: lastEnd, label: 'Last 7 days' };
    case '30d': return { from: (includeToday ? t0 - 29 * DAY : t0 - 30 * DAY), to: lastEnd, label: 'Last 30 days' };
    case 'month': return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to: lastEnd, label: 'This month' };
    case 'last_month': { const s = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(); return { from: s, to: new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 1, label: 'Last month' }; }
    default: { const [a, b] = custom ?? [t0 - 6 * DAY, t0]; return { from: a, to: end(b), label: `${new Date(a).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(b).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` }; }
  }
}
export interface RangeState { preset: Preset; includeToday: boolean; custom?: [number, number] }
export function DateRangePicker({ value, onChange }: { value: RangeState; onChange: (v: RangeState) => void }) {
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value); const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); });
  const [pickA, setPickA] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null), dir = useRef(0);
  useEffect(() => { if (open) { setDraft(value); setPickA(null); } }, [open]);
  useLayoutEffect(() => { if (grid.current && dir.current && !reduced()) gsap.fromTo(grid.current.children, { x: dir.current * 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: E.out, stagger: 0.004 }); dir.current = 0; }, [month]);
  const r = presetRange(value.preset, value.includeToday, value.custom);
  const m = new Date(month), first = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const [ca, cb] = draft.custom ?? [0, 0];
  const pickDay = (ts: number) => { if (pickA == null) { setPickA(ts); setDraft({ ...draft, preset: 'custom', custom: [ts, ts] }); } else { const a = Math.min(pickA, ts), b = Math.max(pickA, ts); setDraft({ ...draft, preset: 'custom', custom: [a, b] }); setPickA(null); } };
  return <>
    <button ref={setEl} type="button" className="btn btn--soft" onClick={() => setOpen(o => !o)} aria-haspopup="dialog"><Calendar size={16} />{r.label}<ChevronDown size={15} /></button>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} align="end" width={560}>
      <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 10 }}>
        <div role="listbox" aria-label="Presets" style={{ display: 'grid', alignContent: 'start', gap: 2 }}>{PRESETS.map(([k, l]) => <button key={k} type="button" role="option" aria-selected={draft.preset === k} className="menu__item" style={draft.preset === k ? { background: 'var(--accent-tint)', color: 'var(--accent-text)', fontWeight: 600 } : undefined} onClick={e => { press(e.currentTarget); setDraft({ ...draft, preset: k, custom: k === 'custom' ? draft.custom ?? [TODAY - 6 * DAY, TODAY] : draft.custom }); }}>{l}</button>)}
          <label className="row" style={{ padding: '10px 10px 0', fontSize: 13, fontWeight: 500 }}><Checkbox checked={draft.includeToday} onChange={v => setDraft({ ...draft, includeToday: v })} label="Include today" />Include today</label></div>
        <div>
          <div className="row row--between" style={{ marginBottom: 6 }}><button type="button" className="ibtn ibtn--sm" aria-label="Previous month" onClick={() => { dir.current = -1; setMonth(new Date(m.getFullYear(), m.getMonth() - 1, 1).getTime()); }}><ChevronLeft size={16} /></button><b>{m.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b><button type="button" className="ibtn ibtn--sm" aria-label="Next month" onClick={() => { dir.current = 1; setMonth(new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime()); }}><ChevronRight size={16} /></button></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, fontSize: 11, color: 'var(--muted)', textAlign: 'center', fontWeight: 600 }}>{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <span key={d}>{d}</span>)}</div>
          <div ref={grid} style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginTop: 4 }}>{Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}{Array.from({ length: days }, (_, i) => { const ts = new Date(m.getFullYear(), m.getMonth(), i + 1).getTime(); const inR = draft.preset === 'custom' && ts >= ca && ts <= cb; const edge = ts === ca || ts === cb; const future = ts > TODAY; return <button key={i} type="button" disabled={future} onClick={() => pickDay(ts)} aria-pressed={inR} style={{ height: 34, borderRadius: 9, fontSize: 13, fontWeight: edge ? 700 : 500, background: edge && inR ? 'var(--accent)' : inR ? 'var(--accent-tint)' : undefined, color: edge && inR ? 'var(--on-accent)' : ts === TODAY ? 'var(--accent-text)' : undefined }}>{i + 1}</button>; })}</div>
        </div>
      </div>
      <div className="row row--between" style={{ padding: '10px 4px 2px', borderTop: '1px solid var(--line)', marginTop: 10 }}><span className="muted" style={{ fontSize: 12 }}>{presetRange(draft.preset, draft.includeToday, draft.custom).label} · Asia/Kolkata</span><span className="row"><Button size="sm" onClick={() => setOpen(false)}>Cancel</Button><Button size="sm" variant="primary" onClick={() => { onChange(draft); setOpen(false); }}>OK</Button></span></div>
    </Popover>
  </>;
}

export function TagsInput({ value, onChange, placeholder = 'Type and press Enter', validate }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; validate?: (s: string) => boolean }) {
  const [q, setQ] = useState(''); const [bad, setBad] = useState(false);
  const add = () => { const s = q.trim().replace(/,$/, ''); if (!s) return; if (validate && !validate(s)) { setBad(true); return; } if (!value.includes(s)) onChange([...value, s]); setQ(''); };
  return <div className="input" style={{ height: 'auto', minHeight: 42, display: 'flex', flexWrap: 'wrap', gap: 6, padding: 6, alignItems: 'center' }} aria-invalid={bad || undefined}>{value.map(v => <span key={v} className="tag">{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter(x => x !== v))}><X size={13} /></button></span>)}<input value={q} placeholder={value.length ? '' : placeholder} aria-label={placeholder} onChange={e => { setQ(e.target.value); setBad(false); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } if (e.key === 'Backspace' && !q && value.length) onChange(value.slice(0, -1)); }} onBlur={add} style={{ flex: 1, minWidth: 120, border: 0, background: 'none', outline: 'none', height: 28 }} /></div>;
}

/** Downscale to ≤ 640 px WebP so images fit in browser storage (ponytail: real storage is backend work). */
async function shrink(f: File) { const bmp = await createImageBitmap(f); const k = Math.min(1, 640 / Math.max(bmp.width, bmp.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) }); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.82); }
/** Image upload — validates type by file content (magic bytes) and ≤ 5 MB (WF §5). Storage is simulated (object URL). */
export interface UploadImage { id: number; url: string; is_primary: boolean; status: 'active' | 'deleted'; uploaded_at: string }
export function ImageUpload({ value, onChange }: { value: UploadImage[]; onChange: (v: UploadImage[]) => void }) {
  const [drag, setDrag] = useState(false); const [err, setErr] = useState(''); const input = useRef<HTMLInputElement>(null); const grid = useRef<HTMLDivElement>(null);
  const sniff = async (f: File) => { const b = new Uint8Array(await f.slice(0, 12).arrayBuffer()); const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return h.startsWith('ffd8ff') || h.startsWith('89504e47') || (h.startsWith('52494646') && h.slice(16, 24) === '57454250'); };
  const add = async (files: FileList | null) => {
    if (!files) return; setErr(''); const next = [...value];
    for (const f of Array.from(files)) { if (f.size > 5 * 1024 * 1024) { setErr(`${f.name} is larger than 5 MB.`); continue; } if (!(await sniff(f))) { setErr(`${f.name} isn't a real JPG, PNG or WebP image.`); continue; } next.push({ id: Date.now() + Math.random(), url: await shrink(f), is_primary: !next.some(i => i.is_primary && i.status === 'active'), status: 'active', uploaded_at: new Date().toISOString() }); }
    onChange(next);
    requestAnimationFrame(() => { const items = grid.current?.querySelectorAll('.upload-item'); const last = items?.[items.length - 1]; if (last && !reduced()) gsap.fromTo(last, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' }); });
  };
  const active = value.filter(i => i.status === 'active');
  return <div className="stack-sm">
    <div className={`upload${drag ? ' is-drag' : ''}`} role="button" tabIndex={0} onClick={() => input.current?.click()} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && input.current?.click()} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
      <ImagePlus size={22} /><b style={{ color: 'var(--ink)' }}>Drop images or click to upload</b><span style={{ fontSize: 12 }}>JPG, PNG or WebP · up to 5 MB · checked by file content</span>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
    </div>
    {err && <span className="field__error" role="alert">{err}</span>}
    {active.length > 0 && <div ref={grid} className="upload-grid">{active.map(im => <div key={im.id} className="upload-item"><img src={im.url} alt="" />{im.is_primary && <span className="pill pill--accent">Primary</span>}<div className="upload-item__tools">{!im.is_primary && <button type="button" aria-label="Set as primary" title="Set as primary" onClick={() => onChange(value.map(x => ({ ...x, is_primary: x.id === im.id })))}><Star size={13} /></button>}<button type="button" aria-label="Remove image" title="Remove (kept inactive 30 days)" onClick={() => { const rest = value.map(x => (x.id === im.id ? { ...x, status: 'deleted' as const, is_primary: false } : x)); if (im.is_primary) { const n = rest.find(x => x.status === 'active'); if (n) n.is_primary = true; } onChange(rest); }}><Trash2 size={13} /></button></div></div>)}</div>}
  </div>;
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  const ref = useRef<HTMLOListElement>(null), prev = useRef(current);
  useLayoutEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>('.steps__fill').forEach((el, i) => gsap.to(el, { scaleX: i < current ? 1 : 0, duration: t(prev.current === current ? 0.9 : 0.6), delay: t(prev.current === current ? 0.2 + i * 0.12 : 0), ease: E.outStrong }));
    if (prev.current !== current) { const d = ref.current?.querySelectorAll('.steps__dot')[current]; if (d && !reduced()) gsap.fromTo(d, { scale: 0.5 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', clearProps: 'transform' }); }
    prev.current = current;
  }, [current]);
  return <ol ref={ref} className="steps" aria-label="Progress">{steps.map((s, i) => <li key={s} className={i < current ? 'is-done' : i === current ? 'is-now' : ''} aria-current={i === current ? 'step' : undefined}><span className="steps__dot">{i < current ? <Check size={13} strokeWidth={3} /> : i + 1}</span>{i < steps.length - 1 && <span className="steps__bar"><i className="steps__fill" style={{ transform: 'scaleX(0)' }} /></span>}<small>{s}</small></li>)}</ol>;
}

/** Minimal form state + validation with shake on the first invalid field (M25). */
export function useForm<V extends Record<string, unknown>>(initial: V, validate: (v: V) => Partial<Record<keyof V, string>>) {
  const [values, setValues] = useState<V>(initial); const [errors, setErrors] = useState<Partial<Record<keyof V, string>>>({}); const [dirty, setDirty] = useState(false);
  const root = useRef<HTMLFormElement>(null);
  const set = <K extends keyof V>(k: K, v: V[K]) => { setValues(s => ({ ...s, [k]: v })); setDirty(true); setErrors(e => ({ ...e, [k]: undefined })); };
  const check = () => { const e = validate(values); setErrors(e); const bad = Object.keys(e).filter(k => e[k as keyof V]); if (bad.length) { requestAnimationFrame(() => { const el = root.current?.querySelector<HTMLElement>('[aria-invalid=true]'); el?.focus(); shake(el?.closest('.field') ?? el); }); return false; } return true; };
  return { values, set, setValues, errors, setErrors, check, dirty, setDirty, root };
}
