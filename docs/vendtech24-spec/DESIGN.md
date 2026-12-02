# DESIGN.md — Visual design system

Reference template: **Kovra** finance dashboard (Code and Chill demo, `https://demo.codeandchill.store/kovra/dashboard`), inspected 2 Dec 2026.
Target: **VendTech24** (re-implementation in React — see the licence note in `TECH_STACK.md`).

## Evidence legend

| Tag | Meaning |
|---|---|
| **[M]** | Measured — read from the shipped stylesheet, the live DOM (`getBoundingClientRect`), or the runtime GSAP tween log. Exact. |
| **[O]** | Observed — seen in screenshots / behaviour, not read from code. |
| **[E]** | Estimated — inferred, treat as a starting point. |
| **[—]** | Unavailable — could not be inspected. |

All pixel geometry below was measured at a **1440 × 900** viewport unless stated.

---

## 1. Design principles (observed)

1. **Two-tone shell.** The sidebar and top bar sit on the darkest surface (`--side`); the working area is a slightly lighter panel (`--panel`) with a **24 px top-left radius** that "tucks" under the top bar and sidebar. [M]
2. **No borders, only inset hairlines.** Every surface uses `box-shadow: inset 0 0 0 1px var(--line)` instead of `border`. This keeps geometry exact and lets the line colour be translucent. [M]
3. **One hot accent.** Ember orange (`#d1440b`) is the only saturated colour on a page apart from status colours; it marks the primary card, primary buttons, the selected chart bar and active indicators. A cool blue (`--accent2`) is the second data series and link colour. [M]
4. **Tabular numbers everywhere.** `font-variant-numeric: tabular-nums` on `body`, so counters don't jitter. [M]
5. **Motion does the work CSS usually does.** There are almost no CSS transitions; hover states snap, while GSAP handles entrance, sliding indicators, lifts and overlays (see `ANIMATIONS.md`). [M]

---

## 2. Colour tokens

All colours are CSS custom properties on `:root` (light) and `[data-theme=dark]` (dark). **Dark is the default theme** (`<html data-theme="dark">`). Values are exact from the stylesheet. [M]
The `--u-*` variables are overrides written by the Appearance settings (see §9); the value after the comma is the default.

### 2.1 Surfaces & text

| Token | Role | Dark | Light |
|---|---|---|---|
| `--bg` | page background | `#0c0c0d` | `#ebeae7` |
| `--side` | sidebar, top bar, body background | `#0c0c0d` | `#f6f5f3` |
| `--panel` | main content panel | `#141415` | `#efeeeb` |
| `--card` | cards, popovers, modals | `#1d1d20` | `#fcfbfa` |
| `--card-2` | nested tiles, table header, inputs | `#27272a` | `#f1f0ed` |
| `--card-3` | hover wash (translucent) | `#ffffff0e` | `#1e19140d` |
| `--ink` | primary text | `#f3f1ee` | `#18181b` |
| `--ink-2` | secondary text | `#d2cfca` | `#3a3936` |
| `--muted` | tertiary text, labels | `#a29e98` | `#66625d` |
| `--line` | hairline | `#fffaf013` | `#28201817` |
| `--line-2` | stronger hairline (buttons, focus-adjacent) | `#fffaf026` | `#2820182b` |
| `--bar` | chart bar (idle) | `#343438` | `#dcdad6` |
| `--bar-hi` | chart bar (hover) | `#424247` | `#cfccc7` |
| `--ink-bg` / `--ink-fg` | inverted chip (e.g. "transfer" avatar) | `#f3f1ee` / `#141415` | `#1b1b1e` / `#f3f1ee` |

### 2.2 Accent

| Token | Role | Dark | Light |
|---|---|---|---|
| `--accent` | primary fill (buttons, hot card, switch on) | `#d1440b` | `#d1440b` |
| `--accent-hi` | primary hover | `#e0501a` | `#bb3c08` |
| `--on-accent` | text on accent | `#ffffff` | `#ffffff` |
| `--bright` | chart highlight, active tab underline, badges | `#ff5a1f` | `#e14c0e` |
| `--accent-text` | accent used as text / icon / focus ring | `#ff8150` | `#b33a07` |
| `--accent-tint` | selected row, chip-on background | `#3a1f13` | `#fbe7dd` |
| `--accent2` | secondary series (blue) | `#5d9fdc` | `#3f86c9` |
| `--accent2-text` | links ("View all transactions") | `#82b8ea` | `#2a6aa6` |
| `--accent2-tint` | secondary tint | `#1b2a38` | `#e3edf7` |

### 2.3 Status

