# WORKFLOW_MAPPING.md — approved workflows → pages, actions, forms, navigation

Status: **PROPOSAL — awaiting approval.**
Sources: **WF** `VM_Project_Workflow.md` · **SCH** `VM_Database_Schema.md` (decisions and §11 "Which tables each flow touches") · **PDF** feature reference.
Every workflow runs against the **centralised mock data layer** (`src/data/`). Steps that would need the backend, hardware or a payment gateway are **Simulated** (shown with a `SimulatedBadge`; mock latency 300–900 ms; never presented as connected to a real system).

Legend: page IDs P-nn from `PAGE_DESIGN_MAPPING.md` · mock "tables" use the schema names so the API swap is one-to-one.

---

## W01 Sign in and role scoping — SCH roles / access
| Step | Page / control | Data effect (mock) | Result |
|---|---|---|---|
| 1 | P00 → pick a demo role or enter seeded credentials | `user_sessions` + current user | **Simulated** auth |
| 2 | App loads with the role's nav (permission matrix G-13) | — | hidden pages are not linked; direct URL → "No access" state |
| 3 | Data is filtered by `user_warehouse_access` + `user_machine_access` | selector layer | an Admin (client) sees only assigned machines |

## W02 Warehouse context switch — PDF §09
Sidebar WarehouseSwitcher → choose a warehouse (or "All warehouses" for Administrators) → context saved (localStorage) → the current page re-queries (skeleton M34, then counters animate M29) → breadcrumbs show the context.

## W03 Create a machine, set up slots, pair the screen — **WF §2 (primary)**
| # | WF step | Page / control | Form / validation | Mock effect | Next |
|---|---|---|---|---|---|
| 1 | Admin creates machine | P03 **Add machine** → P04 step 1 | name, code (unique), serial (unique), model, warehouse, location, groups, hours | `machines` (status `new`, connectivity `offline`) + `audit_logs` | step 2 |
| 2 | System creates pairing PIN | P04 success / P05 Device & pairing | — | `machine_pairing_codes` (status `active`, expires_at = now + setting, G-19) | PIN shown with countdown and copy (D6) |
| 3 | Admin sets up slots | P04 step 2 (from the model layout) or P05 Slots | capacity > 0, slot type | `machine_slots` from `model_layout_slots` | — |
| 4–5 | Technician enters PIN; backend validates | **Simulated**: dev "Simulate device pairing" panel on P05 (enter PIN → valid / wrong / expired) | wrong PIN increments `failed_attempts`; locked after N tries | `machine_devices` active, PIN `used` | — |
| 6 | Wrong / expired PIN | P05 shows "Expired — Generate new PIN" | — | PIN `expired` / `cancelled` | Generate new PIN |
| 7 | Screen downloads setup; machine Online | P05 header connectivity → **Online** (LiveDot pulse), config version acknowledged | — | `machines.connectivity = online`, `last_seen_at`, `machine_status_history` | Machine visible as Online in P03 |
**Device replaced:** P05 → Generate new PIN → old device revoked (`machine_devices.status = revoked`) → pair again (WF §2 note). The pairing PIN is separate from service access codes (W19).

## W04 Create multiple machines — PDF §02
P03 ▾ Create multiple → modal (count 1–50, model, warehouse, location, groups) → codes auto-generated → success toast + list flash → each machine `new` with its own PIN on its detail page.

## W05 Activate / suspend machines — PDF §02
Single: row menu or P05 actions → ConfirmDialog (reason* for suspend) → status `active` ↔ `out_of_service` → `machine_status_history` + audit → counts in the status tabs update (M29). Bulk: select rows → BulkBar Suspend / Activate, or ▾ "Suspend multiple" selection modal (search, select, Cancel / Save) → toast "3 machines suspended" with Undo. The **physical effect is simulated** (PDF: not proven).

## W06 Create a product (with images) — WF §3 step 1, WF §5
P12 Add product → P13 form → validation (name, SKU unique, category, MRP, selling price ≤ MRP) → ImageUpload checks type (JPG / PNG / WebP by content) and size ≤ 5 MB, shows a preview; first image becomes primary, and setting a new primary unsets the old one → Save → `products` (status active, **no stock yet**, WF) + `product_images` + `price_history` → back to P12 with the row flashed. *Real resize / storage is backend work; the prototype keeps a browser object URL — **Simulated**.*

