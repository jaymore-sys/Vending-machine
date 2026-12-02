# DEVELOPMENT_PROGRESS.md

## Current status: **Prototype built and deployed — ready for review** (2 Dec 2026)

| Phase | Status | Notes |
|---|---|---|
| Template analysis (Kovra, Sprig) | ✅ done | `docs/vendtech24-spec/`, `docs/sprig-spec/` |
| Requirements review (PDF, schema, workflow) | ✅ done | copies + markdown in `docs/requirements/` |
| Initial plan (design, motion, components, pages, workflows, plan, gaps) | ✅ done | `docs/plan/` |
| **Approval of plan + REQUIREMENT_GAPS decisions** | ✅ approved | all defaults accepted; "finish in one phase" |
| 0. Setup | ✅ done | `app/` — React 19, Vite 8, TypeScript, react-router (hash), GSAP, lucide|
| 1. Design & motion system | ✅ done | `src/styles/tokens.css`, `app.css`, `src/motion/`|
| 2. App shell | ✅ done | sidebar (rail, groups, sliding pill), top bar, ⌘K palette, notifications, shortcuts, phone tab bar|
| 3. Shared components + mock data | ✅ done | `src/components/` (ui, forms, table, charts, overlays, layout); `src/data/` (seed, api)|
| 4. Dashboard + Machines (checkpoint) | ✅ done | checkpoint skipped by request (one phase)|
| 5. Remaining pages | ✅ done | P00–P31 + `/__styleguide`|
| 6. Workflows & simulations | ✅ done | pairing, commands, refills, receipts, adjustments, refunds, OTA, reports, 30 s live sales|
| 7. Animation refinement & QA | ✅ first pass | Playwright sweep of every route (4 roles, 1440 / 1024 / 768 / 390), workflow script, 0 console errors|

## Coverage summary of the plan
- 32 screens planned (P00–P31) + global shell overlays.
- 29 workflows mapped (W01–W29).
- ~95 numbered animation specs (16 primitives, 19 shell, 39 component incl. variants, 10 chart, 12 domain) + 9 page choreographies.
- 9 PDF feature groups held pending approval (scope conflicts with the schema).

## Log
- **2 Dec 2026** — Read the three requirement documents and both template specs; produced the planning set. No application code written (per rule 1).
- **2 Dec 2026** — Hostinger auto-deploy connected: branch `claude/adoring-planck-4p9n6e` → `magnetic-darkblue-hedgehog-42.hostingersite.com` (static, document root). Added a root `.htaccess` (blocks `docs/`, `downloads/`, `app/`, `.md/.pdf/.docx/.zip/...`) and a placeholder `index.html`; verified 404 / 403 on internal paths. **Phase 0 action (needs approval):** switch the site to a Node.js build deploy (Vite, root `app/`, output `dist/`) so only the compiled dashboard is served.
- **2 Dec 2026** — Plan approved ("finish in one phase"). Built the whole prototype in `app/`:
  - 32 screens (P00–P31) across 13 lazy-loaded page modules, role-scoped for Administrator, Admin (client), Warehouse manager and Refiller.
  - Workflows run against the in-memory mock API with simulated latency: add machine → pairing PIN → simulated device pairing; planogram edit → publish config + sync command; live inventory → refill or adjustment request; refill plan → issue (FEFO) → start → reconcile → complete; stock receipts; adjustments approve / reject; manual refund and unknown-dispense review; report request / export / schedule; OTA upload and rollout; users, roles matrix, settings, audit.
  - QA: `tsc -b` + `vite build` clean; Playwright sweep of every route with no console errors; end-to-end workflow script passes. Fixed overlay layering (dropdowns, tooltips, palette and toasts now work above open dialogs).
  - Deploy: Node.js build deploy failed (API can't reach the GitHub installation), so `npm run site` publishes the build to the repo root for the existing static auto-deploy. New assumptions E-9 … E-18 in REQUIREMENT_GAPS.
  - Known limits: copy strings not yet extracted for i18n; main bundle ~650 kB (207 kB gzip) because the demo seed and GSAP load up front; mock data resets on reload.