| Token | Dark | Light | Soft background (dark / light) |
|---|---|---|---|
| `--good` | `#5bd193` | `#17774a` | `#5bd19321` / `#17774a1f` |
| `--bad` | `#ff7f86` | `#b4283c` | `#ff7f861f` / `#b4283c1a` |
| `--warn` | `#e9c25a` | `#855e00` | `#e9c25a21` / `#c8961e2b` |
| `--info` | `#7dbbea` | `#23649a` | `#7dbbea21` / `#23649a1c` |

### 2.4 Category hues (avatars, category icons)

Six OKLCH pairs, `--hN-bg` / `--hN-fg`. Hue angles: h1 35° (terracotta), h2 80° (ochre), h3 150° (green), h4 215° (teal), h5 255° (blue), h6 115° (olive). [M]

| | Dark bg | Dark fg | Light bg | Light fg |
|---|---|---|---|---|
| L / C | `oklch(40–41% .05–.07 H)` | `oklch(93–94% .04 H)` | `oklch(87–89% .05–.06 H)` | `oklch(36–38% .07–.09 H)` |

Exact per hue: h1 `40% .06 35` / `93% .04 35` (dark), `88% .06 35` / `38% .09 35` (light); h2 `41% .06 80` / `94% .04 80`, `89% .06 80` / `38% .07 80`; h3 `40% .06 150` / `93% .04 150`, `88% .06 150` / `36% .07 150`; h4 `40% .05 215` / `93% .04 215`, `88% .05 215` / `36% .07 215`; h5 `40% .07 255` / `93% .04 255`, `87% .06 255` / `37% .09 255`; h6 `41% .06 115` / `94% .04 115`, `89% .06 115` / `37% .07 115`. [M]

### 2.5 Other fixed colours

- Scrim (modal / drawer / mobile nav backdrop): `#0505068c` (≈ 55 % black). [M]
- Segmented-control thumb in dark theme: `#f3f1ee` with selected text `#18181b` (an inverted pill). [M]
- Browser `theme-color`: `#0c0c0d` dark, `#efeeec` light. [M]
- Light-theme toasts are still dark (`--ink` background); their icon/button use the dark-theme greens/oranges `#5bd193` / `#ff8150`. [M]

---

## 3. Typography

| Property | Value |
|---|---|
| Family | **Urbanist** (variable, weights 400–700), self-hosted woff2, `font-display: swap`, preloaded. Fallback `system-ui, -apple-system, "Segoe UI", sans-serif`. [M] |
| Heading family | `--font-head` = Urbanist by default; Appearance can switch headings to **Oswald** (lazy-loaded woff2). [M] |
| Body | `500 14px/1.45`, `-webkit-font-smoothing: antialiased`, `tabular-nums`. [M] |
| Scale factor | every size is `calc(Npx * var(--ts))`; `--ts` ∈ {0.9, 1, 1.12, 1.25} for S/M/L/XL. [M] |

### 3.1 Size scale [M]

| Token | px | Typical use |
|---|---|---|
| `--fs-2xs` | 11 | nav section labels, badges, axis ticks |
| `--fs-xs` | 12 | table headers, pills, tooltips |
| `--fs-sm` | 12.5 | card sub-titles, small buttons |
| `--fs-md` | 13.5 | nav items, buttons, table body, inputs |
| `--fs-base` | 14 | body |
| `--fs-lg` | 15 | emphasised list titles |
| `--fs-xl` | 17 | card titles (`.chead h2`), account names |
| `--fs-2xl` | 20 | modal titles, profile name |
| `--fs-3xl` | 22 | KPI values, drawer titles, wallet tile values |
| `--fs-4xl` | 26 | plan / subscription prices |
| `--fs-display` | 34 | cash-flow total, receipt amount |
| Page H1 | `clamp(26px, 2.2vw, 32px)`, weight 600, line-height 1.06, letter-spacing −0.025em (≈ 31.7 px at 1440 w) |
| Account balance | 28 px / 600 / −0.02em (24 px on mobile) |
| Brand word | 21 px / 700 / −0.02em |

### 3.2 Weights & tracking [M]

- 700: brand, badges, counts, amounts in tables, nav section labels.
- 600: headings, nav items, buttons, table headers, field labels.
- 500: body.
- Negative tracking on display text (−0.01 to −0.025em); positive tracking only on uppercase micro-labels (`+0.06–0.08em`).

---

## 4. Spacing, sizing & layout grid

### 4.1 Tokens [M]

