// P12 Products, P13 Add / edit product (WF §5 images), P14 Categories & brands.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Plus, ChevronDown, Upload, FileDown, History, SlidersHorizontal, Pencil, Power, Star, Tags, List, LayoutGrid, GripVertical, RefreshCw, TriangleAlert, Package } from 'lucide-react';
import { useApp, useData, useAction } from '../state/app';
import { listProducts, getProduct, saveProduct, skuTaken, slotsAboveMrp, bulkProducts, saveCategory, reorderCategories, saveBrand, all, can } from '../data/api';
import type { Product } from '../data/types';
import { PageHeader, Tabs, FilterBar, Card, useGo, useQueryState } from '../components/layout';
import { Button, Status, Pill, Empty, Switch, Chips, Thumb, Checkbox, Segmented, KV, Sim, Badge } from '../components/ui';
import { SearchInput, Combobox, MultiSelect, Field, Input, Select, MoneyInput, ImageUpload, type UploadImage } from '../components/forms';
import { Modal, MenuButton } from '../components/overlays';
import { DataTable, type Col } from '../components/table';
import { inr, num, date, dateTime, downloadCSV, plural } from '../lib/format';
import { shake, flipCapture, flipPlay, fadeRows, flash, useLift } from '../motion';

type Row = Awaited<ReturnType<typeof listProducts>>[number];
const primary = (p: Product) => p.images.find(i => i.is_primary && i.status === 'active')?.url;
const SAMPLE = [['sku', 'name', 'brand', 'category', 'size_value', 'size_unit', 'mrp_inr', 'default_price_inr', 'barcode', 'shelf_life_days'], ['EX-COLA-500', 'Cola 500 ml', 'Your brand', 'Cold drinks', 500, 'ml', 50, 48, '8901764012345', 180]];

