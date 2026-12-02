// Locale helpers (G-28): ₹ with en-IN grouping, Asia/Kolkata time. Money arrives in paise (schema).
const TZ = 'Asia/Kolkata';
const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n: number) => nf0.format(Math.round(n));
export const inr = (paise: number, dec = true) => `${paise < 0 ? '−' : ''}₹${(dec ? nf2 : nf0).format(Math.abs(paise) / 100)}`;
export const inrCompact = (paise: number) => {
  const r = Math.abs(paise) / 100, s = paise < 0 ? '−' : '';
  if (r >= 1e7) return `${s}₹${(r / 1e7).toFixed(2)}Cr`;
  if (r >= 1e5) return `${s}₹${(r / 1e5).toFixed(2)}L`;
  if (r >= 1e3) return `${s}₹${(r / 1e3).toFixed(1)}k`;
  return `${s}₹${nf0.format(r)}`;
};
export const pct = (n: number, dec = 1) => `${(n * 100).toFixed(dec)}%`;
const dtf = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const dtmf = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
const tf = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });
const dmf = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short' });
export const date = (v: string | number | null | undefined) => (v == null ? '—' : dtf.format(new Date(v)));
export const dateTime = (v: string | number | null | undefined) => (v == null ? '—' : dtmf.format(new Date(v)).replace(' am', ' AM').replace(' pm', ' PM'));
export const time = (v: string | number | null | undefined) => (v == null ? '—' : tf.format(new Date(v)).replace(' am', ' AM').replace(' pm', ' PM'));
export const dayMonth = (v: string | number) => dmf.format(new Date(v));
export function ago(v: string | number | null | undefined) {
  if (v == null) return '—';
  const s = (Date.now() - new Date(v).getTime()) / 1000;
  if (s < 0) { const f = -s; if (f < 3600) return `in ${Math.round(f / 60)} min`; if (f < 86400) return `in ${Math.round(f / 3600)} h`; return `in ${Math.round(f / 86400)} d`; }
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} d ago`;
  return date(v);
}
export const initials = (name: string) => name.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const title = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
export const bytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);
export const paise = (rupees: string) => { const t = rupees.replace(/[₹,\s]/g, ''); return /^\d+(\.\d{0,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : NaN; };

export function downloadCSV(name: string, rows: (string | number | null | undefined)[][]) {
  const body = rows.map(r => r.map(c => { const s = c == null ? '' : String(c); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([body], { type: 'text/csv' })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const plural = (n: number, word: string) => `${num(n)} ${n === 1 ? word.replace(/ies$/, 'y').replace(/s$/, '') : word}`;
