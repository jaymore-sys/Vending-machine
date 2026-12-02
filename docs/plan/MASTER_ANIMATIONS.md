# MASTER_ANIMATIONS.md — VendTech24 motion specification

Status: **PROPOSAL — awaiting approval.**
Sources of truth: `docs/vendtech24-spec/ANIMATIONS.md` (**K** = Kovra) and `docs/sprig-spec/ANIMATIONS.md` (**S** = Sprig). Their values were measured from runtime GSAP logs and shipped CSS.
Tags: **[M]** taken unchanged from a measured template value · **[E]** estimated or new (no template equivalent; designed in the same language) · **[A]** approval needed.

---

## 1. System rules

| Rule | Decision |
|---|---|
| Technology | **GSAP 3** (`gsap`, `@gsap/react` `useGSAP`, `Flip`) for choreography, indicators, charts, overlays and feedback. **CSS transitions** for colour, background, border and shadow hovers (S), and for a few transforms (switch knob, chevrons). **View Transitions API + WAAPI** for the theme switch (K). No other animation library |
| Central module | `src/motion/` — `tokens.ts` (durations / eases), `primitives.ts` (P1–P16 below), `hooks.ts` (`usePageEntrance`, `useSlidingIndicator`, `useCountUp`, `useMagnetic`, `useLift`, `usePress`). Components never hard-code timings |
| Reduced motion | `t(x) = reducedMotion ? 0 : x` wraps every duration, delay and stagger (K + S). Hover lift, magnetic, pop, shake, bell ring and infinite pulses are skipped. The theme switch becomes instant. Charts render in their final state. Triggered by `prefers-reduced-motion` **or** a user "Reduce motion" toggle in Profile [A] |
| Phone variants | ≤ 760 px: big transforms become short fades or small offsets (K mobile values) |
| Pointer gating | Lift and magnetic only with `(hover: hover) and (pointer: fine)`; lift is armed only after the app intro completes (K) |
| Cleanup | Every entrance uses `clearProps: 'transform,opacity'` (K). Route-scoped tweens are killed on unmount (`gsap.context`) |
| Performance | Animate only `transform`, `opacity`, `clip-path` and SVG attributes; `will-change` only during a tween; `lagSmoothing(34, 16)` (K); lists over 30 rows animate only the visible ones; the map dot wave is capped at 900 ms total |
| Data refresh | Live updates (polling simulation) **never re-run entrances**. They use counters, flash and FLIP only |

### 1.1 Easing tokens
| Token | GSAP | CSS equivalent | Typical use |
|---|---|---|---|
| `out` | `power3.out` | `cubic-bezier(.25,1,.5,1)` | default, hovers, counters |
| `outStrong` | `expo.out` | `cubic-bezier(.16,1,.3,1)` | card rise, drawers, route slide-in |
| `outQuint` | `power4.out` | `cubic-bezier(.22,1,.36,1)` (`--ease-out`) | headline reveal, panels |
| `inOut` | `power3.inOut` | `cubic-bezier(.76,0,.24,1)` | morphs, indicator trailing edge |
| `in` | `power2.in` | `cubic-bezier(.32,0,.67,0)` | exits |
| `pop` | `back.out(1.5–2)` | `--spring` `cubic-bezier(.34,1.56,.64,1)` | popovers, modals, pills |
| `popStrong` | `back.out(3)` | — | icon pop, dots |
| `elastic` | `elastic.out(1, 0.5)` | — | press bounce |
| `soft` | `sine.out` | `cubic-bezier(.61,1,.88,1)` | row fades, phone variants |

### 1.2 Duration tokens (ms)
`instant 0 · xs 150 · sm 250 · md 450 · lg 600 · xl 750 · count 1200 · chart 1100 · draw 1200`

---

## 2. Motion primitives