export function Products() {
  const go = useGo(); const run = useAction(); const { toast } = useApp();
  const { data, loading, error, reload } = useData(listProducts);
  const [tab, setTab] = useState<'all' | 'active' | 'inactive'>('all'); const [cats, setCats] = useState<string[]>([]); const [q, setQ] = useState('');
  const [f, setF] = useState({ cats: [] as number[], brands: [] as number[], popular: false, low: false }); const [fOpen, setFOpen] = useState(false); const [draft, setDraft] = useState(f);
  const [view, setView] = useState<'list' | 'gallery'>('list'); const [bulk, setBulk] = useState<null | 'upload' | 'history'>(null); const [catFor, setCatFor] = useState<number[] | null>(null);
  const [flashId] = useQueryState('flash'); const wrap = useRef<HTMLDivElement>(null); const flipS = useRef<ReturnType<typeof flipCapture>>(null);
  const base = useMemo(() => (data ?? []).filter(p => (!q || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q.toLowerCase())) && (!f.cats.length || f.cats.includes(p.category_id)) && (!f.brands.length || f.brands.includes(p.brand_id)) && (!f.popular || p.is_popular) && (!f.low || p.stock.warehouse <= p.low_stock_threshold)), [data, q, f]);
  const rows = base.filter(p => (tab === 'all' || p.status === tab) && (!cats.length || cats.includes(String(p.category_id))));
  const nf = f.cats.length + f.brands.length + (f.popular ? 1 : 0) + (f.low ? 1 : 0);
  useLayoutEffect(() => { flipPlay(flipS.current); flipS.current = null; }, [view]);
  useEffect(() => { if (flashId && data) requestAnimationFrame(() => document.querySelectorAll<HTMLElement>(`[data-pid="${flashId}"]`).forEach(el => flash(el.closest('tr') ?? el))); }, [flashId, !!data]);
  const toggle = (p: Row, on: boolean) => run(() => bulkProducts([p.id], { status: on ? 'active' : 'inactive' }), `${p.name} ${on ? 'activated' : 'deactivated'}`, { undo: () => bulkProducts([p.id], { status: on ? 'inactive' : 'active' }) });
  const cols: Col<Row>[] = [
    { key: 'name', label: 'Product', render: p => <span className="cell" data-pid={p.id}><Thumb color={p.color} name={p.name} size="sm" src={primary(p)} /><span className="cell__text"><b>{p.name}{p.is_popular && <> <Badge tone="accent">Popular</Badge></>}</b><small>{p.description}</small></span></span>, sort: p => p.name, optional: false },
    { key: 'sku', label: 'SKU', render: p => <span className="mono">{p.sku}</span>, sort: p => p.sku },
    { key: 'brand', label: 'Brand', render: p => p.brand, sort: p => p.brand, hideMobile: true },
    { key: 'cat', label: 'Category', render: p => p.category, sort: p => p.category },
    { key: 'size', label: 'Size', render: p => `${p.size_value} ${p.size_unit}`, sort: p => p.size_value, hideMobile: true },
    { key: 'mrp', label: 'MRP', render: p => inr(p.mrp_paise), num: true, sort: p => p.mrp_paise },
    { key: 'price', label: 'Default price', render: p => <b>{inr(p.default_price_paise)}</b>, num: true, sort: p => p.default_price_paise },
    { key: 'stock', label: 'Stock', render: p => <span style={{ color: p.stock.warehouse <= p.low_stock_threshold ? 'var(--bad)' : undefined, fontWeight: 600 }}>{num(p.stock.warehouse)}</span>, num: true, sort: p => p.stock.warehouse },
    { key: 'created', label: 'Created', render: p => date(p.created_at), sort: p => p.created_at, hidden: true },
    { key: 'status', label: 'Status', render: p => <Switch checked={p.status === 'active'} onChange={v => toggle(p, v)} label={`${p.name} active`} disabled={!can('products.edit')} /> },
  ];
  return <>
    <PageHeader title="Products" sub={data ? `${plural(data.length, 'products')} · ${num(data.filter(p => p.status === 'active').length)} active` : 'Loading catalogue…'} actions={<>
      <Segmented label="View" value={view} onChange={v => { flipS.current = flipCapture(wrap.current); setView(v); }} options={[{ value: 'list', label: <><List size={16} /><span className="sr-only">List</span></> }, { value: 'gallery', label: <><LayoutGrid size={16} /><span className="sr-only">Gallery</span></> }]} />
      {can('products.edit') && <span className="split"><Button variant="primary" icon={<Plus size={17} />} onClick={() => go('/inventory/products/new')}>Add product</Button><MenuButton items={[{ label: 'Bulk upload', icon: <Upload size={16} />, run: () => setBulk('upload') }, { label: 'Bulk upload history', icon: <History size={16} />, run: () => setBulk('history') }, { label: 'Sample file', icon: <FileDown size={16} />, run: () => downloadCSV('products-sample.csv', SAMPLE) }]}><Button variant="primary" aria-label="More product actions"><ChevronDown size={16} /></Button></MenuButton></span>}
    </>} />
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All', count: base.length }, { key: 'active', label: 'Active', count: base.filter(p => p.status === 'active').length }, { key: 'inactive', label: 'Inactive', count: base.filter(p => p.status === 'inactive').length }]} />
    <FilterBar>
      <SearchInput value={q} onChange={setQ} placeholder="Name, SKU or barcode" />
      <Chips multi value={cats} onChange={setCats} options={all.categories().map(c => ({ value: String(c.id), label: c.name, count: base.filter(p => p.category_id === c.id && (tab === 'all' || p.status === tab)).length }))} />
      <Button size="sm" variant="soft" icon={<SlidersHorizontal size={15} />} onClick={() => { setDraft(f); setFOpen(true); }}>Filters{nf > 0 && <span className="badge badge--accent">{nf}</span>}</Button>
    </FilterBar>
    <div ref={wrap}>{view === 'gallery' ? <Gallery rows={rows} loading={!data} onOpen={p => go(`/inventory/products/${p.id}/edit`)} />
      : <Card flush><DataTable id="products" rows={data ? rows : undefined} loading={loading} error={error} onRetry={reload} cols={cols} rowKey={p => p.id} pageSize={25} onRowClick={p => can('products.edit') && go(`/inventory/products/${p.id}/edit`)}
        rowMenu={p => [{ label: 'Edit', icon: <Pencil size={16} />, disabled: !can('products.edit'), run: () => go(`/inventory/products/${p.id}/edit`) }, { label: p.status === 'active' ? 'Deactivate' : 'Activate', icon: <Power size={16} />, danger: p.status === 'active', disabled: !can('products.edit'), run: () => toggle(p, p.status !== 'active') }]}
        bulk={can('products.edit') ? (sel, clear) => <><button type="button" className="btn btn--sm" onClick={() => run(() => bulkProducts(sel.map(p => p.id), { status: 'active' }), `${sel.length} activated`).then(clear)}><Power size={15} />Activate</button><button type="button" className="btn btn--sm" onClick={() => run(() => bulkProducts(sel.map(p => p.id), { status: 'inactive' }), `${sel.length} deactivated`).then(clear)}>Deactivate</button><button type="button" className="btn btn--sm" onClick={() => run(() => bulkProducts(sel.map(p => p.id), { is_popular: true }), `${sel.length} marked popular`).then(clear)}><Star size={15} />Mark popular</button><button type="button" className="btn btn--sm" onClick={() => setCatFor(sel.map(p => p.id))}><Tags size={15} />Change category</button></> : undefined}
        empty={<Empty icon={<Package size={22} />} title={data?.length ? 'No products match' : 'No products yet'} action={data?.length ? <Button size="sm" onClick={() => { setQ(''); setCats([]); setF({ cats: [], brands: [], popular: false, low: false }); }}>Clear filters</Button> : undefined} />} /></Card>}</div>
    <Modal open={fOpen} onClose={() => setFOpen(false)} title="Filters" size="sm" foot={<><Button variant="ghost" onClick={() => setDraft({ cats: [], brands: [], popular: false, low: false })}>Clear</Button><span className="grow" /><Button onClick={() => setFOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => { setF(draft); setFOpen(false); }}>Apply</Button></>}>
      <div className="form"><Field label="Categories"><MultiSelect value={draft.cats} onChange={x => setDraft({ ...draft, cats: x })} options={all.categories().map(c => ({ value: c.id, label: c.name }))} placeholder="Any category" /></Field>
        <Field label="Brands"><MultiSelect value={draft.brands} onChange={x => setDraft({ ...draft, brands: x })} options={all.brands().map(b => ({ value: b.id, label: b.name }))} placeholder="Any brand" /></Field>
        <label className="row" style={{ fontWeight: 600, fontSize: 13 }}><Checkbox checked={draft.popular} onChange={x => setDraft({ ...draft, popular: x })} label="Popular only" />Popular only</label>
        <label className="row" style={{ fontWeight: 600, fontSize: 13 }}><Checkbox checked={draft.low} onChange={x => setDraft({ ...draft, low: x })} label="Low stock" />At or below the low-stock threshold</label></div>
    </Modal>
    <BulkUpload mode={bulk} onClose={() => setBulk(null)} onDone={n => toast(`${plural(n, 'products')} imported`)} />
    <Modal open={!!catFor} onClose={() => setCatFor(null)} size="sm" title={`Change category for ${plural(catFor?.length ?? 0, 'products')}`}><CatPicker onPick={id => run(() => bulkProducts(catFor!, { category_id: id }), 'Category changed').then(() => setCatFor(null))} /></Modal>
  </>;
}
function CatPicker({ onPick }: { onPick: (id: number) => void }) { const [c, setC] = useState<number | null>(null); return <div className="stack"><Field label="Category"><Combobox value={c} onChange={setC} options={all.categories().map(x => ({ value: x.id, label: x.name }))} /></Field><Button variant="primary" disabled={!c} onClick={() => onPick(c!)}>Apply</Button></div>; }

