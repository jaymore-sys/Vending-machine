# PAGE_DESIGN_MAPPING.md — page-wise features, layout, components, motion

Status: **PROPOSAL — awaiting approval.**
Requirement sources: **PDF** = `docs/requirements/VendTech24_Feature_Reference.pdf` (section §nn) · **SCH** = `VM_Database_Schema.md` · **WF** = `VM_Project_Workflow.md`.
Template key: **K** Kovra · **S** Sprig · **New**. Motion IDs refer to `MASTER_ANIMATIONS.md`; component names to `MASTER_COMPONENTS.md`; workflows (W-nn) to `WORKFLOW_MAPPING.md`; gaps (G-nn) to `REQUIREMENT_GAPS.md`.

## How scope was decided
1. A PDF feature that is consistent with the schema decisions is **included**.
2. A schema or workflow capability that needs a dashboard screen is **included** and marked *(SCH)* / *(WF)*.
3. A PDF feature that the schema explicitly excludes ("Not included now": offers, cash sales, purchasing, GPS / attendance, service tickets, contracts), or that has no data model at all, is **held** pending approval (§ Held pages, G-01 to G-12).
4. Where competitor labels conflict, the **schema's names and statuses win** (e.g. machine status values).
5. Backend-dependent effects (commands, emails, payments, device pairing) are **simulated** and labelled with a `SimulatedBadge`.

Roles (SCH): **ADM** Administrator (all) · **CL** Admin / client (assigned machines) · **WM** Warehouse Manager · **RF** Refiller. The role-to-page matrix is a proposal (G-13).

---

## Site map

| # | Page | Route | Roles | Primary template ref |
|---|---|---|---|---|
| P00 | Sign in (simulated) | `/login` | all | K sign-in |
| P01 | Dashboard / Overview | `/dashboard` | ADM CL WM | K dashboard + S dashboard widgets |
| P02 | Alerts | `/alerts` | ADM CL WM | K notifications + S table |
| P03 | Machines (fleet) | `/machines` | ADM CL WM RF(assigned) | K table + S list / gallery / map |
| P04 | Add machine (wizard) | `/machines/new` | ADM | K steps + S modal forms |
| P05 | Machine details | `/machines/:code/:tab` | ADM CL WM RF | S record layout + K tabs |
| P06 | Machine activities | `/machines/activity` | ADM CL WM | S timeline + K table |
| P07 | Machine groups | `/machines/groups` | ADM | S cards |
| P08 | Locations | `/machines/locations` | ADM CL | S map + cards |
| P09 | Machine models & layouts | `/machines/models` | ADM | S settings + New layout editor |
| P10 | Refill tasks | `/refills` (board / list / calendar) | ADM WM RF | S Kanban + S calendar + K table |
| P11 | Refill history | `/refills/history` | ADM CL WM RF | K table |
| P12 | Products | `/inventory/products` | ADM WM | K table + S gallery |
| P13 | Add / edit product | `/inventory/products/new`, `/…/:sku/edit` | ADM | S forms + New upload |
| P14 | Categories & brands | `/inventory/catalog-settings` | ADM | S settings list |
| P15 | Warehouse stock | `/inventory/stock` (tabs) | ADM WM | K table + S chips |
| P16 | Stock in (receipts) | `/inventory/stock-in` | ADM WM | K table + S modal |
| P17 | Stock adjustments | `/inventory/adjustments` | ADM WM | K table + S review cards |
| P18 | Refiller stock | `/inventory/refiller-stock` | ADM WM RF(own) | K table |
| P19 | Inventory ledger | `/inventory/ledger` | ADM WM | K table + S timeline |
| P20 | Orders / transactions | `/sales/orders` | ADM CL | K table (expandable) |
| P21 | Refunds | `/sales/refunds` | ADM CL | K table + S review cards |
| P22 | Payments & reconciliation | `/sales/payments` | ADM | K table |
| P23 | Reports catalogue + view | `/reports`, `/reports/:template` | ADM CL WM | S cards + K report runner |
| P24 | Generated & scheduled reports | `/reports/generated`, `/reports/scheduled` | ADM CL WM | K table + S modal |
| P25 | Warehouses | `/warehouses` | ADM WM | K table + S cards |
| P26 | Users | `/admin/users`, `/admin/users/:id` | ADM | S contacts + K forms |
| P27 | Roles & permissions | `/admin/roles` | ADM | S settings + New matrix |
| P28 | App updates (OTA) | `/admin/app-updates` | ADM | S workflow cards + K table |
| P29 | System settings | `/admin/settings` | ADM | S settings |
| P30 | Audit log | `/admin/audit-log` | ADM | K table |
| P31 | My profile | `/profile` | all | S settings profile |
| — | Global: command palette, notifications, warehouse switcher, account menu, shortcuts | shell | all | K + S |

