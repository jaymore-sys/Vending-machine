# COMPONENTS.md — Sprig component inventory

Sizes are **[M]** from the shipped CSS / live DOM (1440 × 900). Motion references point to `ANIMATIONS.md` (§ / P#). Suggested React names are for VendTech24.

## 1. Shell

### 1.1 `Sidebar` `.side`
| Part | Spec |
|---|---|
| Container | sticky `100dvh`, bg `--app`, right border `--line`, padding `18 14 14`, column gap 14; width 264 / **76 collapsed** (CSS grid transition `.45s ease-out`) |
| Brand | 42 × 42 pine mark (radius 13, bottom bevel) with a lime sprig glyph; "Sprig" 16 / 700 + "Client Relations" 12 `--ink-3` |
| Collapse button | 36 × 36 icon button; icon mirrors when collapsed |
| Workspace switcher `.workspace` | 46 h, radius 13, `--surface`, border `--line-strong`, shadow-sm; 30 × 30 lime logo ("FS"); name 600; up/down chevron. Hover: shadow → `--shadow`. Opens a menu |
| Scroll area | top border, gap 6, hidden scrollbar; contains the active **pill** (`.side__pill`: 40 h, `--surface-3`, inset `--line-strong`, radius 11, plus a 3 px pine bar on its left edge) |
| Nav item `.nav__item` | 40 h, radius 11, padding `0 12`, gap 12, 500 `--ink-2`, 19 px icon. Hover `#15201c09`, text `--ink` (CSS `.2s`). Active: 650, pine icon. Sub-item 36 h, 13 px, padding-left 20 |
| Count `.nav__count` | 20 h pill, 11 / 600, `--surface-3`; `--hot` variant pine on lime (Emails) |
| Groups (Favorites, Projects) | Toggle 38 h, 600, with a 19 px colour chip; "…" options and "+" add (28 × 28); collapsible lists (P-group §3.4); project rows have a 9 px colour dot |
| Storage card `.storage` | `--surface-2`, radius 14, padding 14: "Cloud Storage 90 %", 6 px track with an amber → coral gradient fill (animated scaleX), "1.8 GB of 2 GB used", "Upgrade storage — up to 25 GB" button (36 h) with a pine round arrow |
| User `.me` | 38 px avatar + name 650 + email; opens the account menu |
| Footer nav | Settings, Help Center (with chevrons) |

### 1.2 `TopBar` `.top`
72 h sticky, glass `#fbfbf8db` + `saturate(1.4) blur(14px)`, bottom border, padding `0 24`, gap 14.
- **Title** `h1.top__title` 22 / 650 / −0.02em, words wrapped in `.w` spans for the entrance.
- **Bell** 42 × 42 boxed icon button (radius 12, border, shadow-sm) with an 8 px coral dot.
- **Search** 250 × 42 input (radius 12) with an icon and a `⌘K` keycap; **focus widens it to 320 px** (CSS `width .35s ease-out`) with a pine ring; results dropdown 360 w (radius 16, `--shadow-lg`), grouped, matched text in `<mark>` (lime).
- **Share** ghost button.

### 1.3 `ActionBar` `.bar`
Sticky under the top bar, min-height 66, glass `#fbfbf8e6`, bottom border, padding `12 24`, gap 10, wraps. Holds page actions (Ask AI, Customize widget, filters, view switchers), a flexible spacer `.bar__grow`, a 1 × 24 separator, a green "✓ Last updated now" note, and split buttons (Imports / Exports). On phones it scrolls horizontally with fade masks at the edges.

### 1.4 `TabBar` (phones ≤ 640) `.tabbar`
Fixed bottom, 64 h + safe area, glass, 5 columns (Home, Deals, Inbox with a coral badge, Calendar, Menu). Items 52 h, 22 px icon + 11 / 600 label; active icon pine-deep on a **56 × 32 lime pill** that slides (§3.6). Hides on scroll-down (`translateY(110%)`, `.35s`).

### 1.5 `AskAI` panel `.ai`
Non-modal side panel: fixed `top/right/bottom 12`, width `min(400px, 100vw − 24px)`, radius 22, `--shadow-lg`. Head (36 px gradient badge, "Ask Sprig" + context line, New conversation, Close) · log (messages: me = pine bubble with a 6 px bottom-right corner; bot = `--surface-2` bubble with a 6 px bottom-left corner; typing dots) · suggestion chips · input + 44 px send button. Phones: bottom sheet 86dvh with a grip.

## 2. Buttons & controls

| Component | Spec |
|---|---|
| `Button` `.btn` | 40 h, 13 / 600, radius 11, padding `0 15`, gap 8, 17 px icon; transitions bg / border / colour / shadow `.2s` |
| — `--primary` | `--ink` bg, `#f3f6ef` text, `inset 0 -2px #00000040` bevel; hover `#26332e` |
| — `--pine` | pine bg; hover `#24594c` |
| — `--ghost` | `--surface`, border `--line-strong`, shadow-sm; hover `--surface-2` + border `#c4c9bd` |
| — `--danger` | `--bad`; hover `#962c15` |
| — `--ai` | pine gradient, lime icon, glow `0 4px 14px -6px #1d4b4099`; **hover: a light shine sweeps across** (`:after` translateX −100 % → 100 %, `.8s ease-out`) |
| — `--sm` | 32 h, 12 px, radius 9 |
| — `--icon` | 44 × 44 square |
| Split button `.split` | main button + 34 px chevron part separated by a translucent divider; the chevron opens a menu |
| `IconButton` `.icon-btn` | 36 × 36 radius 10, `--ink-2` → hover `--surface-2` / `--ink`; `--box` 42 (bordered), `--line` 32 (bordered), `--xs` 28; pressed → pine |
| `Switch` | 42 × 24, off `#cfd4ca`, on pine; 18 px white knob with shadow, `translate(18px)` with **CSS `.4s var(--spring)`** (overshoot) |
| `SegmentedControl` `.seg` | track `--surface-2` + border, radius 12, padding 3; buttons 32 h 12 / 600 `--ink-3` → `--ink`; **thumb** `--surface` with a 1 px ring + shadow, radius 9, slides with GSAP `back.out(1.5)` 450 ms (§3.7) |
| `Chips` | 32 h pills, border `--line-strong`; pressed = **ink fill** with light text; count at 70 % opacity |
| `Tag` | 26 h radius 8, border; `--vip` lime-soft / `#4d6510` |
| `Stage` pill | 24 h radius 7 (colours in DESIGN §2.3) |
| `Delta` | 22 h pill 11 / 700 with a CSS triangle (up good / down bad) |
| `Priority` `.prio` | 3 bars (6 / 10 / 14 px tall); low sky, medium amber, high coral |
| `Avatar` `.av` | xs 22 · sm 28 · md 38 · lg 64, tint pairs, 2 px surface ring; stacks overlap −8 px |
| `Logo` `.logo` | xs 20 · sm 26 · md 36 · lg 56; brand-coloured rounded squares |
| `Kbd` | 11 / 600, `--surface-2`, border, radius 6 |
| `Meter` | 6 h, `--surface-3` track, pine fill (scaleX) |
| `Pager` | 34 × 34 buttons; current = surface + border + shadow |

## 3. Forms
`Field` (label 13 / 600, hint / error 12); `Input` / `Select` / `Textarea` 42 h, radius 11, border `--line-strong`, hover `#c4c9bd`, **focus: pine border + 3 px `#1d4b4024` ring**; invalid → `--bad` border plus an **elastic shake** (`x −6 → 0`, `elastic.out(1, 0.3)` 400 ms); select uses an inline SVG chevron; `.find` search input with an icon (40 h); native checkboxes and radios with `accent-color: pine` (17 px; 20 px on touch); radio cards `.plan` / `.bl-tier` (checked: pine border + `--pine-soft` + 3 px ring). Help hero search: 58 h radius 16 with a deep shadow and a **lime 4 px focus ring**.

## 4. Data display

| Component | Spec |
|---|---|
| `Card` | DESIGN §5; head 32 min-h, title 14 / 650, sub 12 `--ink-3`, margin-bottom 14 |
| `KpiCard` (dashboard) | 236 × 136: label 600 + info icon (tooltip) + delta pill; value 26 / 700; note 12; 30 px sparkline (mint, or coral when falling; draws in) |
| `RevenueCard` | picker button ("Revenue ⇅" → metric menu), total 28 / 700 + delta + "vs last year", seg 1M / 3M / 6M / 1Y, **line chart** (pine 2.2 px line, area fill, dashed grid `3 5`, 11 px axis); hover shows a dashed crosshair, lime/pine dot and a dark tooltip |
| `CalendarCard` | Month select; 7-day strip (selected day: pine **ink underline** 28 × 3 slides; today pine; coral dot = has events); day timeline 9 am – … (64 px per hour, `--cal-h`), events `.ev` (radius 12, 3 px coloured left bar: pine video, amber call, coral on-site, sky chat; short events in one row); **coral now-line** with a dot; "Nothing booked — a clear day." empty state |
| `LeadsCard` | seg Status / Sources / Qualification; segmented bar (rects animate x / width / fill); 2 × 2 tiles (label, 22 × 4 colour bar, count + "leads") |
| `RetentionCard` | "95 % +12 % vs last month", legend SMEs / Startups / Enterprises (pine / mint / lime), 7 groups × 3 bars (7 px, radius `4 4 2 2`); hover dims the other groups to 35 % and shows a tooltip |
| `LocationsCard` | dotted world map (SVG dots `#b6beb0`), zoom ± buttons, pins (hot = pine core + pulsing ring), ranked list (rank, country-code chip, name, mint bar, %) |
| `Table` `.table` | 13 px; th 500 `--ink-3` with a bottom border; td padding `11 14`; row hover `--surface-2` (`.15s`); selected `--lime-soft`; sortable headers (`aria-sort`, pine arrow) |
| Bulk bar `.co-bulk` | floating dark ink pill at the bottom (radius 16): count + Change stage / Star / Delete + clear × |
| Kanban column `.dcol` | `--surface-2`, radius 18, padding 10, gap 10, min-width 232; header name (vertical when collapsed) + count + options |
| Deal card `.dcard` | surface card, padding `11 12`; hover border `--line-strong` + a soft deep shadow (`:after` opacity → .3); drag state lifts (§5) |
| Stage switcher `.dsw__chip` | chips with counts per stage (phone board) |
| Note card `.note` | colour variants paper / lime / mint / amber / coral (bg + line + ink tokens); hover lifts −3 px with `--shadow` (CSS `.4s ease-out`); pin button appears on hover |
| Mail row `.mrow` | radius 12, grid (check · main · meta); hover `--surface-2` + reveals the star; unread bold; a new mail flashes lime (`mrow-fresh` 1.6 s); swipe actions on touch |
| Workflow card / node | card hover border + shadow; node 440 w radius 16 with tools; connectors are 56 px SVG lines that turn lime-deep when "lit" |
| Project card `.pj` | progress, team stack; hover shadow; board cards `.pbc` (grab cursor); tasks `.tk` with an animated checkbox and strike-through; Gantt bars `.gt__bar` |
| Settings tabs `.st__tab` | 58 h rows with an icon tile; the active background `.st__ink` (58 h, `--surface-2`) slides between tabs |
| Help | category cards `.hc-cat`, article rows `.hc-art` (arrow nudges with a spring), FAQ with a spring-rotating caret |

## 5. Overlays

| Component | Spec |
|---|---|
| `Menu` `.menu` | min-width 200, radius 14, padding 6, `--shadow-lg`; items 36 h 13 / 500 with 16 px muted icons, a pine tick for the selected item, danger variant |
| Notifications popover `.notes-pop` | 360 w, radius 18, padding 8; head "Notifications · Mark all read" (pine link); items 34 px icon tile + text + time; unread lime-soft |
| `Modal` (native `<dialog>`) | full-screen dialog with an animated `--scrim` (`rgb(21 32 28 / .4 × scrim)`); form panel radius 22, `min(520px)` (wide 760), max-height `min(86dvh, 760px)`; head (title 18 / 650) / body (gap 16) / foot (top border, right-aligned). Phones: bottom sheet with a grip and drag-to-dismiss |
| `Drawer` (native `<dialog>`) | right panel `min(460px)` (wide 620), radius `22 0 0 22`; phones full-screen. Used for company, contact, note, meeting and help-article records |
| `Toast` (Popover API `popover`) | ink pill radius 14, 13 / 500, bottom 24 centred (above the tab bar on phones); optional lime action button ("Undo") |
| `Tooltip` `.tip` | dark `#15201ceb`, radius 12, padding `8 12`, value 14 / 650 white |