| Token | Comfortable | Compact (`data-density=compact`) |
|---|---|---|
| `--gap` (grid gap between cards) | **18 px** | 13 px |
| `--pad` (card padding) | **20 px** | 15 px |
| `--row-h` (table row) | **52 px** | 42 px |
| `--top-h` (top bar) | 72 px | 72 px |
| `--side-w` | 264 px (280 px ≥ 1600 w; 84 px rail) | same |
| `--content-max` | 1760 px | — |

Common internal spacings: page header → first row 22 px (`.phead` margin-bottom; 4 px on the dashboard, where the gap takes over); card header → body 16 px; tabs bar margin `-6px 0 22px`; control gaps 8–10 px. [M]

### 4.2 Shell geometry at 1440 × 900 [M]

```
┌──────────── 264 ───────────┬─────────────────────────────── 1176 ───────────────────────────────┐
│ .side  (sticky, 100dvh)     │ .top  (sticky, 72 h, padding 0 28 0 26)                            │
│ padding 22 16 18            ├────────────────────────────────────────────────────────────────────┤
│ gap 14                      │ .main  (bg --panel, radius 24 top-left, inset 1px line top/left)   │
│                             │   .content  padding 26 30 64, max-width 1760, container "content"  │
│                             │     x = 294 → 1410  (1116 wide)                                    │
└─────────────────────────────┴────────────────────────────────────────────────────────────────────┘
```

- Page header (`.phead`) top edge at y = 98 (72 + 26). [M]
- Content column: 1116 px at 1440 w. [M]

### 4.3 Grid recipes (all `display:grid; gap: var(--gap)`) [M]

| Block | Columns |
|---|---|
| Dashboard account row `.accts` | `repeat(3, minmax(0,1fr))` → 360 × 172 each |
| Dashboard middle `.dash__mid` | `minmax(0,5fr) minmax(0,7fr)` → 458 / 641, height 381 |
| Wallet tiles `.wallet__grid` | 2 cols, gap 12 → 203 × 136 tiles |
| KPI row `.kpis` | 4 cols → 266 × 153 |
| Analytics rows | `2fr 1fr` and `1.4fr 1fr` |
| Transfer `.tgrid` | `1.3fr 1fr` |
| Payees | `repeat(auto-fill, minmax(148px,1fr))`, gap 10 |
| Clients / subscriptions | `repeat(auto-fill, minmax(290px / 300px, 1fr))` |
| Recurring calendar `.calwrap` | `1.7fr 1fr`; month grid 7 cols, gap 6, day cell min-height 76 |
| Roadmap board | 4 lanes |
| Settings | `minmax(260px,1fr) minmax(0,2.2fr)`; Appearance `1fr 300px` with a sticky preview |
| Help topics | 4 cols |

---

## 5. Shape, elevation & lines

### 5.1 Radii [M]

| Token | Default | Use |
|---|---|---|
| `--radius` / `--r-lg` | **16 px** (user-adjustable with the Roundness slider; slider range not recorded [—]) | cards, KPI, account cards |
| `--r-md` | `radius × .72` = 11.5 px | wallet tiles, payees, ideas |
| `--r-sm` | `radius × .55` = 8.8 px | — |
| Fixed | 12 px buttons / inputs / nav items / search; 10 px small buttons; 14 px popovers / plans; 22 px modals & drawers (`radius + 6`); 20 px command palette; 24 px main panel; 99 px pills & segmented controls; 50 % avatars | |

### 5.2 Shadows [M]

| Token | Dark | Light |
|---|---|---|
| `--shadow` (cards) | `0 1px 2px #00000059, 0 16px 30px -20px #000c` | `0 1px 2px #281e140d, 0 12px 28px -18px #281e1442` |
| `--shadow-lg` (overlays) | `0 2px 8px #00000073, 0 34px 70px -26px #000000d9` | `0 2px 6px #1e140a14, 0 34px 70px -26px #1e140a5c` |
| Hot card glow | `0 18px 40px -22px color-mix(in srgb, var(--accent) 80%, transparent)` | same |

Card recipe: `background: var(--card); border-radius: var(--r-lg); box-shadow: inset 0 0 0 1px var(--line), var(--shadow); padding: var(--pad)`. [M]

### 5.3 Optional "glow" [M]

`--glow` (0 by default) multiplies an accent-coloured outer glow on the logo, primary buttons, nav pill and hot card: `0 0 calc(var(--glow)*60px) color-mix(in srgb, var(--accent) calc(var(--glow)*260%), transparent)`.

### 5.4 Glass surface [M]

`[data-surface=glass]`: cards use `color-mix(in srgb, var(--card) 74%, transparent)` + `backdrop-filter: blur(16px) saturate(1.2)`; main panel gets `radial-gradient(60% 50% at 85% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)`.

