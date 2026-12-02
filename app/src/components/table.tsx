// DataTable (MASTER_COMPONENTS §4): sort, paginate, select + bulk bar, expandable rows, row menu, column config (persisted), phone cards.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDownUp, ChevronLeft, ChevronRight, ChevronDown, Columns3, MoreHorizontal, GripVertical, X } from 'lucide-react';
import { Checkbox, Empty, ErrorState, Skel, IconButton } from './ui';
import { Popover, MenuButton, type MenuItem } from './overlays';
import { useApp } from '../state/app';
import { gsap, fadeRows, t, E, reduced } from '../motion';
import { num } from '../lib/format';

export interface Col<R> {
  key: string; label: string; render: (r: R) => ReactNode;
  sort?: (r: R) => string | number; num?: boolean; hideMobile?: boolean;
  /** false = always shown, cannot be hidden in the column picker */
  optional?: boolean; hidden?: boolean; width?: number | string;
}
interface Props<R> {
  id: string; rows: R[] | undefined; cols: Col<R>[]; rowKey: (r: R) => string | number;
  loading?: boolean; error?: string; onRetry?: () => void;
  onRowClick?: (r: R) => void; rowMenu?: (r: R) => MenuItem[];
  bulk?: (sel: R[], clear: () => void) => ReactNode; expand?: (r: R) => ReactNode;
  empty?: ReactNode; defaultSort?: [string, 'asc' | 'desc']; pageSize?: number; isFresh?: (r: R) => boolean;
  selectable?: (r: R) => boolean; caption?: string; tools?: ReactNode; flush?: boolean;
}
const SIZES = [10, 25, 50, 100, 250];

