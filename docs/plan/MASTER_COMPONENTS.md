# MASTER_COMPONENTS.md — VendTech24 reusable component inventory

Status: **PROPOSAL — awaiting approval.**
Source key: **K** = Kovra, **S** = Sprig, **New** = no template equivalent (built in the unified language). Motion IDs refer to `MASTER_ANIMATIONS.md`. Sizes follow `MASTER_DESIGN.md`.
Planned folder: `src/components/{layout,ui,data,charts,forms,overlays,feedback,domain}/`.

Every component lists its **states**. "Base" states (default · hover · focus-visible · active/pressed · disabled) apply to all interactive controls and aren't repeated.

---

## 1. Layout (`components/layout`)

| Component | Purpose | Anatomy / spec | States | Src | Motion |
|---|---|---|---|---|---|
| `AppShell` | Grid shell, panel, skip link, overlay root, toast root | sidebar column + stage; panel radius 24 top-left | sidebar expanded · rail · off-canvas | K | S1–S4 |
| `Sidebar` | Primary navigation | logo placeholder, **WarehouseSwitcher**, search trigger, section labels, `NavItem`s, `NavGroup`s, fold button, `UserCard` | expanded · rail (tooltips) · off-canvas (phone) · group open / closed | K + S | S8–S12 |
| `NavItem` | Route link | 40 h, radius 12, icon 20 + label + optional count / alert dot | default · hover wash · active (pill + accent bar + accent icon) · rail (icon only) | K + S | S8 |
| `NavGroup` | Collapsible section (Machines, Inventory, Sales, Administration) | header with chevron + chip; animated list | open · closed · contains active route (auto-open) | S | S10 |
| `WarehouseSwitcher` | Choose the warehouse context (Administrator: All warehouses) | logo chip + name + chevrons → menu with search, list (✓), "Manage warehouses" | single warehouse (read-only) · many · searching | S + PDF §09 | S16 |
| `UserCard` | Current user + role | avatar, name, role pill → account menu | — | S | M3 |
| `TopBar` | Global header | back / forward, `Breadcrumbs`, `HeaderSearch`, `AlertBell`, avatar menu | scrolled (S19) · phone (burger + title) | K + S | S3, S19 |
| `Breadcrumbs` | Location | `Section › Page › Record` | truncation on narrow screens | K (Wendor ref) | — |
| `PageHeader` | Title block | H1 (P1), subtitle, actions slot, optional back link | with tabs · with stats | K | P1 |
| `FilterBar` | Sticky list controls | glass bar: search, filters, chips, view toggle, spacer, actions; horizontal scroll with edge fades on phones | sticky / static · has active filters (count badge + Clear) | S | §4 list |
| `Tabs` | URL-driven sub-views | 44 h items, sliding 2.5 px line, count badges, overflow scroll | — | K | M9 |
| `VerticalTabs` | Settings navigation | 58 h rows with icon tile + label + hint; sliding background ink | dirty dot | S | §4 settings |
| `Section` / `Card` / `CardHeader` | Content containers | DESIGN §5 card; header title 16 / 600 + sub + tools | loading (skeleton) · empty · error | K + S | P3 |
| `DetailLayout` | Record page | main column + 360 px side rail, rail stacks on narrow screens | — | S settings / K | P3 |
| `PhoneTabBar` | Refiller quick nav (≤ 640) | 5 items, lime pill, badge | hidden on scroll | S | S13 |

## 2. Core UI (`components/ui`)

| Component | Variants / spec | States | Src | Motion |
|---|---|---|---|---|
| `Button` | primary (ink) · accent · ghost · soft · danger · link; sizes sm 34 · md 40 · lg 48; icon left / right; block | loading (spinner) · disabled | S + K | M1, M2 |
| `SplitButton` | main action + chevron menu (Export ▾, Add ▾) | menu open | S | M3 |
| `IconButton` | 40 · 34 · 28; ring · square · flat; badge / dot | pressed | K | P7 |
| `Badge` / `Count` | numeric count pill; hot variant | — | K + S | P11 on change |
| `StatusPill` | dot + label, tones good / warn / bad / info / neutral / accent | — | K | P11 on change |
| `Tag` | outline tag (machine group, category) with optional remove | removable | S | P14 |
| `Avatar` / `AvatarStack` | initials on tint pairs; sizes 22–64 | — | K + S | — |
| `Kbd` | keyboard hint | — | K | — |
| `Tooltip` | dark pill, 300 ms delay, placement auto | — | K | M8 |
| `Switch` | 42 × 24 | on · off · disabled | K + S | M21 |
| `Checkbox` | 20 (24 touch); indeterminate | checked · indeterminate | K | M22 |
| `Radio` / `RadioCard` | radio cards for plans, models, priorities | selected | S | P8 |
| `SegmentedControl` | track + thumb; accent variant; full width on phones | — | K + S | M10 |
| `Chips` | filter chips with counts; multi / single select | pressed | S | M11 |
| `Stepper` | − value + with min / max | at min / max | K | M23 |
| `Meter` | 6–8 h bar, tones | — | K + S | C8 |
| `Skeleton` | text · block · circle · table · chart · KPI presets | — | **New** | P16, M34 |
| `Spinner` | 16 / 24 | — | K | CSS |
| `CopyField` | value + copy button (IDs, PIN, UPI ref) | copied | **New** | M30 |
| `Countdown` | ring + mm:ss (PIN expiry, QR expiry) | expiring (< 20 %) · expired | **New** | D6 |
| `LiveDot` | online pulse dot | online · offline (static) | S | M31 |