| ID | Primitive | Initial → final | Dur | Delay | Ease | Stagger | Tech | Src |
|---|---|---|---|---|---|---|---|---|
| P1 | **Headline character reveal** (page H1) | chars `yPercent 115, rotate 6°` → `0, 0`, masked per word | 850 | 0 | `power4.out` | 22 / char | GSAP | K [M] |
| P2 | **Tilted rise** (KPI cards) | `opacity 0, y 30, rotate ±1.6°` → `1, 0, 0` | 850 | page | `back.out(1.15)` | 70 | GSAP | K [M] |
| P3 | **Card rise** | `opacity 0, y 18, scale .988` → `1, 0, 1` | 750 | page | `expo.out` | 50 | GSAP | K [M] |
| P4 | **Row / tile fade** | `opacity 0` → `1` (rows), or `y 10` for lists | 450 | 180–450 | `sine.out` | 30 | GSAP | K [M] |
| P5 | **Count-up** | number from 0 (mount) or previous value (update) | 1200 | 0 | `power3.out` | — | GSAP (object tween, writes text) | K [M] |
| P6 | **Sliding indicator** (nav pill, tab line, segment thumb) | clip-path inset: leading edge 360 ms `power3.out`, trailing 550 ms `power3.inOut`, cross 450 ms `power3.inOut` | 360–550 | 0 | mixed | — | GSAP | K [M] |
| P7 | **Icon pop** (icon buttons, checkbox tick) | `scale .7` → `1` | 550 | 0 | `back.out(3)` | — | GSAP | K [M] |
| P8 | **Press bounce** (chips, segments, cells, day buttons) | `scale .94` → `1` | 450 | 0 | `elastic.out(1, 0.5)` | — | GSAP | S [M] |
| P9 | **Hover lift** (clickable cards) | `y 0` → `−4` (enter 450, leave 500) | 450 / 500 | 0 | `power3.out` | — | GSAP | K [M] |
| P10 | **Magnetic CTA** (1 per page) | follows pointer `x × .20, y × .28` | 500 | 0 | `power3.out` (`quickTo`) | — | GSAP | K [M] |
| P11 | **Value flash** (changed figure) | `y −4, scale 1.08` → `0, 1` + colour flash 900 ms | 550 | 0 | `back.out(2.4)` | — | GSAP + CSS keyframe | K [M] |
| P12 | **Float-up delta** (stock / money change) | `y 6, scale .9, opacity 0` → `y −12, 1, 1` (350, `back.out(2)`) → `y −40, opacity 0` (800, `power2.in`, delay 600) | 1750 | — | — | — | GSAP | K [M] |
| P13 | **Shake** (invalid field / form) | `x` keyframes `[0, −8, 7, −5, 3, 0]` | 420 | 0 | `power2.out` | — | GSAP | K [M] |
| P14 | **FLIP re-order** (filter, sort, status change) | moved: `x/y Δ → 0`; new: `opacity 0, y 10 → 1, 0`; removed: `opacity 0, x −12` (250, `power2.in`) | 500 / 400 | — | `power3.out` | — | GSAP Flip | S [M] |
| P15 | **Line draw** (sparkline, connector, tick) | `strokeDashoffset len → 0` | 1200 (sparkline) / 450 (tick) | 300 | `power2.inOut` | per series 80 | GSAP | K + S [M] |
| P16 | **Skeleton shimmer** | gradient `translateX(−100%) → 100%`, loop | 1400 per loop | 0 | linear | — | CSS keyframes | **new [E]** |

---

## 3. Shell

