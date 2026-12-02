# VendTech24 — UI / motion specification (reference: Kovra template)

Specs for re-implementing the look, components and animations of the **Kovra** finance dashboard template (`demo.codeandchill.store/kovra`) in React for **VendTech24**.

| File | Contents |
|---|---|
| [DESIGN.md](DESIGN.md) | Tokens (colour, type, spacing, radius, shadow), layout grid, responsive rules, appearance settings, drop-in token CSS |
| [ANIMATIONS.md](ANIMATIONS.md) | Every animation with trigger, from/to, duration, delay, ease, stagger; GSAP → CSS ease table; React/GSAP implementation |
| [COMPONENTS.md](COMPONENTS.md) | Component inventory with anatomy, sizes, variants, states |
| [PAGES.md](PAGES.md) | Page-by-page layout (measured rects) and functionality; VendTech24 page mapping |
| [INTERACTIONS.md](INTERACTIONS.md) | Hover / click / open / close behaviour of every control, shortcuts, overlay rules |
| [SCREENSHOTS.md](SCREENSHOTS.md) | Index of 114 screenshots, entrance filmstrip and a real-time motion recording |
| [TECH_STACK.md](TECH_STACK.md) | Verified libraries (React 19.3, GSAP 3.15 + Flip, custom router, no chart or icon library), recommended stack, **licence note** |

## Method

1. Downloaded the public HTML, the main CSS/JS bundles and all 20 lazy route chunks; read tokens, components and motion helpers from them.
2. Drove the live demo in headless Chromium (1440 × 900, 1180, 1024, 390 px). In that local browser only, the bundled GSAP instance was exposed so every tween could be logged with its exact parameters during 21 page loads, route and tab changes, and about 70 interactions.
3. Captured full-page screenshots in dark and light themes, interaction states, a slowed entrance filmstrip and a real-time WebM.
4. Measured layout with `getBoundingClientRect`.

The live site was not modified. Nothing was purchased or submitted to a server; all actions changed only the demo's in-browser state. Destructive demo actions (Reset data, Close wallet, Delete) were skipped.

## Evidence legend
**[M]** measured (code / DOM / tween log) · **[O]** observed · **[E]** estimated · **[—]** unavailable.

## Coverage checklist

### Pages and tabs (21 views)
- [x] Dashboard
- [x] Analytics — Overview · Income · Spending
- [x] Transactions — History · Send money · Exchange
- [x] Invoices — Invoices · Clients · invoice drawer deep link (`/invoices/all/INV-…`)
- [x] Recurring — Schedule · Calendar
- [x] Subscriptions
- [x] Feedback — Share feedback · Roadmap
- [x] Settings — Profile · Security · Notifications · Appearance · Data
- [x] Help center — Guides · Contact us
- [x] Sign-in screen (after Log out) and sign-in flow
- [x] Unknown route → falls back to Dashboard (no 404 page exists)

### Shell
- [x] Sidebar expanded, rail (desktop toggle), forced rail (tablet/laptop), mobile off-canvas
- [x] Top bar: history, breadcrumbs, help, inbox, notifications, account menu, Share
- [x] Command palette (open, type, arrow keys, close, ⌘K)
- [x] Tooltips (rail, top bar)
- [x] Toasts (success, warning, with Undo)
- [x] Keyboard shortcuts modal

### Overlays
- [x] Popovers: account, notifications, inbox, range, account-card "…", wallet "…", row "…", Filter
- [x] Modals: Share, Upgrade plans, Add wallet, Send money, New invoice, New recurring, Keyboard shortcuts
- [x] Drawers: transaction receipt, invoice detail
- [x] Mobile bottom sheets (modal + drawer)

### Animations
- [x] App intro, page entrance (all pages), route transition, tab transition
- [x] Headline character reveal, tilted rise, card rise, row fade, counters
- [x] Sliding indicators (nav pill, tabs line, segmented thumb)
- [x] Sidebar collapse/expand, mobile nav
- [x] Charts: bars (mount + update + hover), area morph, sparkline draw, ring, paired bars, meters, steps
- [x] Hover lift, magnetic buttons, click pop, value flash, switch, checkbox, stepper roll, stars, Flip reorders, FAQ, calendar, stamp, shake, toast, popover, modal, drawer, palette, tooltip
- [x] Theme switch (from code: View Transitions + WAAPI)
- [x] Scroll-triggered animations: verified **none exist**
- [x] Loading animations: verified only the button spinner (no skeletons)

### Responsive
- [x] 1440 (all views, dark + light main pages) · 1180 · 1024 · 390 (9 pages + overlays)

## Not inspected / known gaps
| Item | Reason |
|---|---|
| Your logged-in Chrome tab | This cloud session can't reach your browser. I inspected the same public URL instead; if your copy was customised, differences won't show |
| Reset Data, Reset demo, Close wallet, Delete draft, Sign out everywhere, Mark as paid, real form submissions | Skipped as destructive or state-changing (they are local-only, but the brief said not to) |
| "Learn more" (Upgrade card), "Someone new" payee, New client, Suggest an idea, row "…" menus on Recurring | Not opened; they follow the same modal / popover patterns |
| Toast auto-dismiss time | Not timed (≈ 4 s estimated) |
| Theme reveal mid-frame | Values from code; not frame-captured |
| Touch drag on bottom sheets | Logic read from code; not exercised with real touch |
| Light-theme interaction states, 1600 px+ layouts | Not captured (rules documented from CSS) |
| Real backend, auth, data APIs | The demo has none (all local) |
