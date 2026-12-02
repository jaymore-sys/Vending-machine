# ANIMATIONS.md — Sprig motion specification

Evidence: **[M]** measured (runtime GSAP log / shipped CSS / code) · **[O]** observed · **[E]** estimated. Same method as Kovra: the bundled **GSAP 3.15.0** instance was exposed in a local headless Chromium and every tween logged during 26 route loads and about 85 interactions. Durations are in **ms**. Visual references: `screenshots/film-entrance-*` (dashboard entrance at 0.15×) and `screenshots/motion-tour.webm`.

---

## 1. Global rules

| Rule | Detail |
|---|---|
| Engines | **GSAP** for entrances, indicators, charts, overlays and feedback; **CSS transitions** (114 declarations) for hover / colour / border / shadow and a few transforms. [M] |
| CSS curves | `--ease-out: cubic-bezier(.22,1,.36,1)` and **`--spring: cubic-bezier(.34,1.56,.64,1)`** (overshoot), both used in CSS. [M] |
| Default CSS timing | `.2s` (colour, background, border, shadow) and `.15s` (table rows, list rows) with the browser default `ease`. [M] |
| Signature GSAP eases | `power3.out` (most used, 95×), `back.out(1.4–4)`, and **`elastic.out(1, 0.3–0.75)`**, which gives Sprig its playful feel. [M] |
| Reduced motion | `prefers-reduced-motion: reduce` makes every GSAP duration, delay and stagger **0** (helper `G(x)`); looping pulses are skipped. There's no in-app motion setting. [M] |
| No-JS safety | Cards start hidden only under `html.js .view:not([data-entered]) .card {opacity:0}`. [M] |
| Scroll-triggered | **None** (ScrollTrigger is not registered; no IntersectionObserver). The phone tab bar hides on scroll-down with a CSS transform. [M] |
| Loading states | No skeletons. The AI reply shows **typing dots** (3 × 6 px, `y −4` yoyo, 300 ms `sine.inOut`, stagger 120 ms, infinite) for about 750 ms. The note editor shows a pulsing "saving" dot (CSS `ned-pulse` .9 s alternate). [M] |
| Infinite loops | Map hot-pin pulse (scale .3 → 1.6, opacity .55 → 0, 1.8 s `power2.out`, stagger 500 ms); workflow "live" pulses (scale 1 → 2.8, 1.7 s, stagger 350 ms). [M] |

### 1.1 Ease reference
| GSAP | CSS approximation |
|---|---|
| `power2.in` | `cubic-bezier(.32,0,.67,0)` |
| `power2.out` | `cubic-bezier(.33,1,.68,1)` |
| `power2.inOut` | `cubic-bezier(.65,0,.35,1)` |
| `power3.out` | `cubic-bezier(.25,1,.5,1)` |
| `power3.inOut` | `cubic-bezier(.76,0,.24,1)` |
| `power4.out` | `cubic-bezier(.22,1,.36,1)` |
| `back.out(1.4–1.8)` | ≈ `var(--spring)` `cubic-bezier(.34,1.56,.64,1)` |
| `elastic.out(1, 0.5)` | no bezier equivalent; use GSAP, or CSS `linear()` with sampled points [E] |

---

## 2. Motion primitives [M]

| # | Name | From → to | Dur | Delay | Ease | Stagger | Used on |
|---|---|---|---|---|---|---|---|
| P1 | **Title word rise** | each word `.w`: `yPercent 80, opacity 0 →` | 600 | 0 | `power3.out` | 60 / word | Top-bar page title on every route change |
| P2 | **Card rise** | `opacity 0, y 18 → 1, 0` | 600 | per page | `power3.out` | 60–80 | All cards (`.card`) |
| P3 | **Row rise** | `opacity 0, y 10–12 → 1, 0` | 450–500 | 120–200 | `power3.out` | 35 | Table rows, mail rows, gallery cards |
| P4 | **Press bounce** | `scale .94 → 1` | 450 | — | `elastic.out(1, 0.5)` | — | Clicked buttons, chips, segmented buttons, calendar days, workflow cards |
| P5 | **Counter** | object `{v}` → value, text `prefix + format(v)` | **1400** (also 900–1200 per widget) | 0–550 | `power3.out` | — | KPIs, revenue, counts, storage %, prices |
| P6 | **Line draw** | `strokeDashoffset 1 → 0` (`pathLength=1`) | 1200 | 200 + i × 80 | `power2.inOut` | — | KPI sparklines, workflow connectors (450 ms) |
| P7 | **FLIP re-order** | moved items `x/y = old − new → 0`; new items `opacity 0, y 10 → 1, 0` | 500 / 400 | — | `power3.out` | — | Filtered lists (contacts, notes, help search) |
| P8 | **Leave-left** | `opacity → 0, x → −12` | 250 | — | `power2.in` | — | Removed list items |
| P9 | **Shake (invalid)** | `x −6 → 0` | 400 | — | `elastic.out(1, 0.3)` | — | First invalid field on submit |
| P10 | **Icon spin-pop** | star: `scale .3, rotate −72 → 1, 0` (700); pin: `scale .4, rotate −50 → 1, 0` (600); tick: `scale .3, rotate −45 → 1, 0` (450) | — | — | `back.out(3)` | — | Star, pin, checkbox ticks |
| P11 | **Delta pop** | `scale .7, opacity 0 → 1, 1` | 500 | — | `back.out(2.5)` | — | Delta pills after data changes |
| P12 | **Saved flash** | "Saved" chip `opacity 0, scale .6, x 6 → 1, 1, 0` (450, `back.out(2.6)`), then fades out `x 4` after 1400 ms | | | | | Autosave confirmations |

