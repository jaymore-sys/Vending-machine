# ANIMATIONS.md — Motion specification

Evidence tags as in `DESIGN.md`: **[M]** measured · **[O]** observed · **[E]** estimated · **[—]** unavailable.

## How these values were obtained

The template bundles **GSAP 3.15.0 core + Flip plugin** (version strings read from the bundle). [M]
In a local headless Chromium only, I exposed the bundled `gsap` object and **logged every `to` / `from` / `fromTo` / `set` / timeline call** with its targets, from/to values, duration, delay, ease, stagger and timeline position. I logged page loads, route changes and about 60 interactions. Durations, delays, eases and staggers in this document are those logged values (seconds in GSAP, shown here in **ms**). The live site was not modified.

Re-verify on the frames in `screenshots/film-entrance-*.jpg` (dashboard entrance slowed to 0.15×) and `screenshots/motion-tour.webm` (real-time recording).

---

## 1. Global motion rules

| Rule | Detail |
|---|---|
| Engine | GSAP for almost everything. [M] WAAPI (`element.animate`) only for the theme-switch reveal. [M] |
| CSS transitions | **Only two in the whole app:** the account-card footer arrow (`translate .3s var(--ease)`) and the FAQ chevron (`rotate .35s var(--ease)`). [M] Every other hover state (background, colour, inset line) **snaps instantly**. |
| CSS keyframes | `flash` (text colour → `--accent-text`, 900 ms, `--ease`) and `spin` (spinner, 700 ms linear infinite). [M] |
| House ease (CSS) | `--ease: cubic-bezier(.22, 1, .36, 1)` (≈ quint-out). [M] |
| Reduced motion | `prefers-reduced-motion: reduce` **or** Settings → Motion → *Calm* makes every duration, delay and stagger **0** through a `V(x) => reduced ? 0 : x` wrapper. Hover lift, magnetic buttons, pop, shake, float-up and bell ring are skipped entirely. The theme switch becomes instant. [M] |
| Phone variants | When `(max-width: 760px)` matches, the big transforms are replaced by short fades and small offsets (listed per animation as **Mobile**). [M] |
| Pointer gating | Magnetic buttons and hover-lift are attached only when `(hover: hover) and (pointer: fine)`. Lift is armed only **after the app intro timeline completes**, so cards don't jump during the entrance. [M] |
| Ticker | `gsap.ticker.lagSmoothing(34, 16)`. [M] |
| Cleanup | Every entrance tween uses `clearProps: "transform,opacity"`, so the DOM returns to its CSS state afterwards. [M] |
| Scroll-triggered motion | **None.** ScrollTrigger is referenced by GSAP core but not registered, and there is no IntersectionObserver. Everything animates on mount or route change, not on scroll. [M] |
| Loading animations | No skeletons or shimmer. Data is local, so pages render complete and animate in. The only loader is a 16 px CSS spinner on async buttons (Sign in shows it for about 650 ms). [M] |

### 1.1 Easing reference (GSAP → CSS)

GSAP eases are exact; the CSS cubic-bezier values are close equivalents for use without GSAP. [E for the bezier column]

| GSAP | Used for | CSS approximation |
|---|---|---|
| `power1.in` | header fade-out | `cubic-bezier(.11,0,.5,0)` |
| `power2.in` | exits (modals, cards out, toast out) | `cubic-bezier(.32,0,.67,0)` |
| `power2.out` | shake, sheet snap | `cubic-bezier(.33,1,.68,1)` |
| `power2.inOut` | sparkline draw | `cubic-bezier(.65,0,.35,1)` |
| `power3.in` | drawer close, mobile nav close | `cubic-bezier(.5,0,.75,0)` |
| `power3.out` | hover lift, counters, tooltips, chart tooltip follow | `cubic-bezier(.25,1,.5,1)` |
| `power3.inOut` | sliding-indicator trailing edge | `cubic-bezier(.76,0,.24,1)` |
| `power4.out` | H1 character reveal | `cubic-bezier(.22,1,.36,1)` |
| `expo.out` | card rise, drawers, route slide-in, charts | `cubic-bezier(.16,1,.3,1)` |
| `expo.inOut` | chart data updates | `cubic-bezier(.87,0,.13,1)` |
| `sine.out` | row fades, mobile fallbacks | `cubic-bezier(.61,1,.88,1)` |
| `back.out(1.15–3)` | overshoot pops (tilted cards 1.15, modal 1.5, finder 1.6, toast 1.8, popover 2, switch 2.2, flash 2.4, click-pop 3) | no exact bezier; `cubic-bezier(.34,1.56,.64,1)` ≈ `back.out(1.7)`, or CSS `linear()` |
| WAAPI theme reveal | | `cubic-bezier(.65,0,.35,1)` [M] |

---

## 2. Reusable motion primitives

The template is built from a small set of helpers. Re-implementing these covers about 80 % of its motion.

