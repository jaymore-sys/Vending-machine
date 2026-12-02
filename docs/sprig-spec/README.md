# Sprig — UI / motion specification (reference for VendTech24)

Specs for re-implementing the look, components and motion of the **Sprig** client-relations CRM template (`demo.codeandchill.store/sprig/#/dashboard`) in React for **VendTech24**.

| File | Contents |
|---|---|
| [DESIGN.md](DESIGN.md) | Pine / lime light palette, Plus Jakarta Sans, spacing, borders, shadows, responsive rules, token CSS |
| [ANIMATIONS.md](ANIMATIONS.md) | GSAP + CSS motion: primitives, shell, per-page choreography, CSS transitions, drag and drop, React snippets |
| [COMPONENTS.md](COMPONENTS.md) | Component inventory (shell, controls, widgets, Kanban, notes, mail, workflows, overlays) |
| [PAGES.md](PAGES.md) | 12 pages + record routes with measured layout; VendTech24 mapping |
| [INTERACTIONS.md](INTERACTIONS.md) | Keyboard shortcuts, overlay rules, per-control behaviour |
| [SCREENSHOTS.md](SCREENSHOTS.md) | 147 files: pages, ~95 interaction states, phone / tablet / 900 / 1180, entrance filmstrip, WebM |
| [TECH_STACK.md](TECH_STACK.md) | Vanilla JS + GSAP 3.15, native `<dialog>`, Popover API, Vite / Lightning CSS; recommended React stack; **licence note** |

**Method:** downloaded the public HTML and all 26 CSS / JS chunks; drove the live demo in headless Chromium at 1440 / 1180 / 1024 / 900 / 390 px; exposed the bundled GSAP instance in that local browser and logged every tween across 26 route loads and about 95 interactions. The live site was not modified, and nothing was purchased or submitted (all actions are local to the demo's browser storage; destructive actions were skipped).

**Evidence legend:** [M] measured · [O] observed · [E] estimated · [—] unavailable.

## Coverage checklist

### Routes
- [x] Dashboard · Deals (Kanban, List, Timeline) · Notes (Board, List) · Emails · Reports · Workflows (list + editor) · Companies (List, Gallery) · Contacts · Meetings (Day, Week, Month) · Projects (list + detail) · Settings (Profile, Workspace, Notifications, Team, Billing, Integrations) · Help Center
- [x] Record routes (drawers): company, contact, note, email, meeting, deal, help article, workflow, project

### Shell
- [x] Sidebar: collapse, groups (expand / collapse / options / add), workspace menu, account menu, storage upgrade modal
- [x] Top bar: notifications, search (focus, typing, results), ⌘K, Share modal
- [x] Action bar: Ask AI (open, ask, answer), Customize widgets, Imports / Exports menus, toasts
- [x] Phone tab bar, off-canvas menu, bottom sheets, AI sheet

### Animations
- [x] App intro, route change, title word rise, sidebar pill, segmented thumbs, tab inks
- [x] Every page's entrance choreography (all 12)
- [x] Charts: revenue line reveal / morph / hover, sparklines, leads segments, retention bars, dotted map wave + pins + zoom, report stacked bars, progress rings, Gantt bars
- [x] Dialogs, drawers, menus, popovers, toasts, tooltips, AI chat (typing dots)
- [x] Kanban drag and drop (lift, placeholder, reflow, drop, count pop)
- [x] Micro: press bounce, star / pin / tick spin-pops, switches, FLIP filtering, shake, saved chips, workflow pulses
- [x] CSS transitions inventory (114) and keyframes (2)
- [x] Scroll-triggered: verified **none**. Loading: typing dots and a saving pulse only

## Not inspected / gaps
| Item | Reason |
|---|---|
| Dark theme | Doesn't exist in the template |
| "Add new" deal modal, project Timeline tab click | Selectors didn't resolve; the patterns match the captured modals and the Deals timeline |
| Destructive actions (Reset demo data, Delete, Sign out, Danger zone) | Skipped |
| Touch gestures (sheet drag, mail swipe, meeting drag / resize) | Logic read from code; not exercised with touch |
| Map pin hover / KPI info tooltips | Native or CSS tooltips; no GSAP motion to measure |
| Real backend / AI | The AI answers are canned demo responses |
