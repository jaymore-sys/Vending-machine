# DEVELOPMENT_PROGRESS.md

## Current status: **Prototype deployed — empty start, data saved in the browser** (2 Dec 2026)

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
- **2 Dec 2026** — Removed all generated sample data (user decision: start empty, keep my input). Only setup lists and one Administrator ship; data persists in localStorage with a reset in System settings. Added a Get started checklist, a labelled "Simulate a sale" action and event-driven alerts (E-17, E-19 … E-21). Login now takes any saved account instead of demo role cards.
  - UI audit and fixes: sidebar menu now scrolls on its own with the account card pinned and the active item kept in view (fixed menu items squashing in the 1024 rail); filter-bar controls unified at 38 px; Reports category switcher scrolls on phones; KPI cards top-aligned; empty states no longer show 0 % deltas, flat sparklines or a 100 % donut; gap codes (G-xx) and schema wording removed from on-screen text; singular / plural counts.
  - Loading and motion: boot screen while the app loads; page code prefetched when idle so pages open without a skeleton flash; page entrance runs when the page itself mounts (not on the loading placeholder); route progress bar; first page after sign-in waits for the shell intro; sidebar marker re-measured after the intro.
  - Checks: type check and build clean; error sweep of every page with empty data at 1440 / 1024 / 768 / 390; size and overflow audit clean; first-run walkthrough (warehouse → … → simulated sale → reload) passes and data survives reload.
- **3 Dec 2026** — Replaced the plain boot screen with a CSS-only vending-machine preloader in `app/index.html` (keypad lights, product pushed off its coil and dropped into the tray, glass shine, float). It follows light / dark theme and reduced motion. On the first load of a browser session it plays one full cycle (~2.4 s from page start) before the app mounts, then fades out into the shell intro; later reloads skip the wait.
- **3 Dec 2026** — Preloader rebuilt as a true CSS-3D vending machine (front, sides, top, back, floor; `preserve-3d`): flies in from depth with a spin, sways to show its side and top, vends a product, with coins and products orbiting in 3D and pulsing floor rings. Exit is a camera dive through the glass while the app zooms in from 108 % with a blur clearing (`html.vt-reveal`). Page-to-page transitions gained a subtle zoom (97.5 % → 100 % in, 98.5 % out). First load per browser session only; reduced motion shows a still 3D machine.
- **3 Dec 2026** — Clean URLs: browser routing (`/login`, `/machines/VM-0001/overview`) instead of `/#/…`; old hash links are rewritten on load; the root `.htaccess` sends unknown paths to `index.html` (and sets cache headers); Vite `base` is now `/`.
  - Preloader now plays on **every** full page load (still skipped with reduced motion) and uses a realistic machine generated by `app/scripts/gen-preloader.py` (`npm run gen:preloader`): front panel with window and pickup bin cut-outs, recessed interior with side walls and shelf trays in real depth, spiral coils, cans / bottles / chip bags / bars, price lips, tinted glass with a moving reflection, lit header, display (SELECT → A2 ₹40), numbered keypad, contactless reader, UPI QR, smoked PUSH flap, brushed-metal sides. The vended bottle is a separate 3D object that pushes forward off its coil, tumbles behind the front panel and lands in the bin. Exit dive and app zoom-in unchanged.
- **3 Dec 2026** — Preloader uses the company's real cans from drinkvalencia.com (one flavour per shelf; the vended can is a Ginger Ale) and the Valencia Nutrition logo on the machine's header. New logo moment: as the camera dives through the glass the logo appears at the centre, the app zooms in behind it, then the logo flies to the top-left and hands over to the real brand slot (sidebar or sign-in page; exact position and size measured at run time; phones included). The Valencia logo now replaces the temporary "VT" mark in the app. Smoothness: the app mounts underneath at once (render, data, page code done before the exit), entrance animations wait at a motion gate (`afterBoot` / `openGate`), and only transforms and opacity animate during the dive and the flight; the reveal no longer uses a blur filter. Measured on the production build: no long main-thread tasks during the sequence. `npm run site` now also copies `brand/` and `preloader/`.
- **3 Dec 2026** — Preloader refined from the client's screen recording:
  - *Stocking:* 5 columns per tray, each spiral holding three cans one behind another (front, middle, back planes at real depth, darker further back), every can standing in its coil loop, slot labels on the shelf lips; the vended Ginger Ale is the front can and the ones behind stay visible.
  - *Zoom into the logo on the machine's header* instead of the glass: from the machine's current pose (no snap) the stage turns square to the camera while the view zooms (2D lens zoom on the scene, Web Animations, 1.4 s single ease) so the sign logo ends at the screen centre at exactly the size of the centre logo, then cuts to it (measured identical boxes at 390, 768 and 1918 px) and flies to the brand slot. No interior or coils are zoomed any more.
  - Machine sized to the screen (`--boot-scale`, set before first paint) and centred; caption pinned to the bottom.
  - Rendering fixes found while testing: a browser depth-sort glitch let the back panel draw over the front (outer faces now one-sided), and 3D panels wider than the viewport lost their right part during the zoom (final logo width now capped so the zoomed front stays within the screen).
