# CLAUDE.md — VendTech24 dashboard development rules

VendTech24 is a vending-machine management SaaS. This repository currently holds the **frontend dashboard prototype** work.

## Source of truth (read before any work)
| What | Where |
|---|---|
| Features (WHAT) | `docs/requirements/VendTech24_Feature_Reference.pdf` |
| Data model and decisions | `docs/requirements/VM_Database_Schema.md` (+ .docx) |
| Workflows (HOW it behaves) | `docs/requirements/VM_Project_Workflow.md` (+ .docx) |
| Look and motion references | `docs/vendtech24-spec/` (Template A, Kovra) · `docs/sprig-spec/` (Template B, Sprig) |
| Approved plan | `docs/plan/` — MASTER_DESIGN, MASTER_ANIMATIONS, MASTER_COMPONENTS, PAGE_DESIGN_MAPPING, WORKFLOW_MAPPING, DEVELOPMENT_PLAN, REQUIREMENT_GAPS |
| Progress | `DEVELOPMENT_PROGRESS.md` (update it at the end of every work session) |

## Current scope
In scope: dashboard UI/UX, frontend (React + Vite + TypeScript), page features, business workflows against **mock data**, components, design consistency, animations and micro-interactions.
Out of scope: database, backend, payment gateway, hardware integration, final branding (logo, brand colours).
API integration (approved 8 Dec 2026): Parts 1–8, the live-updates WebSocket (Part 5) and app releases (Part 9) are live (reference: Dashboard_API_Parts1-9_Complete, 18 Dec 2026). Sign-in / session in `src/data/auth.ts`; `src/data/live.ts` fills the in-memory store from the API after sign-in, keeps it current from the WebSocket, and `api.ts` sends every change to the API and re-reads what it touched. System settings, audit log, home-page summary and report history (rest of Part 9, not published) stay on demo data, marked "Demo data" in the top bar.

## Rules
1. **Plan first.** Don't write application code until the plan in `docs/plan/` is approved. *(Status: approved 2 Dec 2026; prototype built.)*
2. **No skipped features.** Every feature in PAGE_DESIGN_MAPPING must be built or listed as held in REQUIREMENT_GAPS. Don't add features from the templates that aren't approved (no wallets, invoices, CRM deals, AI panel unless approved).
3. **Functional, not decorative.** Every visible control works against mock data: filters filter, search searches, sort sorts, pagination pages, forms validate, overlays open and close, charts react to filters.
4. **Data is centralised** in `src/data/` behind `api.ts`, typed after the schema (snake_case, money in paise, UTC timestamps). Components never call the API or import seed data directly.
5. **Simulated means labelled.** Anything that would need the backend, a device, email or a payment gateway uses `SimulatedBadge` and must never claim a real effect.
6. **Tokens only.** No colour, radius, shadow, font-size or spacing literals in components; use `src/styles/tokens.css`. Colours are still temporary and must stay swappable. The company logo (Valencia Nutrition, supplied 3 Dec 2026) lives in `app/public/brand/`; real product cans for the CSS preloader in `app/public/preloader/` (cut-outs from drinkvalencia.com); the WebGL preloader (`src/preloader/gl.ts`) uses the client's vending-machine model, compressed, at `app/public/preloader/models/vending-machine.glb`.
7. **Motion through the motion system.** Use `src/motion/` primitives and IDs from MASTER_ANIMATIONS (P / S / M / C / D). No ad-hoc durations or eases. Respect reduced motion (`t()` wrapper). Don't downgrade a GSAP reference interaction to a generic CSS fade.
8. **Template IP.** Re-implement from the measured specs; never copy template source, icons, logos, names, images or copy text (both templates are "All rights reserved").
9. **Consistency.** One component per pattern (one table, one modal, one date picker). Extend variants instead of forking.
10. **Accessibility.** Keyboard reachable, visible focus, `aria-*` on custom controls, status never colour-only, charts with text alternatives, WCAG AA contrast.
11. **Responsive.** Check 1440 / 1024 / 768 / 390 for every page you touch.
12. **Assumptions are written down** in REQUIREMENT_GAPS.md (section E) or the progress log; unknown competitor behaviour isn't invented silently.
13. **Minimal dependencies.** Approved list in DEVELOPMENT_PLAN §3 (`three` approved 3 Dec 2026 for the WebGL preloader only); ask before adding anything else.
14. **Locale.** ₹ with en-IN grouping, Asia/Kolkata time, English copy kept in one place.

## Commands (once the app exists)
`cd app && npm install` · `npm run dev` · `npm run build` · `npm run site` (build and copy to the repo root for the static Hostinger deploy — run before pushing UI changes). Unit / e2e test scripts are not set up yet.