### P1 — Headline character reveal (`splitHeadline`)
| Field | Value |
|---|---|
| Component | Page H1 (`.phead h1`), every page and every route change |
| Trigger | H1 mount, or its text changes |
| Setup | Text split into `<span class="word">` (overflow hidden, `padding-bottom:.08em; margin-bottom:-.08em`) containing `<span class="ch">` per character; `aria-label` holds the full text and the spans are `aria-hidden`. [M] |
| Initial | `yPercent: 115, rotation: 6°` (each character sits below its word mask, tilted) [M] |
| Final | `yPercent: 0, rotation: 0` [M] |
| Duration / delay | **850 ms**, delay 0 [M] |
| Ease | `power4.out` [M] |
| Stagger | **22 ms per character** [M] |
| Opacity / scale | none; the mask clips [M] |
| React | `useLayoutEffect(() => gsap.fromTo(chars, {yPercent:115, rotation:6}, {yPercent:0, rotation:0, duration:.85, ease:'power4.out', stagger:.022, clearProps:'transform'}), [title])` |

### P2 — Tilted rise (`tiltRise`), hero cards and KPIs
| Field | Value |
|---|---|
| Component | Dashboard account cards `.acct`; KPI tiles `.kpi` (Analytics, Invoices, Recurring, Subscriptions) |
| Initial | `opacity 0, y 30px, rotation ±1.6°` (odd index +1.6, even −1.6) [M] |
| Final | `opacity 1, y 0, rotation 0` [M] |
| Duration | **850 ms**, ease `back.out(1.15)` (slight overshoot) [M] |
| Stagger | **70 ms** [M] |
| Delay | dashboard 100 ms · analytics 50 ms · others 0 [M] |
| Mobile | `opacity 0, y 6` → 550 ms `sine.out`, stagger 35 ms, delay ≤ 100 ms [M] |

### P3 — Card rise (`rise`)
| Field | Value |
|---|---|
| Component | `.card`, `.client`, `.sub`, `.lane`, `.topic` |
| Initial | `opacity 0, y 18px, scale .988` [M] |
| Final | `opacity 1, y 0, scale 1` [M] |
| Duration | **750 ms**, ease `expo.out` [M] |
| Stagger | **50 ms** (Subscriptions 40 ms) [M] |
| Delay | page-specific, 0–200 ms (see §4) [M] |
| Mobile | `y ≤ 12`, scale 1, 550 ms `sine.out`, stagger ≤ 35 ms [M] |

### P4 — Row / tile fade (`fadeRows`)
| Field | Value |
|---|---|
| Component | Table rows, wallet tiles, list rows (`.ins .catrow .clrow .bigrow .rec .cal__day .runs li .payee .xfer .rate .idea .note .srow .sess .look__row .faq .ticket`), command-palette results |
| Initial → final | `opacity 0 → 1` (no movement) [M] |
| Duration | **450 ms**, ease `sine.out` [M] |
| Stagger | **30 ms** (Recurring 12 ms, Settings 20 ms, palette 20 ms) [M] |
| Delay | 220–450 ms (after the cards have started rising) [M] |
| Mobile | 400 ms, stagger ≤ 25 ms [M] |

### P5 — Number counter (`countTo`)
| Field | Value |
|---|---|
| Component | Balances, cash-flow total, KPI values, seats, totals |
| Trigger | Mount (counts from **0**), or value change (counts from the **previous** value) |
| Implementation | Tweens a plain object `{v}` and writes `format(v)` to `textContent` `onUpdate`; writes the exact final string `onComplete` [M] |
| Duration | **1200 ms**, delay 0, ease `power3.out` [M] |
| Reduced motion | sets the final text immediately [M] |
| Note | Container is `display:inline-block`, and tabular numbers keep the width stable. [M] |

### P6 — Sliding indicator (`slideIndicator`)
Used by the **sidebar active pill** (`.nav__pill`, radius 12), the **tabs underline** (`.tabs__line`, 2.5 px, radius 2), and the **segmented-control thumb** (`.seg__thumb`, radius 99). [M]

- The indicator is a single absolutely-positioned element covering the whole parent (`inset:0`). It is shaped with `clip-path: inset(t r b l round R)` to frame the active item. [M]
- On change, the four inset values tween separately to give a **stretch then catch-up** effect:
  - **Leading edge** (the side moving toward the target): **360 ms `power3.out`** [M]
  - **Trailing edge**: **550 ms `power3.inOut`** [M]
  - **Cross-axis edges**: **450 ms `power3.inOut`** [M]
- First render and resize use `gsap.set` (no animation). [M]
- The active item's text colour changes instantly; the icon of the active nav item turns `--accent-text`. [M]