---

## 3. Shell

### 3.1 App intro (first load) [M]
One timeline, `defaults: {ease: 'power3.out'}`:
| Target | From | Dur | Position | Stagger |
|---|---|---|---|---|
| `.brand, .side__collapse, .workspace` | `opacity 0, y −8` | 500 | 0 | 50 |
| Nav items, group heads, sub-items | `opacity 0, x −12` | 500 | 100 ms | 30 |
| `.top__tools > *` (bell, search, Share) | `opacity 0, y −8` | 500 | 150 ms | 60 |
| `.storage, .me` | `opacity 0, y 12` | 500 | 350 ms | 80 |
| Storage meter | `scaleX 0 → .9` and "0 → 90 %" counter | 1200 | 500 ms (call) | — |
| Sidebar active pill (first placement) | `scaleX .6, opacity 0 → 1, 1` at the active item's y | 600 | delay 500 ms | `back.out(2)` |

The route's own entrance (§4) starts at the same time. Frames: `film-entrance-*`.

### 3.2 Route change (hash navigation) [M]
1. Clicked nav icon: `scale .8 → 1`, 500 ms `elastic.out(1, 0.45)`.
2. **Sidebar pill** slides to the new item: `y`, `height` → target, **550 ms `back.out(1.4)`** (slight overshoot).
3. **Old view out:** `opacity → 0, y → −8`, **180 ms `power2.in`**.
4. **New view in:** `opacity 0 → 1`, 250 ms; title words rise (P1); the page's `enter()` choreography runs (§4); focus moves to the title.
5. `window.scrollTo(0)` and `document.title = "{Page} · Sprig"`.
Total ≈ 180 ms out + about 600–900 ms in. Detail routes (`#/companies/co1`) keep the list view and open a drawer (§3.8).

### 3.3 Sidebar collapse / expand [M]
CSS only: `.app` `grid-template-columns` `264px → 76px` over **450 ms `--ease-out`**; labels hide instantly (`display:none`); the collapse icon mirrors. The pill re-measures (no tween). Below 960 px the sidebar is off-canvas instead: `transform: translate(-104%) → none`, **450 ms `--ease-out`** (CSS), scrim opacity 300 ms.

### 3.4 Sidebar groups (Favorites / Projects) [M]
| Action | Motion |
|---|---|
| Toggle | Chip: P4 bounce plus CSS `rotate(-12deg) scale(.92)` when collapsed (`.35s var(--spring)`) |
| Expand | List `height 0, opacity 0 → auto, 1`, **400 ms `power3.out`**; items `x −8, opacity 0 → 0, 1`, 400 ms, stagger 40 |
| Collapse | List `height → 0, opacity → 0`, **300 ms `power2.inOut`** |
| During | The active pill re-positions every frame (`onUpdate`) so it tracks the moving item |

### 3.5 Top bar [M]
- **Search:** focus widens the input 250 → 320 px (CSS `width .35s --ease-out`) and adds a pine ring (`.2s`). The results list appears `opacity 0, y −6 → 1, 0`, **200 ms `power2.out`**; matches highlighted with a lime `<mark>`; ↑ ↓ ↵ Esc. `⌘K` / `Ctrl+K` focuses the field. On ≤ 960 px it expands to a fixed full-width field.
- **Notifications popover:** `opacity 0, y −8, scale .98 → 1, 0, 1`, **300 ms `back.out(1.6)`**; items `opacity 0, x 10 → 1, 0`, 350 ms, stagger 40, delay 80. Close `opacity → 0, y −6`, 150 ms.
- **Bell dot** coral (static).

