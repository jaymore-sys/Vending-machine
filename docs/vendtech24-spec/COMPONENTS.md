# COMPONENTS.md — Reusable component inventory

All sizes are **[M]**: measured from the shipped stylesheet or the live DOM at 1440 × 900, comfortable density, text scale M. "Motion" points to `ANIMATIONS.md` (P = primitive, § = section).
Suggested React names are for VendTech24; the template's class names are in `code`.

---

## 1. Shell

### 1.1 `AppShell` — `.shell` / `.stage` / `.main` / `.content`
- Grid `var(--side-w) minmax(0,1fr)`, min-height `100dvh`, background `--side`.
- `.main`: background `--panel`, `border-top-left-radius: 24px`, `box-shadow: inset 1px 1px 0 var(--line)`, `overflow-x: clip`. On mobile the radius is `20 20 0 0`.
- `.content`: `max-width: 1760px; margin: 0 auto; padding: 26px 30px 64px; container: content / inline-size`.
- A skip link (`.skip`, "Skip to content") comes first in the DOM.

### 1.2 `Sidebar` — `.side`
| Part | Spec |
|---|---|
| Container | sticky, `height: 100dvh`, `padding: 22px 16px 18px`, column `gap: 14px`, scrollbar hidden |
| Brand `.side__brand` | logo 40 × 40, radius 11, `--accent` fill, 22 px glyph; wordmark 21 px / 700 / −0.02em; gap 12 |
| Fold button `.side__fold` | 32 × 32, radius 10, `inset 0 0 0 1px color-mix(ink 16%)`, bg `#7f7f7f0d`; icon 18 px, mirrored in rail |
| Search `.side__search` | 42 h, radius 12, bg `--card`, inset `--line`; text 13.5 px `--muted`; `⌘` `K` keycaps (`.kbd` 22 × 22, radius 6, bg `--card-2`, inset bottom line) |
| Section label `.nav__label` | 11 px / 700, uppercase, `+0.08em`, `--muted`, padding `16 12 6` (first: `6 12 6`) |
| Nav item `.nav__item` | 44 h (46 on mobile), radius 12, padding `0 12`, gap 12, 13.5 px / 600 `--ink-2`; icon 20 px |
| Nav count `.nav__count` | 22 h pill, `--ink` background, `--side` text, 11 px / 700. In rail: a 9 px `--bright` dot at the top-right |
| Active pill `.nav__pill` | one element behind all items; `--card` background plus inset `--line-2`; positioned with `clip-path` (P6) |
| Log out `.nav__out` | nav item in `--muted` |
| Upgrade card `.upgrade` | `margin-top: auto`, radius 16, `--card`, inset line, padding 16; title 15 px with a crown icon in `--warn`; 12.5 px muted copy; buttons: Upgrade (primary, sm, magnetic) and Learn more (ghost, sm) |
| States | Expanded 264 px · Rail 84 px (≥ 1280 by user choice; forced at 761–1279) · Mobile off-canvas `min(300px, 86vw)` with a scrim |
| Motion | §3.1 intro, §3.4 rail, §3.5 mobile, P6 pill, §3.10 rail tooltips |

**Nav structure** [M]: *MAIN* Dashboard · Analytics (7) · Transactions · Invoices (3) — *FEATURES* Recurring (16) · Subscriptions · Feedback — *GENERAL* Settings · Help center · Log out.

### 1.3 `TopBar` — `.top`
| Part | Spec |
|---|---|
| Container | sticky, 72 h (62 on mobile), bg `--side`, padding `0 28 0 26`, gap 14 |
| History | Back / Forward `.ibtn--sq` 34 × 34, radius 10, `--card` with inset line, 17 px icons, tooltips |
| Breadcrumbs `.crumbs` | 13.5 px / 600 `--muted`; current page in `--ink`; chevron separator at 60 % opacity |
| Tools (right) | Help, Inbox (7 px `--bright` dot), Bell (accent count badge 18 h, ring 2 px `--side`) — all `.ibtn--ring` 40 × 40 circles, `--card` with inset `--line-2` |
| Avatar `.mebtn` | 40 × 40 photo with a double ring (`0 0 0 2px --side, 0 0 0 3px --line-2`) |
| Share | `btn--primary`, 40 h, icon after the label, magnetic |
| Mobile | burger + page title (17 px / 700) + bell + avatar + icon-only Share; history, crumbs, help and inbox hidden |

