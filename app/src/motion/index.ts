// VendTech24 motion system — implements MASTER_ANIMATIONS.md (IDs in comments). Components never hard-code timings.
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { useEffect, useRef, type RefObject } from 'react';

gsap.registerPlugin(Flip, useGSAP);
gsap.ticker.lagSmoothing(34, 16);
export { gsap, Flip, useGSAP };

// §1.1 / §1.2 tokens
export const D = { xs: 0.15, sm: 0.25, md: 0.45, lg: 0.6, xl: 0.75, count: 1.2, chart: 1.1, draw: 1.2 } as const;
export const E = {
  out: 'power3.out', outStrong: 'expo.out', outQuint: 'power4.out', inOut: 'power3.inOut', in: 'power2.in',
  pop: 'back.out(2)', popStrong: 'back.out(3)', elastic: 'elastic.out(1, 0.5)', soft: 'sine.out',
} as const;

const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const mqPhone = matchMedia('(max-width: 760px)');
const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
export const reduced = () => mqReduce.matches || document.documentElement.dataset.motion === 'reduced';
export const phone = () => mqPhone.matches;
export const t = (s: number) => (reduced() ? 0 : s);
type Els = Element | Element[] | NodeListOf<Element> | null | undefined;
const arr = (e: Els): Element[] => (!e ? [] : e instanceof Element ? [e] : Array.from(e));

/** Boot gate: while the 3D preloader covers the page the app is already mounted underneath; entrance animations queue
 *  here and start when main.tsx opens the gate at the reveal, so nothing animates unseen or competes with the dive. */
let gateOpen = false; const gateQueue: (() => void)[] = [];
export const afterBoot = (f: () => void) => { if (gateOpen) f(); else gateQueue.push(f); };
export const openGate = () => { gateOpen = true; gateQueue.splice(0).forEach(f => f()); };

/** Lift is armed only after the app intro completes (K). */
export const motionState = { liftArmed: false };

