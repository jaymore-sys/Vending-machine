# DESIGN.md — Sprig visual design system

Reference template: **Sprig** client-relations CRM (Code and Chill demo, `https://demo.codeandchill.store/sprig/#/dashboard`), inspected 2 Dec 2026. Target: **VendTech24**.
Evidence: **[M]** measured (shipped CSS / live DOM / runtime tween log) · **[O]** observed · **[E]** estimated · **[—]** unavailable. Geometry at **1440 × 900** unless noted.

> Compared with Kovra (`../vendtech24-spec/`): Sprig is **light-only** (no dark theme), uses **real 1 px borders**, **frosted-glass** top and action bars, a **pine / lime** palette, Plus Jakarta Sans, and many CSS transitions with a spring curve alongside GSAP.

---

## 1. Design principles (observed)

1. **Calm paper surfaces.** Off-white greens (`--canvas #f4f5f0`, cards `--surface #fdfdfa`) instead of pure white, with low-contrast 1 px borders. [M]
2. **Dark ink as the primary button, pine as the brand.** The default primary button is near-black ink (`#15201c`); pine green marks brand, focus and active state; lime is the highlight (active pill on phones, badges, unread). [M]
3. **Two sticky glass layers.** A 72 px title bar plus a 66 px page action bar (`.bar`), both translucent `#fbfbf8` with `backdrop-filter: saturate(1.4) blur(14px)`. [M]
4. **Data-dense dashboard.** Six widget types with live mini-charts, tooltips and a calendar day view. [O]
5. **Bouncy micro-motion.** `elastic.out` / `back.out` eases on chips, icons and pills; a CSS `--spring` curve on switches, chevrons and arrows. [M]

---

## 2. Colour tokens (exact, `:root`) [M]

### 2.1 Brand & accents
| Token | Hex | Soft variant | Use |
|---|---|---|---|
| `--pine` | `#1d4b40` | `--pine-soft #e3ece8` | brand mark, active nav icon, focus ring, chart line, "pine" button, switch on |
| `--pine-deep` | `#123229` | — | text on lime |
| `--mint` | `#3fae86` | `--mint-soft #ddf2e8` | positive sparklines, 2nd chart series, location bars |
| `--lime` | `#c9ec5e` | `--lime-soft #f1f9d6` | brand glyph, chart dot fill, phone tab pill, unread rows, `<mark>` highlight, toast action |
| `--lime-deep` | `#8fb526` | — | icon accents |
| `--amber` | `#f2b33d` | `--amber-soft #fcf0d4` | "call" events, demo stage, storage gradient start |
| `--coral` | `#ec6a4c` | `--coral-soft #fde6de` | notification dot, now-line, negative sparkline, "on-site" events, storage gradient end |
| `--sky` | `#5d9cc4` | `--sky-soft #e2eff7` | discovery stage, "chat" events, low priority |

### 2.2 Surfaces, lines, text
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#eceee8` | outer background |
| `--app` | `#fbfbf8` | sidebar; glass bars use it at 86–92 % alpha |
| `--canvas` | `#f4f5f0` | body / content background |
| `--surface` | `#fdfdfa` | cards, inputs, menus, modals |
| `--surface-2` | `#f2f4ee` | hover wash, segmented track, tiles |
| `--surface-3` | `#e9ece4` | active nav pill, meter track, idle bars |
| `--line` | `#e5e8e0` | card borders, dividers |
| `--line-strong` | `#d6dad0` | inputs, buttons, menus; hover `#c4c9bd` (inputs) / `#c6cbbf` (workspace) |
| `--ink` | `#15201c` | primary text, primary button |
| `--ink-2` | `#47534d` | secondary text, nav items |
| `--ink-3` | `#66726c` | muted text, labels, axis |
| Hover wash | `#15201c09` | nav / group hover |

### 2.3 Status
| | Text | Background |
|---|---|---|
| good | `#1d7f52` | `#dcf2e5` |
| bad | `#b8391f` | `#fde6de` |
| warn | `#8a5a00` | `#fcf0d4` |

**Deal stages** (`.stage`, 24 h, radius 7): Lead `surface-3 / ink-2` · Discovery `sky-soft / #245f84` · Demo `amber-soft / warn` · Won `good-bg / good` · Lost `bad-bg / bad`. [M]
**Avatar tints** `.av--t0..t4`: `#f8d9c7/#7a3416`, `#d6ecc4/#2f5a14`, `#cfe3f2/#1f4f73`, `#ecd8f2/#5b2a6e`, `#f6ebbe/#6b5306`. [M]
**Company logos** (`.logo`): per-company `--mark-bg` + glyph colour, 1 px inner line. [M]
Scrim: `rgb(21 32 28 / .4)` for modals/drawers (animated `--scrim` 0 → 1); mobile nav `#15201c59`. Tooltip `#15201ceb`, text `#eef3ea`, value `#fff`. [M]

