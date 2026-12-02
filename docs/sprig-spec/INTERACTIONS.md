# INTERACTIONS.md — Sprig interactive behaviour

**[O]** observed in the live demo (headless Chromium, 1440 × 900) · **[M]** confirmed in code or the tween log. Timings are in `ANIMATIONS.md`; screenshots in `screenshots/` (`ix-*`). All data is local to the browser ("Reset demo data" restores it). Nothing is sent to a server.

## 1. Global

### 1.1 Keyboard [M]
| Keys | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Focus global search |
| `/` | Open Ask Sprig (AI panel) |
| `G` then `D` / `P` / `C` / `E` / `R` / `M` / `N` (within 900 ms) | Dashboard / Deals / Companies / Emails / Reports / Meetings / Notes |
| `Esc` | Close any panel, menu, dialog or search |
| Emails: `j` / `k` / `e` / `s` / `r` / `c` / `x` | Next / previous / archive / star / reply / compose / select |
| Search: `↑` `↓` `↵` | Move and open results |
| Tags input: `Enter` or `,` adds, `Backspace` removes the last | |
| Segmented controls / tabs: arrows, `Home`, `End` | Roving focus |
Shortcuts are ignored while typing in inputs or dialogs. The list is shown via Account menu → Keyboard shortcuts.

### 1.2 Overlay rules [M]
- Dialogs are native `<dialog>` with `showModal()` (focus trapped by the browser); Esc or a scrim click closes them; Enter in a text input submits; validation focuses and shakes the first invalid field.
- Menus close on outside pointerdown or Esc and return focus to their button; one menu open at a time.
- Ask AI is **non-modal**: the board stays usable beside it.
- Record drawers are URL-driven (`#/companies/co1`); closing returns to the list URL.
- Leaving a workflow editor with unsaved changes asks for confirmation (`canLeave`).
- Toasts use the Popover API and auto-hide after 2.8 s (5.2 s with an action).

## 2. Shell

| Element | Hover | Click / activate |
|---|---|---|
| Brand | — | Dashboard |
| Collapse sidebar | wash | Sidebar 264 ↔ 76 px; labels hidden; icon mirrors (`ix-sidebar-collapse`) |
| Workspace switcher | elevation | Menu: Fernhill Studio ✓ · Juniper Collective · Workspace settings · Create workspace (`ix-menu-workspace`) |
| Nav item | `#15201c09` wash, ink text | Route change; pill slides; icon bounces (`ix-route-dashboard-to-deals`) |
| Group toggle (Favorites / Projects) | wash | Collapse / expand the list; chip bounces and tilts (`ix-group-*`) |
| Group "…" | — | Menu: Collapse / Expand · Open companies (or Open all projects) (`ix-menu-group-more`) |
| Group "+" | — | Favorites: menu "Star {company}" ×6 (adds + toast). Projects: opens New project |
| Storage "Upgrade storage" | border | Modal "More room for your files": Starter 2 GB (included) / Growth 10 GB $12/mo / Scale 25 GB $29/mo radio cards; Cancel / Upgrade storage (`ix-modal-storage-upgrade`) |
| User (avatar) | wash | Menu: Profile · Notifications · Billing & plan · Keyboard shortcuts · Reset demo data · Sign out (`ix-menu-me`) |
| Bell | wash | Popover: "Notifications · Mark all as read"; 4–5 unread items (lime) with icon, text and time; clicking an item navigates (`ix-pop-notifications`) |
| Search | border | Focus widens to 320 px with a pine ring (`ix-search-focus`); typing shows grouped results (DEALS, COMPANIES, CONTACTS, NOTES, MEETINGS…) with lime highlights (`ix-search-typing`); "Nothing matches" empty state |
| Share | ghost hover | Modal "Share Dashboard": email + Can view / Can edit + invite; link + Copy (toast); people list with roles Owner / Can edit (`ix-modal-share`) |
| Phone tab bar | — | Home / Deals / Inbox (badge) / Calendar / Menu (opens the sidebar) |

