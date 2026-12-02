# MASTER_DESIGN.md — VendTech24 unified design system

Status: **PROPOSAL — awaiting approval.** No application code has been written.
Sources: `docs/vendtech24-spec/` (Template A **Kovra**) · `docs/sprig-spec/` (Template B **Sprig**) · `docs/requirements/` (feature reference PDF, database schema, project workflow).
Evidence tags: **[M]** measured in a template · **[E]** estimated or newly designed for VendTech24 · **[A]** needs approval (see `REQUIREMENT_GAPS.md`).

> **Branding is not final.** Every colour, font and radius below is a **temporary token**, kept configurable in one file (`src/styles/tokens.css`) so the future brand can be applied without touching components.

---

## 1. Comparative template analysis

| Area | Kovra (A) | Sprig (B) | Selected for VendTech24 | Why |
|---|---|---|---|---|
| **Overall character** | Dark-first finance UI, ember accent, borderless inset hairlines, heavy GSAP choreography | Light-only CRM, pine/lime, real 1 px borders, glass bars, springy CSS + GSAP | **Hybrid:** B's calm light surfaces and data palette as the default, A's dark theme and motion system | Ops teams scan dense data all day; B's light palette reads better for tables and status. A's dark theme suits warehouse and night-shift use |
| **Sidebar** | 264 px, uppercase section labels, clip-path **sliding pill**, rail collapse with stage FLIP + label fade, rail tooltips, mobile off-canvas | 264 px, pill with **3 px accent bar**, **collapsible groups**, workspace switcher, storage card, user card at bottom | **A's structure and motion + B's collapsible groups, accent bar, switcher and user card** | VendTech24 has ~30 pages in 8 sections, so collapsible groups are required (B). A's rail collapse and pill motion are more refined |
| **Warehouse context** | — | Workspace switcher (menu) | **B's switcher → "Warehouse switcher"** | Maps directly to vNetra "Switch Warehouse" (PDF §09) |
| **Top bar** | Back/forward, **breadcrumbs**, help, inbox, bell with ring animation, avatar menu, primary Share | Page title, bell, **search field with ⌘K**, Share; glass background | **A's breadcrumbs + bell + avatar, B's glass background + header search field that opens A's command palette** | Breadcrumbs exist in Wendor (PDF §01); Ctrl+K search exists in Wendor (PDF §10) |
| **Page header** | H1 with **character reveal**, subtitle, actions | Title in top bar, sticky **action bar** under it | **A's page header** (H1 + subtitle + primary actions) **+ B's sticky FilterBar** on list pages | Keeps one place for the title, and list filters stay reachable while scrolling long tables |
| **Command palette** | Full palette (600 w, grouped results, keyboard) | Inline dropdown results | **A** | Searching machines, products, orders and refill tasks needs grouped, keyboard-first results |
| **KPI cards** | Hot account card (accent fill) + KPI tile; counters, sparkline draw, tilted rise | KPI card with label, delta pill, big value, sparkline | **B's KPI anatomy + A's "featured" (accent-filled) variant, counters and tilted rise** | B's card holds more metadata (delta + note + sparkline); A's featured card marks the one headline metric |
| **Charts** | Bar chart with floating knob tooltip, area chart, ring, paired bars, meters | Line chart with crosshair, grouped bars (elastic), segment bar, **dotted map with pins**, stacked bars, Gantt | **Per use:** A bars (daily sales, PDF §01), A ring (success/fail, PDF §01), B line (revenue trend), B map (machine locations, schema `locations.lat/long`), B stacked bars (reports), B Gantt (refill timeline) | Each requirement maps to the template chart that already expresses it best |
| **Tables** | Rounded header bar, row hover, selection bar, phone card layout, row → drawer | Sortable headers (`aria-sort`), pagination, **floating dark bulk bar**, gallery toggle | **A's table + B's sorting, pager and bulk bar + new column configurator** | vNetra needs sortable, configurable columns and pagination (PDF §01–02); bulk machine actions need a bulk bar |
| **Filters** | Chips, segmented, filter popover, search input | Chips (ink when pressed), filter popover with fieldsets, segmented | **A's segmented + B's chips and fieldset popover + new DateRangePicker** | Date presets (Today … Custom) are required in 5 PDF sections; neither template has them |
| **Buttons** | 40 h radius 12; primary accent; magnetic CTAs; icon pop | 40 h radius 11; **ink** primary, pine, ghost; split button; elastic press; AI shine | **Ink-primary + accent variants, split button (B); icon pop + magnetic on one CTA per page (A)** | Split buttons are needed for Export ▾ and Add ▾ menus (PDF §02, §08) |
| **Forms** | Inset inputs, money input with prefix, password eye, steppers, flag picker | Bordered inputs, pine focus ring, elastic shake, tags input | **B's inputs and focus ring + A's money input, stepper and password eye + B's shake** | B's focus state is clearer; A's money and stepper fields fit prices and slot quantities |
| **Modals** | Grows from the trigger (origin-aware scale), bottom sheet on phones | Native `<dialog>`, CSS-variable scrim, drag-to-dismiss sheet | **A's motion on B's native `<dialog>`** | Native dialog gives focus trapping and Esc handling for free; A's origin-aware motion is more refined |
| **Drawers** | Floating 460 px drawer inset 10 px, content stagger | Wide 620 px record drawer with sections | **A's visuals + B's wide variant** for machine, order and product records | Record detail (order, refill task, alert) needs the wide layout |
| **Menus / popovers** | Origin-aware scale `back.out(2)` 400 ms | Fast 220 ms `back.out(1.8)` | **A's motion, B's item styling** | |
| **Toasts** | Dark pill, Undo action, bottom centre | Popover API, timed 2.8 / 5.2 s | **A's look + B's timing and Popover API** | |
| **Notifications** | Popover list with stagger, unread tint, **bell ring** | Popover, unread lime tint, "Mark all as read" | **A's motion + B's styling** | Feeds from schema `alerts` |
| **Tabs** | Underline tab bar with sliding line (URL-driven) | Settings vertical tab list with sliding ink | **A's horizontal tabs** for page sub-views; **B's vertical tab list** for Settings | |
| **Typography** | Urbanist 400–700 | Plus Jakarta Sans 400–700 | **Plus Jakarta Sans (variable)** [A] | More neutral and legible at 12–14 px in dense tables; tabular figures |
| **Borders** | Inset box-shadow hairlines | Real 1 px borders | **Inset hairlines (A)** | No layout shift, and translucent lines work in both themes |
| **Theme** | Dark + light, View Transitions reveal | Light only | **Light default + dark, A's circular reveal** [A] | |
| **Motion system** | GSAP choreography, measured | GSAP + CSS springs | **A's choreography as the base, B's elastic press, map / line / Kanban motion where those components are used** | See `MASTER_ANIMATIONS.md` |
| **Phone layout** | Off-canvas sidebar, bottom sheets, table → cards | **Bottom tab bar**, sheets, horizontal action bar | **A's off-canvas + table cards, B's bottom tab bar for the Refiller role** | Refillers work on phones; four quick destinations matter |

