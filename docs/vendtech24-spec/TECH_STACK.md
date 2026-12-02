# TECH_STACK.md — Verified frontend technologies

Evidence: **[M]** = read from the shipped HTML, CSS or JS (version strings, signatures) · **[E]** = inferred from build artefacts · **[—]** = unavailable.

## 1. What the template uses

| Area | Technology | Evidence |
|---|---|---|
| UI library | **React 19.3.0** (`react-dom` client, JSX runtime, `useSyncExternalStore`, `useLayoutEffect`) | [M] `reconcilerVersion:"19.3.0"` in the bundle |
| Routing | **Custom History-API router**: base `/kovra/`, `pushState` / `replaceState` + `popstate`, global click interception for same-origin `<a>`; URL query params as state (`?range=`, `?span=`, `?q=`, `?status=`); optional hash mode. No React Router / Next.js | [M] |
| Animation | **GSAP 3.15.0** core + **Flip** plugin (CSSPlugin built in), `gsap.context`, `quickTo`, keyframes | [M] version strings `3.15.0` |
| Theme transition | **View Transitions API** + WAAPI `element.animate` with `pseudoElement` | [M] |
| Charts | **None — hand-built** SVG/DOM components (bars, area, sparkline, ring, paired bars); "nice" tick algorithm `[1, 2, 2.5, 5, 10] × 10ⁿ` | [M] no chart-library signatures |
| Icons | **Custom inline SVG sprite** (24 × 24, stroke 1.7); no icon package | [M] |
| Styling | **Plain CSS**, BEM-like class names (`.acct__foot`, `.btn--primary`), CSS custom properties, one stylesheet per route chunk. No Tailwind, no CSS-in-JS | [M] |
| CSS features | container queries (`container: content / inline-size`), `color-mix()`, `oklch()`, `dvh`, `:focus-visible`, individual `translate` / `rotate` properties, `@media (prefers-contrast / forced-colors / hover)`, `clip-path` animation, `backdrop-filter` | [M] |
| CSS toolchain | **Lightning CSS** (light-dark polyfill variables `--lightningcss-light/dark`) | [M] |
| Build | **Vite** (hashed `assets/index-[hash].js`, `modulepreload` helper, per-route lazy chunks `dashboard-*.js`, `charts-*.js`, `txtable-*.js`) | [E] strong signature |
| Code splitting | 9 route chunks + shared `charts` and `txtable` chunks; main bundle 461 KB raw JS / 50 KB CSS; route chunks 6–18 KB each | [M] |
| State | One in-memory store object with a subscribe / notify pattern, persisted to **localStorage** (`kovra:appearance`, `kovra:rail`, demo data); deterministic seeded PRNG generates 120 days of demo data | [M] |
| Fonts | **Urbanist** variable woff2 (self-hosted, preloaded); **Oswald** woff2 lazy-loaded via the `FontFace` API when chosen | [M] |
| No-flash theming | Inline `<head>` script applies theme, palette variables, density, motion and rail before first paint | [M] |
| Accessibility | Skip link, focus traps, `aria-current`, `role=switch / checkbox / radiogroup / meter / img`, `aria-live` toasts [E], reduced-motion and contrast media queries, forced-colors support | [M] |
| Hosting | Static files behind Cloudflare (Web Analytics beacon) | [M] |
| Testing / recording hooks | `?record`, `?theme=`, `?rail` query flags and `window.__app` / `window.KOVRA` drivers (used for the vendor's promo videos) | [M] |

### Not present (verified absent from the bundle) [M]
Tailwind · styled-components / Emotion · Framer Motion · Lenis / smooth scroll · ScrollTrigger (referenced by GSAP core, not registered) · Chart.js / Recharts / ApexCharts / D3 · Lucide or other icon packages · Redux / Zustand · React Router.

---

## 2. Recommended stack for VendTech24

Matches the template's look and motion while suiting a real SaaS with server data.

| Concern | Recommendation | Why |
|---|---|---|
| Framework | **React 19 + TypeScript**, with **Vite + React Router 7** (SPA dashboard) or **Next.js App Router** (if you also need marketing pages / SSR) | Same component model as the template |
| Styling | **CSS Modules or plain CSS with the tokens in `DESIGN.md` §11** (or Tailwind v4 with those tokens as theme variables) | Tokens drive theme, density and palette at runtime, exactly like the template |
| Animation | **gsap 3 + @gsap/react (`useGSAP`) + Flip** | 1:1 timing and ease parity; free for commercial use (all plugins free since 3.13) |
| Accessible primitives | **Radix UI** (Dialog, Popover, DropdownMenu, Tooltip, Switch, Tabs) with `forceMount` so GSAP can run the exit animations | Focus traps and ARIA for free |
| Command palette | **cmdk** styled as `.finder` | Fuzzy search + keyboard nav |
| Icons | **lucide-react** with `strokeWidth={1.7}`, size 20 | Closest match to the custom set |
| Font | **@fontsource-variable/urbanist** (SIL OFL) | Same typeface, self-hosted |
| Charts | Custom SVG components (as in the template), or **visx** primitives if you need more chart types | Off-the-shelf chart libraries make the GSAP choreography hard to reproduce |
| Tables | **TanStack Table** (sorting, filtering, selection, virtualisation for vend logs) | VendTech24 data volumes will exceed the demo's |
| Server state | **TanStack Query**; real-time machine telemetry via WebSocket / SSE | The template has no data layer |
| Client state | **Zustand** (UI prefs: theme, rail, density, motion) persisted to localStorage + applied by an inline head script | Mirrors the no-flash approach |
| Theme switch | View Transitions + WAAPI reveal (ANIMATIONS §3.13), with an instant fallback | |
| Testing | Playwright (visual snapshots against `screenshots/`), Vitest | |

---

## 3. Licence and IP note (important)

- The template's CSS and JS headers read: **"Kovra — money, clearly — © 2026 Hasib (OVERSHOOT). All rights reserved. Licensed, not sold: see LICENSE.md."** The demo is a sales preview with a "Buy this template" link to `codeandchill.store`.
- This specification records **measurements, behaviour and timings** so that VendTech24 can be built as **original code**. **Do not copy** the template's JavaScript, CSS files, SVG icon paths, logo, product name, illustrations, people photos or demo copy into VendTech24.
- Fonts: Urbanist and Oswald are open-source (SIL Open Font License); get them from Fontsource or Google Fonts, not from the template's server.
- If you want the actual source code as a head start, **buying the licence** is the legitimate route. Read its terms on SaaS / end-product use before shipping. This is not legal advice.
- The closer a clone gets to a 1:1 copy of the visual design (same layout, colours, copy and branding together), the higher the risk. Give VendTech24 its own brand colour, logo, copy and data model (see `PAGES.md` §12).