## 3. Forms (`components/forms`)

| Component | Spec | States | Src | Motion |
|---|---|---|---|---|
| `Field` | label, control, hint, error, required mark | invalid · disabled | S | M25 |
| `Input` | 42 h, radius 12, prefix / suffix icon | focus ring · invalid (shake) | S | M24 |
| `MoneyInput` | ₹ prefix, paise-safe parsing, max (e.g. ≤ MRP) | over max (inline error) | K | M25 |
| `NumberInput` | integers (capacity, qty) | — | K | — |
| `PasswordInput` / `PinInput` | eye toggle; PIN boxes (4–6 digits, masked) | locked (attempts) | K + **New** | P13 |
| `Select` | native select styled | — | S | — |
| `Combobox` | searchable select (machine, product, user, warehouse, location, model, supervisor) with async-feel results | loading · empty "No options" (PDF) | **New** (K finder look) | M3 |
| `MultiSelect` | chips inside the field (machine groups, machines for access) | — | **New** | P14 |
| `DateRangePicker` | presets **Today · Yesterday · Last 7 Days · Last 30 Days · This Month · Last Month · Custom**, "Include today" checkbox, two-month calendar, Cancel / OK (PDF §01, §05, §11) | open · custom range · invalid range | **New** (S calendar cells) | M14 |
| `TimeRangeInput` | working hours, refill window (schema) | — | **New** | — |
| `Textarea` | min 96 h | counter (max length) | S | — |
| `TagsInput` | Enter / comma adds, Backspace removes | — | S | P14 |
| `ImageUpload` | drop zone, JPG / PNG / WebP ≤ 5 MB check, preview, primary toggle (workflow §5) | dragging · invalid type / size · uploading (simulated) · done | **New** | M33 |
| `FormWizard` | steps header + panels + Back / Next / Skip / Finish | step valid / invalid · complete | K steps + S slide | M26 |
| `FormFooter` | sticky Save / Discard, dirty indicator | dirty · saving · saved | S | P11 |
| `SearchInput` | debounced 200 ms, clear button, ⌘K hint where global | has query | S | — |

## 4. Data display (`components/data`)

| Component | Spec | States | Src | Motion |
|---|---|---|---|---|
| `KpiCard` | label + info tooltip, delta pill, value (P5), note, sparkline; **featured** variant (accent fill); clickable → drill-down | loading · no data "—" · up / down / flat | S + K | P2, M28, M29 |
| `StatTile` | compact label / value pair (machine detail) | — | K + S | P5 |
| `DataTable` | columns config, sortable headers (`aria-sort`), row hover, selection with **BulkBar**, expandable rows, row click → drawer, sticky header, pagination (10 / 25 / 50 / 100 / 250), density, phone card layout, empty / error / loading | all | K + S | M15–M19, P14 |
| `ColumnConfigurator` | six-dot button → checklist with drag reorder; **Apply now** / **Save & apply** (persist to localStorage) (PDF §01) | dirty | **New** | M20 |
| `BulkBar` | floating dark bar: count, actions, clear | — | S | M16 |
| `Pagination` | prev / pages / next + rows-per-page + "1–10 of 48" | single page · first / last | S | M18 |
| `KeyValueList` | label / value rows with copy and edit pencil | editable | K | — |
| `InfoCard` | card with title + pencil → edit modal (vNetra info cards) | read · edit | K + PDF §03 | P3 |
| `Timeline` / `ActivityFeed` | time-grouped events with actor, icon, description | — | K + S | P4 |
| `EmptyState` | icon tile, title, text, action | — | K | §4 |
| `ErrorState` | same, bad tone, retry | — | **New** | §4 |
| `AlertItem` | severity icon, title, machine, time, occurrences, actions (ack / resolve / assign) | open · acknowledged · resolved | K notices + S | D8 |
| `ViewToggle` | grid / list / map | — | S | D12 |
| `Board` (Kanban) | columns with count + value, draggable cards, placeholder, column menu | dragging · drop-target | S | D4 |

## 5. Charts (`components/charts`, custom SVG)

| Component | Use | Src | Motion |
|---|---|---|---|
| `BarChart` | daily sales (horizontal scroll, ₹ labels, hover tooltip, knob), per-machine sales | K | C1 |
| `LineChart` / `AreaChart` | revenue trend, temperature history, uptime | S | C2 |
| `DonutChart` / `Ring` | dispense success vs failure, slot fill %, payment split | K | C3 |
| `GroupedBarChart` / `StackedBarChart` | category sales, report charts | S | C4 |
| `SegmentBar` | fleet status distribution | S | C5 |
| `MapView` | India dotted map, machine / location pins coloured by status, zoom, cluster count [A] | S | C6 |
| `Sparkline` | KPI trend | K + S | C7 |
| `HourHeatmap` | busiest hours (PDF §01 summary) | **New** | C10 |
| `GanttTimeline` | refill schedule | S | C9 |
| `ChartTooltip` / `ChartLegend` | shared | K + S | M8 |
All charts: `role="img"`, `aria-label` summary, visually hidden data table, responsive via `ResizeObserver`, reduced-motion renders final state.