React sketch:
```ts
function slideIndicator(ind: HTMLElement, target: HTMLElement, r: number, animate = true) {
  const p = ind.parentElement!;
  const next = { t: target.offsetTop, l: target.offsetLeft,
    r: p.offsetWidth - target.offsetLeft - target.offsetWidth,
    b: p.offsetHeight - target.offsetTop - target.offsetHeight };
  const st = ((ind as any).__st ??= { ...next });
  const apply = () => gsap.set(ind, { clipPath: `inset(${st.t}px ${st.r}px ${st.b}px ${st.l}px round ${r}px)`, opacity: 1 });
  if (!animate || reduced()) { Object.assign(st, next); return apply(); }
  const vertical = Math.abs(next.t - st.t) > Math.abs(next.l - st.l);
  const fwd = vertical ? next.t > st.t : next.l > st.l;
  const [lead, trail] = vertical ? (fwd ? ['b','t'] : ['t','b']) : (fwd ? ['r','l'] : ['l','r']);
  const cross = vertical ? ['l','r'] : ['t','b'];
  gsap.killTweensOf(st);
  gsap.to(st, { [lead]: next[lead], duration: .36, ease: 'power3.out', onUpdate: apply });
  gsap.to(st, { [trail]: next[trail], duration: .55, ease: 'power3.inOut', onUpdate: apply });
  gsap.to(st, { [cross[0]]: next[cross[0]], [cross[1]]: next[cross[1]], duration: .45, ease: 'power3.inOut', onUpdate: apply });
}
```

### P7 — Click pop (`pop`)
| Field | Value |
|---|---|
| Component | The icon (`svg`) of the clicked button: segmented buttons, fold button, Share, Add New, checkboxes, stepper buttons, back/forward |
| Initial → final | `scale .7 → 1` [M] |
| Duration | **550 ms**, `back.out(3)`, `overwrite: true` [M] |

### P8 — Hover lift (`[data-lift]`)
| Field | Value |
|---|---|
| Component | Account cards, wallet tiles, KPI cards, client cards, subscription cards, payees, help topics |
| Enter | `y → −4px`, **450 ms `power3.out`** [M] |
| Leave | `y → 0`, **500 ms `power3.out`**, then `clearProps` [M] |
| Notes | No shadow or scale change. Armed only after the intro; fine pointers only. [M] |

### P9 — Magnetic button (`.magnetic`)
| Field | Value |
|---|---|
| Component | Primary CTAs: top-bar **Share**, sidebar **Upgrade**, **Add New**, **Exchange** |
| Behaviour | On `pointermove`, the button follows the cursor: `x = (cursorX − centreX) × 0.20`, `y = (cursorY − centreY) × 0.28`, using `gsap.quickTo(el, 'x'|'y', {duration:.5, ease:'power3.out'})`. On `pointerleave`, it returns to 0,0 with the same quickTo. [M] |
| Max offset | about ±10 px horizontally and ±5 px vertically on a 100 × 40 button [E] |

### P10 — Value flash (`flash`)
| Field | Value |
|---|---|
| Trigger | A figure changes because of a user action (exchange amount, invoice total, vote count, balance after a transfer or mark-paid) |
| Motion | `y −4 → 0, scale 1.08 → 1`, **550 ms `back.out(2.4)`** [M] |
| Colour | CSS class `is-flash`: text colour animates from `--accent-text` back to normal over **900 ms** `--ease` [M] |

### P11 — Float-up delta
| Field | Value |
|---|---|
| Trigger | A money action (e.g. sending money: "−$250.00" floats above the main balance) |
| Element | A fixed `<span class="float-up">` (700, 15 px, `--good`, or `--bad` for outgoing), centred above the figure |
| Keyframes | from `opacity 0, y 6, scale .9, xPercent −50` → 1: `opacity 1, y −12, scale 1`, **350 ms `back.out(2)`** → 2: `opacity 0, y −40`, **800 ms `power2.in`, delay 600 ms**; then removed [M] |

### P12 — Shake (validation error)
`x` keyframes `[0, −8, 7, −5, 3, 0]`, **420 ms `power2.out`**, on the form or field (sign-in with empty fields, invalid transfer). [M]

### P13 — Ring / meter / step fills
| Element | From → to | Duration | Delay | Ease |
|---|---|---|---|---|
| Meter / level bar `i` | `scaleX 0 → value` (origin left) | **1000 ms** | 150 ms | `expo.out` [M] |
| Ring arc `circle` | `strokeDashoffset` circumference → `C × (1 − p)` | **1100 ms** | 200 ms | `expo.out` [M] |
| Step connector `.steps__fill` | `scaleX 0 → 1` | **900 ms** (600 ms on later changes) | 200 ms + i × 120 ms | `expo.out` [M] |
| Current step dot | `scale .5 → 1` | 600 ms | — | `back.out(3)` [M] |

---

## 3. Shell animations

### 3.1 App intro (on first load / after sign-in) [M]
One GSAP timeline. Positions are timeline offsets.

| # | Target | From | To | Dur | Pos | Ease | Stagger |
|---|---|---|---|---|---|---|---|
| 1 | `.side` | `x −28, opacity 0` | `x 0, opacity 1` | 800 ms | 0 | `expo.out` | — |
| 2 | `.stage` (top bar + main) | `opacity 0, y 14` | `opacity 1, y 0` | 700 ms | 80 ms | `expo.out` | — |
| 3 | `.side__head, .side__search, .nav > a/p/button, .upgrade` (16 items) | `opacity 0, x −10` | `opacity 1, x 0` | 500 ms | 120 ms | `power3.out` | 30 ms |
| 4 | top bar children (9 items: menu, history, crumbs, help, inbox, bell, avatar, Share) | `y −12, opacity 0` | `y 0, opacity 1` | 550 ms | 150 ms | `power3.out` | 35 ms |

