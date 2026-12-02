// Core UI kit (MASTER_COMPONENTS §2). Tokens only; motion via ../motion.
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Copy, Inbox, RefreshCw, TriangleAlert, ArrowUp, ArrowDown, Minus, Plus } from 'lucide-react';
import { pop, press, slideIndicator, countTo, gsap, t as T, E, reduced } from '../motion';
import { initials } from '../lib/format';

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'accent' | 'plain';

// ---------- Button ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'accent' | 'ghost' | 'soft' | 'danger' | 'danger-fill' | 'link'; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode; iconRight?: ReactNode; loading?: boolean; block?: boolean };
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'default', size = 'md', icon, iconRight, loading, block, className = '', children, onClick, disabled, type = 'button', ...rest }, ref) {
  const cls = ['btn', variant !== 'default' && `btn--${variant}`, size !== 'md' && `btn--${size}`, block && 'btn--block', className].filter(Boolean).join(' ');
  return <button ref={ref} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} onClick={e => { if (icon) pop(e.currentTarget); onClick?.(e); }} {...rest}>{loading ? <span className="spin" aria-hidden /> : icon}{children}{iconRight}</button>;
});
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: 'ring' | 'sq' | 'plain'; size?: 'sm' | 'xs'; badge?: number | string; tip?: boolean }>(function IconButton({ label, variant = 'plain', size, badge, tip = true, className = '', children, onClick, ...rest }, ref) {
  return <button ref={ref} type="button" aria-label={label} data-tip={tip ? label : undefined} className={['ibtn', variant !== 'plain' && `ibtn--${variant}`, size && `ibtn--${size}`, className].filter(Boolean).join(' ')} onClick={e => { pop(e.currentTarget); onClick?.(e); }} {...rest}>{children}{badge ? <span className="ibtn__badge">{badge}</span> : null}</button>;
});