**Sidebar IA** (sections → items): MAIN — Dashboard, Alerts · OPERATIONS — Machines ▸ (All machines, Activities, Groups, Locations, Models), Refills ▸ (Tasks, History) · INVENTORY — Products ▸ (Products, Categories & brands), Stock ▸ (Warehouse stock, Stock in, Adjustments, Refiller stock, Ledger), Warehouses · SALES — Orders, Refunds, Payments · INSIGHTS — Reports · ADMINISTRATION — Users, Roles, App updates, System settings, Audit log. Footer: Profile. Groups are collapsible (S10). The workflow document uses "Inventory → Products / Stock In" and "Machines → Add Machine / Slots" wording, which this IA keeps.

---

## P00 Sign in (simulated) — *(SCH roles)*
- **Objective:** enter the prototype as one of the four roles to demonstrate role-scoped views. No real authentication (rule 10).
- **Layout:** K sign-in (art panel + form). **Sections:** email, password (eye), remember me, Sign in; a demo role picker (four role cards) — **Simulated**.
- **States:** invalid → M25 shake; loading spinner 600 ms; locked after 5 attempts (SCH `pin_failed_attempts` analogue) [E].
- **Motion:** §4 Login; exit then S1 intro.

## P01 Dashboard / Business Overview — PDF §01
- **Objective:** sales, fleet health and today's exceptions for the selected warehouse context and date range.
- **Layout ref:** K page header + K KPI row (featured card) + S dashboard grid (chart `2fr 1fr`, bottom row of 3).
- **Header actions:** DateRangePicker (presets Today · Yesterday · Last 7 Days · Last 30 Days · This Month · Last Month · Custom, Include today), Summary ▾ (Daily / Weekly / Monthly), Filters (warehouse, machine group, location — Wendor "Show Filters", G-15), **Refresh** (M35), **Today's insights** (G-16).
- **KPIs** (KpiCard, P2): **Total sales** (featured, ₹), **Transactions** (count), **Avg order value** (₹), **Avg daily product value** (₹), **Revenue per transaction** (₹) — formulas G-14 · **Machines**: total, active / inactive, online / offline split (vNetra note: administrative status ≠ connectivity) · **Dispense success rate** (%).
- **Charts:** **Sales performance** BarChart (daily ₹ bars, horizontal scroll for long ranges, hover tooltip "Cashless ₹6,509 · 14 Nov") C1 · **Machine performance** DonutChart success vs failure with hover counts, link "View machine failures" → P02 filtered `unknown_dispense, slot_blocked` C3 · Sales trend LineChart (optional, period comparison) C2 [A].
- **Tables:** **Top selling machines** (default columns Machine ID, Name, Revenue; optional Location, Assigned admin, Group, Model via ColumnConfigurator with Apply now / Save & apply) + "View more machines" modal (full ranked table) · **Top selling products** (Name, Quantity, Total sales; optional Brand, Category, SKU) + "View more products" modal.
- **Also:** **Top payment methods** panel — UPI only today (SCH `payments.method = upi`), so it shows UPI share and an empty-state message for other methods (G-17) · **Open alerts** list (top 5, SCH) → P02 · **Refills due** (planned / urgent tasks today, SCH) → P10.
- **Summary modal** (vNetra): tabs Daily / Weekly / Monthly — total sales, transaction count, % vs previous period, top location, top products, top machines, order and machine averages, stockouts, failed transactions and indicated loss, busiest hour (HourHeatmap) and peak shift. Switching periods updates in place.
- **Interactions:** the date range updates every widget together; KPI click drills down (Sales → P20 filtered, Machines → P03, Success → P02); chart bar click → P20 for that day [E]; warehouse switch rescopes the page.
- **States:** skeletons for each widget (M34); empty "No sales in this period"; error per widget with retry.
- **Motion:** §4 Dashboard; KPI updates M29; insights drawer M6.