| ID | Animation | Trigger | Initial → final | Dur | Delay / position | Ease | Stagger | Tech | Src |
|---|---|---|---|---|---|---|---|---|---|
| S1 | **App intro** — sidebar | first load / after login | `x −28, opacity 0` → `0, 1` | 800 | 0 | `expo.out` | — | GSAP timeline | K [M] |
| S2 | App intro — sidebar items (switcher, search, nav, groups, user card) | same | `opacity 0, x −10` → `1, 0` | 500 | 120 | `power3.out` | 30 | GSAP | K [M] |
| S3 | App intro — top bar items | same | `y −12, opacity 0` → `0, 1` | 550 | 150 | `power3.out` | 35 | GSAP | K [M] |
| S4 | App intro — stage | same | `opacity 0, y 14` → `1, 0` | 700 | 80 | `expo.out` | — | GSAP | K [M] |
| S5 | **Route out** | navigation | visible cards `opacity 0, y 8, scale .985` (≤ 180 total, `power2.in`); header and filters `opacity 0, y −6` (144, `power1.in`); view `x −dir × 16` (180) | 180 | 0 | `power2.in` | ≤ 60 total | GSAP | K [M] |
| S6 | **Route in** | after route out | view `x dir × 26 → 0` (700 `expo.out`) + page entrance (§4) + P1 headline | 700 | 0 | `expo.out` | — | GSAP | K [M] |
| S7 | Route — phone | ≤ 760 | out `opacity → 0` (140 `power1.in`); in `opacity 0 → 1` (550 `sine.out`) | 140 / 550 | — | — | — | GSAP | K [M] |
| S8 | **Active nav pill** | route change | P6 clip-path stretch; 3 px accent bar rides inside the pill (S) | P6 | — | P6 | — | GSAP | K + S [M] |
| S9 | **Sidebar rail collapse / expand** | fold button / `[` | stage `x Δ → 0` (550 `expo.out`); sidebar `clip-path inset(0 Δ 0 0) → 0` (500 `expo.out`); on expand, labels `opacity 0, x −8 → 1, 0` (400 `power3.out`, stagger 12, at 120); fold icon mirrors + P7 | 550 | 0 / 120 | `expo.out` | 12 | GSAP | K [M] |
| S10 | **Nav group expand / collapse** | group header | expand: list `height 0 → auto, opacity` (400 `power3.out`) + items `x −8 → 0` (stagger 40); collapse: `height → 0` (300 `power2.inOut`); chip P8 + CSS tilt `rotate(-12deg) scale(.92)` (.35s `--spring`); pill tracks the item via `onUpdate` | 400 / 300 | 0 | see | 40 | GSAP + CSS | S [M] |
| S11 | Rail tooltip | hover / focus rail item | `opacity 0, x −4 → 1, 0` | 250 | 0 | `power3.out` | — | GSAP | K [M] |
| S12 | **Phone off-canvas nav** | burger | open: `xPercent −104 → 0` (550 `expo.out`), scrim `0 → 1` (300), items fade (400, stagger 20, delay 120); close: `→ −104` (300 `power3.in`), scrim (220) | 550 / 300 | — | — | 20 | GSAP | K [M] |
| S13 | **Phone tab bar pill** (Refiller) | route change | lime pill `x → item` (500 `back.out(1.6)`); icon `y 3, scale .85 → 0, 1` (500 `elastic.out(1, .5)`); bar hides on scroll-down `translateY(110%)` (CSS .35s `--ease-out`) | 500 | — | — | — | GSAP + CSS | S [M] |
| S14 | **Command palette** open / close | ⌘K, `/`, search field | scrim `0 → 1` (250); panel `y −18, scale .97, opacity 0 → 0, 1, 1` (450 `back.out(1.6)`); first 8 results fade (450 `sine.out`, stagger 20, re-run per query); close panel `y −10, scale .97, opacity 0` (180 `power2.in`) | 450 / 180 | — | — | 20 | GSAP | K [M] |
| S15 | Header search field focus | focus | width grows +70 px (CSS `width .35s --ease-out`), accent ring (.2s) | 350 | — | `--ease-out` | — | CSS | S [M] |
| S16 | **Warehouse switcher menu** | click | as M3 (popover) | 400 | — | — | — | GSAP | K [M] |
| S17 | **Bell ring** | unread alert count increases | bell `rotate [0, 16, −14, 10, −6, 0]` origin 50 % 10 % (800 `power2.out`); badge `scale .4 → 1` (600 `back.out(3)`) | 800 | — | — | — | GSAP | K [M] |
| S18 | **Theme switch** | Profile / account menu | View Transition; new root `clip-path circle(0 at x y) → circle(R at x y)` from the clicked control | 450 | 0 | `cubic-bezier(.65,0,.35,1)` | — | View Transitions + WAAPI | K [M] |
| S19 | Top-bar elevation on scroll | page scroll > 4 px | glass bar shows a bottom hairline + soft shadow (CSS .2s) | 200 | — | ease | — | CSS + scroll listener | **new [E]** |

---

## 4. Page entrance choreography (per page type)

All pages: S6 route-in + P1 headline at t = 0; indicators placed with `gsap.set` (no animation on first paint).