// ---------- status ----------
export const Pill = ({ tone = 'plain', children, title }: { tone?: Tone; children: ReactNode; title?: string }) => <span className={`pill pill--${tone}`} title={title}>{children}</span>;
const STATUS_TONE: Record<string, Tone> = {
  active: 'good', online: 'good', ok: 'good', completed: 'good', captured: 'good', processed: 'good', approved: 'good', installed: 'good', received: 'good', matched: 'good', resolved: 'good', released: 'good', done: 'good', ready: 'good', dispensed: 'good', success: 'good', used: 'plain',
  new: 'info', paid: 'info', dispensing: 'info', issued: 'info', delivered: 'info', refunded: 'info', downloading: 'info', queued: 'info', acknowledged: 'info', draft: 'plain',
  maintenance: 'warn', in_progress: 'warn', pending: 'warn', blocked: 'warn', partially_completed: 'warn', paused: 'warn', unknown: 'warn', warning: 'warn', low: 'warn',
  out_of_service: 'bad', offline: 'bad', faulty: 'bad', failed: 'bad', rejected: 'bad', mismatch: 'bad', critical: 'bad', stuck: 'bad', rolled_back: 'bad', withdrawn: 'bad', open: 'bad', expired: 'plain', cancelled: 'plain', retired: 'plain', inactive: 'plain', revoked: 'plain', planned: 'plain', created: 'plain', awaiting_payment: 'plain', info: 'info', disabled: 'plain',
};
export const toneOf = (s: string): Tone => STATUS_TONE[s] ?? 'plain';
export const label = (s: string) => ({ out_of_service: 'Out of service', in_progress: 'In progress', partially_completed: 'Partly completed', awaiting_payment: 'Awaiting payment', rolled_back: 'Rolled back', unknown_reviewed: 'Unknown (reviewed)', payment_after_expiry: 'Paid after expiry', machine_offline: 'Machine offline', slot_blocked: 'Slot blocked', low_stock: 'Low stock', expiry_near: 'Expiry near', payment_mismatch: 'Payment mismatch', refund_failed: 'Refund failed', unknown_dispense: 'Unknown dispense', warehouse_manager: 'Warehouse manager', count_mismatch: 'Count mismatch', kiosk_exit: 'Kiosk exit', refiller_pin: 'Refiller PIN', access_code: 'Access code' } as Record<string, string>)[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
export const Status = ({ s }: { s: string }) => <Pill tone={toneOf(s)}>{label(s)}</Pill>;
export const Badge = ({ children, tone }: { children: ReactNode; tone?: 'accent' | 'bad' }) => <span className={`badge${tone ? ` badge--${tone}` : ''}`}>{children}</span>;
export function Delta({ now, prev, invert = false }: { now: number; prev: number; invert?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const d = prev ? (now - prev) / Math.abs(prev) : 0, up = d > 0.0005, down = d < -0.0005;
  if (!prev) return now ? <span className="delta delta--flat" title="Nothing in the previous period to compare">New</span> : null;
  useEffect(() => { if (ref.current && !reduced()) gsap.fromTo(ref.current, { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2.5)', clearProps: 'transform,opacity' }); }, [now, prev]);
  const good = invert ? down : up, cls = up || down ? (good ? 'delta--up' : 'delta--down') : 'delta--flat';
  return <span ref={ref} className={`delta ${cls}`} aria-label={`${(d * 100).toFixed(1)}% vs previous period`}>{up ? <ArrowUp size={11} strokeWidth={2.6} /> : down ? <ArrowDown size={11} strokeWidth={2.6} /> : <Minus size={11} />}{Math.abs(d * 100).toFixed(1)}%</span>;
}
export const LiveDot = ({ tone = 'good', pulse = true }: { tone?: 'good' | 'off' | 'warn' | 'muted'; pulse?: boolean }) => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (!pulse || tone !== 'good' || reduced() || !ref.current) return; const tw = gsap.fromTo(ref.current, { scale: 1, opacity: 0.5 }, { scale: 2.4, opacity: 0, duration: 1.8, repeat: -1, ease: 'power2.out' }); return () => { tw.kill(); }; }, [pulse, tone]);
  return <span className={`livedot${tone !== 'good' ? ` livedot--${tone}` : ''}`} aria-hidden><i ref={ref} /></span>;
};
export const Avatar = ({ name, tint = 0, size }: { name: string; tint?: number; size?: 'sm' | 'lg' }) => <span className={`av av--t${tint % 5}${size ? ` av--${size}` : ''}`} aria-hidden>{initials(name)}</span>;
export const Thumb = ({ color, name, size, src }: { color: string; name: string; size?: 'sm' | 'lg'; src?: string }) => <span className={`thumb${size ? ` thumb--${size}` : ''}`} style={{ background: src ? undefined : `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 70%, #000))` }} aria-hidden>{src ? <img src={src} alt="" width="100%" height="100%" style={{ objectFit: 'cover' }} /> : initials(name)}</span>;
export const Sim = ({ what = 'Simulated' }: { what?: string }) => <span className="sim" title="Simulated in this prototype — no real device, gateway or email is contacted">{what}</span>;

// ---------- controls ----------
export function Switch({ checked, onChange, label: l, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={l} className="switch" disabled={disabled} onClick={() => onChange(!checked)}><i /></button>;
}
export function Checkbox({ checked, onChange, label: l, mixed }: { checked: boolean; onChange: (v: boolean) => void; label: string; mixed?: boolean }) {
  return <button type="button" role="checkbox" aria-checked={mixed ? 'mixed' : checked} aria-label={l} className="check" onClick={e => { e.stopPropagation(); onChange(!checked); pop(e.currentTarget); }}>{mixed ? <Minus size={13} strokeWidth={3} /> : <Check size={13} strokeWidth={3} />}</button>;
}
export function Segmented<V extends string>({ value, onChange, options, label: l, full }: { value: V; onChange: (v: V) => void; options: { value: V; label: ReactNode }[]; label: string; full?: boolean }) {
  const thumb = useRef<HTMLSpanElement>(null), wrap = useRef<HTMLDivElement>(null), first = useRef(true);
  useLayoutEffect(() => { const el = wrap.current?.querySelector<HTMLElement>('[aria-checked=true]'); slideIndicator(thumb.current, el ?? null, 9, { animate: !first.current }); first.current = false; }, [value]);
  useEffect(() => { const ro = new ResizeObserver(() => slideIndicator(thumb.current, wrap.current?.querySelector<HTMLElement>('[aria-checked=true]') ?? null, 9, { animate: false })); if (wrap.current) ro.observe(wrap.current); return () => ro.disconnect(); }, []);
  const key = (e: React.KeyboardEvent, i: number) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = options[(i + d + options.length) % options.length]; onChange(n.value); (wrap.current?.querySelectorAll('button')[(i + d + options.length) % options.length] as HTMLElement)?.focus(); };
  return <div ref={wrap} className="seg" role="radiogroup" aria-label={l} style={full ? { width: '100%' } : undefined}><span ref={thumb} className="seg__thumb" />{options.map((o, i) => <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} style={full ? { flex: 1, justifyContent: 'center' } : undefined} onKeyDown={e => key(e, i)} onClick={e => { press(e.currentTarget); onChange(o.value); }}>{o.label}</button>)}</div>;
}
export function Chips<V extends string>({ value, onChange, options, multi }: { value: V[]; onChange: (v: V[]) => void; options: { value: V; label: ReactNode; count?: number }[]; multi?: boolean }) {
  return <div className="chips" role="group">{options.map(o => { const on = value.includes(o.value); return <button key={o.value} type="button" className="chip" aria-pressed={on} onClick={e => { press(e.currentTarget); onChange(multi ? (on ? value.filter(x => x !== o.value) : [...value, o.value]) : [o.value]); }}>{o.label}{o.count != null && <span>{o.count}</span>}</button>; })}</div>;
}
export function Stepper({ value, onChange, min = 0, max = 999, label: l }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const out = useRef<HTMLOutputElement>(null), prev = useRef(value);
  useLayoutEffect(() => { if (prev.current !== value && out.current && !reduced()) gsap.fromTo(out.current, { yPercent: value > prev.current ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform,opacity' }); prev.current = value; }, [value]);
  return <span className="stepper" role="group" aria-label={l}><button type="button" aria-label={`Decrease ${l}`} disabled={value <= min} onClick={e => { pop(e.currentTarget); onChange(Math.max(min, value - 1)); }}><Minus size={15} /></button><output ref={out}>{value}</output><button type="button" aria-label={`Increase ${l}`} disabled={value >= max} onClick={e => { pop(e.currentTarget); onChange(Math.min(max, value + 1)); }}><Plus size={15} /></button></span>;
}
export function Meter({ value, tone, label: l }: { value: number; tone?: 'good' | 'warn' | 'bad' | 'info'; label?: string }) {
  const ref = useRef<HTMLElement>(null), v = Math.max(0, Math.min(1, value || 0));
  useEffect(() => { gsap.to(ref.current, { scaleX: v, duration: T(1), ease: E.outStrong, delay: T(0.15) }); }, [v]);
  return <span className={`meter${tone ? ` meter--${tone}` : ''}`} role="meter" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={l}><i ref={ref} style={{ transform: 'scaleX(0)' }} /></span>;
}
export const fillTone = (f: number): 'good' | 'warn' | 'bad' => (f <= 0 ? 'bad' : f < 0.25 ? 'warn' : 'good');
export function Count({ value, fmt, className }: { value: number; fmt: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { countTo(ref.current, value, fmt); }, [value, fmt]);
  return <span ref={ref} className={className}>{fmt(0)}</span>;
}

// ---------- skeleton / empty / error ----------
export const Skel = ({ w = '100%', h = 14, r }: { w?: string | number; h?: number; r?: number }) => <span className="skel" style={{ display: 'block', width: w, height: h, borderRadius: r }} aria-hidden />;
export function SkelCard({ rows = 4, chart }: { rows?: number; chart?: boolean }) {
  return <div className="card" aria-busy="true" aria-label="Loading"><Skel w="40%" h={16} /><div style={{ height: 14 }} />{chart ? <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 180 }}>{[60, 80, 45, 90, 70, 55, 85].map((h, i) => <Skel key={i} w="100%" h={h * 1.8} r={8} />)}</div> : <div className="stack-sm">{Array.from({ length: rows }, (_, i) => <Skel key={i} h={rows > 4 ? 36 : 14} w={rows > 4 ? '100%' : `${90 - i * 12}%`} />)}</div>}</div>;
}
export const SkelKpis = ({ n = 4 }: { n?: number }) => <div className="grid g-4">{Array.from({ length: n }, (_, i) => <div key={i} className="card kpi" aria-hidden><Skel w="50%" /><Skel w="70%" h={26} /><Skel w="40%" h={10} /></div>)}</div>;
export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current && !reduced()) gsap.fromTo(ref.current.firstChild, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)' }); }, []);
  return <div ref={ref} className="empty"><span className="empty__icon">{icon ?? <Inbox size={22} />}</span><b>{title}</b>{text && <p>{text}</p>}{action}</div>;
}
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => <div className="empty empty--bad" role="alert"><span className="empty__icon"><TriangleAlert size={22} /></span><b>Couldn't load this</b><p>{message}</p>{onRetry && <Button size="sm" icon={<RefreshCw size={15} />} onClick={onRetry}>Try again</Button>}</div>;

// ---------- misc ----------
export function CopyField({ value, label: l, mono = true }: { value: string; label: string; mono?: boolean }) {
  const [done, setDone] = useState(false);
  return <span className="row" style={{ gap: 6 }}><span className={mono ? 'mono' : ''}>{value}</span><IconButton size="xs" label={done ? 'Copied' : `Copy ${l}`} onClick={() => { navigator.clipboard?.writeText(value).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 1400); }}>{done ? <Check size={15} /> : <Copy size={15} />}</IconButton></span>;
}
export function Countdown({ to, total }: { to: string; total: number }) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Date.parse(to) - n), frac = total ? left / total : 0, r = 15, c = 2 * Math.PI * r;
  const h = Math.floor(left / 36e5), m = Math.floor((left % 36e5) / 6e4), s = Math.floor((left % 6e4) / 1000);
  return <span className="row" style={{ gap: 8 }}><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden><circle cx="18" cy="18" r={r} fill="none" stroke="var(--card-2)" strokeWidth="4" /><circle cx="18" cy="18" r={r} fill="none" stroke={frac < 0.2 ? 'var(--bad)' : 'var(--accent)'} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 18 18)" /></svg><span className={left ? '' : 'bad'}>{left ? `${h ? `${h}h ` : ''}${m}m ${String(s).padStart(2, '0')}s left` : 'Expired'}</span></span>;
}
export const KV = ({ rows }: { rows: [ReactNode, ReactNode][] }) => <dl className="kv">{rows.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