**Explicitly not carried over** (unrelated template content): Kovra wallets, invoices, currency exchange, appearance palette editor, glow / glass options; Sprig deals pipeline, emails, notes, workflows, CRM data, storage card, AI panel (pending approval, see REQUIREMENT_GAPS G-21).

---

## 2. Colour tokens (temporary) [E] [A]

Light is the default theme. Surfaces come from Sprig, the dark theme from Kovra. The accent is a single swappable set.

### 2.1 Surfaces, text, lines
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#eceee8` | `#0c0c0d` | outer page |
| `--side` | `#fbfbf8` | `#0c0c0d` | sidebar, top bar base |
| `--panel` | `#f4f5f0` | `#141415` | content panel |
| `--card` | `#fdfdfa` | `#1d1d20` | cards, popovers, modals |
| `--card-2` | `#f2f4ee` | `#27272a` | tiles, table header, inputs |
| `--card-3` | `#15201c0a` | `#ffffff0e` | hover wash |
| `--line` | `#15201c14` | `#fffaf013` | hairline |
| `--line-2` | `#15201c26` | `#fffaf026` | stronger hairline (inputs, buttons) |
| `--ink` | `#15201c` | `#f3f1ee` | primary text |
| `--ink-2` | `#47534d` | `#d2cfca` | secondary text |
| `--muted` | `#66726c` | `#a29e98` | tertiary text, axes |

