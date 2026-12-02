# INTERACTIONS.md — Interactive behaviour

What happens when each control is hovered, clicked, selected, opened or closed. Behaviour is **[O]** observed in the live demo (headless Chromium, 1440 × 900 unless noted) and, where marked **[M]**, confirmed by the runtime tween log or code. Animation timings are in `ANIMATIONS.md`. Screenshot names refer to `screenshots/`.

All data lives in the browser (`localStorage`); every action updates local state immediately. There is no network I/O and no loading state apart from the sign-in spinner. [M]

---

## 1. Global

### 1.1 Keyboard shortcuts [M] (`ix-keyboard-shortcuts`)
| Keys | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open the command palette (closes the mobile nav first) |
| `/` | Search |
| `S` | Send money |
| `N` | New… (context-sensitive create) |
| `G` then `D` / `A` / `T` / `I` / `R` | Go to Dashboard / Analytics / Transactions / Invoices / Recurring |
| `[` | Collapse / expand the sidebar |
| `Esc` | Close the top overlay (palette, popover, modal, drawer, mobile nav) |
| `?` | Show the shortcuts list |

### 1.2 Overlay rules [M]
- One overlay stack. Escape closes the top-most entry; a scrim click closes modals and drawers; outside pointerdown, resize or blur closes popovers.
- Focus is trapped in modals, drawers, the palette and the mobile nav. On open, focus goes to `[data-autofocus]` or the body; on close, it returns to the trigger.
- Popovers position below their anchor (8 px gap), start- or end-aligned, clamped 10 px from the viewport edges, and flip above when there isn't room.
- Opening any overlay from a menu closes that menu first.
- Navigating (popstate) closes the palette.

### 1.3 Hover conventions
- Hover colour changes are **instant** (no CSS transition).
- Cards marked `data-lift` rise 4 px. Primary CTAs marked `magnetic` follow the cursor.
- Every top-bar and rail control has a tooltip from `data-tip` (also shown on keyboard focus).
- On touch devices (`hover: none`), lift and magnetic effects are off and hit targets grow to 44 px.

---

## 2. Sidebar

| Element | Hover | Click / activate | Notes |
|---|---|---|---|
| Brand (logo + "Kovra") | — | Go to Dashboard; closes the mobile nav | |
| Fold button (≥ 1280 px) | `--card-3` background | Toggle rail (84 px) ↔ expanded; icon mirrors and pops; stage slides; labels fade back in when expanding (`ix-sidebar-collapse-rail`) | State saved in `localStorage["kovra:rail"]` and restored before first paint |
| Search field | text → `--ink`, line → `--line-2` | Opens the command palette | Shows `⌘ K` keycaps |
| Nav item | `--card-3` background, `--ink` text (`ix-hover-nav-item`) | Route change (§ANIMATIONS 3.2); the active pill slides to the item | Active item: `aria-current="page"`, icon in `--accent-text` |
| Nav item (rail mode) | Tooltip to the right with the label (`ix-rail-tooltip`) | Same | Count badges become 9 px orange dots |
| Count badge (Analytics 7, Invoices 3, Recurring 16) | — | — | Shown as `aria-label="Invoices, 3"` |
| Log out | as nav item | Signs out → sign-in screen (`ix-logout-to-signin`) | Local only |
| Upgrade card → **Upgrade** | magnetic | Opens "Choose your plan" modal (`ix-modal-upgrade-plans`) | |
| Upgrade card → **Learn more** | `--card-3` | Opens info about Pro [O; content not recorded] | |
| Close × (mobile drawer) | | Closes the drawer | |

## 3. Top bar