## W07 Receive stock into a warehouse — WF §3 step 2, SCH "Receive stock"
P16 New receipt → lines (product, batch no + expiry, received / accepted / damaged) → Receive → `stock_receipts` + items → `product_batches` (created if new) → `warehouse_inventory` += accepted → `inventory_ledger RECEIPT` → P15 shows the new totals (P11 flash) and the batch in the "By batch" tab.

## W08 Assign products to slots and set prices — WF §3 step 3, SCH "Put a product in a slot"
P05 Slots → select a slot → SlotConfigPanel: product (one product per coil), capacity, **selling price ≤ product MRP** (inline error otherwise), visible, enabled → Save (draft) → **Publish changes** → `machine_slots` + `price_history` + `machine_config_versions` (version +1) + `machine_commands sync_config` (**Simulated**: pending → delivered → done, D7) + audit. **Price rule (WF):** existing orders keep their original price; only new orders use the new price (shown in the price history list).
**Copy planogram from machine:** source picker → overwrite warning → slots copied (products, capacity, price) → draft until published.

## W09 Refill a machine — WF §3 step 4, SCH §8 and "Refill a machine"
| # | Step | Page / control | Mock effect |
|---|---|---|---|
| 1 | Create task (dashboard) or task arrives from the machine (refiller signed in with ID + PIN) | P10 Create task (items suggested from low / empty slots) · machine-sourced tasks appear with "Started on machine" (**Simulated** feed) | `refill_tasks` (planned) + `refill_items` (planned_qty) |
| 2 | Issue stock | task drawer → **Issue** (qty per item / batch, oldest expiry first) | `warehouse_inventory` −, `refiller_inventory` +, ledger **ISSUE**, status `issued` |
| 3 | Start | drawer or board drag → In progress | status `in_progress`, `started_at` |
| 4 | Load | drawer → record loaded / returned / damaged / missing per item (RefillReconcileTable live check) | — |
| 5 | Complete | **Complete** enabled only when issued = loaded + returned + damaged + missing | `machine_slots.quantity_on_hand` +, `machine_slot_batches` +, ledger **REFILL**; leftovers to the warehouse, ledger **RETURN**; damaged / missing ledger rows; status `completed` |
| 6 | Screen updates | P05 Live inventory and sellable badges update; P11 history row | **Simulated** sync |
Board drag (D4) only allows forward transitions that pass validation (e.g. cannot drop on Completed while unbalanced; the card snaps back with a shake P13 and an explanatory toast).

## W10 Sell check — WF §3 step 5
A product shows on the screen only when **active ∧ assigned to a slot ∧ slot has stock** (and slot visible + enabled, from the schema). The dashboard surfaces this as a **"Sellable"** indicator per slot on P05 Slots / Live inventory, with a reason tooltip when it isn't sellable ("Product inactive", "No stock", "Slot disabled", "Hidden on kiosk"). Out-of-stock slots show "Out of stock".

## W11 Customer sale (observed, not operated) — SCH §9
Dashboard is read-only: a **simulated live feed** inserts orders into P20 / P01 (cart → order `awaiting_payment` → payment `captured` → dispense events → `completed`). KPIs and charts update via M29 / P11 (no entrance replay). Max 5 items per order (system setting).

## W12 Item stuck → automatic refund — SCH "Item stuck"
Simulated dispense `failed` → order item `stuck` → **refund auto** (`refunds` trigger auto, status pending → processed, **Simulated** Razorpay) → slot `consecutive_failures` +1 → at the threshold slot `blocked` → alert `slot_blocked` → visible in P02, P05 (red ring D3), P21. Reset slot failures in P05 Slots clears the counter (audit).

## W13 Result unknown → manual review — SCH "Result unknown"
Simulated dispense `unknown` → slot `stock_verified = false` (dashed warn ring) + alert `unknown_dispense` → P21 **Review queue** card → decision **Refund** (refund manual, reason `unknown_reviewed`) or **No refund** (note) → alert resolved → slot remains unverified until a refiller confirms stock (P05 Live inventory "Mark verified").

## W14 Manual refund — SCH refunds (Administrator)
P20 order drawer → **Refund** (permission `refunds.initiate`) → amount ≤ captured − already refunded, reason* → ConfirmDialog → refund `manual` pending → processed (**Simulated**) → order status `refunded` / `partially_completed` → audit.

## W15 Stock adjustment — SCH stock_adjustments ("need a reason and an approver")
Request from P15 (warehouse) or P05 Live inventory (slot) → P17 form (target, product, batch, ± qty, reason*) → status `pending` → approver (ADM / WM) **Approve** → balances change + ledger **ADJUSTMENT / DAMAGE / EXPIRED / MISSING** → or **Reject** (note) → toast with Undo.