## P02 Alerts — *(SCH alerts, machine_errors)*
- **Objective:** act on problems: machine_offline, slot_blocked, low_stock, expiry_near, temperature, payment_mismatch, refund_failed, unknown_dispense.
- **Layout:** K table + S chips. Tabs **Open · Acknowledged · Resolved · All** with counts.
- **Filters:** severity chips (info / warning / critical), type multi-select, machine Combobox, warehouse, date range, assigned to me. **Search:** title, machine code.
- **Columns:** severity, type, title, machine / slot / order link, occurrences, first seen, last seen, assigned to, status, actions.
- **Actions:** Acknowledge, Assign (user picker), Resolve (note required), bulk Acknowledge / Resolve, open the linked record. Row click → **AlertDrawer**: details, timeline of occurrences, source machine error, suggested action buttons (e.g. "Create refill task", "Review dispense", "Open slot").
- **Motion:** D8 FLIP between tabs; new alerts insert with flash (§8 live); bell S17.

## P03 Machines (fleet) — PDF §02
- **Objective:** find, monitor and act on machines.
- **Layout:** K page header + S FilterBar + K DataTable · S gallery (MachineCard) · S MapView (G-18). ViewToggle list / grid / map (D12).
- **Status tabs** (schema statuses, G-04): All · Active · New (not activated) · Maintenance · Out of service · Retired, with counts. **Connectivity chips:** Online / Offline.
- **Search:** name, machine code, serial ("asset code").
- **Filters:** warehouse, machine group (Wendor "Clusters"), location, model, stock level (low / empty), has open alerts; Clear all.
- **Sort:** any sortable column (default machine code). **Display:** density toggle, rows per page 10 / 25 / 50 / 100, ColumnConfigurator.
- **Columns** (default ✓): ✓ machine (code + name), ✓ location, ✓ status, ✓ connectivity (dot + last seen), ✓ temperature & last synced, ✓ stock level (qty / capacity bar + %), ✓ stock value (₹, Wendor), ✓ sales 24 h, ✓ success % 24 h, model, warehouse, groups, app version, assigned users, last activity.
- **Page actions:** **Add machine** (→ P04) · SplitButton ▾: Create multiple machines (modal: count ≤ 50, model, warehouse, location, groups — PDF bulk create), Export machine data (CSV generated in the browser), Activate multiple, Suspend multiple (selection modal with search, Cancel / Save — PDF).
- **Bulk (selection):** Activate, Suspend (→ `out_of_service`, reason required), Assign group, Send sync command (simulated), Export selected.
- **Row actions menu:** View details, Planogram, Live inventory, Create refill task, Refill history, Transactions, Temperature chart, Assign users, Change groups, Suspend / Activate, Send command… (permission-gated; restricted ops show the Wendor-style notice "You don't have permission to run machine operations").
- **Navigation:** row click → P05 `overview`.
- **States:** skeleton table; empty "No machines match these filters" + Clear; zero-fleet empty state with "Add machine".
- **Motion:** §4 list; filter FLIP M13; bulk bar M16; map C6.