| Page type | Sequence |
|---|---|
| **Dashboard** | KPIs P2 (delay 100) → chart cards P3 (delay 200) → lists and tables P4 (delay 450) → counters P5 → bar chart C1 + ring C3 + sparkline P15 → alert feed items P4 |
| **List pages** (Machines, Products, Orders, Stock, Users…) | FilterBar `opacity 0, y −6 → 1, 0` (400 `power3.out`) → summary chips / KPIs P2 (delay 50) → table card P3 (delay 120) → first 12 rows P4 (delay 220, stagger 30); rest instant |
| **Machine detail** | header card P3 → tab line P6 set → tab content P3 (stagger 50) → slot grid cells `opacity 0, scale .96 → 1, 1` (400 `power3.out`, grid stagger amount 500 from start) [E] |
| **Board** (Refill tasks) | columns `y 40, opacity 0` (700 `power3.out`, stagger 80, delay 50) → cards per column `y 26` (600, stagger 70, column offset 80) | 
| **Map** (Locations / fleet map) | dot wave `opacity 0 → 1` (400, grid stagger amount 900, axis x, linear) → pins `scale 0 → 1` (600 `back.out(3)`, stagger 60, delay +700) → live pulse for offline / critical pins (S) |
| **Settings / forms** | vertical tab list P3 + tabs `x −8` (450, stagger 40, delay 100) → active ink `opacity 0, scaleY .6 → 1` (500 `back.out(2)`, delay 250) → form rows P4 (delay 220, stagger 20) |
| **Reports catalogue** | category tabs P6 → report cards P3 (stagger 40) |
| **Login** | form children `opacity 0, y 14` (600 `expo.out`, stagger 45); art tiles `y 50, rotate ±6° → 0, ±3°` (1000 `back.out(1.3)`, stagger 120, delay 200) (K) |
| **Empty / error states** | illustration `scale .9, opacity 0 → 1` (500 `back.out(1.6)`); text P4 [E] |

---

## 5. Components