### 3.6 Phone tab bar pill [M]
Lime pill: first show `x, scale .5, opacity 0 → 1`, 450 ms `back.out(2)`; moves `x → item`, **500 ms `back.out(1.6)`**; active icon `y 3, scale .85 → 0, 1`, 500 ms `elastic.out(1, 0.5)`. Hidden (`scale .6, opacity 0`, 200 ms) on routes without a tab.

### 3.7 Segmented control thumb [M]
Thumb `x`, `width` → selected button, **450 ms `back.out(1.5)`**; first placement uses `set`; button text colour CSS `.2s`.

### 3.8 Dialogs (native `<dialog>`; modal and drawer) [M]
| Phase | Modal | Drawer |
|---|---|---|
| Open panel | `y 16, scale .97, opacity 0 → 0, 1, 1`, **400 ms `back.out(1.4)`** | `xPercent 100 → 0`, **500 ms `power4.out`** |
| Scrim | CSS variable `--scrim 0 → 1`, 300 ms (bg = `rgb(21 32 28 / .4 × --scrim)`) | same |
| Content | Drawer hero / sections: `opacity 0, y 10 → 1, 0`, 450 ms, stagger 35, delay 150 | |
| Close | panel `→ from-state`, **250 ms `power2.in`**; scrim → 0, 250 ms; then `dialog.close()` | same (`xPercent 100`) |
| Phone sheet | Modal slides up from the bottom; drag the head down: `y = dy` (upward × .15). Dismiss when `dy > 120 px` or velocity `> .6 px/ms` (`y → height`, 250 ms `power2.in`), else snap back `y → 0`, 500 ms `back.out(1.8)` | Full-screen |
| Focus | first field (or the title on touch devices); Enter submits; Esc / scrim click closes | |

### 3.9 Menus (dropdowns) [M]
Open `opacity 0, y −6, scale .97 → 1, 0, 1`, **220 ms `back.out(1.8)`**. Close `opacity → 0, y −4`, **120 ms**. Filter popovers (Deals, Companies): 250 ms, `transform-origin: 20% 0%`, fieldsets `opacity 0, y 6`, stagger 50.

### 3.10 Toast (Popover API) [M]
In: `y 16, opacity 0 → 0, 1`, **400 ms `back.out(1.6)`**. Out: `y += 10, opacity → 0`, **300 ms `power2.in`**. Auto-hide after **2800 ms**, or **5200 ms** when it has an action (Undo). Stacks replace each other.

### 3.11 Ask Sprig AI panel [M]
| Phase | Motion |
|---|---|
| Button | P4 bounce; the hover shine sweep is CSS (§5) |
| Open | panel `x 40, opacity 0, scale .98 → 0, 1, 1`, **500 ms `power4.out`** (phone: `yPercent 100 → 0`); greeting + chips `y 10, opacity 0`, 400 ms, stagger 40, delay 150 |
| Ask | chips collapse (`opacity 0, height 0`, 250 ms); my bubble `y 10, opacity 0, scale .96 → …`, 350 ms `back.out(1.6)`, origin bottom-right; typing dots loop about **750 ms**; the bot bubble fades `.4 → 1` (300 ms) and its paragraphs rise `y 6`, stagger 80 |

### 3.12 Tooltips [M]
Chart tooltips (`.tip`): position with `quickTo` x/y, **250 ms `power3.out`**; fade 200 ms. Retention tooltip: `opacity 1, x, y −8`, 200 ms; other groups dim to 35 % (CSS `.25s`).

---

## 4. Page entrance choreography [M]