---

## 2. Buttons & small controls

### 2.1 `Button` — `.btn`
| Variant | Background | Text | Line | Hover |
|---|---|---|---|---|
| default | `--card` | `--ink` | inset `--line-2` | bg `--card-2` |
| `--primary` | `--accent` | `--on-accent` | none (optional glow) | bg `--accent-hi` |
| `--soft` | `--card-2` | `--ink` | inset `--line` | bg `--card-3`, line `--line-2`; `.is-on` → inset `--accent-text` |
| `--ghost` | transparent | `--ink` | inset `--line-2` | bg `--card-3` |
| `--danger` | as default | `--bad` | | |

| Size | Height | Radius | Padding | Font |
|---|---|---|---|---|
| sm | 34 | 10 | 0 12, gap 6 | 12.5 |
| md (default) | 40 | 12 | 0 16, gap 8 | 13.5 / 600 |
| lg | 50 | 14 | — | 15 |
| `--block` | 100 % width | | | |

Disabled: `opacity .45`, default cursor. Loading: a 16 px `.spin` replaces or accompanies the icon. Hover is **instant** (no transition). Motion: P7 pop on the icon, P9 magnetic on key CTAs.

### 2.2 `IconButton` — `.ibtn`
Base 40 × 40, radius 12, `--ink-2` → hover `--ink` + `--card-3`. Variants: `--ring` (circle, `--card`, inset `--line-2`), `--sq` (34, radius 10), `--sm` (32, radius 10), `--xs` (26, radius 8, 16 px icon), `--flat`. Optional `.ibtn__dot` (7 px) or `.ibtn__badge` (18 h). On touch devices the minimum is 44 × 44.

### 2.3 `LinkButton` — `.linkbtn`
13.5 / 600, `--accent2-text`, underline on hover, optional trailing arrow.

### 2.4 `Kbd` — `.kbd`
22 × 22 min, radius 6, `--card-2`, 11 px / 700, inset bottom line.

### 2.5 Badges & pills
| Name | Spec |
|---|---|
| `.badge` | 20 h pill, `--card-2`, 11 / 700 (tab counts) |
| `.dotn` | 18 h accent pill (counts) |
| `.pill` (status) | 26 h, radius 99, padding `0 10`, 12 / 600, with a 6 px leading dot in the current colour. Tones: plain, good, warn, bad, info, accent (soft background + strong text) |
| `.delta` | 12 / 700, `--good` up / `--bad` down |
| `.acct__d` (delta chip) | 22 h, 11 / 700, soft good/bad background, 12 px arrow icon |

### 2.6 `Switch` — `.switch`
42 × 24 track (`--card-2`, inset `--line-2`), 18 px knob at `top 3 left 3` (`--muted`). On: track `--accent`, knob white, `x 18` (450 ms `back.out(2.2)`). `role="switch"`, `aria-checked`.

### 2.7 `Checkbox` — `.check`
20 × 20 (24 on touch), radius 6, inset 1.5 px `--line-2`, `--card`. Checked: accent fill, 14 px white check (stroke 2.4), icon pop.

### 2.8 `Stepper` — `.stepper`
Pill `--card-2`, radius 12, padding 3; buttons 30 × 30 (radius 9, hover `--card`); `<output>` 34 min-width / 700, with the roll animation.