## 6. Overlays (`components/overlays`)

| Component | Spec | Src | Motion |
|---|---|---|---|
| `Popover` / `Menu` | anchor-positioned, flip, clamp 10 px, outside-click close; items with icon, kbd, danger, tick, separators, labels | K + S | M3 |
| `Modal` | native `<dialog>`, sizes sm 420 · md 520 · lg 760 · xl 960; head / body / foot; phone sheet with grip | K + S | M5 |
| `ConfirmDialog` | destructive confirm (suspend, cancel task, revoke device, reject) with a typed reason where the schema requires one | K | M5 |
| `Drawer` | right panel 460 / wide 640; sections; sticky footer actions; phone sheet / full screen | K + S | M6 |
| `CommandPalette` | groups: Pages, Machines, Products, Orders, Refill tasks, Users; ↑↓↵ Esc; recent items | K | S14 |
| `NotificationsPopover` | alerts feed: tabs All / Unread, Mark all read, item → alert / record | K + S | M4 |
| `Toast` / `ToastRegion` | success / warn / error, optional Undo, Popover API | K + S | M7 |
| `ShortcutsDialog` | keyboard list | K + S | M5 |

## 7. Feedback & access (`components/feedback`)

`PermissionGate` (hides or disables controls by role permission, with a tooltip "You don't have permission to …"; Wendor shows a notice) · `SimulatedBadge` (small "Simulated" tag on backend-dependent actions, per rule 10) · `OfflineBanner` · `RoleSwitcher` (dev-only, for demoing the four roles) · `UnsavedChangesGuard`.

## 8. Domain components (`components/domain`) — new, built from the unified kit

| Component | Purpose (requirement source) |
|---|---|
| `MachineCard` (grid view) | name, code, location, status, connectivity dot, stock %, today's sales, alerts (PDF §02 Wendor grid) |
| `MachineHeader` | identity, status, connectivity, last seen, temperature, actions menu (PDF §03) |
| `MachineActionsMenu` | View details, Refill machine, Transactions, Refill history, Assign users, Change group, Suspend / Activate, Send command… — permission-gated (PDF §02) |
| `SlotGrid` (Planogram) | trays × slots grid: thumbnail, slot code, product, price, qty / capacity bar, status ring (ok / blocked / faulty / unverified), visible & enabled flags (PDF §04, schema `machine_slots`) |
| `SlotConfigPanel` | product picker, capacity, selling price (≤ MRP), visible, enabled, batches in the slot, reset failures, Clear / Save (PDF §04, schema) |
| `SlotQuantityControl` | Empty / − / qty / + / Full (Wendor), tray-wide and machine-wide Full / Empty |
| `TemperatureWidget` | current reading, read time, target, set-target control (schema) |
| `PairingPinCard` | PIN, expiry countdown, copy, Generate new PIN, device status (workflow §2) |
| `DeviceCard` | paired tablet model, OS, app version, last seen, revoke (schema `machine_devices`) |
| `CommandPanel` | issue command (sync_config, maintenance_on, set_temperature, restart_app, upload_logs, motor_home, test_dispense), command history with status (schema `machine_commands`) — **Simulated** |
| `ServiceCodeCard` | issue a service / kiosk-exit code, list active codes, revoke (schema `service_access_codes`) — **Simulated** |
| `StockLevelBar` | qty / capacity with tones and threshold marker |
| `BatchList` | batch no, mfg, expiry (with expiring tone), qty |
| `RefillTaskCard` | task no, machine, refiller, type (scheduled / urgent), scheduled time, item count, status |
| `RefillReconcileTable` | planned / issued / loaded / returned / damaged / missing per slot, with live balance check (schema check rule) |
| `OrderRow` + `OrderDetail` | order, items, payment attempts, dispense results per unit, refunds (schema §9) |
| `ReceiptModal` | org, order, date, items, total, send to email, download (PDF §07) — email **Simulated** |
| `RefundReviewCard` | unknown dispense → evidence, approve refund / reject with note (schema) |
| `ReportCard` | category, title, description, pin, schedule, view (PDF §06) |
| `ReportRunner` | conditional filters per template, validation messages, Request / Export (PDF §06) — generation **Simulated** |
| `PermissionMatrix` | modules × actions tree with allow toggles (PDF §10, schema `permissions`) |
| `AccessAssignment` | assign warehouses and machines to a user (schema access tables) |
| `RolloutProgress` | release, target, per-machine status counts, pause / resume (schema app updates) — **Simulated** |
| `LocationCard` | site, type, contact, machine count, mini map |
| `ModelLayoutEditor` | trays × slots default layout, slot type, capacity, usable flag (schema `model_layout_slots`) |