## 3. Dashboard

| Element | Interaction | Result |
|---|---|---|
| **Ask AI** | hover / click | Shine sweep; opens the AI panel with context "Looking at Dashboard" and suggestion chips; a chip asks "Summarise my pipeline": typing dots, then an answer with stage totals and a link "Open the board" (`ix-ai-open`, `ix-ai-ask-suggestion`) |
| Customize widget | click | Modal with switches for each widget; hidden widgets collapse the grid; saved to localStorage (`ix-modal-customize-widget`) |
| Last updated now | click | Refresh flash [O] |
| Imports ▾ / Exports ▾ | click main / chevron | Main action runs (toast) / menu: Upload a CSV · Google Contacts · Another CRM; Deals (CSV) · Companies (CSV) · Print this dashboard (`ix-menu-imports`, `ix-menu-exports`, `ix-toast-exports`) |
| KPI info icon | hover / focus | Tooltip explaining the metric [O] |
| Revenue picker "Revenue ⇅" | click | Menu: Revenue ✓ · Open in Reports (`ix-menu-revenue-pick`) |
| 1M / 3M / 6M / 1Y | click | Line morphs; total and delta update (`ix-revenue-seg-3m`) |
| Revenue chart | pointer move | Crosshair, dot and tooltip (month, value) follow the pointer (`ix-revenue-hover-chart`) |
| Month select | change | Calendar strip jumps to that month |
| Calendar day | click | Day selected (ink underline slides); events slide out and in; timeline scrolls to the first event (`ix-calendar-day-select`) |
| Calendar event | hover / click | Shadow / opens Meetings with the meeting drawer (`ix-drawer-meeting-from-calendar`) |
| Leads "→" | click | Companies |
| Status / Sources / Qualification | click | Bar segments re-size and re-colour; tiles re-label and re-count (`ix-leads-seg-sources`) |
| Retention group | hover / focus | Others dim; tooltip with three values (`ix-retention-hover`) |
| Retention "⋮" / Locations "⋮" | click | Options menu |
| Map + / − | click | Zoom the world map (`ix-map-zoom-in`) |
| Map pin | hover | Native title tooltip (country, share) [O] |

## 4. Deals
| Element | Interaction | Result |
|---|---|---|
| List / Kanban / Timeline | click | View swap (`ix-deals-view-list`, `ix-deals-view-timeline`) |
| Filter | click | Popover with fieldsets (stage, owner, priority…) and live filtering (`ix-deals-filter`) |
| Sort | click | Menu: Pipeline order · Value, high to low · Due date, soonest first · Recently added (`ix-deals-sort`) |
| Group · Stage ▾ | click | Group-by menu [O] |
| + Add new ▾ | click | New deal modal / menu [O] |
| Column header "…" | click | Column options menu |
| Deal card | hover | Border + deep shadow (`ix-deals-card-hover`) |
| Deal card | click | Deal drawer (company, value, stage, priority, owner, due, contact) (`ix-deals-card-open`) |
| Deal card "…" | click | Actions menu (`ix-deals-card-menu`) |
| Deal card | drag to another column | Card lifts; target column highlights; drop moves the stage and updates totals (`ix-deals-dragging`) |
| Company link on card | click | Company drawer |

## 5. Notes, Emails
| Element | Result |
|---|---|
| Notes Board / List | View swap (`ix-notes-view-list`) |
| Note card hover | Lifts 3 px, pin button appears (`ix-notes-hover-card`) |
| Pin / unpin | Icon spin-pop; card moves between Pinned and Others with FLIP (`ix-notes-pin-toggle`) |
| New note | Note appears at the top and the editor drawer opens (`ix-notes-new`) |
| Search notes | Live filter with FLIP re-order (`ix-notes-search`) |
| Email row | Opens in the reader; URL `#/emails/e1` (`ix-emails-open`) |
| Star | Spin-pop; folder counts update (`ix-emails-star`) |
| Folder | Pill slides; list re-staggers (`ix-emails-folder-starred`) |
| Row checkbox | Tick pops; bulk bar appears (archive / delete) (`ix-emails-select`) |
| Compose | Wide modal To / Subject / Message, Save draft / Send (`ix-emails-compose`) |
| Phone swipe | Swipe a row to archive or star [M, CSS `.mrow__swipe`; not exercised] |

