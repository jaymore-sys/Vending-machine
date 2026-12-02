# DEVELOPMENT_PROGRESS.md

## Current status: **Planning complete — awaiting approval** (2 Dec 2026)

| Phase | Status | Notes |
|---|---|---|
| Template analysis (Kovra, Sprig) | ✅ done | `docs/vendtech24-spec/`, `docs/sprig-spec/` |
| Requirements review (PDF, schema, workflow) | ✅ done | copies + markdown in `docs/requirements/` |
| Initial plan (design, motion, components, pages, workflows, plan, gaps) | ✅ done | `docs/plan/` |
| **Approval of plan + REQUIREMENT_GAPS decisions** | ⏳ waiting | G-01 … G-39 have defaults |
| 0. Setup | ⬜ not started | |
| 1. Design & motion system | ⬜ | |
| 2. App shell | ⬜ | |
| 3. Shared components + mock data | ⬜ | |
| 4. Dashboard + Machines (checkpoint) | ⬜ | |
| 5. Remaining pages | ⬜ | |
| 6. Workflows & simulations | ⬜ | |
| 7. Animation refinement & QA | ⬜ | |

## Coverage summary of the plan
- 32 screens planned (P00–P31) + global shell overlays.
- 29 workflows mapped (W01–W29).
- ~95 numbered animation specs (16 primitives, 19 shell, 39 component incl. variants, 10 chart, 12 domain) + 9 page choreographies.
- 9 PDF feature groups held pending approval (scope conflicts with the schema).

## Log
- **2 Dec 2026** — Read the three requirement documents and both template specs; produced the planning set. No application code written (per rule 1).
- **2 Dec 2026** — Hostinger auto-deploy connected: branch `claude/adoring-planck-4p9n6e` → `magnetic-darkblue-hedgehog-42.hostingersite.com` (static, document root). Added a root `.htaccess` (blocks `docs/`, `downloads/`, `app/`, `.md/.pdf/.docx/.zip/...`) and a placeholder `index.html`; verified 404 / 403 on internal paths. **Phase 0 action (needs approval):** switch the site to a Node.js build deploy (Vite, root `app/`, output `dist/`) so only the compiled dashboard is served.