// P1 headline character reveal
export function splitHeadline(el: HTMLElement | null, text: string) {
  if (!el) return;
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map(w => `<span class="word" aria-hidden="true">${[...w].map(c => `<span class="ch">${c.replace(/[&<>]/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[s]!))}</span>`).join('')}</span>`).join(' ');
  gsap.fromTo(el.querySelectorAll('.ch'), { yPercent: 115, rotation: 6 }, { yPercent: 0, rotation: 0, duration: t(0.85), ease: E.outQuint, stagger: t(0.022), clearProps: 'transform' });
}
// P2 tilted rise
export const tiltRise = (els: Els, { delay = 0, stagger = 0.07 } = {}) => {
  const a = arr(els); if (!a.length) return;
  return phone()
    ? gsap.fromTo(a, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: t(0.55), ease: E.soft, stagger: t(0.035), delay: t(Math.min(delay, 0.1)), clearProps: 'transform,opacity' })
    : gsap.fromTo(a, { opacity: 0, y: 30, rotation: (i: number) => (i % 2 ? 1.6 : -1.6) }, { opacity: 1, y: 0, rotation: 0, duration: t(0.85), ease: 'back.out(1.15)', stagger: t(stagger), delay: t(delay), clearProps: 'transform,opacity' });
};
// P3 card rise
export const rise = (els: Els, { delay = 0, stagger = 0.05, y = 18 } = {}) => {
  const a = arr(els); if (!a.length) return;
  return phone()
    ? gsap.fromTo(a, { opacity: 0, y: Math.min(y, 12) }, { opacity: 1, y: 0, duration: t(0.55), ease: E.soft, stagger: t(Math.min(stagger, 0.035)), delay: t(delay), clearProps: 'transform,opacity' })
    : gsap.fromTo(a, { opacity: 0, y, scale: 0.988 }, { opacity: 1, y: 0, scale: 1, duration: t(D.xl), ease: E.outStrong, stagger: t(stagger), delay: t(delay), clearProps: 'transform,opacity' });
};
// P4 row / tile fade
export const fadeRows = (els: Els, { delay = 0.18, stagger = 0.03, y = 0 } = {}) => {
  const a = arr(els).slice(0, 14); if (!a.length) return;
  return gsap.fromTo(a, { opacity: 0, y }, { opacity: 1, y: 0, duration: t(phone() ? 0.4 : D.md), ease: E.soft, stagger: t(stagger), delay: t(delay), clearProps: 'transform,opacity' });
};
// P5 count-up
const counters = new WeakMap<Element, { v: number }>();
export function countTo(el: HTMLElement | null, to: number, fmt: (n: number) => string, duration: number = D.count) {
  if (!el) return;
  const s = counters.get(el) ?? { v: 0 }; counters.set(el, s);
  gsap.killTweensOf(s);
  if (reduced() || s.v === to) { s.v = to; el.textContent = fmt(to); return; }
  el.textContent = fmt(s.v);
  gsap.to(s, { v: to, duration, ease: E.out, onUpdate: () => { el.textContent = fmt(s.v); }, onComplete: () => { el.textContent = fmt(to); } });
}
// P6 sliding indicator (clip-path stretch). parent must be the indicator's offsetParent.
type Box = { t: number; r: number; b: number; l: number };
export function slideIndicator(ind: HTMLElement | null, target: HTMLElement | null, radius: number, { animate = true, line = false } = {}) {
  if (!ind) return;
  const p = ind.parentElement!;
  if (!target || !target.offsetWidth) { gsap.set(ind, { opacity: 0 }); return; }
  if (line) ind.style.width = '0px'; else ind.style.height = '0px';   // its own old size must not stretch the area it measures
  const W = p.scrollWidth, H = p.scrollHeight;
  const next: Box = line
    ? { t: 0, b: 0, l: target.offsetLeft, r: W - target.offsetLeft - target.offsetWidth }
    : { t: target.offsetTop, b: H - target.offsetTop - target.offsetHeight, l: target.offsetLeft, r: W - target.offsetLeft - target.offsetWidth };
  if (line) ind.style.width = W + 'px'; else ind.style.height = H + 'px';
  const anyInd = ind as HTMLElement & { __st?: Box };
  const st = anyInd.__st;
  const apply = (b: Box) => gsap.set(ind, { clipPath: `inset(${b.t}px ${b.r}px ${b.b}px ${b.l}px round ${radius}px)`, opacity: 1 });
  if (!animate || reduced() || !st) { anyInd.__st = { ...next }; apply(next); return; }
  gsap.killTweensOf(st);
  const vertical = Math.abs(next.t - st.t) > Math.abs(next.l - st.l);
  const fwd = vertical ? next.t > st.t : next.l > st.l;
  const [lead, trail] = (vertical ? (fwd ? ['b', 't'] : ['t', 'b']) : fwd ? ['r', 'l'] : ['l', 'r']) as (keyof Box)[];
  const cross = (vertical ? ['l', 'r'] : ['t', 'b']) as (keyof Box)[];
  const up = () => apply(st);
  gsap.to(st, { [lead]: next[lead], duration: 0.36, ease: 'power3.out', onUpdate: up });
  gsap.to(st, { [trail]: next[trail], duration: 0.55, ease: 'power3.inOut', onUpdate: up });
  gsap.to(st, { [cross[0]]: next[cross[0]], [cross[1]]: next[cross[1]], duration: 0.45, ease: 'power3.inOut', onUpdate: up });
}
// P7 icon pop
export const pop = (el?: Element | null) => { if (!el || reduced()) return; gsap.fromTo(el.querySelector('svg') ?? el, { scale: 0.7 }, { scale: 1, duration: 0.55, ease: E.popStrong, overwrite: true }); };
// P8 press bounce
export const press = (el?: Element | null) => { if (!el || reduced()) return; gsap.fromTo(el, { scale: 0.94 }, { scale: 1, duration: D.md, ease: E.elastic, clearProps: 'transform' }); };
// P11 value flash
export function flash(el?: HTMLElement | null) {
  if (!el) return;
  el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
  if (!reduced()) gsap.fromTo(el, { y: -4, scale: 1.08 }, { y: 0, scale: 1, duration: 0.55, ease: 'back.out(2.4)', overwrite: 'auto', clearProps: 'transform' });
}
// P12 float-up delta
export function floatUp(anchor: Element | null, text: string, bad = false) {
  if (!anchor || reduced()) return;
  const r = anchor.getBoundingClientRect();
  const s = Object.assign(document.createElement('span'), { className: 'float-up', textContent: text });
  if (bad) s.style.color = 'var(--bad)';
  Object.assign(s.style, { left: `${r.left + r.width / 2}px`, top: `${r.top}px` });
  document.body.append(s);
  gsap.fromTo(s, { opacity: 0, y: 6, xPercent: -50, scale: 0.9 }, { keyframes: [{ opacity: 1, y: -12, scale: 1, duration: 0.35, ease: 'back.out(2)' }, { opacity: 0, y: -40, duration: 0.8, ease: E.in, delay: 0.6 }], onComplete: () => s.remove() });
}
// P13 shake
export const shake = (el?: Element | null) => { if (!el || reduced()) return; gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: 0.42, ease: 'power2.out', clearProps: 'transform' }); };
// P14 FLIP helper: capture → mutate (React render) → play in useLayoutEffect
export const flipCapture = (root: Element | null) => (root ? Flip.getState(root.querySelectorAll('[data-flip]')) : null);
export function flipPlay(state: ReturnType<typeof Flip.getState> | null) {
  if (!state || reduced()) return;
  Flip.from(state, { duration: 0.5, ease: E.out, absolute: false, onEnter: e => gsap.fromTo(e, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: E.out }), onLeave: e => gsap.to(e, { opacity: 0, x: -12, duration: 0.25, ease: E.in }) });
}
// P15 line draw
export function drawPath(path: SVGPathElement | SVGPolylineElement | null, delay = 0.3, duration: number = D.draw) {
  if (!path || reduced()) return;
  const len = (path as SVGPathElement).getTotalLength?.() ?? 0;
  gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration, delay, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' });
}