Then the page's own entrance (§4) runs inside the stage. Total settle is about 1.6 s on the dashboard; the cash-flow tooltip pops in last at about 1.1 s plus chart delays. Mobile: rows 1 and 3 are skipped, and the stage fades without `y`.
Frames: `film-entrance-0_05s` … `film-entrance-2s`.

### 3.2 Route transition (sidebar navigation, Back/Forward) [M]
Direction `d = +1` when moving down the nav list, `−1` when moving up.

**Out phase (180 ms total):**
| Target | To | Dur | Ease | Stagger |
|---|---|---|---|---|
| Visible `.card, .acct, .kpi, .table-wrap` | `opacity 0, y 8, scale .985` | 180 ms − stagger amount | `power2.in` | total amount `min(60 ms, 8 ms × (n−1))` |
| `.phead, .tabs, .toolbar, .chips` | `opacity 0, y −6` | 144 ms | `power1.in` | — |
| `.view` container | `x −d × 16px` | 180 ms | `power2.in` | — |

The container's `min-height` is locked during the swap to prevent a jump, and released after 450 ms.

**In phase** (starts at about 185–230 ms after the click):
| Target | From → to | Dur | Ease |
|---|---|---|---|
| `.view` container | `x d × 26px → 0` | **700 ms** | `expo.out` |
| Page content | the page's entrance choreography (§4), including the H1 character reveal | | |

The sidebar active pill (P6) slides to the new item at the same time.
**Mobile:** out is `opacity → 0`, 140 ms `power1.in`; in is `opacity 0 → 1`, 550 ms `sine.out`.

### 3.3 Tab switch (in-page tabs, e.g. Analytics Overview / Income / Spending) [M]
Same mechanism as 3.2, applied to `.tabview` instead of `.view`. The page H1 doesn't re-animate. The tab underline slides (P6), and the new tab's content runs its own chart and meter animations.

### 3.4 Sidebar collapse / expand to rail (≥ 1280 px) [M]
| Target | From → to | Dur | Pos | Ease |
|---|---|---|---|---|
| Fold button icon | click pop (P7); icon mirrors with `scaleX(-1)` (instant) | 550 ms | 0 | `back.out(3)` |
| `.stage` | `x = old left − new left` (±180 px) → 0 (a FLIP of the width change) | **550 ms** | 0 | `expo.out` |
| `.side` (expanding) | `clip-path: inset(0 180px 0 0) → inset(0 0 0 0)` | **500 ms** | 0 | `expo.out` |
| Labels, nav text, brand word, search text, Upgrade (18 items, expand only) | `opacity 0, x −8 → 1, 0` | 400 ms | 120 ms | `power3.out`, stagger 12 ms |

The class `html.is-rail` switches `--side-w` from 264 to 84 instantly; the transforms make it look continuous. Rail items show **tooltips** on hover (§3.10). Collapsing has no label fade (labels are just hidden).

### 3.5 Mobile navigation drawer (≤ 760 px) [M]
| Phase | Target | Motion | Dur | Ease |
|---|---|---|---|---|
| Open | `.side` | `xPercent −104 → 0` | **550 ms** | `expo.out` |
| Open | `.side-scrim` | `opacity 0 → 1` | 300 ms | linear (GSAP default `power1.out`) |
| Open | `.nav > *` | `opacity 0 → 1`, stagger 20 ms, delay 120 ms | 400 ms | `sine.out` |
| Close | `.side` | `xPercent → −104` | **300 ms** | `power3.in` |
| Close | scrim | `opacity → 0` | 220 ms | — |

Focus is trapped inside and moves to the active link on open, then back to the burger on close. Escape and scrim click both close it.

### 3.6 Command palette (Search / ⌘K / Ctrl+K) [M]
| Phase | Target | From → to | Dur | Ease |
|---|---|---|---|---|
| Open | scrim | `opacity 0 → 1` | 250 ms | default |
| Open | `.finder` | `y −18, scale .97, opacity 0 → y 0, scale 1, opacity 1` | **450 ms** | `back.out(1.6)` |
| Open / each query change | first 8 `.finder__item` | `opacity 0 → 1`, stagger 20 ms | 450 ms | `sine.out` |
| Close | `.finder` | `→ y −10, scale .97, opacity 0` | **180 ms** | `power2.in` |
| Close | scrim | `→ opacity 0` | 180 ms | — |

Arrow keys move the `aria-selected` highlight instantly (background `--card-2` plus a trailing arrow that appears). The palette is fixed at `top: 12vh`, 600 px wide. On mobile it sits at the top (`top:10px`).

### 3.7 Popover menus (account, notifications, inbox, "This month", "…" actions, Filter) [M]
| Phase | Motion | Dur | Ease |
|---|---|---|---|
| Open | `scale .92, opacity 0, y −6 → 1, 1, 0`; `transform-origin` = the anchor's centre x at the popover's top edge (or bottom edge when flipped above) | **400 ms** | `back.out(2)` |
| Open (notifications) | list items `opacity 0, y 8 → 1, 0`, stagger 40 ms, delay 80 ms | 450 ms | `power3.out` |
| Close | `scale .96, opacity 0` | **150 ms** | `power2.in` |

