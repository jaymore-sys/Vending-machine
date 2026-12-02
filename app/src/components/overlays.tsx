// Overlays (MASTER_COMPONENTS §6, MASTER_ANIMATIONS M3–M8): native <dialog> + GSAP motion with exit animations.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X, CircleCheck, TriangleAlert, CircleX } from 'lucide-react';
import { gsap, t, E, phone, reduced } from '../motion';
import { useApp } from '../state/app';
import { Button, IconButton } from './ui';

/** Keep children mounted while an exit animation plays. */
function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => { if (open) setMounted(true); }, [open]);
  return [mounted, () => setMounted(false)] as const;
}
function useSheetDrag(panel: RefObject<HTMLElement | null>, onClose: () => void) {
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (!phone() || (e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
      const el = panel.current!; const y0 = e.clientY, t0 = performance.now(); let dy = 0;
      const mv = (ev: PointerEvent) => { dy = ev.clientY - y0; gsap.set(el, { y: dy < 0 ? dy * 0.2 : dy }); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); const v = dy / Math.max(1, performance.now() - t0); if (dy > el.offsetHeight / 3 || (dy > 40 && v > 0.6)) onClose(); else gsap.to(el, { y: 0, duration: t(0.5), ease: 'back.out(1.6)', clearProps: 'transform' }); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    },
  };
}