function ProductTile({ p, onOpen }: { p: Row; onOpen: () => void }) { const ref = useRef<HTMLButtonElement>(null); useLift(ref); return <button ref={ref} type="button" data-flip={p.id} className="card mcard" onClick={onOpen} style={{ textAlign: 'left' }}><div style={{ aspectRatio: '4/3', borderRadius: 12, overflow: 'hidden', display: 'grid', placeItems: 'center', background: `linear-gradient(145deg, ${p.color}, color-mix(in srgb, ${p.color} 60%, #000))`, color: '#fff', fontWeight: 800, fontSize: 28 }}>{primary(p) ? <img src={primary(p)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : p.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div><span className="cell__text"><b>{p.name}</b><small>{p.brand} · {p.size_value} {p.size_unit}</small></span><div className="row row--between"><b>{inr(p.default_price_paise, false)}</b><span className="row" style={{ gap: 4 }}>{p.is_popular && <Badge tone="accent">Popular</Badge>}<Status s={p.status} /></span></div></button>; }
function Gallery({ rows, loading, onOpen }: { rows: Row[]; loading: boolean; onOpen: (p: Row) => void }) {
  const ref = useRef<HTMLDivElement>(null); const [n, setN] = useState(24);
  useEffect(() => { fadeRows(ref.current ? Array.from(ref.current.children) : null, { delay: 0, y: 12 }); }, [loading]);
  if (loading) return <div className="grid g-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card skel" style={{ height: 230 }} />)}</div>;
  if (!rows.length) return <Card><Empty title="No products match" /></Card>;
  return <><div ref={ref} className="grid g-4">{rows.slice(0, n).map(p => <ProductTile key={p.id} p={p} onOpen={() => onOpen(p)} />)}</div>{rows.length > n && <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}><Button onClick={() => setN(n + 24)}>Show more</Button></div>}</>;
}