Positioning: below the anchor with an 8 px gap, aligned start or end, clamped 10 px from the viewport edges. It flips above if there isn't room. Closes on outside pointerdown, Escape, resize or blur. No scrim.

### 3.8 Modal [M]
| Phase | Target | Motion | Dur | Ease |
|---|---|---|---|---|
| Open | scrim | `opacity 0 → 1` | 300 ms | default |
| Open (desktop) | `.modal` | `scale .86, opacity 0 → 1, 1`, **`transform-origin` = the triggering button's centre** (the modal grows out of the button) | **500 ms** | `back.out(1.5)` |
| Open (mobile, bottom sheet) | `.modal` | `yPercent 100 → 0` | 550 ms | `expo.out` |
| Close (desktop) | `.modal` | `scale .94, opacity 0` | **200 ms** | `power2.in` |
| Close (mobile) | `.modal` | `yPercent → 100` | 300 ms | `power3.in` |
| Close | scrim | `opacity → 0` | 220 ms | — |

### 3.9 Drawer (side sheet: transaction receipt, invoice detail) [M]
| Phase | Target | Motion | Dur | Ease |
|---|---|---|---|---|
| Open | scrim | `opacity 0 → 1` | 300 ms | default |
| Open | `.drawer` | `xPercent 104 → 0` (desktop) / `yPercent 100 → 0` (mobile) | **600 ms** | `expo.out` |
| Open | body blocks | `opacity 0, y 14 → 1, 0`, delay 120 ms, stagger 40 ms | 500 ms | `power3.out` |
| Close | `.drawer` | `xPercent → 104` / `yPercent → 100` | **320 ms** | `power3.in` |
| Close | scrim | `opacity → 0` | 250 ms | — |

**Bottom-sheet drag (mobile)** [M]: dragging the grip or header follows the pointer (`y = dy`; upward drag is resisted ×0.2). Release dismisses when `dy > height/3`, or when `dy > 40 px` with velocity `> 0.6 px/ms`. Otherwise it snaps back with `y → 0`, 500 ms `back.out(1.6)`.

### 3.10 Tooltip [M]
`.tip` (dark inverted pill, 12 px, 600, radius 8): right of rail items (12 px gap) or below top-bar buttons (10 px gap). Shows on hover or focus of `[data-tip]`.
Motion: `opacity 0` plus 4 px offset (`x −4` for right tips, `y −4` for below) → 0, **250 ms `power3.out`**. Hides instantly.

### 3.11 Toast [M]
Bottom-centre stack (`bottom: 22px`), dark pill with a status icon and an optional action button ("Undo").
| Phase | Motion | Dur | Ease |
|---|---|---|---|
| In | `y 30, opacity 0, scale .94 → 0, 1, 1` | **500 ms** | `back.out(1.8)` |
| Out | `y 16, opacity 0` | **250 ms** | `power2.in` |
Display time before auto-dismiss: about 4 s [E, not timed precisely].

### 3.12 Notification bell [M]
When the unread count increases: the bell `svg` rings with `rotation` keyframes `[0, 16, −14, 10, −6, 0]`, 800 ms `power2.out`, `transform-origin: 50% 10%`. The badge pops `scale .4 → 1`, 600 ms `back.out(3)`.

### 3.13 Theme switch (Light / Dark / System) [M]
- Uses the **View Transitions API**: `document.startViewTransition(() => setTheme(t))`.
- The default cross-fade is disabled (`::view-transition-old/new/group(root) { animation: none; mix-blend-mode: normal }`).
- Then `documentElement.animate({ clipPath: ['circle(0px at X Y)', 'circle(R at X Y)'] }, { duration: 450, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' })`.
- **X, Y** is the centre of the control that was clicked (fallback: top-right corner, `innerWidth − 40, 40`). **R** = `hypot(max(X, W − X), max(Y, H − Y))`, the distance to the farthest corner.
- Without View Transitions support, or with reduced motion, the theme swaps instantly.
- `meta[name=theme-color]` is updated too.

---

## 4. Page entrance choreography [M]

Every page runs, inside the stage: **P1 headline** at t = 0 and the sliding indicators (`set`) at t = 0, then:

