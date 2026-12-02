# VendTech24 — UI reference specifications

Two Code and Chill dashboard templates, measured and documented for re-implementation in React:

| Spec | Template | Character |
|---|---|---|
| [vendtech24-spec/](vendtech24-spec/README.md) | **Kovra** (finance) | Dark-first with light theme, ember orange, React 19 + GSAP, borderless inset lines, appearance settings |
| [sprig-spec/](sprig-spec/README.md) | **Sprig** (CRM) | Light-only pine / lime, vanilla JS + GSAP + CSS springs, real borders, glass bars, Kanban / calendar / map widgets, AI side panel |

Both share the same method (runtime GSAP tween logging + shipped CSS), the same evidence tags ([M] / [O] / [E] / [—]), and the same licence note: build original code from the measurements, and don't copy template source, branding or data.

**Combining them:** Kovra's shell and motion system (route transitions, sliding indicators, themes) pairs well with Sprig's operational widgets (Kanban board, calendar day view, locations map, report builder, workflows) for a vending-fleet product. See each spec's `PAGES.md` for the VendTech24 mapping.

## VendTech24 dashboard planning
- [requirements/](requirements/) — feature reference PDF, database schema and project workflow (originals + markdown).
- [plan/](plan/) — unified design system, motion spec, components, page mapping, workflow mapping, development plan and requirement gaps (**awaiting approval**).