### 2.9 `SegmentedControl` — `.seg`
Track `--card-2`, inset line, radius 99, padding 4, gap 2; buttons 32 h, padding `0 14`, 12.5 / 600 `--muted` → selected `--ink`. A thumb (`.seg__thumb`) slides behind (P6): light theme `--card` with a `0 1px 3px #0000001f` shadow; dark theme **`#f3f1ee` with dark text** (inverted). Variant `--accent`: thumb `--accent`, selected text white. `role="radiogroup"` with arrow-key navigation. Full width on mobile.

### 2.10 `Tabs` — `.tabs`
Row of links, 44 h, padding `0 12`, 13.5 / 600 `--muted` → `--ink` (hover/active). Bottom border `1px --line`; a 2.5 px `--bright` underline slides (P6). Optional count badge. Horizontally scrollable, scrollbar hidden. Margin `-6px 0 22px`. Tabs are **real URLs** (`/analytics/income`).

### 2.11 `Chips` — `.chip`
32 h pill, `--card-2`, inset `--line`, 12.5 / 600 `--ink-2`, optional count badge. Pressed: `--accent-tint` background, `--accent-text` text, inset 50 % accent line. Used as filters (invoice status, subscription status, currencies).

---

## 3. Data display

### 3.1 `Card` — `.card` + `CardHeader` `.chead`
Card: `--card`, radius 16, `inset 0 0 0 1px --line, --shadow`, padding 20. Header: flex, space-between, margin-bottom 16; title 17 / 600 / −0.01em; sub 12.5 `--muted`; tools on the right (seg, search, buttons).

### 3.2 `AccountCard` — `.acct` (dashboard hero cards, 360 × 172)
- Top row (padding `18 14 0 18`): 42 × 42 icon tile (radius 12, `--card-2`, inset line), name 17 / 600 + sub 12.5 muted, "…" menu button.
- Figure row (padding `20 18 18`): balance 28 / 600 / −0.02em (counter), delta chip, optional sparkline (84 × 28) pushed right.
- Footer link (44 h, `--card-2`, top border `--line`, 13.5 / 600): label + arrow; the arrow nudges 4 px on hover (CSS transition).
- **Hot variant** `.acct--hot`: accent fill, white text, inverted icon tile, translucent white footer (`#ffffff24`), accent glow shadow. One per row.
- Motion: P2 entrance, P8 lift, P5 counter, sparkline draw.

### 3.3 `KpiCard` — `.kpi` (266 × 153)
Padding 18, gap 4. 34 × 34 icon tile (radius 10, tone colour), value 22 / 600 (counter, ellipsis), delta 12 px, label 12.5 / 600 muted (margin-top 10). 18 px value on mobile.

### 3.4 `WalletTile` — `.wtile` (203 × 136)
Radius 11.5, `--card-2`, inset line, padding 14. Top: 22 px flag + currency code 13.5 + "…" button. Value 22 / 600; "Limit is $10k a month" 11 px muted; status "Active" (`--accent-text`) or "Inactive" (muted; the whole tile is muted).

### 3.5 `DataTable` — `.tx` / `.inv`
| Part | Spec |
|---|---|
| Wrapper `.table-wrap` | bleeds to the card edges (`margin: 0 calc(var(--pad) * -1)`), horizontal scroll |
| Header | 42 h, `--card-2` background, 12 / 600 muted, radius 12 on the first and last cells (a rounded header bar) |
| Row | `--row-h` 52 (compact 42), bottom border `--line`, 13.5 px; pointer cursor; hover `--card-3`; selected `--accent-tint` |
| Columns (transactions) | checkbox 44 · Activity (34 px avatar + name/category, min-width 200) · Reference · Date · Time · Amount (right, 700, green when incoming) · Status pill · "…" 48 |
| Columns (invoices) | Invoice # (700, accent on hover) · Client (avatar + name) · Issued · Due (+ "2 days late" in red) · Amount · Status · "…" |
| ≤ 1100 px | Reference and Time hidden |
| ≤ 760 px | Table becomes stacked cards: `--card-2`, radius 14, grid areas `"c w a" / "c d s"` |
| Selection bar `.selbar` | appears above the table: "1 selected · −$23.09 net · Export · Clear", `--accent-tint`, radius 12 |
| Load more | "Show 30 more · 116 left" button below |