interface DlgProps { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; foot?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl'; anchor?: Element | null; wide?: boolean }
/** M5 modal: grows from the triggering element (pass `anchor`), bottom sheet on phones. */
export function Modal({ open, onClose, title, sub, children, foot, size = 'md', anchor }: DlgProps) {
  const [mounted, unmount] = usePresence(open);
  const dlg = useRef<HTMLDialogElement>(null), panel = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null), from = useRef<Element | null>(null);
  const drag = useSheetDrag(panel, onClose);
  useLayoutEffect(() => {
    if (!mounted) return;
    const d = dlg.current!, p = panel.current!;
    if (open) {
      if (!d.open) d.showModal();
      from.current = anchor ?? document.activeElement;
      gsap.fromTo(scrim.current, { opacity: 0 }, { opacity: 1, duration: t(0.3) });
      if (phone()) gsap.fromTo(p, { yPercent: 100 }, { yPercent: 0, duration: t(0.55), ease: E.outStrong, clearProps: 'transform' });
      else { const a = from.current?.getBoundingClientRect(), r = p.getBoundingClientRect(); const ox = a?.width ? a.left + a.width / 2 - r.left : r.width / 2, oy = a?.width ? a.top + a.height / 2 - r.top : r.height / 2; gsap.fromTo(p, { scale: 0.86, opacity: 0, transformOrigin: `${ox}px ${oy}px` }, { scale: 1, opacity: 1, duration: t(0.5), ease: 'back.out(1.5)', clearProps: 'transform,opacity' }); }
      (p.querySelector<HTMLElement>('[data-autofocus]') ?? p.querySelector<HTMLElement>('.modal__body input, .modal__body select, .modal__body textarea') ?? p)?.focus({ preventScroll: true });
    } else {
      gsap.to(scrim.current, { opacity: 0, duration: t(0.22) });
      gsap.to(p, { ...(phone() ? { yPercent: 100, duration: t(0.3), ease: 'power3.in' } : { scale: 0.94, opacity: 0, duration: t(0.2), ease: E.in }), onComplete: () => { d.close(); unmount(); (from.current as HTMLElement | null)?.focus?.({ preventScroll: true }); } });
      if (reduced()) { d.close(); unmount(); }
    }
  }, [open, mounted]);
  if (!mounted) return null;
  return createPortal(<dialog ref={dlg} className="dlg" onCancel={e => { e.preventDefault(); onClose(); }} aria-label={typeof title === 'string' ? title : undefined}>
    <div ref={scrim} className="scrim" onClick={onClose} />
    <div className="modal-wrap"><div ref={panel} className={`modal${size !== 'md' ? ` modal--${size}` : ''}`} tabIndex={-1} role="document">
      <div className="sheet__grip" {...drag}><i /></div>
      <div className="modal__head" {...drag}><div className="grow"><h2>{title}</h2>{sub && <p>{sub}</p>}</div><IconButton label="Close" size="sm" tip={false} onClick={onClose}><X size={18} /></IconButton></div>
      <div className="modal__body">{children}</div>
      {foot && <div className="modal__foot">{foot}</div>}
    </div></div>
  </dialog>, document.body);
}
/** M6 drawer: slides from the right (bottom sheet on phones), body blocks stagger in. */
export function Drawer({ open, onClose, title, sub, children, foot, wide }: DlgProps) {
  const [mounted, unmount] = usePresence(open);
  const dlg = useRef<HTMLDialogElement>(null), panel = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null), from = useRef<Element | null>(null);
  const drag = useSheetDrag(panel, onClose);
  useLayoutEffect(() => {
    if (!mounted) return;
    const d = dlg.current!, p = panel.current!;
    if (open) {
      if (!d.open) d.showModal(); from.current = document.activeElement;
      gsap.fromTo(scrim.current, { opacity: 0 }, { opacity: 1, duration: t(0.3) });
      gsap.fromTo(p, phone() ? { yPercent: 100 } : { xPercent: 104 }, { xPercent: 0, yPercent: 0, duration: t(0.6), ease: E.outStrong, clearProps: 'transform' });
      if (!reduced()) gsap.fromTo(p.querySelectorAll('.drawer__body > *'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.12, stagger: 0.04, ease: E.out, clearProps: 'transform,opacity' });
      p.focus({ preventScroll: true });
    } else {
      gsap.to(scrim.current, { opacity: 0, duration: t(0.25) });
      gsap.to(p, { ...(phone() ? { yPercent: 100 } : { xPercent: 104 }), duration: t(0.32), ease: 'power3.in', onComplete: () => { d.close(); unmount(); (from.current as HTMLElement | null)?.focus?.({ preventScroll: true }); } });
      if (reduced()) { d.close(); unmount(); }
    }
  }, [open, mounted]);
  if (!mounted) return null;
  return createPortal(<dialog ref={dlg} className="dlg" onCancel={e => { e.preventDefault(); onClose(); }} aria-label={typeof title === 'string' ? title : undefined}>
    <div ref={scrim} className="scrim" onClick={onClose} />
    <div ref={panel} className={`drawer${wide ? ' drawer--wide' : ''}`} tabIndex={-1}>
      <div className="sheet__grip" {...drag}><i /></div>
      <div className="drawer__head" {...drag}><div className="grow"><h2>{title}</h2>{sub && <p>{sub}</p>}</div><IconButton label="Close" size="sm" tip={false} onClick={onClose}><X size={18} /></IconButton></div>
      <div className="drawer__body">{children}</div>
      {foot && <div className="drawer__foot">{foot}</div>}
    </div>
  </dialog>, document.body);
}

