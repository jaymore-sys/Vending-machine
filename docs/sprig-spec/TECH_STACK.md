# TECH_STACK.md — Sprig verified frontend technologies

**[M]** read from the shipped HTML / CSS / JS · **[E]** inferred from build artefacts.

## 1. What the template uses

| Area | Technology | Evidence |
|---|---|---|
| UI framework | **None: vanilla JavaScript (ES modules)**. Static HTML shell (sidebar, top bar, tab bar, AI panel, empty `<section class="view">` per route); pages render with template strings into their section | [M] no React / Vue / Svelte / Preact signatures |
| Routing | **Hash router** (`#/page/param`), `hashchange` listener; pages lazy-loaded with `import()` and cached; page modules expose `mount / enter / leave / canLeave` | [M] |
| Animation | **GSAP 3.15.0** core (`quickTo`, keyframes, stagger grids, `attr`, `svgOrigin`, CSS-variable tweens); Flip not used (hand-rolled FLIP helper) | [M] |
| CSS motion | 114 `transition` declarations, 2 `@keyframes` (`mrow-fresh`, `ned-pulse`), custom curves `--ease-out` and `--spring` | [M] |
| Dialogs | **Native `<dialog>` + `showModal()`** for modals and drawers; **Popover API** (`popover`, `:popover-open`) for toasts | [M] |
| Charts | Hand-built SVG (line / area with crosshair, stacked bars, grouped bars, segment bar, dotted world map with 1,561 dots, progress rings, sparklines, Gantt) | [M] |
| Icons | Custom inline SVG (24 px, stroke 1.8) | [M] |
| Styling | Plain CSS with custom properties; BEM-ish names; one CSS file per route chunk; `:has()`, `color-mix()`, container-free media queries, `env(safe-area-inset-*)`, `backdrop-filter`, `mask-image` edge fades | [M] |
| CSS toolchain | **Lightning CSS** (`--lightningcss-light/dark` vars) | [M] |
| Build | **Vite** (hashed `assets/index-[hash].js`, per-route chunks `deals-*.js`, `reports-sheet-*.js`) | [E] strong |
| Bundle | main 173 KB JS / 48 KB CSS; 13 route chunks 2–45 KB JS each (≈ 525 KB JS + 228 KB CSS total; minified, before compression) | [M] |
| Fonts | **Plus Jakarta Sans** from **Google Fonts** (400 / 500 / 600 / 700) | [M] |
| Data | In-memory store seeded by a deterministic PRNG (24 companies, 30 contacts, 24 deals, notes, meetings, emails), persisted to localStorage; "Reset demo data" | [M] |
| Accessibility | Skip link, `aria-current`, combobox / listbox search, roving tab index on segmented controls, `role="log"` + `aria-live` for AI, `prefers-reduced-motion`, ≥ 44 px touch targets, safe areas | [M] |
| Mobile | Bottom tab bar, bottom sheets with drag-to-dismiss, swipe rows, `touch-action` tuning, `overscroll-behavior: contain` | [M] |
| Hosting | Static, Cloudflare (Web Analytics beacon) | [M] |
| Demo hooks | `?record` flag and `window.SPRIG` (`enter`, `drive`, `speed`) for the vendor's recording rig | [M] |

**Not present:** React, Tailwind, chart or icon libraries, Framer Motion, ScrollTrigger, smooth-scroll libraries, dark theme. [M]

## 2. Recommended stack for VendTech24 (React)

Sprig is vanilla JS, so a React rebuild re-creates the behaviour rather than porting code:

| Concern | Recommendation |
|---|---|
| Framework | React 19 + TypeScript; Vite + React Router 7 (hash routing isn't needed: use normal paths, with drawers as nested routes `/sites/:id`) |
| Styling | CSS Modules / plain CSS with the tokens in `DESIGN.md` §8 (or Tailwind v4 theme variables) |
| Motion | `gsap` + `@gsap/react` for the JS choreography; CSS for the transitions in `ANIMATIONS.md` §5 |
| Dialogs | Native `<dialog>` wrapped in a small React component (as Sprig does), or Radix Dialog with `forceMount` |
| Toasts | Popover API or Sonner |
| Search / command | cmdk |
| Tables | TanStack Table (sort, select, paginate) |
| Kanban drag & drop | **dnd-kit** (keyboard-accessible), with GSAP / FLIP for the settle animation |
| Calendar drag / resize | dnd-kit, or FullCalendar if time is short |
| Charts | Custom SVG (to match the motion) or visx primitives |
| Map | Pre-computed dotted world SVG (as Sprig does) or react-simple-maps |
| Font | `@fontsource-variable/plus-jakarta-sans` (gives the true 650 weight) |
| Icons | lucide-react, `strokeWidth={1.8}` |
| AI panel | Your own backend endpoint (e.g. Claude API) streaming into the log; keep typing dots until the first token |

## 3. Licence note
The HTML, CSS and JS headers read **"© 2026 Hasib (OVERSHOOT). All rights reserved. Licensed, not sold."**, and the demo is a "Buy this template" preview. This spec records measurements and behaviour for building **original** VendTech24 code. Don't copy Sprig's JS, CSS, SVG paths (logo, icons, map), name, demo data or copy. Plus Jakarta Sans is open-source (OFL). To use the actual source, buy the licence and check its SaaS terms (not legal advice).