## W16 Alert lifecycle — SCH alerts
Open → **Acknowledge** (acknowledged_by / at) → **Resolve** (resolution note) · **Assign** to a user · repeats of the same `dedupe_key` increase `occurrence_count` and `last_seen` instead of new rows (the list shows "×4") · bell count and ring (S17).

## W17 Set target temperature — SCH machines.target_temperature_c
P05 Overview / Information → TemperatureWidget → set target (range guard [E] 2–25 °C) → command `set_temperature` (**Simulated** lifecycle D7) → target saved with `set_by` → audit. The current reading changes only when the (simulated) machine reports.

## W18 Remote commands — SCH machine_commands (Wendor remote ops)
P05 Service → CommandPanel → choose command → confirm (test_dispense: pick a slot; ledger **TEST_DISPENSE**) → status pending → delivered → done / failed / expired (**Simulated**) → history row. Permission-gated; without permission, controls are disabled with the Wendor-style notice.

## W19 Service access codes — SCH service_access_codes / service_mode_sessions
P05 Service → Issue code (purpose service / kiosk_exit, optional user, expiry) → shows the code once (copy) → active list → Revoke. Sessions log lists refiller-PIN and access-code logins (simulated entries).

## W20 Device replacement — WF §2 note
= W03 regenerate path; confirms that the old device stops working (DeviceCard → revoked).

## W21 App update rollout — SCH "App update"
P28 Upload release (draft, **Simulated** file) → Release → New rollout (target all / group / warehouse / machine) → progress simulated over time (pending → downloading → installed, some failed) → Pause / Resume / Cancel → each machine's `app_version` updates on install (visible in P03 column and P05 Device).

## W22 User management and access — SCH users / access
P26 Add user → role → (Refiller) refiller code + **Reset PIN** (one-time display, **Simulated**) → AccessAssignment (warehouses and / or machines; history keeps removed rows) → Save → audit. Block user → sessions revoked. PIN lock → **Unlock**.

## W23 Roles & permissions — PDF §10, SCH permissions
P27 → View permissions (matrix) → toggle → Save → audit → the nav and PermissionGate update immediately for users of that role (demo via RoleSwitcher).

## W24 Reports — PDF §06
P23 catalogue → pick a template → set conditional filters → validation messages → **Request** → appears in P24 Generated (queued → ready, **Simulated**) → download (CSV real; PDF / Excel **Simulated**) · **Schedule** → modal (recipients, filters, columns, cadence, file type) → P24 Scheduled → Edit / Disable.

## W25 Price change — WF §3 note, SCH price_history
P13 (MRP / default price) or P05 slot price → validation (slot price ≤ MRP; when the MRP drops below existing slot prices, warn and list the affected slots) → `price_history` row → publish (W08). Orders keep their original prices.

## W26 Expiry handling — SCH batches / alerts `expiry_near`
P15 Expiring soon tab and alerts → action **Remove from machine / write off** → adjustment (reason expired, W15) → ledger EXPIRED / REMOVED_FROM_MACHINE.

## W27 System settings — SCH system_settings
P29 edit → validate → Save → audit → values used by the simulations (cart max, QR expiry, PIN expiry, helpline shown in the machine preview).

## W28 Profile and password — PDF §11
P31 edit details → Save; Reset password (validation only, **Simulated**); theme and reduced-motion preferences apply instantly (S18).

## W29 Payment reconciliation — SCH payments.reconciliation_status
P22 Mismatches tab → drawer with webhook events → mark reviewed (note) [E]; refund_failed / payment_mismatch alerts link here. Read-only otherwise (G-11).

---

## Cross-page navigation map (key destinations)
| From | Action | To |
|---|---|---|
| Dashboard KPI "Machines" | click | P03 (status filter) |
| Dashboard "View machine failures" | click | P02 (types slot_blocked, unknown_dispense) |
| Dashboard Top machine row | click | P05 overview |
| Dashboard Top product row | click | P12 → product drawer |
| Dashboard Refills due | click | P10 board filtered today |
| Alert drawer "Open slot" | click | P05 Slots with the slot selected |
| Alert "Create refill task" | click | P10 Create task pre-filled |
| Machine row actions | menu | P05 tabs / P10 create / P11 filtered / P20 filtered |
| Order item dispense "unknown" | click | P21 review card |
| Product drawer "Where it's stocked" | click | P15 filtered / P05 Slots |
| Command palette | ↵ | any page or record |
| Notification item | click | P02 alert drawer or the record |