---

## 6. Iconography

- **Custom inline SVG set** (not Lucide; no icon library in the bundle). [M] 24 × 24 viewBox, `fill:none; stroke: currentColor; stroke-width: 1.7; round caps & joins`. [M]
- Sizes: 20 px default (`.ico`), 16 px (`--sm`), 24 px (`--lg`), 17–18 px in menus / fold button. [M]
- Style is visually equivalent to **Lucide** (`strokeWidth={1.7}`), which is the recommended source for VendTech24. [E]
- Icons in use [O]: grid (dashboard), bar-chart, card, file-text, refresh (recurring), layers (subscriptions), message-square, settings-gear, help-circle, log-out, search, chevron-left/right, mail, bell, share, plus, more-horizontal, arrow-right, arrow-down-left, arrow-up-right, calendar, filter, download, crown, check, close, eye, swap, globe, bolt, plane, laptop, building, receipt, target, users, dinner.
- Flags: circular SVG flags with `box-shadow: 0 0 0 1.5px var(--line-2)`. [M]
- Avatars: 34 px circles (26 / 48 / 72 variants) with initials on a category hue, or a photo. [M]

---

## 7. Visual hierarchy (observed)

1. Page H1 (largest text on the page, character-split entrance).
2. The **hot card** (solid accent fill) — one per page at most.
3. Big numbers: balances 28 px, cash flow 34 px, KPIs 22 px.
4. Card titles 17 px / 600.
5. Body 13.5–14 px, muted labels 12–12.5 px.
6. Colour is reserved for state: green = money in / completed, red = money out deltas / failed, amber = pending / warn, orange = selected / active.

---

## 8. Responsive behaviour [M]

Breakpoints combine **media queries** for the shell with **container queries** (`container: content / inline-size` on `.content`) for page grids.

| Width | Behaviour |
|---|---|
| ≥ 2100 px | Top bar padding centres on the 1760 px content column. |
| ≥ 1600 px | Sidebar 280 px; content side padding 36 px. |
| ≥ 1280 px | Full sidebar; user can **fold to an 84 px rail** (state saved in `localStorage["kovra:rail"]`). |
| 761 – 1279 px | Sidebar is **always the 84 px rail**; fold button hidden; labels, search text and the Upgrade card hidden; counts become 9 px dots. |
| ≤ 1100 px | Content padding 22 px; top bar padding 22 px; table Reference and Time columns hidden. |
| Container ≤ 1080 | Dashboard wallet + cash flow stack. |
| Container ≤ 1000 | KPIs 2-up; analytics rows stack; settings and Appearance stack (preview moves on top). |
| Container ≤ 960 / 900 | Transfer, recurring calendar, feedback, help contact stack. |
| Container ≤ 860 | Account cards 2-up, hot card spans both columns. |
| **≤ 760 px (phone)** | Single column. Sidebar becomes an **off-canvas drawer** `min(300px, 86vw)`, radius `0 22 22 0`, scrim `#0505068c`. Top bar 62 px with burger, page title (17 px / 700) and tools (help and inbox hidden; Share becomes a 40 px icon). Main panel radius `20 20 0 0`. Content padding `18 14 40`. Cards padding 16. **Tables become stacked cards** (grid areas: checkbox · who · amount / date · status). **Modals and drawers become bottom sheets** (radius 22 22 0 0, max-height 92dvh, a 40 × 5 grip, drag down to dismiss). Inputs 16 px (prevents iOS zoom). Segmented controls stretch full width. |
| height ≤ 560 px (desktop) | Upgrade card hidden; nav items 38 px. |
| `(hover: none)` | Icon buttons ≥ 44 × 44; checkboxes 24 px. |
| `prefers-contrast: more` | Stronger lines (`--line` 32 % / `--line-2` 60 %), muted = ink-2, glow 0, active nav/tabs underlined. |
| `forced-colors: active` | Surfaces get `1px solid canvastext`; indicators use `highlight`. |

Screenshots: `mobile-*`, `tablet-*`, `laptop1180-*` (see `SCREENSHOTS.md`).

---

## 9. User-adjustable appearance (Settings → Appearance) [M]

Stored in `localStorage["kovra:appearance"]` and applied **before first paint** by an inline `<head>` script (no flash).