### 2.2 Accent (temporary, swappable)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--accent` | `#1d4b40` (pine) | `#3fae86` | primary fill, active indicators, focus |
| `--accent-hi` | `#24594c` | `#4cc297` | hover |
| `--on-accent` | `#f3f6ef` | `#0c0c0d` | text on accent |
| `--accent-text` | `#1d4b40` | `#5bd19d` | accent used as text or icon |
| `--accent-tint` | `#e3ece8` | `#16302a` | selected rows, chip-on |
| `--highlight` | `#c9ec5e` (lime) | `#c9ec5e` | phone tab pill, unread, `<mark>`, chart dot |
| `--primary-btn` | `#15201c` (ink) | `#f3f1ee` | default primary button (B) |

Alternative for approval: Kovra's ember accent (`#d1440b`). Swapping it means changing these 7 tokens only.

### 2.3 Data series (charts)
`--s1 #1d4b40` · `--s2 #3fae86` · `--s3 #c9ec5e` · `--s4 #f2b33d` · `--s5 #ec6a4c` · `--s6 #5d9cc4` (Sprig) · idle bar `--bar #e1e4dc / #343438` · hover `--bar-hi #d3d7cd / #424247`.

### 2.4 Status (fixed meaning, not branding)
| Token | Light text / soft bg | Dark text / soft bg |
|---|---|---|
| good | `#1d7f52` / `#dcf2e5` | `#5bd193` / `#5bd19321` |
| warn | `#8a5a00` / `#fcf0d4` | `#e9c25a` / `#e9c25a21` |
| bad | `#b8391f` / `#fde6de` | `#ff7f86` / `#ff7f861f` |
| info | `#23649a` / `#e2eff7` | `#7dbbea` / `#7dbbea21` |
| neutral | `--ink-2` / `--card-2` | same |

### 2.5 Domain status mapping (from the schema)
| Entity | Value → tone |
|---|---|
| Machine `status` | new → info · active → good · maintenance → warn · out_of_service → bad · retired → neutral |
| Machine `connectivity` | online → good (pulsing dot) · offline → bad |
| Slot `status` | ok → good · blocked → warn · faulty → bad (red outline, Wendor) · unverified (`stock_verified=false`) → warn dashed outline |
| Stock level | ≥ 50 % → good · ≤ threshold → warn "Low" · 0 → bad "Empty" · expiry ≤ 7 days → warn "Expiring" |
| Order `status` | completed → good · paid / dispensing → info · awaiting_payment / created → neutral · partially_completed → warn · cancelled / expired → neutral · refunded → info |
| Payment `status` | captured → good · pending / created → neutral · failed → bad · expired → neutral; reconciliation mismatch → bad |
| Refund | processed → good · pending → warn · failed → bad; trigger auto / manual tag |
| Dispense result | success → good · failed (stuck) → bad · unknown → warn |
| Refill task | planned → neutral · issued → info · in_progress → warn · completed → good · cancelled → neutral |
| Alert severity | info → info · warning → warn · critical → bad; status open / acknowledged / resolved |
| Stock adjustment | pending → warn · approved → good · rejected → bad |
| App rollout / update | active / installed → good · paused / pending / downloading → warn · failed / rolled_back → bad |

---

## 3. Typography [A]