### 3.6 Avatars & marks
`.av` circle 34 (sm 26, lg 48, xl 72) with initials on a hue pair, or a photo. `.mark` rounded square (32 / 40 / 52, radius 10 / 12 / 15) for companies and services. `.catico` category tile (40 radius 12, 30 radius 9) with a category icon.

### 3.7 Charts (custom; see ANIMATIONS §5)
| Chart | Anatomy |
|---|---|
| `BarChart` `.cbars` (height 270; 230 mobile) | Y axis labels 11 px muted; 4 grid lines `--line`; columns (flex, gap `clamp(6px, 1.2vw, 16px)`); bar radius `12 12 10 10`; colours `--bar` / `--bar-hi` / `--bright`; month labels 12 / 600; floating knob + tooltip card |
| `AreaChart` `.area` | SVG, two series (`--bright` and `--accent2`, 2.4 px stroke, 14 % / 10 % fill), axis, grid, x labels, hover guide line, dots and tooltip |
| `Sparkline` `.spark` | 92 × 30 SVG, 2 px stroke, area at 14 % |
| `Ring` `.ring` | SVG circle track `--card-2` + arc (`--bright` / `accent2` / good / warn / bad), round caps, centred label |
| `PairedBars` `.pairs` | 170 h, per-month pair of bars (in `--bright`, out `--accent2`), radius 6, max 16 px wide |
| `Meter` `.meter` / `.level` | 8 h track `--card-2`, fill `--accent2` (variants accent / warn / bad), scaleX animation |
| `Legend` `.legend` | 12.5 / 600, 8 px dots |

### 3.8 Lists
`.row-set`, `.srow`, `.sess`, `.ticket`, `.run`, `.rec`, `.clrow`, `.catrow`, `.bigrow`: list rows separated by a 1 px `--line`, padding 8–14 px vertically, last row without a border. Interactive variants (`--btn`) get a `--card-3` hover with radius 10 and −8 px side margins, so the hover wash extends past the text.

### 3.9 Key-value list `.kv`
Radius 12 frame with inset line; rows 13.5 px, padding `11 14`, divider lines; key muted, value right-aligned / 600.

### 3.10 `Steps` `.steps`
Horizontal progress: 22 px dots (done = accent with a check; now = `--bright` ring + 5 px tint halo), 2 px connectors with an animated fill, 12 / 600 labels. Used for invoice status (Draft → Sent → Viewed → Paid).

### 3.11 Empty state `.empty`
Centred; 48 px icon tile (radius 14, `--card-2`); title 15 px; muted copy, 36ch max; optional button. Padding `34 16`.

### 3.12 Calendar `.cal`
7-column grid, gap 6. Day cell: min-height 76, radius 12, `--card-2`, inset line, padding 8; day number 26 h pill (today = accent fill); dots (7 px, green in / orange out); amount summary 11 / 700. States: past (55 % opacity), selected (2 px `--bright` inset, tint). On mobile: 54 h cells, no summary.

---

## 4. Forms