| ID | Component / interaction | Trigger | Motion | Dur | Ease | Tech | Src |
|---|---|---|---|---|---|---|---|
| M1 | Button hover | hover | background / border / colour swap | 200 | ease | CSS | S [M] |
| M2 | Button press | click | icon P7 (icon buttons) · whole button P8 (chips, segment buttons) · primary CTA P10 magnetic | — | — | GSAP | K + S |
| M3 | **Popover / menu / dropdown** | open | `scale .92, opacity 0, y −6 → 1, 1, 0`, `transform-origin` at the anchor centre (flips to the bottom edge when shown above) | 400 | `back.out(2)` | GSAP | K [M] |
| M3b | Popover close | outside click, Esc, select | `scale .96, opacity 0` | 150 | `power2.in` | GSAP | K [M] |
| M4 | Notification list | popover open | items `opacity 0, y 8 → 1, 0` (stagger 40, delay 80) | 450 | `power3.out` | GSAP | K [M] |
| M5 | **Modal** open | trigger click | scrim `0 → 1` (300); panel `scale .86, opacity 0 → 1, 1` with **origin at the triggering button** | 500 | `back.out(1.5)` | GSAP on native `<dialog>` | K [M] |
| M5b | Modal close | Esc, ×, scrim, cancel | panel `scale .94, opacity 0` (200 `power2.in`); scrim (220) | 200 | `power2.in` | GSAP | K [M] |
| M5c | Modal — phone sheet | ≤ 760 | `yPercent 100 → 0` (550 `expo.out`); close `→ 100` (300 `power3.in`); drag-to-dismiss: follows the pointer, dismiss if Δ > ⅓ height or > 40 px at > .6 px/ms, else snap `back.out(1.6)` 500 | 550 | `expo.out` | GSAP | K [M] |
| M6 | **Drawer** open | row / record click | scrim (300); panel `xPercent 104 → 0` (600 `expo.out`); body blocks `opacity 0, y 14 → 1, 0` (500 `power3.out`, delay 120, stagger 40) | 600 | `expo.out` | GSAP | K [M] |
| M6b | Drawer close | Esc, ×, scrim | `xPercent → 104` (320 `power3.in`); scrim (250) | 320 | `power3.in` | GSAP | K [M] |
| M7 | **Toast** | action result | in `y 30, opacity 0, scale .94 → 0, 1, 1` (500 `back.out(1.8)`); out `y 16, opacity 0` (250 `power2.in`); auto-hide 2800 ms (5200 with Undo) | 500 / 250 | — | GSAP + Popover API | K + S [M] |
| M8 | Tooltip | hover / focus (300 ms intent delay [E]) | `opacity 0, 4 px offset → 1, 0` | 250 | `power3.out` | GSAP | K [M] |
| M9 | **Tabs** | tab click | P6 underline; content out `x −16` (180 `power2.in`) → in `x 26 → 0` (700 `expo.out`) with the tab's entrance | 180 / 700 | — | GSAP | K [M] |
| M10 | **Segmented control** | option click | thumb P6 (radius 99); option P8 | 360–550 | — | GSAP | K + S [M] |
| M11 | Chip toggle (filters) | click | P8; background / colour CSS .2s; result list P14 | 450 | elastic | GSAP + CSS | S [M] |
| M12 | **Filter popover** (fieldsets) | open | M3 + fieldsets `opacity 0, y 6` (300, stagger 50, delay 50) | 300 | `back.out(1.8)` | GSAP | S [M] |
| M13 | Filter apply | apply / chip / search | table rows P14 FLIP; count badge P11; empty state crossfade (250) | 500 | `power3.out` | GSAP Flip | S [M] |
| M14 | **Date range picker** | open / select preset | M3 popover; preset highlight P8; calendar month change `x ±24, opacity 0 → 0, 1` (500 `power3.out`, stagger 60) | 400 | — | GSAP | S calendar [M] / new [E] |
| M15 | **Table row hover** | hover | row cells `--card-3` wash | 150 | ease | CSS | S [M] |
| M16 | Row select | checkbox | checkbox P7; row tint (CSS .15s); **bulk bar** rises `y 90, opacity 0 → 0, 1` (550 `back.out(1.5)`); count `y −8 → 0` (300) | 550 | `back.out(1.5)` | GSAP | S [M] |
| M17 | Sort column | header click | arrow rotates (CSS .2s); rows FLIP P14 | 500 | `power3.out` | GSAP Flip | S [M] |
| M18 | Pagination | page change | rows out `opacity 0` (150) → in P4 (stagger 20) | 150 / 450 | — | GSAP | **new [E]** |
| M19 | Row expand (order details) | chevron | `height 0 → auto, opacity` (450 `power3.out`); chevron rotate 180° (CSS .35s `--spring`) | 450 | `power3.out` | GSAP + CSS | S FAQ [M] |
| M20 | Column configurator | open / drag | M3; drag item lifts `scale 1.03` + shadow; others FLIP P14 | 300 | `back.out(2)` | GSAP | **new [E]** (Kanban-derived) |
| M21 | **Switch** | toggle | knob `translateX(18px)` (CSS .4s `--spring`); track colour .25s | 400 | `--spring` | CSS | S [M] |
| M22 | Checkbox | toggle | tick P7 / P15 | 450 | `back.out(3)` | GSAP | K + S [M] |
| M23 | Stepper (slot qty) | + / − | value rolls `yPercent ±60, opacity 0 → 0, 1` (350 `back.out(2)`); meter refills (1000 `expo.out`, delay 150) | 350 | `back.out(2)` | GSAP | K [M] |
| M24 | Input focus | focus | border + 3 px ring (CSS .2s) | 200 | ease | CSS | S [M] |
| M25 | Validation error | submit | first invalid field P13; error text `opacity 0, y −4 → 1, 0` (250) | 420 | `power2.out` | GSAP | K [M] |
| M26 | Wizard step change (Add Machine) | next / back | step dot `scale .5 → 1` (600 `back.out(3)`); connector `scaleX` (900 `expo.out`); panel out `x −24 opacity 0` (180) → in `x 24 → 0` (450 `power3.out`) | 450–900 | — | GSAP | K steps [M] + S slide [M] |
| M27 | Success state | flow complete | check circle `scale .4 → 1` (600 `back.out(2.2)`); tick draw (550, delay 200); text P4 (stagger 60, delay 300) | 600 | — | GSAP | K [M] |
| M28 | **KPI card hover** (clickable) | hover | P9 lift; CSS shadow → `--shadow` (.25s) | 450 | `power3.out` | GSAP + CSS | K + S [M] |
| M29 | KPI value update | data refresh / filter change | P5 from previous value + delta pill pop `scale .7, opacity 0 → 1` (500 `back.out(2.5)`) | 1200 | `power3.out` | GSAP | K + S [M] |
| M30 | Copy to clipboard (pairing PIN, IDs) | click | icon swaps to check P7; toast M7 | 550 | `back.out(3)` | GSAP | **new [E]** |
| M31 | **Live status dot** (online) | always (machine online) | ring `scale 1 → 2.4, opacity .5 → 0` | 1800, repeat | `power2.out` | GSAP (paused off-screen) | S pin pulse [M] |
| M32 | Alert banner (critical) | new critical alert | slides `y −100 % → 0` (500 `back.out(1.4)`); icon rings as in S17 | 500 | — | GSAP | **new [E]** |
| M33 | Image upload preview | file chosen | thumbnail `scale .9, opacity 0 → 1` (400 `back.out(1.6)`); progress bar `scaleX` (simulated) | 400 | — | GSAP | **new [E]** |
| M34 | **Skeleton → content** | data resolves | skeleton fades `opacity → 0` (200); content runs its entrance (P3 / P4); skeleton shows only if loading > 200 ms (no flash) | 200 | ease | GSAP + CSS | **new [E]** |
| M35 | Refresh button | click | icon spins one turn (600 `power3.inOut`); affected KPIs M29 | 600 | `power3.inOut` | GSAP | **new [E]** |