| Page | Sequence (after the view fade-in and title rise) |
|---|---|
| **Dashboard** | Cards P2 (stagger 70). KPI sparklines P6 (delays 350 / 430 / 510 ms). Revenue line reveal `p 0 → 1` over **1400 ms `power2.inOut`, delay 300** (the path draws left → right) and total counter 1200 ms; delta pop. Calendar events `x ±24 → 0`, 500 ms stagger 60, and the body auto-scrolls to the current hour (600 ms `power3.inOut`). Leads bar segments `scaleX 0 → 1` (900 ms, stagger 80, delay 500) + tile counters. **Retention bars** `scaleY 0 → 1`, **900 ms `elastic.out(1, 0.75)`**, stagger 35, delay 550 + "95 %" counter. **Map dots** (1,561) fade in a left-to-right grid wave (400 ms each, total stagger 900 ms, delay 600, linear); pins `scale 0 → 1`, 600 ms `back.out(3)`, stagger 60, delay 1300; hot pins pulse forever from 1600 ms |
| **Deals (Kanban)** | Columns `y 40, opacity 0`, **700 ms**, stagger 80, delay 50; cards per column `y 26`, 600 ms, stagger 70, column delays 250 / 330 / 410 / 490; column counts / values count up 900 ms |
| Deals → List | old view out `opacity 0, y −12`, 200 ms `power2.in` (stagger 40); list card `y 24`, 600 ms; rows `y 10`, 450 ms, stagger each 25 (total ≤ 600) |
| Deals → Timeline | rows `x −10`, 450 ms; **bars grow `scaleX 0 → 1` from the left**, 800 ms `power3.out`, stagger ≤ 700 total, delay 200; labels fade (delay 550); today line `scaleY 0 → 1`, 700 ms `power3.inOut` |
| **Notes** | filter buttons `y 8`, 600 ms, stagger 25; section heads and notes `y 18`, 600 ms, stagger 45, delay 80 |
| **Emails** | rail + panes P2 (stagger 70); first 12 rows `y 12`, 500 ms, stagger 35, delay 150; the folder pill sits on the active folder. New mail rows flash lime (CSS `mrow-fresh` 1.6 s) |
| **Reports** | chart cards P2 (stagger 80); insight titles `y 10`, stagger 50, delay 200; lists and tables `y 6–8`, 400 ms, stagger 25–40; bar chart: bars rise from the baseline in two steps (`ease none` to the baseline, then `back.out(2.2)` up, ~140–570 ms each, left → right) |
| **Workflows** | stats cards P2; meters `scaleX 0 → v`, 1000 ms, stagger 60, delay 250; card icons `scale .4 → 1`, 450 ms `back.out(2.4)`, stagger 25, delay 350; active dots pulse |
| Workflow editor | nodes `y 14`, 500 ms, **stagger 120**, delay 150; connectors draw (P6 450 ms, stagger 120, delay 300); "+" buttons `scale 0 → 1`, 400 ms `back.out(3)`, delay 600 |
| **Companies** | CAC card P2; rows P3 (delay 200); channel bars `scaleX`, 900 ms, stagger 90, delay 250; "best channel" pop `back.out(2.5)`; CAC counter 1400 ms |
| **Contacts** | list card P2; 30 rows P3 (delay 120) |
| **Meetings** | calendar card P2; events `opacity 0, y 8, scale .97 → …`, 500 ms `back.out(1.6)`, stagger 30, delay 250 |
| **Projects** | cards P2 (stagger 60); progress rings `strokeDashoffset 100 → value`, 1200 ms, delay 200 + i × 60; % counters 1100 ms |
| **Project detail** | mode swap: out `x −12` 180 ms, in `x 16 → 0` 400 ms; hero cards P2 |
| **Settings** | nav card + panels P2 (stagger 70); tabs `x −8`, 450 ms, stagger 40, delay 100; active tab background (`.st__ink`) `opacity 0, scaleY .6 → 1, 1`, 500 ms `back.out(2)`, delay 250 |
| Settings tab change | `.st__ink` slides `y`, **500 ms `back.out(1.3)`**; old panel `y −20, opacity 0`, 180 ms; new panel `y 24 → 0`, 500 ms; cards `y 14`, stagger 50 |
| **Help** | hero card P2; headline words `yPercent 60`, 700 ms, stagger 70; search box `y 14, scale .98`, 600 ms `back.out(1.6)`, delay 300; quick chips `y 8`, stagger 40, delay 450; decorative sprig `rotate −18, scale .8 → 0, 1`, **1200 ms `elastic.out(1, 0.6)`**; "What's new" timeline line `scaleY 0 → 1` (1100 ms) with dots popping in (`back.out(3)`, stagger 180) |

---

## 5. CSS-driven interactions (exact) [M]