| Property | Value |
|---|---|
| Family | **Plus Jakarta Sans Variable** (`@fontsource-variable/plus-jakarta-sans`, self-hosted, OFL), fallback `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Numbers | `font-variant-numeric: tabular-nums` globally (both templates) |
| Body | `400 14px/1.5` |
| Scale token | `--ts` (text scale, default 1) multiplies every size (A) |

| Token | px | Weight | Use |
|---|---|---|---|
| `--fs-2xs` | 11 | 600–700 | nav section labels (uppercase +0.08em), badges, axis |
| `--fs-xs` | 12 | 500–600 | table headers, pills, meta, tooltips |
| `--fs-sm` | 13 | 500–600 | buttons, table cells, menu items |
| `--fs-md` | 14 | 400–600 | body, nav items, inputs |
| `--fs-lg` | 16 | 600 | card titles |
| `--fs-xl` | 18 | 650 | modal / drawer titles |
| `--fs-2xl` | 22 | 650 | section numbers |
| `--fs-kpi` | 26 | 700, −0.03em | KPI values |
| `--fs-display` | 32 | 700, −0.03em | featured KPI, chart totals |
| Page H1 | `clamp(24px, 2.1vw, 30px)` | 650, −0.025em | page header (char-reveal) |

Number formatting: **Indian grouping** with `Intl.NumberFormat('en-IN')`; money stored in paise (schema) and shown as `₹1,23,456.78`; compact `₹1.2L` / `₹3.4Cr` on KPIs; dates `24 Nov 2026, 8:01 AM` in **Asia/Kolkata**.

---

## 4. Spacing, sizing, layout [E]

| Token | Value | Source |
|---|---|---|
| `--gap` | 16 px (grid gap) | B (A uses 18) |
| `--pad` | 20 px card padding (16 on phones) | A + B |
| `--row-h` | 52 px table row (44 compact) | A |
| `--top-h` | 68 px top bar (60 on phones) | between A 72 and B 64–72 |
| `--side-w` | 264 px · rail 80 px · phone drawer `min(300px, 86vw)` | A 84 / B 76 rails |
| `--content-max` | 1600 px | A |
| Page padding | 24 / 20 / 16 px (desktop / tablet / phone) | B |
| Control heights | 40 default · 34 small · 48 large · 42 inputs | A + B |

### 4.1 Shell
```
┌── 264 ──┬────────────────────────────── fluid ─────────────────────────────┐
│ Sidebar │ Top bar 68 (glass): ‹ › Breadcrumbs ······ [Search ⌘K] 🔔 (avatar) │
│ switcher├────────────────────────────────────────────────────────────────────┤
│ nav     │ Panel (radius 24 top-left, A)                                      │
│ groups  │  Page header: H1 + subtitle ········ actions                       │
│ …       │  [Tabs]                                                            │
│ user    │  [Sticky FilterBar on list pages] (B)                              │
│         │  Content grid (gap 16)                                             │
└─────────┴────────────────────────────────────────────────────────────────────┘
```

### 4.2 Grid recipes
12-column CSS grid inside the content container, with **container queries** for page grids (A) and media queries for the shell. Standard rows: KPI row (4 / 2 / 1 cols), chart row `2fr 1fr`, detail layout `minmax(0,1fr) 360px` (main + side rail), board (4 columns, horizontal scroll on narrow screens).

---

## 5. Shape, elevation, lines [M/E]

| Item | Value |
|---|---|
| Radius | `--r-lg 16` cards · `--r-md 12` buttons, inputs, tiles, nav items · `--r-sm 9` small controls · 14 menus · 20 command palette · 22 modals / drawers · 24 main panel · 99 pills |
| Card | `background: var(--card); border-radius: 16px; box-shadow: inset 0 0 0 1px var(--line), var(--shadow); padding: var(--pad)` (A) |
| `--shadow` | light `0 1px 2px #15201c0a, 0 8px 24px -12px #15201c1f` (B) · dark `0 1px 2px #00000059, 0 16px 30px -20px #000c` (A) |
| `--shadow-lg` | light `0 24px 60px -20px #15201c52` · dark `0 2px 8px #00000073, 0 34px 70px -26px #000000d9` |
| Glass | top bar and FilterBar: `color-mix(in srgb, var(--side) 86%, transparent)` + `backdrop-filter: saturate(1.4) blur(14px)` (B) |
| Focus | `outline: 2px solid var(--accent-text); outline-offset: 2px`; inputs: accent border + `0 0 0 3px color-mix(in srgb, var(--accent) 16%, transparent)` (B) |
| Primary bevel | `inset 0 -2px #00000030` (B) |

---

## 6. Iconography [E]
**lucide-react**, `strokeWidth={1.75}` (midway between A 1.7 and B 1.8), 20 px default (16 sm / 24 lg). It matches both templates' custom line icons, so we don't re-draw icons.
Domain icons: machine (`cooking-pot` / custom vending glyph [A]), slot (`grid-3x3`), refill (`package-plus`), warehouse (`warehouse`), product (`package`), order (`receipt`), refund (`rotate-ccw`), alert (`triangle-alert`), temperature (`thermometer`), pairing (`key-round`), command (`terminal-square`), OTA (`download-cloud`).
Placeholder logo: neutral wordmark "VendTech24" + monogram square in `--accent`. **Not final.**

---

## 7. Responsive behaviour [E]