## 6. Reports, Workflows
| Element | Result |
|---|---|
| Legend keys (Contacts, Deals…) | Toggle a series; bars re-stack (`ix-reports-key-deals`) |
| Insights Filter | Menu: Starred only · Hide lost · Open pipeline only (`ix-reports-filter`) |
| Data source / Metric / Group / Segment / Visualization selects | Rebuild the chart and table; "Discard changes / Save" enable |
| Breakdown header | Sort |
| Workflow switch | Pauses / activates; dot and pulses react; toast with Undo (`ix-workflows-switch`) |
| Workflow card | Opens the editor (`ix-workflows-open`) |
| New workflow | Modal: name, trigger picker (Lead created · Deal moved to Won · Deal idle 10 days · Meeting ended · Invoice overdue · Contact tagged VIP), description (`ix-workflows-new`) |
| Editor node / "+" | Select a node (settings on the right) / insert a step |

## 7. Companies, Contacts
| Element | Result |
|---|---|
| List / Gallery | View swap (`ix-companies-view-gallery`) |
| Column sort | `aria-sort` toggles; rows re-order |
| Row checkboxes | Floating bulk bar: Change stage ▾ · Star · Delete · × (`ix-companies-select-rows`) |
| Star | Fills; toast (`ix-companies-star`) |
| Filter | Popover (`ix-companies-filter`) |
| Pager / per page | 10 / 20 / 50 |
| Company / contact name | Wide record drawer with autosaving details and related records (`page-companies-co1`, `page-contacts-ct1`) |
| Contacts All / Starred / VIP | Filter with FLIP (`ix-contacts-chip-vip`) |
| Add contact | Modal: name, email, phone (optional), company (`ix-contacts-add`) |
| Email link / call button | Copy or open the compose / call action [O] |

## 8. Meetings, Projects
| Element | Result |
|---|---|
| Day / Week / Month | View swap (`ix-meetings-view-*`) |
| ‹ › / Today | Period slides (`ix-meetings-next`) |
| Event | Hover shadow; click opens the drawer with reschedule controls; drag / resize to move [M] |
| Empty slot | Click to create (`.mt__slot` hover) [M] |
| New meeting | Modal: title, date, start, duration chips, kind, where, company, attendees (`ix-meetings-new`) |
| Project filters / New project | Filter (`ix-projects-chip-active`) / modal (`ix-projects-new`) |
| Task checkbox | Ticks with a strike-through; progress ring and counts update (`ix-project-task-toggle`) |
| Project sections | Tasks / Timeline / Overview / Team on one page (`page-projects-p1`) |

## 9. Settings, Help
| Element | Result |
|---|---|
| Settings tab | Background slides; panel swaps; URL `#/settings/{tab}` (`ix-settings-tab-billing`) |
| Any field edit | "Unsaved changes" status + tab dot; Discard / Save changes; invalid email → shake + error (`ix-settings-save-invalid`) |
| Notification switch | Toggles; "Saved" chip pops then fades (`ix-settings-switch`) |
| Billing Monthly / Yearly | Prices count to new values (`ix-settings-billing-yearly`) |
| Help search | Clear button pops; articles filter (`ix-help-search`) |
| FAQ | Expand (`ix-help-faq-expand`) |
| Article | Drawer (`page-help-a1`) |
| Contact support | Modal: subject, message, priority (`ix-help-contact-support`) |

## 10. Phone-specific (≤ 640)
Bottom tab bar; sidebar via Menu; search expands full-width; modals become draggable bottom sheets; Ask AI becomes a bottom sheet (`mobile-ai-sheet`); the action bar scrolls sideways with edge fades; Settings shows the tab list first; Deals shows one stage at a time. See `mobile-*` screenshots.