## P04 Add machine — PDF §02 + WF §2 + SCH
- **Layout:** K FormWizard (steps) in a full page; **Steps:** 1 **Machine** — name*, machine code* (auto-suggest VM-xxxx, unique), serial number*, model* (Combobox), warehouse*, location* (Combobox + "Add location" inline modal), groups (multi), installed date, working hours, refill window · 2 **Slots** — generated from the model's default layout (SlotGrid preview), adjust capacity / slot type / usable, optional product assignment now or later (WF step 3) · 3 **Review & create**. Optional vNetra fields (QR code, area code, tag ID, Retrobox / Bluetooth, payment gateway) are held (G-08).
- **Result:** success state (M27) shows the **Pairing PIN** card (WF §2: one-time, expiry countdown, copy, give to the technician), plus links "Open machine", "Set up slots", "Add another".
- **Validation:** required fields, unique code / serial, capacity > 0; cancel confirms if dirty.
- **Simulated:** "Waiting for device…" status; a dev control can simulate a "device paired" event → machine Online (WF §2 step 7).
- **Motion:** M26 step transitions; D6 PIN reveal.

## P05 Machine details — PDF §03–05 + SCH + WF §2
- **Layout:** S record layout: MachineHeader (code, name, model, location, warehouse, status pill, connectivity LiveDot + last seen, temperature, actions menu, Back) + K Tabs (URL `?tab`/path) + DetailLayout.
- **Tabs:**
  1. **Overview** — KPIs (today's sales, orders, success %, stock %), TemperatureWidget, sales 7 days BarChart, open alerts, recent orders, slot health summary (ok / low / empty / faulty / unverified).
  2. **Information** — InfoCards with pencil → edit modal: *Machine* (code, name, serial, model, created, installed, created by, warehouse, location, groups, status) · *Hours* (working hours, refill window) · *Hardware & telemetry* (manufacturer, board type, connectivity, last seen, current temperature + read time, target temperature, kiosk mode state, service mode active) · *Assigned users* (Admins / refillers with access). PDF vNetra cards that conflict or have no data are held (Retrobox, GSTIN, par level, convenience fees — G-08).
  3. **Slots (planogram)** — SlotGrid by tray (thumbnail, slot code, product, selling price, qty / capacity bar, status ring) + All products panel (search, drag or pick) + SlotConfigPanel (product, capacity, selling price ≤ MRP with inline error, visible on kiosk, enabled, status, consecutive failures, **Reset slot failures**, batches in slot, Clear / Save) · actions: **Copy planogram from machine** (machine picker modal with Name / Code / Location / Status columns + overwrite warning), **Apply model default layout**, **Publish changes** (creates config version + sync_config command — **Simulated**). A **sellable check** badge per slot shows active product + assigned + in stock (WF §3 "sell check").
  4. **Live inventory** — totals (items on hand / capacity, stock value ₹, items needing refill), per-slot SlotQuantityControl (Empty / − / + / Full), tray-wide Full / Empty, machine-wide Full / Empty, Show on kiosk / Enable slot toggles, required **Stock location** (warehouse or refiller holding stock — G-06), Save changes (records a dashboard refill or adjustment — W9 / W15). On entry, if faulty slots exist, an **Attention required** modal (Wendor): error type, affected slots, failure count, diagnostic code (e.g. "Nudge Max Error" slot 54), last refill, advice text, Dismiss / Proceed to refill.
  5. **Refills** — this machine's refill tasks and history: capacity / utilisation, date range, include all slots toggle, Export ▾ (CSV / PDF simulated), pagination, empty state "No refill history".
  6. **Sales** — orders for this machine (P20 component, pre-filtered).
  7. **Alerts & errors** — alerts (P02 component, pre-filtered) + raw machine_errors log (code, message, severity, occurred / received).
  8. **Service** — CommandPanel (sync config, maintenance on / off, set temperature, restart app, upload logs, motor home, test dispense — all **Simulated**, with command history and status), ServiceCodeCard (issue service / kiosk-exit code, expiry, revoke), service mode sessions log (user, method, start / end, actions).
  9. **Device & pairing** — PairingPinCard (view / copy / **Generate new PIN**, expiry, attempts), DeviceCard (device model, OS, app version, paired at, last seen, Revoke), app update status for this machine.
  10. **Config history** — config versions (version, changed by, note, created, acknowledged by machine) with a snapshot viewer and diff vs previous.
  11. **Activity** — status history (uptime LineChart / bands) + audit entries for this machine.
- **Motion:** §4 Machine detail; D1–D3, D6, D7, D10; tab M9.

## P06 Machine activities — PDF §12 (vNetra machine_activities) + SCH audit / status history
- **Columns:** date & time, machine, title, description, actor (user / machine), platform (dashboard / machine app), type. **Filters:** date range, machine, actor, type; **Search**; **Export** (CSV). Live insert flash.

## P07 Machine groups — *(SCH machine_groups; Wendor "Clusters")*
- Group cards (name, description, machine count, online %, today's sales) + table view; create / edit modal (name*, description, machines MultiSelect); group detail drawer with member list (add / remove), used as a filter everywhere and as an OTA target.

## P08 Locations — *(SCH locations, "for the map view")*
- MapView (India) with pins per location (machine count + worst status) + list (name, type office / gym / college / hospital / other, city, contact, machines, status); create / edit modal (address fields, lat / long with "pick on map" [E], contact); location drawer with machines at the site. G-18 (map base).

## P09 Machine models & layouts — *(SCH machine_models, model_layout_slots)*
- Models table (name, manufacturer, board type, trays, total positions, status, machines using it); model drawer with **ModelLayoutEditor** (trays × slots, spring / belt, default capacity, usable flag for double-width slots). Create / edit model modal.

## P10 Refill tasks — *(SCH refill_tasks / refill_items; PDF §05)*
- **Views:** **Board** (Planned · Issued · In progress · Completed; Cancelled hidden behind a toggle) — S Kanban with drag between permitted states (D4) · **List** (K table) · **Calendar** (S day / week schedule by `scheduled_for`).
- **Filters:** warehouse, refiller, machine, type (scheduled / urgent), source (dashboard / machine), date range; **Search:** task no, machine.
- **Create task** modal: machine*, warehouse (pre-filled), refiller*, type, scheduled for, items auto-suggested from low / empty slots (planned qty editable).
- **Task drawer** (wide): header (task no, machine, refiller, status, type, source), items table with **RefillReconcileTable** (planned / issued / loaded / returned / damaged / missing per slot and batch), action per status: **Issue stock** (warehouse → refiller) → **Start** → **Record loading** → **Complete** (blocked until issued = loaded + returned + damaged + missing) · Cancel (reason). Machine-sourced tasks show a "Started on machine" tag.
- **Motion:** board §4, D4, D5, M6.

## P11 Refill history — PDF §05 (vNetra Refilling History, Wendor Refill History)
- **Tabs:** Refilled machines · Refill items. **Filters:** date range presets, machine code / QR search with Search and Clear, refiller, warehouse. **Columns:** completed at, task no, machine, refiller, slots refilled, units loaded, returned, damaged, missing, duration. Pagination; empty state "No refill history for this range". Row → task drawer (read-only).

## P12 Products — PDF §08 + SCH products
- **Tabs:** All · Active · Inactive (+ category tabs as chips with counts, e.g. Snacks, Packaged beverage; counts may overlap — PDF note).
- **Search:** name / SKU / barcode. **Filters** modal: categories, brands, popular, low stock; Clear / Cancel / Apply.
- **Columns:** select, thumbnail, name (+ POPULAR badge), SKU, brand, category, size (value + unit), MRP, default price, stock (warehouse total), created date, status Switch, actions (edit, deactivate).
- **Page actions:** **Add product** → P13 · SplitButton ▾: Bulk upload (CSV template download + upload preview — **Simulated** import), Bulk upload history, Sample file. Rows per page 25 / 50 / 100 / 250 (PDF shows 100 → 250).
- **Bulk:** activate / deactivate, mark popular, change category.
- **States:** empty, no results, skeleton. **Motion:** list §4, gallery toggle P14.

## P13 Add / edit product — PDF §08 + SCH + WF §5
- **Form sections:** Basics (name*, SKU*, brand Combobox + "new brand", category* + "create category", description) · Size & packing (size value, unit ml / g / pcs, stocking unit, pieces per unit, barcode, shelf life days) · Pricing (**MRP***, default selling price* ≤ MRP; price history list on edit) · Inventory (low stock threshold, popular toggle, status) · **Images** (ImageUpload: JPG / PNG / WebP ≤ 5 MB, content-type check message, preview, set primary — only one primary, replace, remove → inactive; WF §5). PDF fields with no schema equivalent (HSN / taxes, sub-categories, variants, supplier offering, food icon) are held (G-09).
- **Footer:** Cancel, Save (Update on edit), dirty guard. **Validation** M25. **Success** toast + return to list with the row flashed.

## P14 Categories & brands — PDF §08 Product configuration + SCH
- Two tabs: **Categories** (name, icon [E], sort order — drag to reorder "order of tabs on the screen", status, product count, last updated; New category modal with name*) · **Brands** (name, status, product count). Search, Clear, Refresh. PDF extras (food-assistance flag, preparation flag, sub-categories) held (G-09).

## P15 Warehouse stock — PDF §09 + SCH warehouse_inventory / product_batches
- **Tabs:** **By product** (image, SKU, name, brand, size, on hand, reserved, damaged, in refillers' hands, in machines, total, low-stock flag, last updated) · **By batch** (product, batch no, mfg, expiry with Expiring tone, qty) · **Expiring soon** (≤ 30 days, [E] threshold) · **In transit / moving stock** (held by refillers; PDF "Moving Stock").
- **Context:** WarehouseSwitcher + product search; filters category, brand, low stock, expiring.
- **Actions:** **Adjust re-order level** (inline editable thresholds table + Save changes — maps to `products.low_stock_threshold`, G-10), **Adjust stock quantity** (→ P17 request), **Receive stock** (→ P16).

## P16 Stock in (receipts) — WF §3 step 2 + SCH stock_receipts
- **List:** receipt no, warehouse, source name, received at, items, accepted / damaged qty, status (draft / received / cancelled), received by. Filters: date, warehouse, status; search receipt no.
- **New receipt** (modal or page): warehouse*, source name, received at, notes; line items (product Combobox, batch no* — new or existing, mfg date, expiry date*, received qty*, accepted qty, damaged qty, unit cost optional); Save draft / Receive (stock goes up; ledger RECEIPT). Validation: accepted + damaged ≤ received; expiry after mfg.

## P17 Stock adjustments — SCH stock_adjustments (+ PDF "Adjust stock quantity")
- **Tabs:** Pending · Approved · Rejected · All. **Columns:** adjustment no, target (warehouse or machine slot), product, batch, change (±), reason (count_mismatch / damaged / expired / missing / other), requested by, approved by, dates, status.
- **New adjustment** modal: target type (warehouse / slot), product, batch, quantity change, reason*, note. **Approve / Reject** (ADM / WM, reject needs a note), with D9 motion.

## P18 Refiller stock — SCH refiller_inventory
- Per refiller: product, batch, qty on hand, oldest batch age; filters refiller / product. Actions: **Return to warehouse** (records RETURN), view related refill tasks. The Refiller role sees only their own stock.

## P19 Inventory ledger — SCH inventory_ledger (+ PDF Warehouse Activity)
- **Columns:** time, movement type (RECEIPT, ISSUE, REFILL, RETURN, SALE, DAMAGE, EXPIRED, MISSING, ADJUSTMENT, TEST_DISPENSE, REMOVED_FROM_MACHINE), product, batch, qty, from → to (warehouse / refiller / slot), balance after, reference link, user. Filters: date, movement type, product, warehouse, machine; Export CSV. Read-only.

## P20 Orders / transactions — PDF §07 + SCH orders / payments / dispense
- **Filters:** date range, machine, status (created … refunded), payment status, dispense result; **Search:** order no, UPI ref, payment id. **Columns:** date & time, order no, machine, items, total ₹, discount (MRP − price), status, payment status, dispense ratio (e.g. 2 / 3), expand chevron. Pagination, Export CSV.
- **Expanded row** (PDF): **Products** (name, qty, unit price, MRP, line total, item status, dispensed / failed / unknown qty, refund link) and **Payment** (attempts with Razorpay QR / order / payment IDs, UPI ref, amount, status, confirmed at, failure reason, reconciliation status), plus **Receipt**.
- **Receipt modal** (PDF): organisation, order no, date & time, items, total, Send receipt to email (input + send — **Simulated**), Download (PDF generated in the browser [E]), Close.
- **Order drawer** (row click): full timeline — cart → order → payment attempts → dispense events per unit → refunds.
- PDF "Cash orders" view is held (SCH excludes cash; G-02).

## P21 Refunds — PDF §07 + SCH refunds / dispense_events
- **Tabs:** All · **Review queue** (unknown dispense results awaiting a decision) · Failed.
- **Columns:** date, refund ID, order no, item, amount, reason (stuck / unknown_reviewed / manual / payment_after_expiry), trigger (auto / manual), status, initiated by, Razorpay refund ID. Expanded: QR / order / payment IDs, request and refund dates, failure reason, products with dispense results (PDF).
- **Review card** (queue): order, slot, machine, dispense event evidence, slot `stock_verified=false` note, actions **Refund** / **No refund** (note required) — W13. **Manual refund** button on orders (ADM only): amount ≤ paid − refunded, reason*; **Simulated** gateway call.

## P22 Payments & reconciliation — *(SCH payments, payment_events)*
- **Columns:** created, order no, attempt, amount, status, UPI ref, Razorpay payment ID, QR expires, confirmed, reconciliation (pending / matched / mismatch). **Tabs:** All · Mismatches · Failed. Row drawer: webhook events received (type, signature valid, processed result, raw payload viewer). Read-only in this phase (G-11).

## P23 Reports catalogue + report view — PDF §06
- **Catalogue:** category tabs (horizontal, chevrons) — **Sales** (12: by machine / product / location; by machine, product, location by days and by month; machine-wise product sales; net sales; machine-wise product sales qty) · **Machine** (2: machine movement tracking, machine data usage) · **Transactions & refunds** (product tax details, refund, transactions log, combined transactions log, COGS, machine-wise product tax details, transaction taxes log, refund taxes log) · **Refilling** (5: consolidated refilling, machine-wise refilling, machine-wise refilling all slots, stock replenishment details, planned vs actual refilling) · **Out of stock** (2: out-of-stock log, product out of stock). Search, collapsible sections, 3-column cards (title, description, **pin**, **Schedule**, **View**). Tax and COGS templates depend on G-12; loyalty and consumer feedback templates held (G-03, G-07).
- **Report view:** Back to overview, report tab strip, info tooltips, time zone Asia/Kolkata, conditional filters (Search by: None / Machine names-IDs-serial; Machines; Assigned user (PDF "Supervisor", G-13); Payment mode All / UPI; Date range from–to with time; template-specific filters such as Refilled by), validation messages ("At least one machine is required", "Please apply a filter to request the report"), **Request** (generates a preview table + chart from mock data) and **Export** (CSV real in browser; Excel / PDF **Simulated**).

## P24 Generated & scheduled reports — PDF §06
- **Generated:** report ID, type, payment, user, date range, added at, status (queued / ready / failed — simulated progress), actions (download, view). Pagination.
- **Scheduled:** schedule, report type, user, next trigger, added at, status, actions (three-dot Edit / Disable), Refresh. **Edit schedule** modal with accordion sections: Recipient email addresses (tags), Report filters, Manage column visibility and order; schedule type (Daily / Weekly / Monthly), file type (Excel / CSV / PDF), search by, user; Cancel / Update schedule. Email dispatch **Simulated**.

## P25 Warehouses — PDF §09 + SCH warehouses
- **List:** code, name, city, phone, machines, products, stock value, managers, status; search; Create warehouse modal (code*, name*, address, city, state, pincode, phone, status) — PDF "Default supplier" held (G-05); edit pencil. **Manager assignment** modal (user cards, selected area, Cancel / Apply). Warehouse drawer: stock summary, machines, managers, recent ledger.
- **Switch warehouse:** WarehouseSwitcher in the sidebar (search, ✓ on current, "Manage warehouses") — PDF `/switch` parity.

## P26 Users — PDF §10 + SCH users / access
- **Tabs by role** with counts: All · Administrators · Admins · Warehouse managers · Refillers (PDF role-tab pattern). **Search:** name / email. Cards (S contacts) or table toggle: name, email, phone, role chip, status, last login, access summary.
- **Add / edit user** (page or wide drawer): full name*, email*, phone, role*, status (active / inactive / blocked); Refillers: refiller code* + **Reset machine PIN** (shows a one-time PIN, **Simulated**), PIN lock status + unlock; **Access**: AccessAssignment (warehouses and / or machines with search, assigned-by history); sessions list with "Sign out" (SCH user_sessions). PDF fields with no schema data (designation, reporting manager, username, languages) are held (G-13).

## P27 Roles & permissions — PDF §10 + SCH roles / permissions
- Role cards (four system roles — not deletable — plus future custom roles, G-13): name, description, user count, View permissions, Assign users. **PermissionMatrix:** modules (Dashboard, Machines, Slots, Refill, Inventory, Products, Sales, Refunds, Reports, Users, Settings, App updates) × actions (view / create / edit / delete / special such as `refunds.initiate`, `slots.edit_price`), expandable tree, Save; Add role (if approved).

## P28 App updates (OTA) — *(SCH app_releases / rollouts / machine_app_updates)*
- **Releases:** version name / code, size, checksum, notes, status (draft / released / withdrawn), created; Upload release modal (APK picker — **Simulated** upload, notes).
- **Rollouts:** release, target (all / group / warehouse / machine), status (active / paused / completed / cancelled), started by / at, RolloutProgress (pending / downloading / installed / failed / rolled back counts); Pause / Resume / Cancel; per-machine status table. All **Simulated** progress.

## P29 System settings — *(SCH system_settings)*
- VerticalTabs: **Sales & cart** (max cart items, cart timeout seconds, QR expiry seconds) · **Support** (helpline number shown on every machine) · **Machines** (pairing PIN expiry, service code expiry — G-19) · **Alerts** (low-stock rule %, expiry warning days, offline after N minutes [E]). Dirty state, Save, audit note. Validation per field.

## P30 Audit log — *(SCH audit_logs)*
- Columns: time, actor (user or machine), action (e.g. `price.changed`, `refund.initiated`), entity, before → after (diff viewer), reason, IP, request ID. Filters: date, actor, action, entity type; Export. Read-only.

## P31 My profile — PDF §11 + SCH
- Identity card (avatar initials, role badge), basic details (full name*, email read-only, phone), **Reset password** (current / new / confirm — **Simulated**), notification preference [E], **Theme** (light / dark / system) and **Reduce motion** toggle, active sessions. Account menu: My profile, Switch warehouse, Keyboard shortcuts, Sign out.

---

## Held pages / features (not built until approved)

| PDF feature | Why held | Gap |
|---|---|---|
| Promotions, discounts, Vendekin points, loyalty point usage report | SCH "Not included now: Offers" | G-01 |
| Cash orders view | SCH excludes cash / offline sales | G-02 |
| Consumer feedback report | no feedback data in SCH | G-03 |
| Suppliers, purchase orders, Stock In / Stock Out / Issued / Returns sub-tabs (vNetra Manage Stock), default supplier | SCH "No suppliers or purchase orders" | G-05 |
| Service tickets, create service ticket | SCH "Not included now" | G-07 |
| Payouts | no payout / settlement data in SCH | G-11 |
| Release updates (What's new), Request a feature | no data in SCH; vendor-side feature | G-20 |
| Designations, Generate QR labels, payment gateways tab, customizations tab, Retrobox card, GSTIN / tax fields | no SCH equivalent or replaced by roles | G-08, G-09, G-12, G-13 |
| Ask Assistant / Today's Insights (Wendor AI-style) | destination unverified; AI is backend work | G-16, G-21 |