| Page | Step 1 | Step 2 | Step 3 | Extras |
|---|---|---|---|---|
| **Dashboard** | P2 tilted rise `.acct` ×3, delay 100 ms | P3 card rise `.card` ×3 (Wallet, Cash flow, Recent), delay 200 ms | P4 fade `.wtile, .tx tbody tr` ×10, delay 450 ms | Counters ×3 + cash-flow total (P5); investment sparkline draw (§5.1); cash-flow bars (§5.2); tooltip + knob pop |
| **Analytics** | P2 `.kpi` ×4, delay 50 ms | P3 `.card`, delay 120 ms | P4 `.ins, .catrow, .clrow, .bigrow`, delay 350 ms | Area chart morph, ring, meters, pairs bars (§5) |
| **Transactions** | — | P3 `.card`, delay 0 | P4 `.tx tbody tr, .payee, .xfer, .rate`, delay 220 ms | Exchange: sparklines, flash on result |
| **Invoices** | P2 `.kpi`, delay 0 | P3 `.card, .client`, delay 100 ms | P4 `.inv tbody tr`, delay 300 ms | Counters |
| **Recurring** | P2 `.kpi` | P3 `.card`, delay 100 ms | P4 `.rec, .cal__day, .runs li`, delay 300 ms, **stagger 12 ms** | — |
| **Subscriptions** | P2 `.kpi` | P3 `.card, .sub`, delay 120 ms, **stagger 40 ms** | — | Meters |
| **Feedback** | — | P3 `.card, .lane` | P4 `.idea, .note`, delay 250 ms | — |
| **Settings** | — | P3 `.card` | P4 `.srow, .sess, .look__row`, delay 220 ms, **stagger 20 ms** | — |
| **Help** | — | P3 `.card, .topic` | P4 `.faq, .ticket`, delay 250 ms | — |
| **Sign-in** | Form children: `opacity 0, y 14 → 1, 0`, 600 ms `expo.out`, stagger 45 ms | Art tiles: `y 50, opacity 0, rotation −6° / 7° → y 0, rotation −3° / 4°` (they stay tilted), 1000 ms `back.out(1.3)`, stagger 120 ms, delay 200 ms | Mini bar chart `scaleY 0 → 1`, 1000 ms `expo.out`, stagger 60 ms, delay 500 ms | Successful sign-in: form exits `scale .97, y 10, opacity 0`, 300 ms `power2.in`, then the app intro (§3.1) plays and a "Welcome back, Noor" toast appears |

---

## 5. Charts (hand-built SVG/DOM — no chart library) [M]

### 5.1 Sparkline (`.spark`, 84–92 × 28–30 px)
Stroke draw: `strokeDasharray = strokeDashoffset = pathLength → 0`, **1200 ms, delay 300 ms, `power2.inOut`**. The area fill under it (14 % opacity) doesn't animate.

### 5.2 Cash-flow bar chart (`.cbars`)
| Event | Motion |
|---|---|
| Mount | Each bar `scaleY 0 → value/top` (origin bottom), **1100 ms `expo.out`, delay 250 ms + i × 60 ms** |
| Mount | Tooltip card and knob: `opacity 0, scale .7 → 1`, **550 ms `back.out(2.2)`, delay 1050 ms**, stagger 60 ms |
| Data change (Monthly ↔ Yearly) | Bars `scaleY → new value`, **800 ms `expo.inOut`, delay i × 25 ms**; total counter re-counts (P5); seg thumb slides (P6) |
| Hover / click column | Tooltip and knob glide to the column: `x, y` **600 ms `power3.out`** (`overwrite:auto`). Hovered bar → `--bar-hi` (instant); selected bar → `--bright`; label → `--ink` |
| Resize | Tooltip repositioned with `set` |

Tooltip: `--card-2` card, 176 px min-width, `--shadow-lg`, 12 px radius, rows "Cashflow / Inflow (green) / Outflow". Knob: 20 px white disc with a 4 px translucent ring and an 8 px `--bright` dot, sitting on top of the selected bar.

### 5.3 Area chart (Analytics "Money in vs out")
Two series (`--bright` and `--accent2`), 2.4 px lines plus 14 % / 10 % fills. The data morphs by tweening `k: 0 → 1` (**900 ms `expo.inOut`**) and interpolating every point between the old and new arrays, so the path redraws each frame. On first mount it morphs from a flat baseline. Hover shows a vertical guide line, two dots (12 px, 3 px card-coloured ring) and a tooltip that flips to the left near the right edge; these move with `set` (no easing).

### 5.4 Ring (progress donut)
Arc `strokeDashoffset` animates **1100 ms `expo.out`, delay 200 ms**, from empty to the value. Round caps.

### 5.5 Paired bars (Income: in vs out per month)
Bar `i`: `scaleY 0 → value`, **1000 ms `expo.out`, delay 200 ms + i × 30 ms**. Updates use 700 ms `expo.inOut`.

### 5.6 Appearance preview mini-bars
On a palette change: `scaleY .3 → 1`, 600 ms `expo.out`, stagger 40 ms, origin bottom.

---

## 6. Component micro-interactions [M unless noted]