export function DataTable<R>({ id, rows, cols, rowKey, loading, error, onRetry, onRowClick, rowMenu, bulk, expand, empty, defaultSort, pageSize = 10, isFresh, selectable, caption, tools }: Props<R>) {
  const { prefs, setPrefs } = useApp();
  const [sort, setSort] = useState<[string, 'asc' | 'desc'] | null>(defaultSort ?? null);
  const [page, setPage] = useState(0); const [size, setSize] = useState(pageSize);
  const [sel, setSel] = useState<Set<string | number>>(new Set()); const [open, setOpen] = useState<Set<string | number>>(new Set());
  const body = useRef<HTMLTableSectionElement>(null);
  const order = prefs.cols[id];
  const shown = useMemo(() => { if (!order) return cols.filter(c => !c.hidden); const m = new Map(cols.map(c => [c.key, c])); return [...order.map(k => m.get(k)).filter(Boolean) as Col<R>[], ...cols.filter(c => c.optional === false && !order.includes(c.key))]; }, [cols, order]);
  const sorted = useMemo(() => { if (!rows) return []; if (!sort) return rows; const c = cols.find(x => x.key === sort[0]); if (!c?.sort) return rows; const f = c.sort, d = sort[1] === 'asc' ? 1 : -1; return [...rows].sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * d; }); }, [rows, sort, cols]);
  const pages = Math.max(1, Math.ceil(sorted.length / size)); const p = Math.min(page, pages - 1);
  const view = sorted.slice(p * size, p * size + size);
  useEffect(() => { setPage(0); }, [rows?.length === 0, size]);
  useEffect(() => { if (!rows) return; const keys = new Set(rows.map(rowKey)); setSel(s => new Set([...s].filter(k => keys.has(k)))); }, [rows]);
  // P4 rows fade in on first data and on page / sort change
  const sig = `${p}|${size}|${sort?.join()}|${loading}`;
  useLayoutEffect(() => { if (!loading && body.current) fadeRows(body.current.querySelectorAll(':scope > tr'), { delay: 0.05, stagger: 0.025 }); }, [sig]);
  const selRows = sorted.filter(r => sel.has(rowKey(r)));
  const selectableView = view.filter(r => !selectable || selectable(r));
  const allOn = selectableView.length > 0 && selectableView.every(r => sel.has(rowKey(r))), someOn = selectableView.some(r => sel.has(rowKey(r)));
  const toggleAll = () => setSel(s => { const n = new Set(s); selectableView.forEach(r => (allOn ? n.delete(rowKey(r)) : n.add(rowKey(r)))); return n; });
  const toggle = (k: string | number) => setSel(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const configurable = cols.some(c => c.optional !== false && c.optional !== undefined) || cols.some(c => c.hidden) || cols.length > 4;
  const lastCol = !!(rowMenu || expand || configurable);
  const span = shown.length + (bulk ? 1 : 0) + (lastCol ? 1 : 0);
  const clickSort = (c: Col<R>) => setSort(s => (s?.[0] === c.key ? (s[1] === 'desc' ? [c.key, 'asc'] : null) : [c.key, 'desc']));

  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  return <div className="stack-sm">
    {tools && <div className="row row--wrap">{tools}</div>}
    <div className="table-wrap">
      <table className="tx tx--cards" aria-busy={loading || undefined}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead><tr>
          {bulk && <th className="tx__chk"><Checkbox checked={allOn} mixed={!allOn && someOn} onChange={toggleAll} label="Select all rows on this page" /></th>}
          {shown.map(c => <th key={c.key} className={c.num ? 'num' : undefined} style={{ width: c.width }} aria-sort={sort?.[0] === c.key ? (sort[1] === 'asc' ? 'ascending' : 'descending') : undefined}>{c.sort ? <button type="button" className="sort" onClick={() => clickSort(c)}>{c.label}<ArrowDownUp size={13} /></button> : c.label}</th>)}
          {lastCol && <th className="tx__more">{configurable ? <ColumnConfig id={id} cols={cols} shown={shown} onChange={keys => setPrefs({ cols: { ...prefs.cols, [id]: keys } })} onReset={() => { const c = { ...prefs.cols }; delete c[id]; setPrefs({ cols: c }); }} /> : <span className="sr-only">Actions</span>}</th>}
        </tr></thead>
        <tbody ref={body}>
          {loading && !rows ? Array.from({ length: Math.min(size, 8) }, (_, i) => <tr key={i}>{Array.from({ length: span }, (_, j) => <td key={j}><Skel w={j === 0 ? '70%' : '50%'} /></td>)}</tr>)
            : view.length === 0 ? <tr><td colSpan={span} style={{ height: 'auto' }}>{empty ?? <Empty title="Nothing here" text="Try changing the filters." />}</td></tr>
            : view.map(r => { const k = rowKey(r), isOpen = open.has(k); return <Fragment key={k}>
              <tr className={[onRowClick && 'is-click', sel.has(k) && 'is-sel', isFresh?.(r) && 'is-fresh'].filter(Boolean).join(' ')} onClick={e => { if ((e.target as HTMLElement).closest('button,a,input,select,label')) return; onRowClick?.(r); }} onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick?.(r); }} tabIndex={onRowClick ? 0 : undefined}>
                {bulk && <td className="tx__chk">{(!selectable || selectable(r)) && <Checkbox checked={sel.has(k)} onChange={() => toggle(k)} label="Select row" />}</td>}
                {shown.map(c => <td key={c.key} className={c.num ? 'num' : undefined} data-label={c.label} data-hide-mobile={c.hideMobile || undefined}>{c.render(r)}</td>)}
                {lastCol && <td className="tx__more"><span className="row" style={{ gap: 2, justifyContent: 'flex-end' }}>
                  {expand && <IconButton size="sm" label={isOpen ? 'Collapse' : 'Expand'} aria-expanded={isOpen} onClick={() => setOpen(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })}><ChevronDown size={16} style={{ transform: isOpen ? 'rotate(180deg)' : undefined, transition: 'transform .3s' }} /></IconButton>}
                  {rowMenu && <MenuButton items={rowMenu(r)}><IconButton size="sm" label="Row actions"><MoreHorizontal size={16} /></IconButton></MenuButton>}
                </span></td>}
              </tr>
              {expand && isOpen && <tr className="tx__expand"><td colSpan={span}><Expander>{expand(r)}</Expander></td></tr>}
            </Fragment>; })}
        </tbody>
      </table>
    </div>
    {sorted.length > 0 && <div className="tfoot">
      <span className="row muted" style={{ fontSize: 13 }}>Rows per page <select className="select select--sm" style={{ width: 76 }} value={size} onChange={e => setSize(+e.target.value)} aria-label="Rows per page">{SIZES.map(s => <option key={s}>{s}</option>)}</select> <span>{num(p * size + 1)}–{num(Math.min(sorted.length, p * size + size))} of {num(sorted.length)}</span></span>
      <Pager page={p} pages={pages} onPage={setPage} />
    </div>}
    {bulk && <BulkBar count={selRows.length} onClear={() => setSel(new Set())}>{bulk(selRows, () => setSel(new Set()))}</BulkBar>}
  </div>;
}

