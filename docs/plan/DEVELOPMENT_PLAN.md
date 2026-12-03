# DEVELOPMENT_PLAN.md — frontend development sequence

Status: **PROPOSAL — awaiting approval.** No application code is written until this plan and REQUIREMENT_GAPS.md are approved.

## 1. Principles
- Feature documents decide **what**; workflow documents decide **how**; template specs decide **how it looks and moves**.
- Every control works against centralised mock data; nothing is decorative.
- One design language: tokens → primitives → components → pages. Pages never hard-code colours, spacing or timings.
- Backend-dependent effects are simulated and labelled.
- Keep dependencies minimal: platform features first, a library only where it saves substantial, error-prone code.

## 2. Architecture

```
vendtech24-dashboard/            (new app folder in this repo: /app)
├─ index.html
├─ src/
│  ├─ main.tsx · App.tsx · routes.tsx          # React Router 7 route table, lazy pages
│  ├─ styles/  tokens.css · base.css · utilities.css
│  ├─ motion/  tokens.ts · reduced.ts · primitives.ts · hooks.ts   # MASTER_ANIMATIONS P/S/M/C IDs
│  ├─ lib/     format.ts (₹ paise, en-IN, Asia/Kolkata) · csv.ts · validate.ts · storage.ts · permissions.ts
│  ├─ data/                                    # mock backend — the ONLY place data lives
│  │  ├─ schema.ts        # TS types mirroring SCH tables (snake_case fields, *_paise, ISO UTC)
│  │  ├─ seed/            # deterministic seeded generators (warehouses, machines, slots, products, orders…)
│  │  ├─ db.ts            # in-memory tables + localStorage persistence + "Reset demo data"
│  │  ├─ api.ts           # async service functions shaped like future endpoints (latency 300–900 ms, error injection)
│  │  ├─ simulate.ts      # live feed, command lifecycles, pairing, rollouts (all flagged Simulated)
│  │  └─ selectors.ts     # role / warehouse scoping, KPI calculations (G-14 formulas)
│  ├─ state/   session.tsx (user, role, warehouse context) · ui.tsx (theme, motion, sidebar) · overlays.tsx · toasts.tsx
│  ├─ components/ layout · ui · forms · data · charts · overlays · feedback · domain   (MASTER_COMPONENTS)
│  └─ pages/   one folder per P-nn (PAGE_DESIGN_MAPPING)
└─ tests/      Playwright smoke + visual checks; small unit tests for format / selectors / validation
```

**Data contract:** pages call only `api.*` (e.g. `api.machines.list(params)`, `api.refills.complete(id, items)`). When the real backend is ready, `api.ts` is re-implemented with `fetch`; components don't change (G-31). Data fetching uses a tiny `useQuery`-style hook (cache key + loading / error / refetch) instead of a library [rung: few lines].

## 3. Dependencies (proposal)