| Component | Trigger | Motion |
|---|---|---|
| Switch (`.switch`) | toggle | Knob `x 0 ↔ 18px`, **450 ms `back.out(2.2)`**; track colour snaps to `--accent`. Usually followed by a toast. |
| Checkbox (`.check`) | toggle | Background snaps to accent; check icon pops (P7). |
| Row selection | first row checked | Selection bar `.selbar` enters `y 10, opacity 0 → 0, 1`, **400 ms `back.out(1.8)`**; selected row background `--accent-tint` |
| Stepper (`.stepper`) | + / − | Button icon pops (P7); the number rolls: `yPercent ±60, opacity 0 → 0, 1` (direction follows +/−), **350 ms `back.out(2)`**; related meter re-fills (P13); toast |
| Star rating | click star n | Stars 1..n: `scale .6, rotation −20° → 1, 0`, **500 ms `back.out(3)`**, stagger 40 ms; filled with `--warn` |
| Roadmap vote | click | Count flashes (P10); lane cards re-sort with **GSAP Flip** (positions and sizes animated, **550 ms `expo.out`**); button turns accent |
| Subscription Pause / Resume / Cancel | click | Cards re-order with **Flip, 600 ms `expo.out`**; KPIs re-count; toast |
| FAQ accordion | click question | Answer `height 0, opacity 0 → auto, 1`, **450 ms `expo.out`**; chevron rotates 180° via CSS `rotate .35s var(--ease)` |
| Account-card footer link | hover | Arrow `translate: 4px` via CSS `.3s var(--ease)`; text → `--ink` |
| Calendar | change month | 31 day cells `opacity 0, y 6 → 1, 0`, **400 ms `power3.out`, stagger 8 ms** |
| Calendar | select day | Day gets `is-sel` (2 px `--bright` inset, accent tint) instantly; side list `li.run` `opacity 0, x 8 → 1, 0`, **350 ms `power3.out`, stagger 40 ms** |
| Inline add form (e.g. new invoice line) | open | `opacity 0, y −8 → 1, 0`, 400 ms `power3.out`, then focus |
| Invoice "PAID" stamp | status becomes paid | `scale 2.4, opacity 0, rotation −24° → 1, 1, −12°`, **550 ms `back.out(1.8)`, delay 50 ms** (on open: scale 1.6, 450 ms, delay 300 ms) |
| Success state (`.done`) | flow completes | Check circle `scale .4, opacity 0 → 1`, 600 ms `back.out(2.2)`; tick path draws in 550 ms `power2.out`, delay 200 ms; text lines `opacity 0, y 10 → 1, 0`, 500 ms `power3.out`, stagger 60 ms, delay 300 ms |
| Exchange currency chip | select | Result figure flashes (P10) |
| Buttons (all) | hover | Background swap only, **instant** (no transition) |
| Buttons (all) | press | No `:active` style [M]. Magnetic CTAs follow the pointer (P9); icon buttons pop (P7). |
| Nav item | hover | Background `--card-3`, text `--ink`, **instant** |
| Table row | hover | Cells' background `--card-3`, **instant**; cursor pointer |
| Inputs | hover / focus | Inset line → `--line-2` on hover; inset `--accent-text` ring at `--ring-w` on focus-visible, **instant** |

---

## 7. React implementation guide

Recommended stack: **React 18/19 + GSAP 3 (+ `@gsap/react` `useGSAP`) + Flip**. GSAP is free for commercial use, including all plugins, since 3.13. Re-creating the motion in Framer Motion is possible but loses the `back.out` overshoots and the clip-path indicator logic; GSAP gives a 1:1 match.

### 7.1 `motion.ts` (VendTech24, original implementation)

```ts
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
gsap.registerPlugin(Flip);
gsap.ticker.lagSmoothing(34, 16);

const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const mqPhone  = matchMedia('(max-width: 760px)');
export const reduced = () => mqReduce.matches || document.documentElement.dataset.motion === 'calm';
export const phone = () => mqPhone.matches;
export const t = (s: number) => (reduced() ? 0 : s);          // scale every timing

export function splitHeadline(el: HTMLElement) {
  const text = el.dataset.text ?? el.textContent ?? '';
  el.setAttribute('aria-label', text);
  el.innerHTML = text.trim().split(' ').map(w =>
    `<span class="word" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  return gsap.fromTo(el.querySelectorAll('.ch'), { yPercent: 115, rotation: 6 },
    { yPercent: 0, rotation: 0, duration: t(.85), ease: 'power4.out', stagger: t(.022), clearProps: 'transform' });
}

export const rise = (els: Element[], { y = 18, stagger = .05, delay = 0 } = {}) => phone()
  ? gsap.fromTo(els, { opacity: 0, y: Math.min(y, 12) }, { opacity: 1, y: 0, duration: t(.55), ease: 'sine.out', stagger: t(Math.min(stagger, .035)), delay: t(delay), clearProps: 'transform,opacity' })
  : gsap.fromTo(els, { opacity: 0, y, scale: .988 }, { opacity: 1, y: 0, scale: 1, duration: t(.75), ease: 'expo.out', stagger: t(stagger), delay: t(delay), clearProps: 'transform,opacity' });

export const tiltRise = (els: Element[], { delay = 0, stagger = .07 } = {}) => phone()
  ? gsap.fromTo(els, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: t(.55), ease: 'sine.out', stagger: t(.035), delay: t(Math.min(delay, .1)), clearProps: 'transform,opacity' })
  : gsap.fromTo(els, { opacity: 0, y: 30, rotation: i => (i % 2 ? 1.6 : -1.6) }, { opacity: 1, y: 0, rotation: 0, duration: t(.85), ease: 'back.out(1.15)', stagger: t(stagger), delay: t(delay), clearProps: 'transform,opacity' });