function Expander({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current && !reduced()) gsap.fromTo(ref.current, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.45, ease: E.out, clearProps: 'height,opacity' }); }, []);
  return <div ref={ref} style={{ overflow: 'hidden' }}><div style={{ padding: 16 }}>{children}</div></div>;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  const nums: (number | '…')[] = [];
  for (let i = 0; i < pages; i++) if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) nums.push(i); else if (nums.at(-1) !== '…') nums.push('…');
  return <nav className="pager" aria-label="Pagination">
    <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button>
    {nums.map((n, i) => n === '…' ? <span key={`e${i}`} className="muted">…</span> : <button key={n} type="button" aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n + 1}</button>)}
    <button type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button>
  </nav>;
}

/** Floating bulk-action bar (K): rises from the bottom when rows are selected. */
export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const [shown, setShown] = useState(count > 0); const last = useRef(count);
  if (count) last.current = count;
  useEffect(() => { if (count) setShown(true); }, [count]);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; if (count) gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: t(0.5), ease: 'back.out(1.6)', overwrite: true }); else gsap.to(el, { y: 40, opacity: 0, duration: t(0.25), ease: E.in, onComplete: () => setShown(false) }); }, [count > 0]);
  if (!shown) return null;
  return <div ref={ref} className="bulkbar" role="toolbar" aria-label="Bulk actions"><b>{last.current} selected</b>{children}<button type="button" className="btn btn--sm" onClick={onClear} aria-label="Clear selection"><X size={15} /></button></div>;
}

/** Column picker: show / hide and drag (or Alt+↑/↓) to reorder; saved per table in prefs. */
function ColumnConfig<R>({ cols, shown, onChange, onReset }: { id: string; cols: Col<R>[]; shown: Col<R>[]; onChange: (keys: string[]) => void; onReset: () => void }) {
  const [el, setEl] = useState<HTMLButtonElement | null>(null); const [open, setOpen] = useState(false); const [drag, setDrag] = useState<string | null>(null);
  const keys = shown.map(c => c.key);
  const list = [...shown, ...cols.filter(c => !keys.includes(c.key))];
  const move = (k: string, to: number) => { const a = keys.filter(x => x !== k); a.splice(Math.max(0, Math.min(a.length, to)), 0, k); onChange(a); };
  return <>
    <IconButton ref={setEl} variant="ring" size="xs" label="Columns" onClick={() => setOpen(o => !o)}><Columns3 size={16} /></IconButton>
    <Popover anchor={el} open={open} onClose={() => setOpen(false)} align="end" width={260}>
      <div className="menu__label">Columns · drag to reorder</div>
      {list.map(c => { const on = keys.includes(c.key), locked = c.optional === false; return <div key={c.key} className={`colcfg__item${drag === c.key ? ' is-drag' : ''}`} draggable={on} onDragStart={() => setDrag(c.key)} onDragEnd={() => setDrag(null)} onDragOver={e => { e.preventDefault(); if (drag && drag !== c.key && on) move(drag, keys.indexOf(c.key)); }} onKeyDown={e => { if (e.altKey && on && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(c.key, keys.indexOf(c.key) + (e.key === 'ArrowUp' ? -1 : 1)); } }}>
        <GripVertical size={15} className="muted" /><Checkbox checked={on} label={`Show ${c.label}`} onChange={v => !locked && onChange(v ? [...keys, c.key] : keys.filter(x => x !== c.key))} /><span className="grow">{c.label}</span>{locked && <small className="muted">Fixed</small>}
      </div>; })}
      <div className="menu__sep" /><button type="button" className="menu__item" onClick={onReset}>Reset to default</button>
    </Popover>
  </>;
}