| Component | Spec |
|---|---|
| `Field` `.field` | label 12.5 / 600 `--ink-2` above, gap 7; error text `small.bad` 600 |
| `Input` `.input` | 42 h (sm 36), radius 12, `--card-2`, inset `--line`, padding `0 14`, 13.5 px (16 px on mobile). Hover: line `--line-2`. Focus-visible: inset `--ring-w` `--accent-text`. Error `.is-bad`: inset 1.5 px `--bad` + shake |
| Input with icon `.inwrap` | icon / currency / flag absolutely positioned at left 12; input padding-left 38 (money: 42, 15 / 600) |
| Password `.pw` | eye toggle 34 × 34 inside at the right |
| `Select` `.select` | native `<select>` styled as an input with a CSS-gradient chevron |
| `Textarea` | min-height 110, padding 12 14, line-height 1.5 |
| Search | `input[type=search]` with a search icon (`.toolbar__search` 220–260 px wide) |
| Form layout | `.form` column gap 16; `.form__grid` 2 cols gap 14 (1 col on mobile); `.form__foot` right-aligned buttons; `.form__total` summary bar |
| Colour input | `.swatch` 36 × 36 with a hidden native `input[type=color]` + hex text field |
| Range | 6 px track filled with `--bright` up to the value; 20 px white thumb with a 4 px `--bright` ring |
| Radio cards | `.plan`, `.flagpick__opt`, `.preset`, `.topic` — selected = 2 px `--bright` inset + `--accent-tint` |

---

## 5. Overlays

| Component | Geometry | Notes |
|---|---|---|
| `Popover` / `Menu` `.pop` | min-width 200, radius 14, padding 6, `--card`, `--shadow-lg` + inset `--line-2`, z 80 | Items `.menu__item` 38 h, radius 9, 13.5 / 600, 17 px muted icons, optional kbd; danger variant; separator 1 px; label 12 px muted. Motion §3.7 |
| Notifications `.notices` | width `min(380px, 100vw − 20px)`, list max-height 420 | Header "Notifications · Mark all read"; items with a 34 px tone icon, title, text, time; unread rows tinted |
| `Modal` `.modal` | `min(480px, 100%)` (wide 680), radius 22, max-height `100dvh − 40` | Head (title 20 / 700, sub, close ×) · body (padding `6 24 22`) · foot (top border, right-aligned actions). Mobile: bottom sheet with grip. Motion §3.8 |
| `Drawer` `.drawer` | `min(460px, 100vw − 20px)`, inset 10 px from top / right / bottom, radius 22 | Head title 22 / 700. Mobile: bottom sheet. Motion §3.9 |
| `CommandPalette` `.finder` | 600 w, max-height 70vh, top 12vh, radius 20 | 60 h input row (17 px) with an `esc` keycap; grouped results (uppercase group labels); item 32 px icon / avatar + text + arrow; footer "↑↓ move · ↵ open". Motion §3.6 |
| `Toast` `.toast` | bottom 22 centred, min-height 46, radius 14, `--ink` background, `--side` text | Status icon, message 13.5 / 600, optional action ("Undo") in `--bright`. Motion §3.11 |
| `Tooltip` `.tip` | 12 / 600, padding `6 10`, radius 8, inverted | Right of rail items, below top-bar buttons. Motion §3.10 |
| Scrim `.scrim` | `#0505068c` | Click closes |

---

## 6. Domain components (finance → VendTech24 analogues)

| Template component | Purpose | VendTech24 equivalent |
|---|---|---|
| Account card (hot / plain + sparkline) | Balance per account | Revenue today / Cash in machines / Card settlements |
| Wallet tile | Currency wallet with limit and status | Machine or location tile (status Online / Offline, fill level) |
| Cash-flow bar chart (Monthly / Yearly) | Monthly net flow | Sales per day / month |
| Recent activity table | Transactions | Vend events / sales feed |
| Invoice table + drawer with Steps | Billing lifecycle | Operator invoices, site-owner commissions |
| Recurring list + calendar | Scheduled payments | Restock / service schedule calendar |
| Subscription card with seat stepper | SaaS seats | Plan seats, telemetry SIM subscriptions |
| Roadmap board with votes | Feedback | Feature requests |
| Command palette | Global search | Search machines, SKUs, locations, tickets |
| Exchange form | Currency conversion | (optional) multi-currency reporting |
| Receipt drawer | Transaction detail | Vend detail (machine, slot, payment method, refund) |
| PAID stamp | Invoice state | "SETTLED" / "RESTOCKED" stamp |