| Width | Behaviour |
|---|---|
| ≥ 1600 | Content max 1600, sidebar 280 |
| 1280–1599 | Full layout; user can fold the sidebar to the rail (saved per user) |
| 961–1279 | Sidebar forced to the rail with tooltips; KPIs 2 × 2 |
| ≤ 960 | Sidebar becomes off-canvas; top bar 60 px; search collapses to an icon that opens the palette |
| ≤ 760 | One column; tables turn into stacked cards; modals and drawers become bottom sheets with a grip (drag to dismiss); FilterBar scrolls sideways with edge fades (B) |
| ≤ 640 | **Bottom tab bar** (B) for the Refiller role: Home · Tasks · Machines · Stock · Menu. Other roles keep the burger |
| `pointer: coarse` | 44 px hit areas; 16 px inputs |
| `prefers-reduced-motion` | all motion durations become 0 (see MASTER_ANIMATIONS §1) |
| `prefers-contrast: more` | stronger lines, underlined active nav (A) |

---

## 8. Accessibility baseline
WCAG 2.1 AA contrast for text tokens (to be verified in Phase 7); skip link; visible focus; roving focus in segmented controls and tabs; `aria-current` on nav and tabs; `aria-sort` on tables; charts get `role="img"` and an `aria-label` summary, plus a visually hidden data table; toasts use `role="status"`; status is never colour-only (pill dot + label); keyboard shortcuts are ignored while typing.

---

## 9. Token file skeleton (Phase 1 deliverable)

```css
/* src/styles/tokens.css — TEMPORARY palette, replace at branding phase */
:root{
  --font: "Plus Jakarta Sans Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --ts:1; --fs-2xs:calc(11px*var(--ts)); --fs-xs:calc(12px*var(--ts)); --fs-sm:calc(13px*var(--ts));
  --fs-md:calc(14px*var(--ts)); --fs-lg:calc(16px*var(--ts)); --fs-xl:calc(18px*var(--ts));
  --fs-2xl:calc(22px*var(--ts)); --fs-kpi:calc(26px*var(--ts)); --fs-display:calc(32px*var(--ts));
  --r-lg:16px; --r-md:12px; --r-sm:9px; --gap:16px; --pad:20px; --row-h:52px; --top-h:68px; --side-w:264px;
  --ease-out:cubic-bezier(.22,1,.36,1); --spring:cubic-bezier(.34,1.56,.64,1);
  --bg:#eceee8; --side:#fbfbf8; --panel:#f4f5f0; --card:#fdfdfa; --card-2:#f2f4ee; --card-3:#15201c0a;
  --line:#15201c14; --line-2:#15201c26; --ink:#15201c; --ink-2:#47534d; --muted:#66726c;
  --accent:#1d4b40; --accent-hi:#24594c; --on-accent:#f3f6ef; --accent-text:#1d4b40; --accent-tint:#e3ece8;
  --highlight:#c9ec5e; --primary-btn:#15201c;
  --good:#1d7f52; --good-soft:#dcf2e5; --warn:#8a5a00; --warn-soft:#fcf0d4; --bad:#b8391f; --bad-soft:#fde6de; --info:#23649a; --info-soft:#e2eff7;
  --s1:#1d4b40; --s2:#3fae86; --s3:#c9ec5e; --s4:#f2b33d; --s5:#ec6a4c; --s6:#5d9cc4; --bar:#e1e4dc; --bar-hi:#d3d7cd;
  --shadow:0 1px 2px #15201c0a,0 8px 24px -12px #15201c1f; --shadow-lg:0 24px 60px -20px #15201c52;
  color-scheme:light;
}
[data-theme=dark]{ /* Kovra-derived */
  --bg:#0c0c0d; --side:#0c0c0d; --panel:#141415; --card:#1d1d20; --card-2:#27272a; --card-3:#ffffff0e;
  --line:#fffaf013; --line-2:#fffaf026; --ink:#f3f1ee; --ink-2:#d2cfca; --muted:#a29e98;
  --accent:#3fae86; --accent-hi:#4cc297; --on-accent:#0c0c0d; --accent-text:#5bd19d; --accent-tint:#16302a; --primary-btn:#f3f1ee;
  --good:#5bd193; --good-soft:#5bd19321; --warn:#e9c25a; --warn-soft:#e9c25a21; --bad:#ff7f86; --bad-soft:#ff7f861f; --info:#7dbbea; --info-soft:#7dbbea21;
  --bar:#343438; --bar-hi:#424247;
  --shadow:0 1px 2px #00000059,0 16px 30px -20px #000c; --shadow-lg:0 2px 8px #00000073,0 34px 70px -26px #000000d9;
  color-scheme:dark;
}
```