### 2.4 Gradients [M]
- AI button: `linear-gradient(135deg, var(--pine) 0%, #2a6a59 100%)` + shine sweep `linear-gradient(105deg, transparent 35%, #ffffff38 50%, transparent 65%)`.
- AI badge: `linear-gradient(135deg, var(--pine), #2c7360)`.
- Storage bar: `linear-gradient(90deg, var(--amber), var(--coral))`.
- Revenue area: pine fading to transparent [O].

---

## 3. Typography [M]

| Property | Value |
|---|---|
| Family | **Plus Jakarta Sans** (Google Fonts, weights 400 / 500 / 600 / 700, `display=swap`); fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif` |
| Body | `400 0.875rem/1.5` (14 px), antialiased, `font-feature-settings: "cv11", "ss01"` |
| Numbers | `tabular-nums` on every figure (KPIs, tables, axes, counts) |
| Weight 650 | Used throughout (titles, active nav). Only 400–700 static weights are loaded, so browsers render 650 as **700** [E]. Use a variable font file to get a true 650 |

| Token | rem / px | Use |
|---|---|---|
| `--fs-xs` | .75 / 12 | labels, badges, meta |
| `--fs-sm` | .8125 / 13 | buttons, table cells, menu items |
| `--fs-md` | .875 / 14 | body, card titles (650) |
| `--fs-lg` | 1.125 / 18 | modal / drawer titles (650) |
| `--fs-xl` | 1.5 / 24 | stat values |
| `--fs-2xl` | 2 / 32 | — |
| Page title (top bar) | 1.375rem / 22 px, 650, −0.02em (1.2rem ≤ 560 px) |
| KPI value | 1.625rem / 26 px, 700, −0.03em, line-height 1 |
| Revenue total | 1.75rem / 28 px, 700, −0.03em |
| Brand | 16 px 700 −0.01em + 12 px subtitle |
| Micro labels | 11 px 600 uppercase +0.06em (search groups) |

---

## 4. Spacing & layout [M]

| Token | Value |
|---|---|
| `--gap` | 16 px |
| `--pad` (card) | 20 px (16 px ≤ 960 / phone cards) |
| `--side-w` | 264 px; collapsed **76 px** (animated `grid-template-columns .45s`) |
| `--top-h` | 72 px (64 ≤ 960) |
| Page padding `.page` | 24 px (16 ≤ 960; `14 16 20` ≤ 640) |
| Action bar `.bar` | min-height 66, padding `12 24`, gap 10, sticky at `top: var(--top-h)` |

### 4.1 Shell at 1440 × 900 [M]
```
┌──── 264 ────┬──────────────────────── 1176 ─────────────────────────┐
│ .side       │ .top (72, sticky, glass, border-bottom)               │
│ app #fbfbf8 ├────────────────────────────────────────────────────────┤
│ border-r    │ .bar (66, sticky under top, glass)  Ask AI · Customize │
│ 18 14 14    ├────────────────────────────────────────────────────────┤
│             │ .page (padding 24, gap 16) → x 288 … 1416 (1128 wide)  │
└─────────────┴────────────────────────────────────────────────────────┘
```

### 4.2 Dashboard grid [M]
| Block | Grid | Measured |
|---|---|---|
| `.db__top` | `minmax(0,2fr) minmax(300px,1fr)` | [288,162,1128,605] |
| KPI row (left) | 3 cols | each 236 × 136 |
| Revenue card | under KPIs | 741 × 453 (chart min-height 240) |
| Calendar card (right) | full height | 371 × 605 |
| `.db__bottom` | 3 cols | [288,783,1128,362]: Leads · Retention · Locations |

Other measured layouts: Emails three panes 212 / 380 / 504 at [288,162]; Companies CAC card 1128 × 248 above the table; Deals board 1128 × 798. [M]

---

## 5. Shape, borders, elevation [M]

| Item | Value |
|---|---|
| `--radius` | 16 px (cards; 14 px on phones) |
| `--radius-sm` | 11 px (buttons, inputs, nav items, active pill) |
| Other radii | brand mark 13 · workspace 13 · icon-box buttons 12 · menu 14 · notifications pop 18 · search results 16 · modal 22 · drawer `22 0 0 22` · AI panel 22 · toast 14 · seg track 12 / thumb 9 · chips/badges 99 |
| Card | `background: var(--surface); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--shadow-sm); padding: 20px` |
| `--shadow-sm` | `0 1px 2px #15201c0d` |
| `--shadow` | `0 1px 2px #15201c0a, 0 8px 24px -12px #15201c1f` (hover elevation) |
| `--shadow-lg` | `0 24px 60px -20px #15201c52` (menus, popovers, AI panel, toast) |
| Modal / drawer | `0 30px 80px -20px #15201c73` |
| Primary button bevel | `inset 0 -2px #00000040` (pine: `#0003`) |
| Brand mark bevel | `inset 0 -2px #0000002e` |
| Focus | `outline: 2px solid var(--pine); outline-offset: 2px`. Inputs: pine border + `0 0 0 3px #1d4b4024` |

