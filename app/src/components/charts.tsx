// Charts (MASTER_COMPONENTS §5): hand-built SVG/CSS, GSAP motion (C1–C8), text alternatives on every chart.
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Plus, Minus, LocateFixed } from 'lucide-react';
import { gsap, t, E, drawPath, reduced } from '../motion';
import dots from '../data/india-dots.json';

const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s3)'];
export const seriesColor = (i: number) => SERIES[i % SERIES.length];
const summary = (labels: string[], vals: number[], fmt: (n: number) => string) => { if (!vals.length) return 'No data'; const mx = vals.indexOf(Math.max(...vals)), mn = vals.indexOf(Math.min(...vals)); return `Highest ${labels[mx]} ${fmt(vals[mx])}; lowest ${labels[mn]} ${fmt(vals[mn])}; total ${fmt(vals.reduce((a, b) => a + b, 0))}.`; };

/** Tooltip that follows a point inside a .chart container (C2 knob tooltip). */
function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const show = (x: number, y: number) => { const el = ref.current; if (!el) return; const w = el.parentElement!.clientWidth, tw = el.offsetWidth; gsap.to(el, { x: Math.max(0, Math.min(w - tw, x - tw / 2)), y: y - el.offsetHeight - 12, opacity: 1, duration: t(0.28), ease: E.out, overwrite: 'auto' }); };
  const hide = () => gsap.to(ref.current, { opacity: 0, duration: t(0.2), overwrite: 'auto' });
  return { ref, show, hide };
}

// ---------- C1 bar chart (stack-capable) ----------
export interface BarDatum { label: string; values: number[]; title?: string }
export function BarChart({ data, fmt, height = 220, names, onPick, picked, minCol = 18 }: { data: BarDatum[]; fmt: (n: number) => string; height?: number; names?: string[]; onPick?: (i: number) => void; picked?: number | null; minCol?: number }) {
  const wrap = useRef<HTMLDivElement>(null); const tip = useTip(); const [hi, setHi] = useState<number | null>(null);
  const max = Math.max(1, ...data.map(d => d.values.reduce((a, b) => a + b, 0)));
  const key = data.map(d => d.values.join('+')).join('|');
  useLayoutEffect(() => { const bars = wrap.current?.querySelectorAll('.bars__bar'); if (bars?.length) gsap.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: t(1), ease: E.outStrong, stagger: { each: t(0.025), from: 'start' } }); }, [key]);
  const enter = (i: number, el: HTMLElement) => { setHi(i); const r = el.getBoundingClientRect(), p = wrap.current!.getBoundingClientRect(); const tot = data[i].values.reduce((a, b) => a + b, 0); tip.show(r.left - p.left + r.width / 2, r.top - p.top + r.height * (1 - tot / max)); };
  const d = hi != null ? data[hi] : null;
  return <div ref={wrap} className="chart" style={{ height }} role="img" aria-label={summary(data.map(x => x.title ?? x.label), data.map(x => x.values.reduce((a, b) => a + b, 0)), fmt)}>
    <div className="bars-scroll" style={{ height: '100%' }}><div className="bars" style={{ minWidth: data.length * (minCol + 6) }} onPointerLeave={() => { setHi(null); tip.hide(); }}>
      {data.map((b, i) => { const tot = b.values.reduce((a, c) => a + c, 0); let acc = 0; return <div key={i} className={`bars__col${picked === i || hi === i ? ' is-on' : ''}`} onPointerEnter={e => enter(i, e.currentTarget.querySelector('.bars__track') as HTMLElement)} onClick={() => onPick?.(i)} onFocus={e => enter(i, e.currentTarget.querySelector('.bars__track') as HTMLElement)} tabIndex={onPick ? 0 : -1} aria-label={`${b.title ?? b.label}: ${fmt(tot)}`}>
        <div className="bars__track">{b.values.length === 1 ? <i className="bars__bar" style={{ top: `${100 - (tot / max) * 100}%` }} /> : b.values.map((v, j) => { const top = 100 - ((acc + v) / max) * 100, h = (v / max) * 100; acc += v; return <i key={j} className="bars__bar" style={{ top: `${top}%`, bottom: `${100 - top - h}%`, background: seriesColor(j), borderRadius: j === b.values.length - 1 ? undefined : 2 }} />; })}</div>
        <span className="bars__lab">{b.label}</span>
      </div>; })}
    </div></div>
    <div ref={tip.ref} className="chart__tip">{d && <><small>{d.title ?? d.label}</small><b>{fmt(d.values.reduce((a, b) => a + b, 0))}</b>{d.values.length > 1 && d.values.map((v, j) => <span key={j}><em style={{ fontStyle: 'normal' }}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 3, background: seriesColor(j), marginRight: 6 }} />{names?.[j] ?? `Series ${j + 1}`}</em>{fmt(v)}</span>)}</>}</div>
  </div>;
}