| Element | Property · duration · curve |
|---|---|
| Switch knob | `transform .4s var(--spring)` (`translate(18px)`); track `background-color .25s` |
| Search input | `width .35s var(--ease-out)`, `border-color/box-shadow .2s` |
| App grid (collapse) | `grid-template-columns .45s var(--ease-out)` |
| Off-canvas sidebar | `transform .45s var(--ease-out)`; scrim `opacity .3s` |
| Phone tab bar hide | `transform .35s var(--ease-out)` → `translateY(110%)` |
| **AI button shine** | `:after` gradient `translate(-100%) → translate(100%)`, **`.8s var(--ease-out)`** on hover |
| Group chip tilt | `transform .35s var(--spring)` |
| Note card hover | `transform .4s var(--ease-out)` → `translateY(-3px)`; `box-shadow .4s` → `--shadow` |
| Deal card hover | deep shadow layer `:after` `opacity .25s` → .3; border `.2s` |
| Card hovers (company, contact, workflow, project, event) | `box-shadow .2–.25s`, `border-color` → `--line-strong` |
| Help article arrow / category icon | `transform .3s var(--spring)` (nudge) |
| FAQ caret | `transform .4s var(--spring)` (rotate) |
| Mail row unread star | `opacity .2s` (revealed on row hover) |
| Unread mail check | `.mrow__ud` `transform .4s var(--spring)` |
| Buttons, icon buttons, chips, nav items, inputs | colour / background / border / shadow `.2s` |
| Table rows | `background-color .15s` |
| Retention groups dim | `opacity .25s` |
| Fresh mail | `@keyframes mrow-fresh` 0–30 % lime-soft → transparent, 1.6 s `--ease-out` |

---

## 6. Interaction feedback [M]

| Interaction | Motion |
|---|---|
| Revenue range 1M / 3M / 6M / 1Y | thumb (§3.7); the line **morphs** between datasets (`t 0 → 1`, **900 ms `power3.inOut`**); total re-counts 1200 ms; delta pop |
| Revenue hover | crosshair and dot appear (dot `scale .4 → 1`, 400 ms `back.out(3)`); the dot glides `cx, cy` 200 ms; tooltip quickTo 250 ms |
| Calendar day | day P4; underline ink `x`, **500 ms `back.out(1.8)`**; events out `x −24, opacity 0` (180 ms) → in `x +24 → 0` (500 ms, stagger 60); body scrolls to the first event (600 ms) |
| Leads Status / Sources / Qualification | segment rects morph `x`, `width`, `fill`, **800 ms `power3.inOut`**, stagger 50; tile colour bars 400 ms; tiles bounce `y 6 → 0` (500 ms `back.out(2)`, stagger 50); counts 1000 ms |
| Map zoom ± | world group `scale` (1 → 1.75 …), `x`, `y`, **700 ms `power3.inOut`** |
| **Deal drag (Kanban)** [M] | **Lift:** card gets `.is-lifted`, follows the pointer with `set(x, y)`, `scale → 1.045` (300 ms `back.out(2.2)`) and tilts with pointer velocity (`quickTo rotation`, 350 ms `power3.out`). **Over a column:** the target column gets a lime tint and a dashed outline (CSS); a dashed placeholder `li.dph` fades in (250 ms); cards below slide down to make room (`y` → 0, **380 ms `power3.out`**, FLIP). **Drop:** the card flies into the slot `x, y → slot, rotation 0, scale 1`, **550 ms `back.out(1.5)`**; column count pops `scale 1.35 → 1` (500 ms `back.out(3)`) and re-counts (600 ms); column value re-counts (900 ms); toast with **Undo** (`ix-deals-dragging`) |
| Deal drawer | card press P4; drawer slides in (§3.8); hero rows `opacity 0, y 12`, 450 ms, stagger ≤ 500 total, delay 150 |
| Bulk selection bar (Companies) | dark bar rises `y 90, opacity 0 → 0, 1`, **550 ms `back.out(1.5)`**; count `y −8 → 0` (300 ms) |
| Meetings next / prev | header label `x −14 → 14 → 0`; day columns `x −36 → +36 → 0` (160 / 450 ms, stagger 25) |
| Meetings Day / Week / Month | old `opacity 0, y −6` (160 ms) → new `y 10` (400 ms) + events pop (`back.out(1.6)`) |
| Project task toggle | box P4 (`elastic.out(1, 0.45)`); tick path draws (350 ms); strike-through `scaleX` (300 ms); ring + % re-count |
| Workflow switch | status dot `scale .3 → 1` (600 ms `elastic.out(1, 0.4)`); card P4; pulses restart; toast with Undo |
| Settings field edit | tab dot and "Unsaved changes" status pop (`back.out(2.4)`); invalid → P9 |
| Billing Monthly / Yearly | thumb; prices count to the new value (1000 ms) |
| FAQ open | answer `height 0 → auto, opacity`, 450 ms `power3.out`; text `y −6 → 0`; caret spring (CSS) |
| Help search | clear button pops (`back.out(2.5)`); results P7 |
| Email folder change | folder P4; the folder pill slides `y` (500 ms `back.out(1.4)`); rows P3 (stagger 30) |
| Email select | tick P10; bulk bar `y −6 → 0`, 350 ms `back.out(2)` |