export const fadeRows = (els: Element[], { stagger = .03, delay = .18 } = {}) =>
  gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: t(phone() ? .4 : .45), ease: 'sine.out', stagger: t(Math.min(stagger, phone() ? .025 : .03)), delay: t(delay), clearProps: 'opacity' });

const counters = new WeakMap<Element, { v: number }>();
export function countTo(el: HTMLElement, to: number, fmt: (n: number) => string, duration = 1.2) {
  const s = counters.get(el) ?? { v: 0 }; counters.set(el, s); gsap.killTweensOf(s);
  if (reduced() || s.v === to) { s.v = to; el.textContent = fmt(to); return; }
  gsap.to(s, { v: to, duration, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(s.v); }, onComplete: () => { el.textContent = fmt(to); } });
}

export const pop = (el?: Element | null) => el && !reduced() &&
  gsap.fromTo(el.querySelector('svg') ?? el, { scale: .7 }, { scale: 1, duration: .55, ease: 'back.out(3)', overwrite: true });
export const shake = (el?: Element | null) => el && !reduced() &&
  gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: .42, ease: 'power2.out', clearProps: 'transform' });
export function flash(el?: HTMLElement | null) {
  if (!el) return; el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
  if (!reduced()) gsap.fromTo(el, { y: -4, scale: 1.08 }, { y: 0, scale: 1, duration: .55, ease: 'back.out(2.4)', overwrite: 'auto', clearProps: 'transform' });
}

const fine = matchMedia('(hover: hover) and (pointer: fine)');
export function magnetic(el: HTMLElement) {
  if (!fine.matches) return () => {};
  const qx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3.out' });
  const qy = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3.out' });
  const move = (e: PointerEvent) => { if (reduced()) return; const r = el.getBoundingClientRect();
    qx((e.clientX - r.left - r.width / 2) * .2); qy((e.clientY - r.top - r.height / 2) * .28); };
  const leave = () => { qx(0); qy(0); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
}
export function lift(el: HTMLElement, armed: () => boolean) {
  if (!fine.matches) return () => {};
  const enter = () => armed() && !reduced() && gsap.to(el, { y: -4, duration: .45, ease: 'power3.out', overwrite: 'auto' });
  const leave = () => armed() && gsap.to(el, { y: 0, duration: .5, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' });
  el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave);
  return () => { el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave); };
}
```

### 7.2 Page entrance hook

```tsx
import { useGSAP } from '@gsap/react';
export function usePageEntrance(ref: React.RefObject<HTMLElement>, run: (root: HTMLElement) => void, deps: unknown[] = []) {
  useGSAP(() => { if (ref.current) run(ref.current); }, { scope: ref, dependencies: deps });
}
// Dashboard
usePageEntrance(ref, root => {
  const q = (s: string) => [...root.querySelectorAll(s)];
  tiltRise(q('.acct'), { delay: .1 });
  rise(q('.card'), { delay: .2 });
  fadeRows(q('.wtile, .tx tbody tr'), { delay: .45 });
});
```

### 7.3 Route transition wrapper (React Router or Next.js)
Keep the previous page rendered while the out-tween runs (180 ms), then swap and run the in-tween (`x: ±26 → 0`, 700 ms `expo.out`). With React Router, render `<Outlet>` inside a component that holds a `displayed` element in state and updates it in the out-tween's `onComplete`. Direction comes from comparing nav indices. In Next.js App Router, do the same in a client `template.tsx`.

### 7.4 Overlays
Use a single **overlay stack** (portal) where each entry is `{id, kind: 'modal'|'drawer'|'pop'|'finder', anchor, closing}`. Closing sets `closing: true`; the component's layout effect runs the exit tween and removes the entry `onComplete`. This reproduces the template's exit animations, which React can't do on unmount. Trap focus, restore it to the anchor, and close on Escape.

### 7.5 CSS-only fallbacks (if GSAP is not used for a piece)
```css
.acct__foot .ico{transition:translate .3s cubic-bezier(.22,1,.36,1)}
.acct__foot:hover .ico{translate:4px}
.faq__q .ico{transition:rotate .35s cubic-bezier(.22,1,.36,1)}
.faq.is-open .faq__q .ico{rotate:180deg}
@keyframes flash{from{color:var(--accent-text)}}
.is-flash{animation:flash .9s cubic-bezier(.22,1,.36,1)}
@keyframes spin{to{rotate:360deg}}
.spin{width:16px;height:16px;border:2px solid;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
```

---

## 8. Not inspected / limits

- **Toast auto-dismiss duration** wasn't timed precisely (≈ 4 s) [E].
- **Keyboard-shortcuts overlay** ("Keyboard shortcuts ?" in the account menu): listed, not opened.
- **Drag-to-dismiss sheets** were derived from code; they weren't exercised with real touch input.
- **Theme reveal** uses WAAPI, outside GSAP; its timing comes from code, and the reveal itself wasn't frame-captured.
- **Hover states on touch devices** are not applicable (hover effects are gated off).