---

## 6. Charts

| ID | Chart | Mount | Update | Hover | Src |
|---|---|---|---|---|---|
| C1 | **Bar chart** (daily sales, sales per machine) | bars `scaleY 0 → v` (1100 `expo.out`, delay 250 + i × 60); tooltip card + knob `scale .7 → 1` (550 `back.out(2.2)`, delay 1050) | bars `scaleY` (800 `expo.inOut`, delay i × 25); total P5 | tooltip and knob glide `x, y` (600 `power3.out`); bar `--bar-hi`; selected bar `--accent` | K [M] |
| C2 | **Line / area chart** (revenue trend, temperature history) | path reveal `p 0 → 1` (1400 `power2.inOut`, delay 300) | morph between datasets `t 0 → 1` (900 `power3.inOut`); delta pop | crosshair + dot `scale .4 → 1` (400 `back.out(3)`), dot glides (200 `power3.out`), tooltip `quickTo` (250) | S [M] |
| C3 | **Donut / ring** (dispense success vs failure, slot fill) | arc `strokeDashoffset` (1100 `expo.out`, delay 200); centre % P5 | same, from the current value | segment highlights `opacity .35` on the others (CSS .25s) | K [M] |
| C4 | **Grouped / stacked bars** (sales by category, report charts) | `scaleY 0 → 1` (900 `elastic.out(1, .75)`, stagger 35, delay 550) | two-step re-stack (none → `back.out(2.2)`) | groups dim to .35 (CSS .25s); tooltip | S [M] |
| C5 | **Segment bar** (fleet status split) | segments `scaleX 0 → 1` (900 `power3.out`, stagger 80, delay 500) | `x / width / fill` morph (800 `power3.inOut`, stagger 50) | tooltip | S [M] |
| C6 | **Map** (machine locations, India) | dot wave + pins (§4) | pins FLIP in or out on filter; status colour cross-fade (300) | pin `scale 1 → 1.25` (300 `back.out(3)`) + tooltip; zoom ± `scale, x, y` (700 `power3.inOut`) | S [M] |
| C7 | **Sparkline** | P15 draw (1200 `power2.inOut`, delay 300 + 80 i) | morph (600 `power3.out`) | — | K + S [M] |
| C8 | **Meter / progress** (stock %, storage, rollout %) | `scaleX 0 → v` (1000 `expo.out`, delay 150) | same, from current | — | K [M] |
| C9 | **Gantt / timeline** (refill schedule) | bars `scaleX 0 → 1` from the left (800 `power3.out`, stagger ≤ 700 total, delay 200); today line `scaleY 0 → 1` (700 `power3.inOut`) | FLIP | bar `opacity .32 → .6` (CSS .35s) | S [M] |
| C10 | **Heat / hour chart** (busiest hour, PDF §01) | cells `opacity 0 → 1` grid stagger (amount 600, from start) | colour cross-fade (300) | cell outline + tooltip | **new [E]** |

---

## 7. Domain-specific interactions