| Setting | Options | Default |
|---|---|---|
| Theme | Light / Dark / System | Dark |
| Palette preset | Ember `#d1440b`/`#3f86c9`/`#6e6a66` · Harbour `#0e7a72`/`#c8641e`/`#5f6c70` · Ledger `#2f5fd0`/`#c98a16`/`#626878` · Mint `#23774a`/`#c0582a`/`#636a63` · Graphite `#3b3e46`/`#d1440b`/`#67676b` (primary / secondary / neutral tint) | Ember |
| Custom colours | primary, secondary, neutral tint (hex + colour picker); surfaces are derived from the tint, with contrast checks | — |
| Text size | S / M / L / XL → `--ts` 0.9 / 1 / 1.12 / 1.25 | M |
| Glow | slider → `--glow` | 0 |
| Heading font | Urbanist / Oswald | Urbanist |
| Surface | Solid / Glass | Solid |
| Corner radius | slider → `--radius` | 16 |
| Density | Comfortable / Compact | Comfortable |
| Focus ring width | slider → `--ring-w` | 2 |
| Motion | Full / Calm (Calm sets all GSAP durations to 0, same as `prefers-reduced-motion`) | Full |

**VendTech24 recommendation:** keep theme, density and motion; the palette editor is optional.

---

## 10. Focus & accessibility visuals [M]

- `:focus-visible { outline: var(--ring-w) solid var(--accent-text); outline-offset: 2px; border-radius: 8px }`. Inputs use an inset ring instead.
- Skip link (`.skip`) slides in from `top:-60px` to `top:12px` on focus.
- Status is never colour-only: pills have a 6 px dot and a text label.
- Charts carry `role="img"` and descriptive `aria-label`s; counts have `aria-label="Invoices, 3"`.

---

## 11. Token file for VendTech24 (drop-in starting point)

```css
:root{
  --font:"Urbanist",system-ui,-apple-system,"Segoe UI",sans-serif;
  --ts:1;--fs-2xs:calc(11px*var(--ts));--fs-xs:calc(12px*var(--ts));--fs-sm:calc(12.5px*var(--ts));
  --fs-md:calc(13.5px*var(--ts));--fs-base:calc(14px*var(--ts));--fs-lg:calc(15px*var(--ts));
  --fs-xl:calc(17px*var(--ts));--fs-2xl:calc(20px*var(--ts));--fs-3xl:calc(22px*var(--ts));
  --fs-4xl:calc(26px*var(--ts));--fs-display:calc(34px*var(--ts));
  --radius:16px;--r-lg:var(--radius);--r-md:calc(var(--radius)*.72);
  --gap:18px;--pad:20px;--row-h:52px;--top-h:72px;--side-w:264px;--content-max:1760px;
  --ease:cubic-bezier(.22,1,.36,1);
  /* light */
  --side:#f6f5f3;--panel:#efeeeb;--card:#fcfbfa;--card-2:#f1f0ed;--card-3:#1e19140d;
  --ink:#18181b;--ink-2:#3a3936;--muted:#66625d;--line:#28201817;--line-2:#2820182b;
  --accent:#d1440b;--accent-hi:#bb3c08;--on-accent:#fff;--bright:#e14c0e;--accent-text:#b33a07;--accent-tint:#fbe7dd;
  --accent2:#3f86c9;--accent2-text:#2a6aa6;--bar:#dcdad6;--bar-hi:#cfccc7;
  --good:#17774a;--bad:#b4283c;--warn:#855e00;--info:#23649a;
  --shadow:0 1px 2px #281e140d,0 12px 28px -18px #281e1442;--shadow-lg:0 2px 6px #1e140a14,0 34px 70px -26px #1e140a5c;
  color-scheme:light;
}
[data-theme=dark]{
  --side:#0c0c0d;--panel:#141415;--card:#1d1d20;--card-2:#27272a;--card-3:#ffffff0e;
  --ink:#f3f1ee;--ink-2:#d2cfca;--muted:#a29e98;--line:#fffaf013;--line-2:#fffaf026;
  --accent-hi:#e0501a;--bright:#ff5a1f;--accent-text:#ff8150;--accent-tint:#3a1f13;
  --accent2:#5d9fdc;--accent2-text:#82b8ea;--bar:#343438;--bar-hi:#424247;
  --good:#5bd193;--bad:#ff7f86;--warn:#e9c25a;--info:#7dbbea;
  --shadow:0 1px 2px #00000059,0 16px 30px -20px #000c;--shadow-lg:0 2px 8px #00000073,0 34px 70px -26px #000000d9;
  color-scheme:dark;
}
```

> **Branding:** replace the Ember orange with VendTech24's own primary colour (Settings presets show the system is designed for this), and use your own logo and wordmark. The template's logo, name, demo copy and people photos are not yours to reuse.