---

## 7. React implementation guide (VendTech24, original code)

Use **GSAP 3 + @gsap/react** for the JS motion and plain CSS for the transitions in §5.

```ts
import gsap from 'gsap';
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const t = (s: number) => (reduced ? 0 : s);

export const titleRise = (el: HTMLElement, text: string) => {
  el.innerHTML = text.split(' ').map(w => `<span class="w" style="display:inline-block">${w}</span>`).join(' ');
  gsap.from(el.querySelectorAll('.w'), { yPercent: 80, opacity: 0, duration: t(.6), stagger: t(.06), ease: 'power3.out', clearProps: 'transform,opacity' });
};
export const cardRise = (els: Element[], o: { stagger?: number; delay?: number; y?: number } = {}) =>
  gsap.fromTo(els, { opacity: 0, y: o.y ?? 18 }, { opacity: 1, y: 0, duration: t(.6), ease: 'power3.out', stagger: t(o.stagger ?? .06), delay: t(o.delay ?? 0), clearProps: 'transform,opacity' });
export const press = (el: Element) => gsap.fromTo(el, { scale: .94 }, { scale: 1, duration: t(.45), ease: 'elastic.out(1, 0.5)', clearProps: 'transform' });
export const shake = (el: Element) => gsap.fromTo(el, { x: -6 }, { x: 0, duration: t(.4), ease: 'elastic.out(1, 0.3)', clearProps: 'transform' });

const counters = new WeakMap<Element, { v: number }>();
export const countTo = (el: HTMLElement, to: number, fmt: (n: number) => string, duration = 1.4) => {
  const o = counters.get(el) ?? { v: 0 }; counters.set(el, o);
  return gsap.to(o, { v: to, duration: t(duration), ease: 'power3.out', overwrite: true, onUpdate: () => { el.textContent = fmt(o.v); }, onComplete: () => { el.textContent = fmt(to); } });
};
// FLIP re-order for filtered lists (no plugin needed)
export function flipList(root: Element, mutate: () => void) {
  const before = new Map([...root.querySelectorAll<HTMLElement>('[data-key]')].map(e => [e.dataset.key!, e.getBoundingClientRect()]));
  mutate();
  root.querySelectorAll<HTMLElement>('[data-key]').forEach(e => {
    const b = before.get(e.dataset.key!), a = e.getBoundingClientRect();
    if (!b) return void gsap.fromTo(e, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: t(.4), ease: 'power3.out', clearProps: 'transform,opacity' });
    const dx = b.left - a.left, dy = b.top - a.top;
    if (dx || dy) gsap.fromTo(e, { x: dx, y: dy }, { x: 0, y: 0, duration: t(.5), ease: 'power3.out', clearProps: 'transform' });
  });
}
// Dialog: animate a CSS variable for the scrim
export const openDialog = (dlg: HTMLDialogElement, panel: HTMLElement, kind: 'modal' | 'drawer') => {
  dlg.showModal();
  gsap.fromTo(panel, kind === 'drawer' ? { xPercent: 100 } : { y: 16, scale: .97, opacity: 0 },
    { xPercent: 0, y: 0, scale: 1, opacity: 1, duration: t(kind === 'drawer' ? .5 : .4), ease: kind === 'drawer' ? 'power4.out' : 'back.out(1.4)', clearProps: 'transform' });
  gsap.fromTo(dlg, { '--scrim': 0 }, { '--scrim': 1, duration: t(.3) });
};
```
React wiring: run page choreography in `useGSAP(() => …, { scope: ref })` keyed by route; keep the old view mounted for 180 ms to play the exit; use native `<dialog>` (as Sprig does) or Radix Dialog with `forceMount` so exits can play.

---

## 8. Not inspected / limits
- Kanban drag and drop was exercised with a mouse; keyboard and touch dragging weren't.
- Meeting drag and resize (`.mev` grips) and mail swipe gestures (touch) were read from CSS, not exercised.
- Map pin tooltips and KPI info tooltips produced no GSAP calls (they're CSS / title tooltips) [O].
- Toast timings come from code (2800 / 5200 ms), not timed on screen.