// P9 hover lift + P10 magnetic as hooks
export function useLift<T extends HTMLElement>(ref: RefObject<T | null>, enabled = true) {
  useEffect(() => {
    const el = ref.current; if (!el || !enabled || !mqFine.matches) return;
    const enter = () => motionState.liftArmed && !reduced() && gsap.to(el, { y: -4, duration: 0.45, ease: E.out, overwrite: 'auto' });
    const leave = () => motionState.liftArmed && gsap.to(el, { y: 0, duration: 0.5, ease: E.out, overwrite: 'auto', clearProps: 'transform' });
    el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave); };
  }, [ref, enabled]);
}
export function useMagnetic<T extends HTMLElement>(ref: RefObject<T | null>) {
  useEffect(() => {
    const el = ref.current; if (!el || !mqFine.matches) return;
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: E.out }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: E.out });
    const move = (e: PointerEvent) => { if (reduced()) return; const r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.2); qy((e.clientY - r.top - r.height / 2) * 0.28); };
    const leave = () => { qx(0); qy(0); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [ref]);
}

// §4 page entrance: run once per mount on the page root; pass the choreography.
export function usePageEntrance(ref: RefObject<HTMLElement | null>, run: (q: (sel: string) => Element[]) => void, deps: unknown[] = []) {
  const done = useRef(false);
  useGSAP(() => {
    const root = ref.current; if (!root) return;
    const q = (sel: string) => Array.from(root.querySelectorAll(sel));
    run(q); done.current = true;
  }, { scope: ref, dependencies: deps });
}

// S1–S4 app intro
export function playIntro(shell: HTMLElement) { afterBoot(() => runIntro(shell)); }
function runIntro(shell: HTMLElement) {
  if (reduced()) { motionState.liftArmed = true; return; }
  document.documentElement.dataset.intro = 'on';
  const tl = gsap.timeline({ onComplete: () => { motionState.liftArmed = true; delete document.documentElement.dataset.intro; } });
  if (!phone()) {
    tl.fromTo(shell.querySelector('.side'), { x: -28, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: E.outStrong, clearProps: 'transform,opacity' }, 0);
    tl.fromTo(shell.querySelectorAll('.side__head, .switcher, .side__search, .nav__label, .nav > div > .nav__item, .nav-group, .side__foot > *'), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.5, ease: E.out, stagger: 0.03, clearProps: 'transform,opacity' }, 0.12);
    tl.fromTo(shell.querySelectorAll('.nav__pill, .nav__bar'), { opacity: 0 }, { opacity: 1, duration: 0.4, ease: E.out }, 0.55);
  }
  tl.fromTo(shell.querySelectorAll('.top > *:not(.top__tools), .top__tools > *'), { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: E.out, stagger: 0.035, clearProps: 'transform,opacity' }, 0.15);
  tl.fromTo(shell.querySelector('.stage .panel'), { opacity: 0, y: phone() ? 0 : 14 }, { opacity: 1, y: 0, duration: 0.7, ease: E.outStrong, clearProps: 'transform,opacity' }, 0.08);
}

// S17 bell ring
export function ringBell(btn: Element | null) {
  if (!btn || reduced()) return;
  gsap.fromTo(btn.querySelector('svg'), { rotation: 0 }, { keyframes: { rotation: [0, 16, -14, 10, -6, 0] }, duration: 0.8, ease: 'power2.out', transformOrigin: '50% 10%' });
  const b = btn.querySelector('.ibtn__badge'); if (b) gsap.fromTo(b, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: E.popStrong });
}

// S18 theme switch (View Transitions + WAAPI circle reveal)
export function switchTheme(apply: () => void, from?: Element | null) {
  const vt = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition;
  if (!vt || reduced()) { apply(); return; }
  const r = from?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth - 40, y = r ? r.top + r.height / 2 : 40;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  vt.call(document, apply).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 450, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
}