| Package | Why | Alternative rejected |
|---|---|---|
| `react`, `react-dom` 19, `vite`, `typescript` | required stack | — |
| `react-router` 7 | nested routes, lazy pages, URL-driven tabs / drawers | hand-rolled router (both templates did, but URL-driven tabs, drawers and guards are cheaper with the library) |
| `gsap`, `@gsap/react` | template motion parity (both templates use GSAP 3.15), Flip for FLIP lists | Framer Motion (can't reproduce the measured eases and clip-path indicator cheaply) |
| `lucide-react` | icon set matching both templates' line icons | custom SVG set |
| `three` (added 3 Dec 2026, approved by the client) | WebGL preloader: modelled vending machine, the company's real can models (.glb), environment lighting; lazy chunk (~165 kB gzip) loaded only on capable devices | CSS-3D planes (kept as the instant first frame and the fallback; flat cans, no real 3D drop) |
| `@fontsource-variable/plus-jakarta-sans` | self-hosted variable font (true 650 weight) | Google Fonts CDN |
| *(dev)* `@playwright/test`, `vitest` | smoke, visual and unit checks | — |

Not added: UI kits, chart libraries (charts are custom SVG, as in both templates), table libraries (sorting, paging and selection are about 150 lines), form libraries (native constraint validation + small helper), date libraries (`Intl` + small helpers), state libraries (React context + reducers), drag-and-drop libraries (Pointer Events + GSAP, as Sprig does; keyboard alternative via action menus).

## 4. Phases (after approval)

| Phase | Scope | Depends on | Deliverables | Done when |
|---|---|---|---|---|
| **0. Setup** | Vite + TS app in `/app`, lint / format, base routes, CI-free scripts | approval | running empty app, README | `npm run dev` / `build` pass |
| **1. Design & motion system** | tokens.css (light + dark), base styles, typography, `motion/` primitives P1–P16 + reduced-motion, theme switch S18 | 0 | **Living style guide page** `/__styleguide` showing every token, primitive and motion with replay buttons | each MASTER_ANIMATIONS primitive is demonstrable and matches the template timings |
| **2. App shell** | AppShell, Sidebar (groups, pill, rail, off-canvas), TopBar (breadcrumbs, search → CommandPalette, AlertBell), WarehouseSwitcher, PageHeader, route transitions S5–S7, intro S1–S4, PhoneTabBar, session / role context, P00 sign-in | 1 | navigable shell with placeholder pages for all P-nn | every nav item routes; rail / mobile / keyboard work |
| **3. Shared components** | ui, forms (incl. DateRangePicker, Combobox, ImageUpload, FormWizard), data (DataTable + ColumnConfigurator + BulkBar + Pagination), charts (Bar, Line, Donut, Grouped, Segment, Sparkline, Map, Gantt, Heatmap), overlays (Popover, Modal, Drawer, Toast, Confirm), Skeleton / Empty / Error states; **mock data layer** (`data/`) | 2 | style-guide sections for each component, with all states | each component has its states demo + a11y checks |
| **4. Representative modules** | **P01 Dashboard** and **P03 / P04 / P05 Machines** (fleet, add wizard, full detail with slots, live inventory, service, pairing) | 3 | two complete modules with workflows W02–W05, W08, W10, W17–W20 | review checkpoint with you (look, motion, behaviour) **before** Phase 5 |
| **5. Remaining pages** | P02, P06–P31 in this order: Inventory (P12–P19) → Refills (P10–P11) → Sales (P20–P22) → Alerts (P02) → Reports (P23–P24) → Warehouses (P25) → Admin (P26–P30) → Profile (P31) → Machine sub-pages (P06–P09) | 4 | all pages | every PAGE_DESIGN_MAPPING feature ticked |
| **6. Workflows & simulations** | complete W01–W29 end to end (cross-page effects, ledger, audit, live feed, command / pairing / rollout simulations, undo) | 5 | workflow demo checklist | each workflow passes its scripted run |
| **7. Animation refinement & QA** | frame-compare against the template filmstrips, 60 fps checks, reduced motion, responsive (1440 / 1280 / 1024 / 900 / 768 / 390), keyboard and screen-reader pass, contrast audit, Playwright smoke + screenshots | 6 | QA report, screenshot set, fixes | no P1 / P2 issues open |

Checkpoints: end of Phase 1 (style guide), Phase 2 (shell), **Phase 4 (representative modules — main design approval)**, Phase 7 (final). Progress is tracked in `DEVELOPMENT_PROGRESS.md`.

## 5. Mock data plan
Seeded generator (fixed seed, so screenshots are reproducible) producing schema-shaped rows: warehouses (3), locations (12), machine models (3, with layouts), machines (48 across statuses), slots (per layout, ~40 per machine), products (80) with batches and images (generated placeholder product art in the same style — no stock photos), brands / categories, users (30 across 4 roles) with access rows, ~90 days of orders / payments / dispense events with realistic hourly and weekday patterns, refunds (auto + manual + review queue), refill tasks across all states, receipts, adjustments, ledger, alerts with dedupe counts, commands, rollouts, audit logs. "Reset demo data" restores the seed. Error injection (≈ 3 %, toggle) exercises error states.

## 6. Quality gates per page
Feature checklist ticked against PAGE_DESIGN_MAPPING · loading / empty / error states · role scoping · keyboard path · reduced motion · phone layout · no hard-coded tokens · motion uses `motion/` IDs only · Simulated items labelled.

## 7. Risks
| Risk | Mitigation |
|---|---|
| Large scope (31 pages) | Representative-module checkpoint (Phase 4) before scaling; shared components first |
| Requirement ambiguity (competitor-derived features) | REQUIREMENT_GAPS defaults; held features stay out until approved |
| Motion cost on low-end devices | transform / opacity only, capped staggers, visible-rows-only animation, reduced-motion path |
| Branding change later | tokens-only theming; no colour literals in components |
| Backend contract drift | schema-shaped mock types; single `api.ts` boundary |