---

## 6. Iconography [M]

- **Custom inline SVG**, 24 × 24, `stroke-width: 1.8`, round caps and joins, 18 px default (nav 19, sub-nav 17, buttons 17, small 15–16). No icon library.
- Closest library: **Lucide** at `strokeWidth={1.8}` [E].
- Brand mark: sprig glyph (stem + two leaves, the leaves filled at 25 % opacity), lime on a pine rounded square.
- Group chips: 19 px rounded squares (lime star for Favorites, coral for Projects) that tilt `rotate(-12deg) scale(.92)` when the group is collapsed.

---

## 7. Responsive behaviour [M]

| Width | Behaviour |
|---|---|
| > 1280 | Full dashboard grid |
| ≤ 1280 | Dashboard bottom row 2 cols; Locations spans full width as a 2-col map + list |
| ≤ 1180 | Search 200 px (240 focused) |
| ≤ 1080 | Dashboard top stacks (calendar below KPIs and revenue) |
| **≤ 960** | Sidebar becomes **off-canvas** (`min(300px, 86vw)`, slides `translate(-104%) → 0` with a CSS transition `.45s ease-out`; scrim `#15201c59` fades `.3s`); burger appears; collapse button hidden; top bar 64 px; search collapses to a 42 px icon that expands to a fixed full-width field |
| ≤ 760 | KPIs 1 col (value left, sparkline right); dashboard 1 col |
| **≤ 640 (phone)** | **Bottom tab bar** (64 px + safe area, glass, 5 items: Home · Deals · Inbox · Calendar · Menu, lime pill indicator, hides on scroll-down via `translateY(110%)`); modals become **bottom sheets** with a grip (drag-to-dismiss); drawers go full-screen; action bar scrolls horizontally with **edge-fade masks**; buttons in modal footers stretch |
| ≤ 560 | Share icon-only; page title 1.2rem; Ask AI becomes a bottom sheet (86dvh) |
| `pointer: coarse` | Inputs 16 px; buttons ≥ 44 px; invisible `:before` hit areas ≥ 44 × 44 on small controls |
| Safe areas | `env(safe-area-inset-*)` on top bar, tab bar, sidebar, sheets |
| No JS | Cards are hidden for the entrance only under `html.js`, so the page works without JavaScript |

**Not present:** dark theme, theme switcher, density / text-size settings (unlike Kovra). [M]

---

## 8. Token file for VendTech24 (starting point)

```css
:root{
  --pine:#1d4b40;--pine-deep:#123229;--pine-soft:#e3ece8;--mint:#3fae86;--mint-soft:#ddf2e8;
  --lime:#c9ec5e;--lime-deep:#8fb526;--lime-soft:#f1f9d6;--amber:#f2b33d;--amber-soft:#fcf0d4;
  --coral:#ec6a4c;--coral-soft:#fde6de;--sky:#5d9cc4;--sky-soft:#e2eff7;
  --bg:#eceee8;--app:#fbfbf8;--canvas:#f4f5f0;--surface:#fdfdfa;--surface-2:#f2f4ee;--surface-3:#e9ece4;
  --line:#e5e8e0;--line-strong:#d6dad0;--ink:#15201c;--ink-2:#47534d;--ink-3:#66726c;
  --good:#1d7f52;--good-bg:#dcf2e5;--bad:#b8391f;--bad-bg:#fde6de;--warn:#8a5a00;--warn-bg:#fcf0d4;
  --font-body:"Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  --fs-xs:.75rem;--fs-sm:.8125rem;--fs-md:.875rem;--fs-lg:1.125rem;--fs-xl:1.5rem;--fs-2xl:2rem;
  --radius:16px;--radius-sm:11px;--gap:16px;--pad:20px;--side-w:264px;--top-h:72px;
  --shadow-sm:0 1px 2px #15201c0d;--shadow:0 1px 2px #15201c0a,0 8px 24px -12px #15201c1f;--shadow-lg:0 24px 60px -20px #15201c52;
  --ease-out:cubic-bezier(.22,1,.36,1);--spring:cubic-bezier(.34,1.56,.64,1);
  color-scheme:light;
}
body{background:var(--canvas);color:var(--ink);font:400 var(--fs-md)/1.5 var(--font-body);-webkit-font-smoothing:antialiased;font-feature-settings:"cv11","ss01"}
:focus-visible{outline:2px solid var(--pine);outline-offset:2px}
```

> **Branding:** swap pine and lime for VendTech24's own colours. Don't reuse the Sprig name, sprig mark, demo companies or people.