const uploads: { at: string; file: string; rows: number; ok: number; failed: number }[] = [];
function BulkUpload({ mode, onClose, onDone }: { mode: null | 'upload' | 'history'; onClose: () => void; onDone: (n: number) => void }) {
  const [file, setFile] = useState(''); const [rows, setRows] = useState<{ cells: string[]; err: string }[]>([]); const [busy, setBusy] = useState(false); const [h, setH] = useState(uploads);
  useEffect(() => { if (mode) { setFile(''); setRows([]); setH([...uploads]); } }, [mode]);
  const parse = async (f: File) => {
    setFile(f.name); const text = await f.text(); const lines = text.trim().split(/\r?\n/).map(l => l.split(',').map(c => c.trim().replace(/^"|"$/g, '')));
    const seen = new Set<string>();
    setRows(lines.slice(1).map(c => { const [sku, name, brand, cat, size, unit, mrp, price] = c; const e = !sku ? 'SKU missing' : skuTaken(sku) || seen.has(sku) ? 'SKU already exists' : !name ? 'Name missing' : !all.brands().some(b => b.name.toLowerCase() === brand?.toLowerCase()) ? `Unknown brand “${brand}”` : !all.categories().some(x => x.name.toLowerCase() === cat?.toLowerCase()) ? `Unknown category “${cat}”` : !(+size > 0) || !['ml', 'g', 'pcs'].includes(unit) ? 'Size or unit invalid' : !(+mrp > 0) ? 'MRP invalid' : +price > +mrp || !(+price > 0) ? 'Price must be > 0 and ≤ MRP' : ''; seen.add(sku); return { cells: c, err: e }; }));
  };
  const ok = rows.filter(r => !r.err);
  const imp = async () => { setBusy(true); for (const r of ok) { const [sku, name, brand, cat, size, unit, mrp, price, barcode, shelf] = r.cells; await saveProduct({ sku, name, brand_id: all.brands().find(b => b.name.toLowerCase() === brand.toLowerCase())!.id, category_id: all.categories().find(x => x.name.toLowerCase() === cat.toLowerCase())!.id, description: '', size_value: +size, size_unit: unit as 'ml', uom: 'piece', pieces_per_uom: 1, barcode: barcode ?? '', shelf_life_days: +(shelf ?? 180), mrp_paise: Math.round(+mrp * 100), default_price_paise: Math.round(+price * 100), is_popular: false, low_stock_threshold: 24, status: 'active', color: '#5d9cc4', images: [] }); } uploads.unshift({ at: new Date().toISOString(), file, rows: rows.length, ok: ok.length, failed: rows.length - ok.length }); setBusy(false); onDone(ok.length); onClose(); };
  return <Modal open={!!mode} onClose={onClose} size="xl" title={mode === 'history' ? 'Bulk upload history' : 'Bulk upload products'} sub={mode === 'upload' ? <>CSV with the sample file's columns. Rows are validated before import. <Sim what="Simulated storage" /></> : 'Uploads in this browser session'} foot={mode === 'upload' ? <><Button icon={<FileDown size={16} />} onClick={() => downloadCSV('products-sample.csv', SAMPLE)}>Sample file</Button><span className="grow" /><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!ok.length} onClick={imp}>Import {ok.length} product{ok.length === 1 ? '' : 's'}</Button></> : undefined}>
    {mode === 'history' ? (h.length ? <DataTable id="upload-history" rows={h} rowKey={x => x.at} cols={[{ key: 'at', label: 'Uploaded', render: x => dateTime(x.at), optional: false }, { key: 'f', label: 'File', render: x => x.file }, { key: 'r', label: 'Rows', render: x => x.rows, num: true }, { key: 'o', label: 'Imported', render: x => x.ok, num: true }, { key: 'x', label: 'Failed', render: x => x.failed, num: true }]} /> : <Empty icon={<History size={22} />} title="No uploads yet" />)
      : <div className="stack">
        <label className="upload" style={{ cursor: 'pointer' }}><Upload size={22} /><b style={{ color: 'var(--ink)' }}>{file || 'Choose a CSV file'}</b><span style={{ fontSize: 12 }}>sku, name, brand, category, size_value, size_unit, mrp_inr, default_price_inr, barcode, shelf_life_days</span><input type="file" accept=".csv,text/csv" hidden onChange={e => e.target.files?.[0] && parse(e.target.files[0])} /></label>
        {rows.length > 0 && <><div className="row"><Pill tone="good">{ok.length} ready</Pill>{rows.length - ok.length > 0 && <Pill tone="bad">{rows.length - ok.length} with errors</Pill>}</div>
          <div className="table-wrap" style={{ maxHeight: 320 }}><table className="tx"><thead><tr><th>#</th><th>SKU</th><th>Name</th><th>Brand</th><th>Category</th><th className="num">MRP</th><th className="num">Price</th><th>Check</th></tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td>{i + 2}</td><td className="mono">{r.cells[0]}</td><td>{r.cells[1]}</td><td>{r.cells[2]}</td><td>{r.cells[3]}</td><td className="num">₹{r.cells[6]}</td><td className="num">₹{r.cells[7]}</td><td>{r.err ? <Pill tone="bad">{r.err}</Pill> : <Pill tone="good">OK</Pill>}</td></tr>)}</tbody></table></div></>}
      </div>}
  </Modal>;
}

// ---------- P13 ----------
type PV = Omit<Product, 'id' | 'created_at' | 'updated_at'>;
export function ProductForm() {
  const { id } = useParams(); const go = useGo(); const run = useAction(); const { confirm } = useApp();
  const { data } = useData(() => (id ? getProduct(+id) : Promise.resolve(null)), [id]);
  const blank: PV = { sku: '', name: '', brand_id: 0, category_id: 0, description: '', size_value: 0, size_unit: 'ml', uom: 'piece', pieces_per_uom: 1, barcode: '', shelf_life_days: 180, mrp_paise: 0, default_price_paise: 0, is_popular: false, low_stock_threshold: 24, status: 'active', color: '#5d9cc4', images: [] };
  const [v, setV] = useState<PV>(blank); const [err, setErr] = useState<Record<string, string>>({}); const [dirty, setDirty] = useState(false); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [newBrand, setNewBrand] = useState<null | 'brand' | 'category'>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (data) { const { id: _i, created_at: _c, updated_at: _u, ...rest } = data.p; void _i; void _c; void _u; setV(rest); setDirty(false); } }, [data]);
  const set = <K extends keyof PV>(k: K, x: PV[K]) => { setV(s => ({ ...s, [k]: x })); setErr(e => ({ ...e, [k]: '' })); setDirty(true); };
  const above = id && v.mrp_paise ? slotsAboveMrp(+id, v.mrp_paise) : [];
  const priceChanged = data && (data.p.mrp_paise !== v.mrp_paise || data.p.default_price_paise !== v.default_price_paise);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); const x: Record<string, string> = {};
    if (!v.name.trim()) x.name = 'Enter a product name.'; if (!/^[A-Z0-9-]{3,24}$/i.test(v.sku)) x.sku = 'Use 3–24 letters, numbers or hyphens.'; else if (skuTaken(v.sku, id ? +id : undefined)) x.sku = 'This SKU is already used.';
    if (!v.brand_id) x.brand_id = 'Choose a brand.'; if (!v.category_id) x.category_id = 'Choose a category.'; if (!(v.size_value > 0)) x.size_value = 'Enter the size.';
    if (!(v.mrp_paise > 0)) x.mrp_paise = 'Enter the MRP.'; if (!(v.default_price_paise > 0)) x.default_price_paise = 'Enter a selling price.'; else if (v.default_price_paise > v.mrp_paise) x.default_price_paise = 'Selling price cannot be above MRP.';
    if (v.barcode && !/^\d{8,14}$/.test(v.barcode)) x.barcode = 'Barcode is 8–14 digits.'; if (!(v.shelf_life_days > 0)) x.shelf_life_days = 'Enter shelf life in days.'; if (v.pieces_per_uom < 1) x.pieces_per_uom = 'At least 1.';
    if (priceChanged && !reason.trim()) x.reason = 'Say why the price changed (saved in price history).';
    setErr(x); if (Object.keys(x).length) { requestAnimationFrame(() => { const el = form.current?.querySelector<HTMLElement>('[aria-invalid=true]'); el?.focus(); shake(el?.closest('.field') ?? el); }); return; }
    setBusy(true); const ok = await run(() => saveProduct({ ...v, ...(id ? { id: +id } : {}) }, reason), id ? 'Product updated' : 'Product added'); setBusy(false);
    if (ok) { setDirty(false); go(`/inventory/products?flash=${id ?? all.products().length}`); }
  };
  const cancel = async () => { if (!dirty || await confirm({ title: 'Discard changes?', confirmLabel: 'Discard', danger: true })) go('/inventory/products'); };
  if (id && data === null) return <><PageHeader title="Product not found" back={{ to: '/inventory/products', label: 'Products' }} /><Empty title="This product doesn't exist" /></>;
  if (id && !data) return <div className="stack"><div className="skel" style={{ height: 40, width: 280 }} /><div className="card skel" style={{ height: 400 }} /></div>;
  return <form ref={form} onSubmit={save} noValidate>
    <PageHeader crumb={id ? v.sku : 'New'} title={id ? `Edit ${data?.p.name}` : 'Add product'} back={{ to: '/inventory/products', label: 'Products' }} sub={id ? `${plural(data?.slots ?? 0, 'slots')} use this product · warehouse stock ${num(data?.stock.warehouse ?? 0)}` : 'Fields marked * are required'} actions={<><Button onClick={cancel}>Cancel</Button><Button variant="primary" type="submit" loading={busy}>{id ? 'Update' : 'Save'}</Button></>} />
    <div className="grid g-main-side">
      <div className="stack">
        <Card title="Basics"><div className="form__grid">
          <Field label="Name" required error={err.name}><Input value={v.name} invalid={!!err.name} onChange={e => set('name', e.target.value)} /></Field>
          <Field label="SKU" required error={err.sku}><Input className="mono" value={v.sku} invalid={!!err.sku} onChange={e => set('sku', e.target.value.toUpperCase())} /></Field>
          <Field label="Brand" required error={err.brand_id} hint={<button type="button" className="btn btn--link btn--sm" style={{ padding: 0, height: 'auto' }} onClick={() => setNewBrand('brand')}><Plus size={13} />New brand</button>}><Combobox value={v.brand_id || null} invalid={!!err.brand_id} onChange={x => set('brand_id', x)} options={all.brands().filter(b => b.status === 'active').map(b => ({ value: b.id, label: b.name }))} placeholder="Choose brand" /></Field>
          <Field label="Category" required error={err.category_id} hint={<button type="button" className="btn btn--link btn--sm" style={{ padding: 0, height: 'auto' }} onClick={() => setNewBrand('category')}><Plus size={13} />Create category</button>}><Combobox value={v.category_id || null} invalid={!!err.category_id} onChange={x => set('category_id', x)} options={all.categories().map(c => ({ value: c.id, label: c.name }))} placeholder="Choose category" /></Field>
          <Field label="Description" full><textarea className="textarea" value={v.description} onChange={e => set('description', e.target.value)} /></Field>
        </div></Card>
        <Card title="Size & packing"><div className="form__grid form__grid--3">
          <Field label="Size" required error={err.size_value}><Input type="number" min={0} value={v.size_value || ''} invalid={!!err.size_value} onChange={e => set('size_value', +e.target.value)} /></Field>
          <Field label="Unit"><Select value={v.size_unit} onChange={e => set('size_unit', e.target.value as 'ml')}><option value="ml">ml</option><option value="g">g</option><option value="pcs">pcs</option></Select></Field>
          <Field label="Stocking unit"><Select value={v.uom} onChange={e => set('uom', e.target.value)}><option value="piece">Piece</option><option value="case">Case</option><option value="box">Box</option></Select></Field>
          <Field label="Pieces per unit" error={err.pieces_per_uom}><Input type="number" min={1} value={v.pieces_per_uom} invalid={!!err.pieces_per_uom} onChange={e => set('pieces_per_uom', +e.target.value)} /></Field>
          <Field label="Barcode" error={err.barcode}><Input inputMode="numeric" className="mono" value={v.barcode} invalid={!!err.barcode} onChange={e => set('barcode', e.target.value)} /></Field>
          <Field label="Shelf life (days)" error={err.shelf_life_days}><Input type="number" min={1} value={v.shelf_life_days} invalid={!!err.shelf_life_days} onChange={e => set('shelf_life_days', +e.target.value)} /></Field>
        </div></Card>
        <Card title="Pricing"><div className="form__grid">
          <Field label="MRP" required error={err.mrp_paise}><MoneyInput value={v.mrp_paise || ''} invalid={!!err.mrp_paise} onChange={x => set('mrp_paise', x === '' ? 0 : x)} /></Field>
          <Field label="Default selling price" required error={err.default_price_paise} hint="Must not exceed MRP; slots can override"><MoneyInput value={v.default_price_paise || ''} invalid={!!err.default_price_paise} onChange={x => set('default_price_paise', x === '' ? 0 : x)} /></Field>
          {priceChanged && <Field label="Reason for price change" required error={err.reason} full><Input value={reason} invalid={!!err.reason} onChange={e => { setReason(e.target.value); setErr(x => ({ ...x, reason: '' })); }} placeholder="e.g. Brand MRP revision" /></Field>}
        </div>
          {above.length > 0 && <p className="banner banner--warn" style={{ fontSize: 13, marginTop: 12 }}><TriangleAlert size={16} />{above.length} machine slots sell above this MRP — reprice them in the planogram after saving.</p>}
          {data && data.history.length > 0 && <div className="stack-sm" style={{ marginTop: 14 }}><b>Price history</b>{data.history.slice(0, 6).map(h => <div key={h.id} className="row row--between" style={{ fontSize: 13 }}><span>{date(h.effective_from)} · {h.reason}</span><span>MRP {inr(h.mrp_paise)} · price <b>{inr(h.selling_price_paise)}</b></span></div>)}</div>}
        </Card>
      </div>
      <div className="stack">
        <Card title="Images" sub="Primary image is shown on the kiosk"><ImageUpload value={v.images as UploadImage[]} onChange={x => set('images', x)} /><p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Images are stored as an 800 px WebP with a 300 px thumbnail; JPG, PNG or WebP up to 5 MB.</p></Card>
        <Card title="Inventory"><div className="form">
          <Field label="Low-stock threshold" hint="Warehouse units at or below this are flagged"><Input type="number" min={0} value={v.low_stock_threshold} onChange={e => set('low_stock_threshold', +e.target.value)} /></Field>
          <label className="row row--between"><span>Popular (shown first on kiosk)</span><Switch checked={v.is_popular} onChange={x => set('is_popular', x)} label="Popular" /></label>
          <label className="row row--between"><span>Active</span><Switch checked={v.status === 'active'} onChange={x => set('status', x ? 'active' : 'inactive')} label="Active" /></label>
          {id && data && <KV rows={[['Machines', num(data.stock.machines)], ['Refillers', num(data.stock.refillers)], ['Created', date(data.p.created_at)], ['Updated', dateTime(data.p.updated_at)]]} />}
        </div></Card>
      </div>
    </div>
    <QuickAdd kind={newBrand} onClose={() => setNewBrand(null)} onSaved={(k, nid) => { set(k === 'brand' ? 'brand_id' : 'category_id', nid); }} />
  </form>;
}
function QuickAdd({ kind, onClose, onSaved }: { kind: null | 'brand' | 'category'; onClose: () => void; onSaved: (k: 'brand' | 'category', id: number) => void }) {
  const run = useAction(); const [name, setName] = useState(''); const [err, setErr] = useState(''); useEffect(() => { setName(''); setErr(''); }, [kind]);
  const save = async () => { const list = kind === 'brand' ? all.brands() : all.categories(); if (!name.trim()) { setErr('Enter a name.'); return; } if (list.some(x => x.name.toLowerCase() === name.trim().toLowerCase())) { setErr('This name already exists.'); return; } const ok = await run(() => (kind === 'brand' ? saveBrand({ name: name.trim(), status: 'active' }) : saveCategory({ name: name.trim(), status: 'active' })), `${kind === 'brand' ? 'Brand' : 'Category'} created`); if (ok) { onSaved(kind!, Math.max(...(kind === 'brand' ? all.brands() : all.categories()).map(x => x.id))); onClose(); } };
  return <Modal open={!!kind} onClose={onClose} size="sm" title={kind === 'brand' ? 'New brand' : 'New category'} foot={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Create</Button></>}><Field label="Name" required error={err}><Input value={name} invalid={!!err} onChange={e => { setName(e.target.value); setErr(''); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} /></Field></Modal>;
}

// ---------- P14 ----------
export function CatalogSettings() {
  const run = useAction(); const { data, reload } = useData(listProducts); const [tab, setTab] = useState<'categories' | 'brands'>('categories'); const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ kind: 'category' | 'brand'; id?: number; name: string; status: 'active' | 'inactive' } | null>(null); const [err, setErr] = useState('');
  const [order, setOrder] = useState<number[]>([]); const [drag, setDrag] = useState<number | null>(null); const list = useRef<HTMLDivElement>(null); const fs = useRef<ReturnType<typeof flipCapture>>(null);
  useEffect(() => { setOrder(all.categories().map(c => c.id)); }, [data]);
  useLayoutEffect(() => { flipPlay(fs.current); fs.current = null; }, [order]);
  const count = (k: 'category_id' | 'brand_id', id: number) => (data ?? []).filter(p => p[k] === id).length;
  const move = (id: number, to: number) => { fs.current = flipCapture(list.current); const a = order.filter(x => x !== id); a.splice(Math.max(0, Math.min(a.length, to)), 0, id); setOrder(a); };
  const changed = order.join() !== all.categories().map(c => c.id).join();
  const save = async () => { if (!edit) return; const pool = edit.kind === 'brand' ? all.brands() : all.categories(); if (!edit.name.trim()) { setErr('Enter a name.'); return; } if (pool.some(x => x.name.toLowerCase() === edit.name.trim().toLowerCase() && x.id !== edit.id)) { setErr('This name already exists.'); return; } if (await run(() => (edit.kind === 'brand' ? saveBrand({ ...edit, name: edit.name.trim() }) : saveCategory({ ...edit, name: edit.name.trim() })), 'Saved')) setEdit(null); };
  return <>
    <PageHeader title="Categories & brands" sub="Category order sets the order of tabs on the kiosk screen" actions={<Button variant="primary" icon={<Plus size={17} />} onClick={() => { setErr(''); setEdit({ kind: tab === 'brands' ? 'brand' : 'category', name: '', status: 'active' }); }}>New {tab === 'brands' ? 'brand' : 'category'}</Button>} />
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'categories', label: 'Categories', count: all.categories().length }, { key: 'brands', label: 'Brands', count: all.brands().length }]} />
    <FilterBar><SearchInput value={q} onChange={setQ} placeholder={`Search ${tab}`} /><Button size="sm" variant="ghost" onClick={() => setQ('')}>Clear</Button><Button size="sm" variant="soft" icon={<RefreshCw size={15} />} onClick={reload}>Refresh</Button></FilterBar>
    {tab === 'categories' ? <Card title="Categories" sub="Drag rows (or Alt + ↑ / ↓) to reorder" tools={changed && <span className="row"><Button size="sm" variant="ghost" onClick={() => setOrder(all.categories().map(c => c.id))}>Reset</Button><Button size="sm" variant="primary" onClick={() => run(() => reorderCategories(order), 'Category order saved — kiosks pick it up on next sync')}>Save order</Button></span>}>
      <div ref={list} className="stack-sm">{order.map(id => all.categories().find(c => c.id === id)!).filter(c => c && (!q || c.name.toLowerCase().includes(q.toLowerCase()))).map((c, i) => <div key={c.id} data-flip={c.id} className={`colcfg__item${drag === c.id ? ' is-drag' : ''}`} style={{ height: 52, background: 'var(--card-2)' }} draggable tabIndex={0} onDragStart={() => setDrag(c.id)} onDragEnd={() => setDrag(null)} onDragOver={e => { e.preventDefault(); if (drag && drag !== c.id) move(drag, order.indexOf(c.id)); }} onKeyDown={e => { if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(c.id, order.indexOf(c.id) + (e.key === 'ArrowUp' ? -1 : 1)); } }} aria-label={`${c.name}, position ${i + 1}`}>
        <GripVertical size={16} className="muted" /><b style={{ width: 28 }}>{order.indexOf(c.id) + 1}</b><span className="grow"><b>{c.name}</b></span><span className="muted" style={{ fontSize: 13 }}>{count('category_id', c.id)} products</span><Status s={c.status} /><button type="button" className="ibtn ibtn--sm" aria-label={`Edit ${c.name}`} onClick={() => { setErr(''); setEdit({ kind: 'category', id: c.id, name: c.name, status: c.status }); }}><Pencil size={15} /></button></div>)}</div>
    </Card> : <Card flush><DataTable id="brands" rows={all.brands().filter(b => !q || b.name.toLowerCase().includes(q.toLowerCase()))} rowKey={b => b.id} onRowClick={b => { setErr(''); setEdit({ kind: 'brand', id: b.id, name: b.name, status: b.status }); }} cols={[{ key: 'n', label: 'Brand', render: b => <b>{b.name}</b>, sort: b => b.name, optional: false }, { key: 'c', label: 'Products', render: b => count('brand_id', b.id), num: true, sort: b => count('brand_id', b.id) }, { key: 's', label: 'Status', render: b => <Status s={b.status} />, sort: b => b.status }]} /></Card>}
    <Modal open={!!edit} onClose={() => setEdit(null)} size="sm" title={`${edit?.id ? 'Edit' : 'New'} ${edit?.kind}`} foot={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
      {edit && <div className="form"><Field label="Name" required error={err}><Input value={edit.name} invalid={!!err} onChange={e => { setEdit({ ...edit, name: e.target.value }); setErr(''); }} /></Field><label className="row row--between"><span>Active</span><Switch checked={edit.status === 'active'} onChange={x => setEdit({ ...edit, status: x ? 'active' : 'inactive' })} label="Active" /></label>{edit.id && edit.status === 'inactive' && count(edit.kind === 'brand' ? 'brand_id' : 'category_id', edit.id) > 0 && <p className="muted" style={{ fontSize: 12 }}>Products keep this {edit.kind}; it just can't be picked for new products.</p>}</div>}
    </Modal>
  </>;
}
