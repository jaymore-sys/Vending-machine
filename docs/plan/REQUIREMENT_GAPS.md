# REQUIREMENT_GAPS.md — missing references, conflicts, assumptions, decisions needing approval

Status: **open — please answer before Phase 1.** Each item has a **recommendation**, which is the default I'll use if you approve the plan without changes. Reply with item numbers to override, e.g. "G-04: B, G-22: ember".

Sources: **PDF** feature reference (competitor-derived; its own "Unverified / Inferred" labels are respected) · **SCH** database schema v1 · **WF** project workflow · **K / S** template specs.

---

## A. Scope conflicts (PDF features vs schema "Not included now")

| ID | Item | Conflict | Options | Recommendation |
|---|---|---|---|---|
| G-01 | Promotions, discounts, Vendekin points, loyalty-points report | PDF §10 shows them; SCH: "Not included now: Offers" | A hold · B build UI only with mock data | **A — hold.** Add later as new tables (SCH §12) |
| G-02 | Cash orders view | PDF §07; SCH excludes cash / offline sales, payments are UPI only | A hold · B build empty view | **A — hold** |
| G-03 | Consumer feedback report | PDF §06; no feedback data in SCH | A hold · B mock | **A — hold** |
| G-05 | Suppliers, purchase orders, default supplier, Stock In / Out / Issued / Returns sub-tabs | PDF §09; SCH: "No suppliers or purchase orders"; WF uses a simple **Stock In** | A hold, keep the simple receipt (P16) · B build PO UI | **A — hold**; P16 covers WF §3 step 2 |
| G-07 | Service tickets | PDF §11; SCH "Not included now" | A hold · B mock | **A — hold**; alerts (P02) cover machine problems |
| G-11 | Payouts (settlement) | PDF §11 shows only empty states; SCH has no payout table | A hold · B read-only mock | **A — hold**; P22 shows payment reconciliation from SCH |
| G-20 | Release updates (What's new), Request a feature | PDF §11; vendor-facing; SCH has only machine app releases | A hold · B static changelog page | **A — hold** (P28 covers machine app releases) |

## B. Label, status and field conflicts

| ID | Item | Conflict | Recommendation |
|---|---|---|---|
| G-04 | **Machine status tabs** | vNetra: All / Active / Inactive / Uplifted / Blocked · Wendor: All / Running / Offline / Not Activated · SCH: status `new, active, maintenance, out_of_service, retired` + connectivity `online, offline` | **Use the schema values** as tabs (All, Active, New, Maintenance, Out of service, Retired) plus Online / Offline chips. "Suspend" maps to `out_of_service`. Confirm the mapping for "Uplifted" and "Blocked" |
| G-06 | **Wendor "Update Inventory" (direct slot quantity edits, required "Select Stock Location")** | SCH: stock path is warehouse → refiller → slot; manual slot corrections need a reason and approver | Live-inventory edits create **either** a dashboard refill (stock location = warehouse or refiller → ledger ISSUE / REFILL) **or** an adjustment request (reason + approval). Please confirm which roles may load directly from the dashboard |
| G-08 | vNetra machine fields: custom QR code, area code, tag ID, Retrobox / Bluetooth / MAC, payment gateway tab, customizations tab (category sorting, browser access URL, display mode), GSTIN, par level, operator convenience fees, mandatory expiry during refill, inventory check | Not in SCH | **Hold.** Show only schema fields. Tell us which of these VendTech24 needs |
| G-09 | Product fields: HSN, tax / price without tax, sub-categories, variants, "add to supplier offering", food icon, preparation flag, food-assistance flag | Not in SCH (brand, category, size, uom, barcode, shelf life, MRP, default price, popular, threshold only) | **Schema fields only**; hold the rest |
| G-10 | "Adjust re-order level" (per warehouse in vNetra) | SCH has `products.low_stock_threshold` (global, per product) | Edit the **product-level threshold** from P15; per-warehouse levels need a schema change |
| G-12 | Tax and COGS report templates (product tax details, tax logs, COGS) | No tax rates in SCH; COGS needs unit cost (only optional `unit_cost_paise` on receipts / ledger) | Show the templates as **"Requires tax setup"** (disabled with a tooltip); COGS computed from receipt unit cost where present |
| G-13 | **Roles, permissions and user fields** | PDF has designations, supervisor, reporting manager, username, languages, custom roles; SCH has 4 fixed roles + permissions; "supervisor" appears in filters and reports | Use the **4 SCH roles**; "Supervisor" filters become **"Assigned user"**; hold designations, reporting manager, username and languages; custom roles UI shown but disabled ("later") |
| G-19 | **Pairing PIN expiry** | WF: "expires after a set time (for example 24 hours)"; SCH: "Expires after a few minutes" | Configurable in P29; **default 24 h** (WF), with a note |
| G-25 | vNetra "Generate QR labels" (machine QR series) | SCH has `machine_code` but no QR label entity; payment QR is per order | **Hold**; if needed, a printable label (code + QR of machine_code) is small to add |

## C. Missing references and undefined behaviour

| ID | Item | Gap | Assumption / recommendation |
|---|---|---|---|
| G-14 | KPI formulas (PDF verification note: inconsistent date scopes) | Sales, ADOV, ADPV, revenue per transaction, success rate are not defined | Proposed: **Total sales** = Σ captured payments − processed refunds in range; **Transactions** = completed + partially completed orders; **Avg order value** = sales / transactions; **Avg daily product value** = sales / units sold / days [A]; **Revenue per transaction** = same as AOV (merge?) [A]; **Success rate** = successful dispense units / attempted units. One date scope for every widget |
| G-15 | Wendor "Show Filters" on Overview | options never captured | Warehouse, machine group, location filters |
| G-16 | Wendor "Today's Insights" | destination unverified | Insights drawer with rule-based observations from mock data (low stock, offline > 1 h, expiring batches, best and worst machine). Approve, or hold |
| G-17 | Top payment methods | SCH supports UPI only | Show the UPI share and "Other methods not enabled" |
| G-18 | **Map view** (SCH "for the map view") | no map provider or base geometry chosen | **Self-contained India dotted SVG map** (public-domain Natural Earth outline, pre-rendered dots) — no map API, no keys. A street-level map (Leaflet + OSM) can come later |
| G-21 | AI assistant (Wendor "Ask Assistant", Sprig Ask AI panel) | AI is backend / LLM work; feature unverified in PDF | **Hold.** If wanted, a UI-only panel with canned answers can be built and clearly marked Simulated |
| G-30 | **Figma screens** listed in WF §1 "Agree the design" | not supplied | These planning docs + the template references act as the design source. Share Figma if it exists |
| G-31 | **API list** (WF §1) | not supplied | Mock services follow the **schema column names**, money in paise, UTC timestamps (SCH conventions), behind one `src/data/api.ts` interface so endpoints can be swapped |
| G-32 | Template source code ("any authorized source code") | none supplied; both templates are licensed commercial products ("All rights reserved") | **Re-implement from our measured specs only.** No template code, assets, icons, names or copy are copied. If you buy the licences, tell us and we can consult the source for exact parity |
| G-33 | Notification channels (email / SMS / push) for alerts | not specified | In-app only (bell + Alerts page) |
| G-34 | Languages / i18n | vNetra shows "Select languages" | **English only**, but strings are kept in one place so i18n can be added |
| G-35 | Mock data volume | not specified | 3 warehouses, 12 locations (5 types), 48 machines (3 models), 80 products, 12 categories, 25 brands, 30 users, ~6,000 orders over 90 days, ~150 refill tasks, ~120 alerts — enough for pagination, charts and filters |
| G-36 | Live data refresh | not specified | Simulated polling every 30 s on Dashboard, Alerts and Machine detail (toggleable); no WebSockets |

## D. Design decisions needing approval

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| G-22 | **Default theme and temporary accent** | Light pine / lime (Sprig) · Dark ember (Kovra) · Light ember | **Light default + dark available; pine / lime temporary accent** (MASTER_DESIGN §2) |
| G-23 | **Font** | Plus Jakarta Sans · Urbanist · Inter | **Plus Jakarta Sans Variable** (self-hosted) |
| G-24 | **Scroll-based effects** | Neither template has scroll-reveal (verified). Brief lists "scroll-based effects" | Only top-bar elevation on scroll and phone tab-bar hide. No scroll-reveal on data pages (it delays information) |
| G-26 | Language | JS · **TypeScript** | **TypeScript** (shapes match the schema; safer API swap) |
| G-27 | Router / libraries | see DEVELOPMENT_PLAN §3 | React Router 7, gsap + @gsap/react, lucide-react, @fontsource-variable/plus-jakarta-sans. Custom tables, charts and forms (no heavy UI kit) |
| G-28 | Locale | — | `en-IN` numbers (lakh / crore grouping), ₹, **Asia/Kolkata** times, dates "24 Nov 2026" |
| G-29 | Refiller experience | Refillers use the dashboard on phones? | **Yes:** phone tab bar (Home, Tasks, Machines, Stock, Menu) for the Refiller role, plus a mobile-first task drawer |
| G-37 | Demo role switcher | needed to show role scoping | Visible in dev builds only (top-bar menu "View as…") |
| G-38 | "Reduce motion" user toggle | brief requires reduced-motion accessibility | Follow the OS setting + a Profile toggle |
| G-39 | Preview hosting | not specified | Local `npm run dev`; optionally deploy a static preview build to your Hostinger site later (needs your go-ahead) |

## E. Assumptions recorded (no approval needed unless you disagree)
1. Money is stored and passed in **paise** (integers), formatted only at display time (SCH).
2. Times are stored as UTC ISO strings in mock data and shown in Asia/Kolkata (SCH + PDF).
3. "Machine ID" in the PDF = `machine_code` (e.g. VM-0142); "Asset code" = `serial_number`.
4. "Coil", "slot" and "tray position" all mean `machine_slots`; the UI says **Slot** (with "coil" in help text).
5. Every action that needs a real device, email or payment gateway is marked Simulated and never claims real effect.
6. Records are never hard-deleted; "delete" means **deactivate** (SCH convention).
7. Audit entries are generated for every create / update in the mock layer (SCH audit_logs).
8. Unknown competitor destinations (PDF "Unverified") are not invented; where a destination is needed, the chosen behaviour is written down here.
9. **Refiller home ("My day", `/my-day`)**: the Dashboard is not available to Refillers (site map), so the phone tab bar's Home (G-29) opens a small page with today's visits, stock in hand and machines needing attention.
10. **Revenue per transaction** is merged into Avg order value (G-14 "same as AOV"); the KPI note says so.
11. **Live-inventory decreases** become pending adjustment requests; increases need a stock location and are recorded as a completed dashboard refill (G-06).
12. **Config history diff** is rebuilt from the audit trail of slot changes between versions (the schema keeps no full snapshot).
13. **Receipt "Download PDF"** opens the browser print dialog (save as PDF); email sending is simulated.
14. **Bulk product upload** validates a CSV in the browser and imports valid rows into the mock data; upload history lasts for the browser session.
15. **Pinned reports** are a per-browser convenience (localStorage), not shared between users.
16. **Copy text** lives in the page components (English only). Status labels and navigation are centralised; full string extraction for i18n (G-34) is left for when a second language is approved.
17. **Data starts empty and is saved in the browser** (decision 2 Dec 2026, replaces G-35 sample volumes): only setup lists ship — roles, permissions, system settings, three generic machine models, product categories — plus one Administrator (`admin@vendtech24.in`, any 6+ character password). Everything you create is stored in this browser's localStorage; System settings → *Reset all data* returns to the empty setup. Product images are downscaled to ≤ 640 px so they fit browser storage.
18. **Hosting**: the Hostinger API could not start a Node.js build (GitHub installation not reachable from the API), so the compiled app is published as static files at the repo root (`index.html` + `assets/`, generated by `npm run site` in `app/`) and served by the existing static auto-deploy.
19. **Simulated sale** (machine → Service tab): with no real machines sending orders, a tester can create a paid UPI order from one slot and choose the dispense result (success / stuck / unknown) to exercise stock, auto refunds, the review queue, alerts and reports. Labelled Simulated. The earlier automatic 30-second fake sales were removed; only user-started OTA rollouts still progress in the background.
20. **Alerts are raised by events** (low stock after a sale, slot blocked after N stuck dispenses, unknown dispense), de-duplicated by key, instead of being pre-generated.
21. **Get started checklist** on the Administrator dashboard while the account is being set up (warehouse → location → products → stock in → machine → pairing → slots and load → team). It can be dismissed.
22. **Branding and product imagery (3 Dec 2026):** the client supplied the Valencia Nutrition logo; it replaces the temporary "VT" mark in the sidebar and sign-in page and is the logo of the preloader. Preloader cans (BooTea, Ginger Ale, Lime Leezure, Roar Classic) are the company's own cut-outs from drinkvalencia.com, trimmed and resized to 280 px. Brand colours in the dashboard are still the temporary pine / lime.
23. **WebGL preloader (3 Dec 2026):** on devices with WebGL2 and at least 4 GB / 4 cores (where the browser reports them) the preloader is a three.js scene using the five can models published on drinkvalencia.com (re-compressed from 27 MB to 0.93 MB: textures 1024 px WebP, quantised geometry). Other devices, failures, or models not ready within ~5 s get the CSS-3D machine; reduced motion gets no show. `?boot=css` forces the CSS version, `?boot-t=<seconds>` holds the WebGL show at a moment (QA). The logo used in the preloader is a 2× (960 px) Lanczos upscale of the supplied 480 px file — a vector or larger master from the client would make it sharper still.
24. **Preloader story (3 Dec 2026):** the machine code (VM-0001), product (Roar), price ₹40 and the UPI payment shown in the preloader are illustrative brand animation, not data from the account; nothing is recorded. The show can be skipped with a click, tap or key press.
25. **Vending-machine model (4 Dec 2026):** the client supplied a Valencia Nutrition vending-machine model (30 MB GLB: 6 shelves × 5 slots × 3 deep of real products, crown sign, touchscreen, PUSH flap). It replaces the hand-modelled machine and the five can models in the WebGL preloader. Compressed to 1.6 MB: textures 1024 px WebP, quantised geometry, and the coil wire simplified (622k → 16k vertices; normals rebuilt at load). The crown sign shows our supplied logo file (so the cut to the page logo is exact); the touchscreen keeps the model's menu and is redrawn for the story (Roar selected → UPI QR → paid). Client feedback 4 Dec 2026: the 12.6 s version was too long, so the antenna and the drop/collect sequence were removed; then, on request, the can drop came back as one short beat (no PUSH-flap reveal): the show is now ~6.9 s (power on → select and pay → Roar drops → fly to the logo) and can be skipped at any moment.
26. **Roles page — no Add role button (4 Dec 2026):** the disabled "Add role" button was removed on client feedback ("why add role if it's not opening"). Custom roles stay held (only the four built-in roles are approved); the button comes back with the feature if it is approved.
27. **Live database, Parts 3–7 (15 Dec 2026):** decisions made while connecting the screens.
    - Machine model "kind" (cold / snack / combo) is not stored by the API, so the field was removed from the Models screen.
    - Refill "issue" sends the planned quantities; the API has no per-item issue override, so issue quantities are shown, not edited.
    - The free-text reason on a manual refund, and the note on a stock adjustment, are not stored (refund `reason` is an enum; the API accepts but drops `note`). Backend team asked.
    - Test sales and "simulate pairing" were removed: orders come from machines, pairing happens on the tablet. A pairing PIN (8 digits) is shown only in the tab that made it.
    - Location coordinates are optional (no default point); sites without coordinates are not drawn on the map.
    - Still demo data (Parts 8–9 not published): alerts, machine errors, service codes, app updates, system settings, audit log, generated / scheduled reports.
    - Loading: every collection is read after sign-in (about 50 calls, several per machine). The API speaks HTTP/1.1 only, so browsers send 6 at a time; enabling HTTP/2 on the server and per-page loading become worthwhile as the fleet grows.
28. **API Parts 1–8 complete document (17 Dec 2026):** model layout `slot_no` is the motor number on the board; a double-coil slot is listed by its first motor and the second is omitted. The model editor numbers motors tray by tray (up to 20 per tray), has a per-tray "Double coil" switch and imports a layout JSON. Base model "Base 6-tray" (6 trays, 60 motors, 45 slots) created from Base_Model_Layout.json with the file's placeholder capacity 10 per coil: set real capacities before adding machines. "Set temperature" and "Upload logs" are disabled (the tablet app answers them with "failed" for now). Alerts, machine status and sales refresh every 60 s while the tab is visible until the admin WebSocket is published; order item detail is kept for the newest 200 orders. Alert "read" is a per-browser flag (the API has none). Still demo: app updates, system settings, audit log, report history (Part 9).
29. **Client operators (18 Dec 2026):** other operators get the built-in Admin role only (Administrator stays with Valencia). The API keeps their warehouses, machines, locations, groups, stock, refills, sales and alerts private; products, brands, categories and machine models are shared by all accounts. Clients can't add machines, products, users, stock or refill tasks, so Valencia's team sets those up for them. Full separation per operator (own catalogue, own users, own Razorpay account) needs a backend change.
30. **API Parts 1–9 document (18 Dec 2026):** live updates come from the admin WebSocket (Part 5): each event re-reads the collection it is about (debounced ~1 s); after every reconnect alerts, machines, sales and refills are re-read; alerts are also re-read every 5 minutes as a backup; the access token is renewed a minute before it expires while the dashboard is open and sent on the socket. App releases (Part 9) are live: upload (draft) → roll out to a machine, group, warehouse or all → per-machine pending / installed / failed; withdraw; cancel rollout. Pause / resume of a rollout and "rolled back" from the prototype don't exist in the API and were removed. The machine page shows the running app version (no per-machine update history in the API). Still demo: system settings, audit log, home-page summary, reports history.