| Element | Hover | Click | Result |
|---|---|---|---|
| Burger (mobile only) | | Opens the off-canvas nav (`mobile-nav-drawer-open`) | Focus moves to the active link |
| Back / Forward | tooltip "Back" / "Forward" below (`ix-hover-tooltip-back`) | `history.back()` / `forward()`; icon pops | Animated route transition |
| Breadcrumb "Kovra" / parent | text → `--ink` | Navigates | Current page in `--ink`, not a link |
| Help (?) | tooltip | Goes to `/help` (it's a link, not a popover) | |
| Inbox (mail, dot) | tooltip | Inbox popover (`ix-pop-inbox`) — messages list | |
| Bell (badge 3) | tooltip | Notifications popover (`ix-pop-notifications`): header "Notifications · Mark all read", 5 items (unread tinted) | "Mark all read" clears the tint and the badge. The bell rings when the count increases |
| Avatar | | Account menu (`ix-pop-account-menu`): "Noor Haddad · email" label · **Dark ✓ / Light / Match system** · Profile · Appearance · Keyboard shortcuts `?` · Log out | Theme items trigger the circular reveal from the clicked item |
| **Share** (primary, magnetic) | follows the cursor (`ix-hover-magnetic-share`) | Share modal (`ix-modal-share`): "Share this dashboard — People you invite see figures, never card numbers"; email input + **Can view / Can edit** segmented + Invite; people list (avatar, name, email, role); link row + **Copy** (→ toast "Link copied", `ix-toast-copy-link`); **Done** | The modal grows out of the Share button |

## 4. Dashboard

| Element | Interaction | Result |
|---|---|---|
| **This month ▾** | click | Range menu (`ix-menu-range-this-month`): This week · This month ✓ · This quarter · This year. Choosing one updates `?range=` in the URL and re-counts the figures |
| **↻ Reset Data** | click | Restores demo data (**not exercised** — it wipes local state) |
| Account card | hover | Lifts 4 px (`ix-hover-account-card-lift`) |
| Account card "…" | click | Menu (`ix-menu-account-card-more`): Send money · Exchange · Copy account number |
| Account card footer ("See details" / "View summary" / "Analyze performance") | hover / click | Arrow nudges 4 px; navigates to the related page [E — destination not recorded] |
| Delta chip | — | Static; `aria-label` reads e.g. "−7.9% this month" |
| **+ Add New** (wallet) | click | "Open a wallet" modal (`ix-modal-add-wallet`): currency radio cards (GBP, AUD, CHF with flags), Monthly limit field ("Spending above this asks for approval"), Cancel · Open wallet |
| Wallet tile "…" | click | Menu (`ix-menu-wallet-more`): Set inactive · Close wallet |
| Wallet tile | hover | Lifts |
| Cash-flow **Monthly / Yearly** | click | Thumb slides; bars rescale (staggered); total re-counts; x labels switch to years (`ix-seg-cashflow-yearly`) |
| Cash-flow column | hover | Bar → `--bar-hi`; tooltip and knob glide to the column (`ix-hover-cashflow-bar`) |
| Cash-flow column | click | Selects the column: bar → `--bright`, label → `--ink`, tooltip stays (`ix-click-cashflow-bar`) |
| Recent search | type | Filters rows live |
| **Filter** | click | Popover (`ix-filter-popover`): STATUS Completed / Pending / Failed (checkboxes) · Show all |
| Header checkbox | click | Select / clear all visible rows |
| Row checkbox | click | Row tinted; selection bar appears: "1 selected · −$23.09 net · Export · Clear" (`ix-row-select-checkbox`) |
| Row | hover | `--card-3` wash (`ix-hover-table-row`) |
| Row | click | Receipt drawer (`ix-drawer-transaction`): payee, ref and time, amount (34 px), status pill, key-values (Category, Account, Method, Reference), Copy reference · **Pay again** |
| Row "…" | click | Menu (`ix-row-actions-menu`): View receipt · Copy reference |
| "View all transactions →" | click | `/transactions/history` |

## 5. Analytics

| Element | Interaction | Result |
|---|---|---|
| 3M / 6M / 12M | click | Thumb slides; area chart morphs (900 ms); KPIs re-count (`ix-seg-analytics-12m`); value kept in `?span=` |
| Export | click | Exports the current view (toast) [E — not clicked] |
| Tabs Overview / Income / Spending | click | URL `/analytics/{tab}`; underline slides; content cross-slides (`ix-tab-analytics-income`) |
| Area chart | hover | Vertical guide, two dots and a tooltip (flips left near the right edge) follow the nearest month |
| "All categories" | click | Spending tab |
| Income → "Invoices" link | click | `/invoices` |
| Spending → largest-payment row | click | Receipt drawer |

## 6. Transactions

| Element | Interaction | Result |
|---|---|---|
| Export CSV | click | Downloads CSV (local) + toast [M: CSV builder in code] |
| **Send money** (header) | click | Send money modal (`ix-tx-send-money-modal`): From Main balance (available), To (payee radio list), Amount (USD, money input), Pay by (Bank transfer / Card), Note, Cancel · Send |
| Send (valid) | submit | Modal closes; float-up "−$X" over the main balance; balance flashes; toast "Sent $X to …" with **Undo** (Undo reverses it and shows "Transfer cancelled") [M] |
| Send (invalid) | submit | Field error text + shake [M] |
| Search | type | Live filter (`ix-tx-history-search`) |
| All / Money in / Money out | click | Thumb slides; table filters (`ix-tx-history-money-in`) |
| Category / Status / Sort selects | change | Native selects; table updates |
| Show 30 more · N left | click | Appends rows |
| Payee card (Send-money tab) | hover / click | Lift; opens the Send money modal with the payee preselected (`ix-transfer-pick-payee`) |
| "Someone new" | click | New-payee form [O, not opened] |
| Recent transfer row | click | Receipt drawer |
| Exchange: amount + currency chips | type / click | Result recalculates and flashes (`ix-exchange-chip-jpy`) |
| Exchange / Buy | click | Moves money into a wallet + toast [M] (not submitted) |

## 7. Invoices

| Element | Interaction | Result |
|---|---|---|
| New invoice | click | Wide modal (`ix-invoice-new-modal`): Client select (autofocus), Payment terms, line items (+ Add a line, × remove), Total (flashes), Cancel · Save draft · Send invoice. Missing client → error "Pick who this invoice is for." [M] |
| Status chips | click | Filter (`ix-invoices-chip-overdue`); counts in badges |
| Search | type | Filter by number or client |
| Row / invoice number | click | Invoice drawer (`ix-invoice-open-drawer`), URL → `/invoices/all/INV-…` (deep-linkable; Esc returns to `/invoices/all`) [M]. Shows billed-to, status, dates, line items, total, status steps, **Remind** and **Mark as paid** |
| Mark as paid | click | Status → Paid; PAID stamp drops in; balance flashes; toast "INV-… marked paid · $X" with Undo [M] (not exercised) |
| Receipt (paid) / Delete (draft) | click | Toast "Receipt for … downloaded" / delete draft [M] |
| Clients tab → client card | hover | Lift (`ix-hover-client-card`); buttons "N invoices" (filters), Email, Invoice (new invoice for this client) |
| New client | click | Client modal [O, not opened] |

## 8. Recurring

| Element | Interaction | Result |
|---|---|---|
| Switch on a row | click | Knob slides; row mutes (paused); KPIs re-count; toast (`ix-recurring-switch-off`) |
| Row "…" | click | Actions menu [O] |
| All / In / Out, search | click / type | Filters |
| New recurring | click | Modal (`ix-recurring-new-modal`) |
| Calendar day | click | Day selected; side list animates in (`ix-calendar-select-day`) |
| Previous / Today / Next month | click | Month changes; cells re-stagger (`ix-calendar-next-month`) |
| Run row in the side list | click | Opens that item [O] |

## 9. Subscriptions

| Element | Interaction | Result |
|---|---|---|
| Seat stepper + / − | click | Number rolls up / down; meter refills; price and KPIs re-count; toast (`ix-subscription-seat-plus`) |
| Pause / Resume / Cancel | click | Status changes; cards re-order with Flip; KPIs update; toast (`ix-subscription-pause`) |
| Status chips, search | click / type | Filter (search kept in `?q=`, status in `?status=`) |

## 10. Feedback

| Element | Interaction | Result |
|---|---|---|
| Type segmented (Idea / Something broke / Praise) | click | Thumb slides |
| Star n | click | Stars 1..n pop in sequence (`ix-feedback-stars-4`); label beside them |
| Send feedback | submit | Adds to "You sent" + toast (not submitted) |
| Suggest an idea | click | Idea modal [O, not opened] |
| Vote button | click | Count +1 and flash; button turns accent; lane re-sorts with Flip (`ix-roadmap-vote`); click again to un-vote |
| Lane picker (mobile) | click | Shows one lane |

## 11. Settings

| Tab / element | Interaction | Result |
|---|---|---|
| Profile → fields | edit | Discard / Save changes become meaningful; Save → toast |
| Security → Two-step switch | click | Toggles; turning it off shows a **warning toast** (`ix-settings-switch-2fa`) |
| Security → password | type | 4-segment strength meter (red → amber → green) |
| Security → session "Sign out" | click | Removes the session + toast |
| Notifications → switches | click | Toggle + toast |
| Appearance → Theme | click | Circular reveal (`ix-theme-switch-light`) |
| Appearance → Palette preset | click | Accent colours change app-wide; preview bars bounce (`ix-appearance-preset-harbour`) |
| Appearance → colour inputs | pick / type hex | Live recolour; low-contrast warning [M] |
| Appearance → Text size, Glow, Heading font, Style (Solid / Glass), Roundness, Density, Focus ring, Motion | click / drag | Applied instantly via CSS variables / `data-*` attributes (`ix-appearance-surface-glass`) |
| Appearance → Reset to defaults | click | Restores the defaults |
| Data → Export / Reset / Sign out everywhere | click | Local export / reset demo / sign out (reset and sign-out **not exercised**) |

## 12. Help center

| Element | Interaction | Result |
|---|---|---|
| Hero search | type | Filters FAQ answers live |
| Topic card | hover / click | Lift; toggles `aria-pressed` and filters the FAQ (`ix-topic-filter`) |
| FAQ question | click | Answer expands (height auto), chevron rotates 180°; one or many can be open (`ix-faq-expand`) |
| Contact form → Send message | submit | Adds a ticket + toast (not submitted) |

## 13. Command palette (`ix-finder-open`, `ix-finder-typing`)
| Input | Result |
|---|---|
| Open | Scrim fades; palette drops in; recent / suggested items fade in; input focused |
| Type | Grouped results: **Transactions** (green icon tile, "+$7,100.00 · TRX-48230 · 23 Nov 2026"), **Invoices** (status pill + "INV-000083 · Saltline Ferries"), pages, clients… First 8 rows re-fade on every query |
| ↑ / ↓ | Move the selection (`--card-2` background + trailing arrow); scrolls into view |
| ↵ | Open the selected item (navigate, or open its drawer) |
| Esc / scrim click | Close |

## 14. Sign-in (`ix-logout-to-signin`)
| Element | Interaction | Result |
|---|---|---|
| Email / Password | type | Validation on submit and blur |
| Eye toggle | click | Show / hide password |
| Remember me | toggle | Native checkbox (accent colour) |
| Sign in (empty or wrong) | submit | Inline errors, `.is-bad` red inset, form shakes (`ix-signin-empty-submit-shake`) |
| Sign in (valid) | submit | Spinner (~650 ms) → form exits → app intro → toast "Welcome back, Noor" (`ix-signin-submit`) |

## 15. Mobile-specific (≤ 760 px)
- Burger opens the nav drawer (`mobile-nav-drawer-open`); scrim, Escape or a nav click closes it.
- Modals and drawers open as **bottom sheets** with a grip (`mobile-modal-bottom-sheet`, `mobile-drawer-bottom-sheet`); drag down to dismiss (threshold: ⅓ of the height, or > 40 px at > 0.6 px/ms).
- Table rows are cards; tap opens the drawer.
- Tooltips are disabled.