/** M3 popover anchored to an element; closes on outside pointerdown, Esc, resize. */
export function Popover({ anchor, open, onClose, children, align = 'start', className = '', width }: { anchor: HTMLElement | null; open: boolean; onClose: () => void; children: ReactNode; align?: 'start' | 'end'; className?: string; width?: number }) {
  const [mounted, unmount] = usePresence(open);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!mounted || !anchor || !ref.current) return;
    const el = ref.current;
    if (open) {
      const a = anchor.getBoundingClientRect(), r = el.getBoundingClientRect();
      let left = align === 'end' ? a.right - r.width : a.left; left = Math.max(10, Math.min(left, innerWidth - r.width - 10));
      let top = a.bottom + 8, above = false; if (top + r.height > innerHeight - 10 && a.top - r.height - 8 > 10) { top = a.top - r.height - 8; above = true; }
      Object.assign(el.style, { left: `${left}px`, top: `${top}px` });
      gsap.fromTo(el, { scale: 0.92, opacity: 0, y: -6, transformOrigin: `${a.left + a.width / 2 - left}px ${above ? '100%' : '0%'}` }, { scale: 1, opacity: 1, y: 0, duration: t(0.4), ease: 'back.out(2)', clearProps: 'transform,opacity' });
      el.querySelector<HTMLElement>('input, [role=menuitem], button')?.focus({ preventScroll: true });
    } else { gsap.to(el, { scale: 0.96, opacity: 0, duration: t(0.15), ease: E.in, onComplete: unmount }); if (reduced()) unmount(); }
  }, [open, mounted, anchor]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !anchor?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(); anchor?.focus(); } };
    document.addEventListener('pointerdown', down, true); document.addEventListener('keydown', key, true); addEventListener('resize', onClose);
    return () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key, true); removeEventListener('resize', onClose); };
  }, [open, anchor, onClose]);
  if (!mounted) return null;
  return createPortal(<div ref={ref} className={`pop ${className}`} style={{ left: -9999, top: 0, width }} role="dialog">{children}</div>, anchor?.closest('dialog') ?? document.body);
}
export interface MenuItem { label?: string; icon?: ReactNode; run?: () => void; danger?: boolean; checked?: boolean; disabled?: boolean; kbd?: string; sep?: boolean; heading?: string }
export function Menu({ items, onDone }: { items: MenuItem[]; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = (e: React.KeyboardEvent) => { const btns = [...(ref.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not(:disabled)') ?? [])]; const i = btns.indexOf(document.activeElement as HTMLElement); if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length]?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length]?.focus(); } };
  return <div ref={ref} role="menu" onKeyDown={key}>{items.map((it, i) => it.sep ? <div key={i} className="menu__sep" /> : it.heading ? <div key={i} className="menu__label">{it.heading}</div> : <button key={i} type="button" role="menuitem" className={`menu__item${it.danger ? ' menu__item--danger' : ''}`} disabled={it.disabled} title={it.disabled ? "You don't have permission for this action" : undefined} onClick={() => { onDone(); it.run?.(); }}>{it.icon}<span className="grow">{it.label}</span>{it.kbd && <span className="kbd">{it.kbd}</span>}{it.checked && <span className="menu__tick">✓</span>}</button>)}</div>;
}
/** Convenience: a button that opens a menu. */
export function MenuButton({ items, children, align = 'end', render }: { items: MenuItem[]; children?: ReactNode; align?: 'start' | 'end'; render?: (open: () => void, ref: (el: HTMLElement | null) => void) => ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null); const [open, setOpen] = useState(false);
  return <>{render ? render(() => setOpen(o => !o), setEl) : <span ref={setEl} onClick={() => setOpen(o => !o)} style={{ display: 'inline-flex' }}>{children}</span>}<Popover anchor={el} open={open} onClose={() => setOpen(false)} align={align}><Menu items={items} onDone={() => setOpen(false)} /></Popover></>;
}

/** M7 toasts. */
export function Toasts() {
  const { toasts, dismissToast } = useApp();
  const ref = useRef<HTMLDivElement>(null), seen = useRef(new Set<number>());
  useLayoutEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>('.toast').forEach(el => { const id = +el.dataset.id!; if (!seen.current.has(id)) { seen.current.add(id); gsap.fromTo(el, { y: 30, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: t(0.5), ease: 'back.out(1.8)' }); } if (el.dataset.closing === 'true') gsap.to(el, { y: 16, opacity: 0, duration: t(0.25), ease: E.in }); });
  }, [toasts]);
  // Top layer: re-show as a manual popover so toasts sit above any open <dialog>.
  useLayoutEffect(() => { const el = ref.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null; if (!el?.showPopover) return; try { if (el.matches(':popover-open')) el.hidePopover!(); if (toasts.length) el.showPopover(); } catch { /* unsupported */ } }, [toasts.length]);
  return createPortal(<div ref={ref} className="toasts" role="status" aria-live="polite" {...{ popover: 'manual' }}>{toasts.map(ts => <div key={ts.id} data-id={ts.id} data-closing={!!ts.closing} className={`toast toast--${ts.tone}`}>{ts.tone === 'good' ? <CircleCheck size={18} /> : ts.tone === 'warn' ? <TriangleAlert size={18} /> : <CircleX size={18} />}<span>{ts.text}</span>{ts.action && <button type="button" onClick={() => { ts.action!.run(); dismissToast(ts.id); }}>{ts.action.label}</button>}<button type="button" aria-label="Dismiss" onClick={() => dismissToast(ts.id)} style={{ color: 'inherit', opacity: 0.6, padding: '0 6px' }}><X size={15} /></button></div>)}</div>, document.body);
}
/** Confirm dialog with optional required reason (schema: suspend, reject, refunds need reasons). */
export function ConfirmHost() {
  const { confirmReq, closeConfirm } = useApp();
  const [reason, setReason] = useState(''); const [err, setErr] = useState(false); const keep = useRef(confirmReq);
  if (confirmReq) keep.current = confirmReq;
  const c = keep.current;
  useEffect(() => { if (confirmReq) { setReason(''); setErr(false); } }, [confirmReq]);
  const ok = () => { if (c?.reason?.required && !reason.trim()) { setErr(true); return; } closeConfirm(reason || 'ok'); };
  return <Modal open={!!confirmReq} onClose={() => closeConfirm(false)} size="sm" title={c?.title ?? ''} sub={c?.text} foot={<><Button onClick={() => closeConfirm(false)}>Cancel</Button><Button variant={c?.danger ? 'danger-fill' : 'primary'} onClick={ok} data-autofocus={!c?.reason}>{c?.confirmLabel ?? 'Confirm'}</Button></>}>
    {c?.reason && <label className="field"><span className="field__label">{c.reason.label}{c.reason.required && <i> *</i>}</span><textarea className="textarea" value={reason} aria-invalid={err} placeholder={c.reason.placeholder} onChange={e => { setReason(e.target.value); setErr(false); }} />{err && <span className="field__error">A reason is required.</span>}</label>}
  </Modal>;
}
/** M8 tooltips for any [data-tip] element (hover / focus, 300 ms intent delay). */
export function TipLayer() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; side: 'b' | 'r' } | null>(null); const host = useRef<Element | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer = 0;
    const show = (e: Event) => { const el = (e.target as HTMLElement).closest?.<HTMLElement>('[data-tip]'); if (!el) return; clearTimeout(timer); timer = window.setTimeout(() => { const r = el.getBoundingClientRect(); host.current = el.closest('dialog'); const side = el.closest('.side') ? 'r' : 'b'; if (side === 'r' && !document.documentElement.classList.contains('is-rail') && innerWidth > 1279) return; setTip({ text: el.dataset.tip!, x: side === 'r' ? r.right + 12 : r.left + r.width / 2, y: side === 'r' ? r.top + r.height / 2 : r.bottom + 10, side }); }, e.type === 'focusin' ? 0 : 300); };
    const hide = () => { clearTimeout(timer); setTip(null); };
    document.addEventListener('pointerover', show); document.addEventListener('focusin', show); document.addEventListener('pointerout', hide); document.addEventListener('focusout', hide); document.addEventListener('pointerdown', hide);
    return () => { document.removeEventListener('pointerover', show); document.removeEventListener('focusin', show); document.removeEventListener('pointerout', hide); document.removeEventListener('focusout', hide); document.removeEventListener('pointerdown', hide); };
  }, []);
  useLayoutEffect(() => { if (tip && ref.current && !reduced()) gsap.fromTo(ref.current, { opacity: 0, x: tip.side === 'r' ? -4 : 0, y: tip.side === 'b' ? -4 : 0 }, { opacity: 1, x: 0, y: 0, duration: 0.25, ease: E.out }); }, [tip?.text, tip?.x]);
  if (!tip || matchMedia('(hover: none)').matches) return null;
  return createPortal(<div ref={ref} className="tip" role="tooltip" style={{ left: tip.x, top: tip.y, translate: tip.side === 'r' ? '0 -50%' : '-50% 0' }}>{tip.text}</div>, host.current ?? document.body);
}