// ---------- C3 line / area chart with crosshair ----------
export interface Series { name: string; values: number[]; color?: string; dashed?: boolean }
export function LineChart({ series, labels, fmt, height = 240, area = true }: { series: Series[]; labels: string[]; fmt: (n: number) => string; height?: number; area?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null); const [W, setW] = useState(640);
  useLayoutEffect(() => { const el = wrap.current; if (!el) return; const ro = new ResizeObserver(() => setW(Math.max(200, el.clientWidth))); ro.observe(el); setW(Math.max(200, el.clientWidth)); return () => ro.disconnect(); }, []);
  const H = height, P = { l: 52, r: 12, t: 12, b: 26 }; const tip = useTip(); const [hi, setHi] = useState<number | null>(null);
  const n = labels.length, max = Math.max(1, ...series.flatMap(s => s.values)) * 1.1;
  const x = (i: number) => P.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - P.l - P.r)), y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const path = (v: number[]) => v.map((p, i) => { if (!i) return `M${x(0)},${y(p)}`; const x0 = x(i - 1), x1 = x(i), cx = (x0 + x1) / 2; return `C${cx},${y(v[i - 1])} ${cx},${y(p)} ${x1},${y(p)}`; }).join('');
  const key = series.map(s => s.values.join(',')).join('|');
  useLayoutEffect(() => { svg.current?.querySelectorAll<SVGPathElement>('.ln').forEach((p, i) => drawPath(p, 0.15 + i * 0.12)); const a = svg.current?.querySelectorAll('.ar'); if (a?.length && !reduced()) gsap.fromTo(a, { opacity: 0 }, { opacity: 1, duration: 0.9, delay: 0.5, ease: E.soft }); }, [key]);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => max * f);
  const move = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; const i = Math.max(0, Math.min(n - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1)))); setHi(i); const top = Math.min(...series.map(s => y(s.values[i] ?? 0))); tip.show((x(i) / W) * r.width, (top / H) * r.height); };
  const every = Math.ceil(n / 8);
  return <div ref={wrap} className="chart" style={{ height }} role="img" aria-label={series.map(s => `${s.name}: ${summary(labels, s.values, fmt)}`).join(' ')}>
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerLeave={() => { setHi(null); tip.hide(); }}>
      <defs>{series.map((s, i) => <linearGradient key={i} id={`lg${i}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={s.color ?? seriesColor(i)} stopOpacity=".22" /><stop offset="1" stopColor={s.color ?? seriesColor(i)} stopOpacity="0" /></linearGradient>)}</defs>
      <g className="chart__grid">{ticks.map((v, i) => <line key={i} x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} />)}</g>
      <g className="chart__axis">{ticks.map((v, i) => <text key={i} x={P.l - 8} y={y(v) + 4} textAnchor="end">{fmt(v)}</text>)}</g>
      <g className="chart__x">{labels.map((l, i) => i % every === 0 || i === n - 1 ? <text key={i} x={x(i)} y={H - 6} textAnchor="middle">{l}</text> : null)}</g>
      {area && series.map((s, i) => !s.dashed && <path key={`a${i}`} className="ar" d={`${path(s.values)}L${x(n - 1)},${H - P.b}L${x(0)},${H - P.b}Z`} fill={`url(#lg${i})`} />)}
      {series.map((s, i) => <path key={i} className="ln" d={path(s.values)} fill="none" stroke={s.color ?? seriesColor(i)} strokeWidth="2.5" strokeDasharray={s.dashed ? '5 6' : undefined} vectorEffect="non-scaling-stroke" strokeLinecap="round" />)}
      {hi != null && <g><line x1={x(hi)} x2={x(hi)} y1={P.t} y2={H - P.b} stroke="var(--ink)" strokeOpacity=".25" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />{series.map((s, i) => <circle key={i} cx={x(hi)} cy={y(s.values[hi] ?? 0)} r="5" fill="var(--card)" stroke={s.color ?? seriesColor(i)} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />)}</g>}
    </svg>
    <div ref={tip.ref} className="chart__tip">{hi != null && <><small>{labels[hi]}</small>{series.map((s, i) => <span key={i}><em style={{ fontStyle: 'normal' }}>{s.name}</em><b style={{ fontSize: 13, color: 'inherit' }}>{fmt(s.values[hi] ?? 0)}</b></span>)}</>}</div>
  </div>;
}

// ---------- C4 donut + ring ----------
export function Donut({ parts, size = 170, center, fmt }: { parts: { label: string; value: number; color?: string }[]; size?: number; center?: ReactNode; fmt: (n: number) => string }) {
  const ref = useRef<SVGSVGElement>(null); const tot = parts.reduce((a, p) => a + p.value, 0) || 1; const r = 42, c = 2 * Math.PI * r, gap = parts.length > 1 ? 2.5 : 0;
  const key = parts.map(p => p.value).join();
  useLayoutEffect(() => { const arcs = ref.current?.querySelectorAll<SVGCircleElement>('circle.arc'); arcs?.forEach((a, i) => { const len = +a.dataset.len!; gsap.fromTo(a, { strokeDasharray: `0 ${c}` }, { strokeDasharray: `${len} ${c}`, duration: t(1.1), delay: t(0.15 + i * 0.08), ease: E.outStrong }); }); }, [key]);
  let off = 0;
  return <div className="row" style={{ gap: 20, flexWrap: 'wrap' }}>
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={parts.map(p => `${p.label} ${fmt(p.value)} (${Math.round((p.value / tot) * 100)}%)`).join(', ')}>
      <svg ref={ref} viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} stroke="var(--card-2)" strokeWidth="12" />{parts.map((p, i) => { const len = Math.max(0, (p.value / tot) * c - gap); const el = <circle key={i} className="arc" data-len={len} cx="50" cy="50" r={r} stroke={p.color ?? seriesColor(i)} strokeWidth="12" strokeDasharray={`${len} ${c}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" style={{ strokeLinecap: 'butt' }} />; off += (p.value / tot) * c; return el; })}</svg>
      {center && <span className="ring__in">{center}</span>}
    </span>
    <div className="stack-sm grow" style={{ minWidth: 140 }}>{parts.map((p, i) => <div key={i} className="row row--between" style={{ fontSize: 13 }}><span className="row" style={{ gap: 8 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: p.color ?? seriesColor(i) }} />{p.label}</span><b>{fmt(p.value)} <small className="muted">{Math.round((p.value / tot) * 100)}%</small></b></div>)}</div>
  </div>;
}
export function Ring({ value, size = 96, stroke = 10, color = 'var(--accent)', children, label }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label: string }) {
  const ref = useRef<SVGCircleElement>(null); const r = 50 - stroke / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value || 0));
  useLayoutEffect(() => { gsap.fromTo(ref.current, { strokeDashoffset: c }, { strokeDashoffset: c * (1 - v), duration: t(1.2), delay: t(0.2), ease: E.outStrong }); }, [v]);
  return <span className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} stroke="var(--card-2)" strokeWidth={stroke} /><circle ref={ref} cx="50" cy="50" r={r} stroke={color} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform="rotate(-90 50 50)" /></svg><span className="ring__in">{children}</span></span>;
}

// ---------- C5 segment bar ----------
export function SegBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const ref = useRef<HTMLDivElement>(null); const tot = parts.reduce((a, p) => a + p.value, 0) || 1;
  useLayoutEffect(() => { const s = ref.current?.querySelectorAll('i'); if (s?.length) gsap.fromTo(s, { scaleX: 0 }, { scaleX: 1, duration: t(0.9), ease: E.outStrong, stagger: t(0.08) }); }, [parts.map(p => p.value).join()]);
  return <div className="stack-sm"><div ref={ref} className="segbar" role="img" aria-label={parts.map(p => `${p.label} ${p.value}`).join(', ')}>{parts.filter(p => p.value > 0).map(p => <i key={p.label} style={{ flex: p.value / tot, background: p.color }} title={`${p.label}: ${p.value}`} />)}</div>
    <div className="legend">{parts.map(p => <span key={p.label}><i style={{ background: p.color }} />{p.label} <b style={{ color: 'var(--ink)' }}>{p.value}</b></span>)}</div></div>;
}

// ---------- sparkline (KPI cards) ----------
export function Sparkline({ values, className = 'kpi__spark' }: { values: number[]; className?: string }) {
  const ref = useRef<SVGPathElement>(null); const W = 120, H = 30, max = Math.max(1, ...values), min = Math.min(0, ...values);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * (H - 4) - 2}`).join('');
  useLayoutEffect(() => drawPath(ref.current, 0.4, 1), [d]);
  if (!values.some(v => v)) return <span className={className} aria-hidden />;
  return <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden><path ref={ref} d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// ---------- C6 hourly heatmap ----------
export function Heatmap({ values, fmt }: { values: number[]; fmt: (n: number) => string }) {
  const ref = useRef<HTMLDivElement>(null); const max = Math.max(1, ...values);
  useLayoutEffect(() => { const c = ref.current?.querySelectorAll('i'); if (c?.length && !reduced()) gsap.fromTo(c, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: (i: number) => 0.12 + 0.88 * (values[i] / max), duration: 0.5, ease: E.pop, stagger: { each: 0.018, from: 'start' } }); }, [values.join()]);
  const hr = (h: number) => `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`;
  return <div className="stack-sm"><div ref={ref} className="heat" role="img" aria-label={`Busiest hour ${hr(values.indexOf(max))} (${fmt(max)}).`}>{values.map((v, i) => <i key={i} style={{ opacity: 0.12 + 0.88 * (v / max) }} title={`${hr(i)}: ${fmt(v)}`} data-tip={`${hr(i)} · ${fmt(v)}`} />)}</div>
    <div className="row row--between muted" style={{ fontSize: 11, fontWeight: 600 }}><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div></div>;
}

// ---------- C7 India dotted map with pins + zoom ----------
export interface Pin { id: number | string; lat: number | null; lon: number | null; label: string; tone: 'good' | 'warn' | 'bad' | 'muted'; size?: number }
const B = (dots as { bounds: { lonMin: number; lonMax: number; latMin: number; latMax: number } }).bounds, K = 10;
const px = (lon: number) => (lon - B.lonMin) * K, py = (lat: number) => (B.latMax - lat) * K;
const MW = (B.lonMax - B.lonMin) * K, MH = (B.latMax - B.latMin) * K;
type Placed = Pin & { lat: number; lon: number };
export function IndiaMap({ pins: allPins, onPin, height = 360 }: { pins: Pin[]; onPin?: (p: Pin) => void; height?: number }) {
  const pins = useMemo(() => allPins.filter((p): p is Placed => p.lat != null && p.lon != null), [allPins]);   // sites without coordinates aren't drawn
  const svg = useRef<SVGSVGElement>(null); const [vb, setVb] = useState({ x: 0, y: 0, w: MW, h: MH }); const [hover, setHover] = useState<Pin | null>(null);
  const zoomTo = (f: number, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => { const w = Math.max(MW / 6, Math.min(MW, vb.w * f)), h = (w / MW) * MH; const next = { x: Math.max(0, Math.min(MW - w, cx - w / 2)), y: Math.max(0, Math.min(MH - h, cy - h / 2)), w, h }; const st = { ...vb }; gsap.to(st, { ...next, duration: t(0.6), ease: E.inOut, onUpdate: () => setVb({ ...st }) }); };
  useLayoutEffect(() => { const ps = svg.current?.querySelectorAll('.map__pin'); if (ps?.length && !reduced()) gsap.fromTo(ps, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: E.popStrong, stagger: 0.02, delay: 0.3 }); }, [pins.length]);
  const grouped = useMemo(() => { const m = new Map<string, Placed[]>(); pins.forEach(p => { const k = `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`; m.set(k, [...(m.get(k) ?? []), p]); }); return [...m.values()]; }, [pins]);
  const color = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)', muted: 'var(--muted)' };
  const r = (vb.w / MW) * 7;
  return <div className="map" style={{ height }}>
    <svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} style={{ height: '100%' }} role="img" aria-label={`Map of ${pins.length} machines; ${pins.filter(p => p.tone === 'bad').length} need attention.`} onWheel={e => { if (!e.ctrlKey) return; e.preventDefault(); zoomTo(e.deltaY > 0 ? 1.25 : 0.8); }}>
      {(dots.dots as number[][]).map(([lon, lat], i) => <circle key={i} className="map__dot" cx={px(lon)} cy={py(lat)} r={(vb.w / MW) * 1.5} />)}
      {grouped.map(g => { const p = g[0], worst = g.find(x => x.tone === 'bad') ?? g.find(x => x.tone === 'warn') ?? p; return <g key={p.id} className="map__pin" tabIndex={0} role="button" aria-label={g.length > 1 ? `${g.length} machines at ${p.label}` : p.label} onClick={() => { onPin?.(g.length > 1 ? { ...p, id: g.map(x => x.id).join(',') } : p); }} onKeyDown={e => e.key === 'Enter' && onPin?.(p)} onPointerEnter={() => setHover(g.length > 1 ? { ...p, label: `${p.label} · ${g.length} machines` } : p)} onPointerLeave={() => setHover(null)}>
        <circle cx={px(p.lon)} cy={py(p.lat)} r={r * (g.length > 1 ? 1.6 : 1.1)} fill={color[worst.tone]} fillOpacity=".25" />
        <circle cx={px(p.lon)} cy={py(p.lat)} r={r * 0.62} fill={color[worst.tone]} stroke="var(--card)" strokeWidth={r * 0.22} />
        {g.length > 1 && <text x={px(p.lon)} y={py(p.lat) - r * 1.9} textAnchor="middle" fontSize={r * 1.5} fontWeight="700" fill="var(--ink)">{g.length}</text>}
      </g>; })}
    </svg>
    <div className="map__zoom"><button type="button" className="ibtn ibtn--ring ibtn--sm" aria-label="Zoom in" onClick={() => zoomTo(0.7)}><Plus size={15} /></button><button type="button" className="ibtn ibtn--ring ibtn--sm" aria-label="Zoom out" onClick={() => zoomTo(1.4)}><Minus size={15} /></button><button type="button" className="ibtn ibtn--ring ibtn--sm" aria-label="Reset view" onClick={() => zoomTo(10)}><LocateFixed size={15} /></button></div>
    {hover && <div className="chart__tip" style={{ opacity: 1, left: 12, top: 'auto', bottom: 12, transform: 'none' }}>{hover.label}</div>}
  </div>;
}

// ---------- C8 gantt (refill windows / rollouts) ----------
export function Gantt({ rows, from, to, now, fmtTick }: { rows: { label: ReactNode; bars: { from: number; to: number; text?: string; color: string; onClick?: () => void }[] }[]; from: number; to: number; now?: number; fmtTick: (ms: number) => string }) {
  const ref = useRef<HTMLDivElement>(null); const span = to - from || 1; const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - from) / span) * 100))}%`;
  useLayoutEffect(() => { const b = ref.current?.querySelectorAll('.gantt__bar'); if (b?.length) gsap.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: t(0.8), ease: E.outStrong, stagger: t(0.03) }); }, [rows.length, from]);
  const ticks = Array.from({ length: 7 }, (_, i) => from + (span * i) / 6);
  return <div ref={ref} className="gantt">
    <div className="gantt__row"><span /><div className="row row--between muted" style={{ fontSize: 11, fontWeight: 600 }}>{ticks.map(tk => <span key={tk}>{fmtTick(tk)}</span>)}</div></div>
    {rows.map((r, i) => <div key={i} className="gantt__row"><span className="ellipsis">{r.label}</span><div className="gantt__track">{r.bars.map((b, j) => <button type="button" key={j} className="gantt__bar" style={{ left: pos(b.from), width: `calc(${pos(b.to)} - ${pos(b.from)})`, minWidth: 6, background: b.color }} onClick={b.onClick} title={b.text}>{b.text}</button>)}{now != null && now >= from && now <= to && <i className="gantt__now" style={{ left: pos(now) }} />}</div></div>)}
  </div>;
}