| ID | Interaction | Motion | Src |
|---|---|---|---|
| D1 | **Planogram slot grid** — select slot | cell P8 + 2 px accent ring (CSS .2s); right config panel slides `x 24, opacity 0 → 0, 1` (450 `power3.out`) | S [M] + **new [E]** |
| D2 | Slot quantity change (Empty / − / + / Full) | M23 roll + fill bar C8 + P12 float-up `+n` / `−n` | K [M] |
| D3 | Slot fault highlight | faulty slot: red inset ring + `x` shake P13 once on page load (if newly faulty) | K [M] + Wendor ref |
| D4 | **Refill task Kanban drag** (planned → issued → in progress → completed) | lift `scale 1.045` (300 `back.out(2.2)`) + velocity tilt (`quickTo rotate`, 350); placeholder fades in (250); siblings FLIP (380 `power3.out`); drop `x/y → slot, rotate 0, scale 1` (550 `back.out(1.5)`); column count pop `scale 1.35 → 1` (500 `back.out(3)`); toast with Undo | S [M] |
| D5 | Refill quantity reconciliation (issued = loaded + returned + damaged + missing) | live mismatch badge P11; on balance a check icon P7 | **new [E]** |
| D6 | **Pairing PIN reveal** | digits flip in `rotateX 90 → 0`, `opacity` (400 `back.out(1.6)`, stagger 60); expiry countdown ring C3 drains linearly; "Generate new PIN" cross-fades the old digits out (200) | **new [E]** |
| D7 | Remote command issued (simulated) | button spinner → status pill transitions pending → delivered → done with P11 flash per step (simulated latency 0.6–2 s) | **new [E]** |
| D8 | Alert acknowledge / resolve | row FLIP to its new section; status pill P11; resolved rows fade to 60 % | S [M] |
| D9 | Stock adjustment approve / reject | row P14 out of the "Pending" tab; toast with Undo | S [M] |
| D10 | Temperature target change | slider thumb spring (CSS); gauge needle / value P5; command pill D7 | **new [E]** |
| D11 | Order row expand → receipt | M19 expand; receipt modal M5 | S + K [M] |
| D12 | Map ↔ list toggle (fleet) | segment M10; list rises P3 / map dot wave (§4) | S [M] |

---

## 8. Loading, empty, error, live states

| State | Spec |
|---|---|
| Skeletons (P16) | Shape-matched placeholders: KPI (label bar, value bar, sparkline line), table (8 rows, 4–6 bars), chart (axes + 7 bars), card grid. Base `--card-2`, shimmer `linear-gradient(90deg, transparent, color-mix(in srgb, var(--ink) 6%, transparent), transparent)` over 1.4 s linear infinite. Shown only after 200 ms; minimum display 300 ms to avoid flicker [E] |
| Button loading | label stays, 16 px spinner (CSS `rotate 360°` .7 s linear infinite) (K) replaces the icon; button disabled |
| Empty state | icon tile 48 px + title + text + action button (K anatomy); entrance per §4 |
| Error state | same anatomy, `bad` tone, "Try again" re-runs the simulated request; inline field errors via M25 |
| Live updates (simulated polling) | values change via P5 / P11 only; new rows insert via P14 with a 1.6 s background flash (S `mrow-fresh`); no entrance replay |
| Scroll-based effects | Only S19 (top-bar elevation) and S13 (phone tab bar hide). Neither template has scroll-reveal (verified), and we don't add one: dashboard content must be visible without scrolling animations [A] |

---

## 9. Implementation sketch

```ts
// src/motion/tokens.ts
export const D = { xs:.15, sm:.25, md:.45, lg:.6, xl:.75, count:1.2, chart:1.1, draw:1.2 } as const;
export const E = { out:'power3.out', outStrong:'expo.out', outQuint:'power4.out', inOut:'power3.inOut',
  in:'power2.in', pop:'back.out(2)', popStrong:'back.out(3)', elastic:'elastic.out(1, 0.5)', soft:'sine.out' } as const;
// src/motion/reduced.ts
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => mq.matches || document.documentElement.dataset.motion === 'reduced';
export const t = (s: number) => (reduced() ? 0 : s);
```
Hooks (`useGSAP` scoped to a ref) wrap P1–P16; overlay components keep a `closing` state so exits play before unmount (K overlay-stack pattern); route transitions keep the outgoing view mounted for 180 ms.

---

## 10. Validation (Phase 7)
- Frame-compare entrances against the template filmstrips (`docs/*/screenshots/film-entrance-*`).
- 60 fps check (Chrome performance panel) on the dashboard entrance and table filtering with 200 rows.
- Reduced-motion pass: every page usable with all motion at 0.
- Phone pass: S7 / M5c / S13 variants.
