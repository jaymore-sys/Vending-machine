# PAGES.md — Sprig page-by-page layout and functionality

Viewport 1440 × 900, light theme (the only theme). Rects are `[x, y, w, h]` **[M]**. Content column x = 288 → 1416 (1128 wide), starting at y = 162 below the 72 px top bar and the 66 px action bar.
**Routing:** hash-based, `#/{page}[/{id}]` (e.g. `#/companies/co1`, `#/settings/billing`, `#/projects/p1`). Unknown pages redirect home. Record IDs open **drawers over the list page**, so they're deep-linkable. Title: `"{Page} · Sprig"`. [M]
Every page: sidebar (sliding pill on the active item), top bar (page title with word-rise, bell, search, Share), sticky **action bar** with **Ask AI** first.

---

## 1. Dashboard — `#/dashboard`
Screens: `page-dashboard`, `film-entrance-*`, `mobile-dashboard`, `tablet-dashboard`, `w900-dashboard`, `laptop1180-dashboard`.

| Region | Rect | Content |
|---|---|---|
| Action bar | [264,72,1176,66] | **Ask AI** (gradient, shine) · **Customize widget** (modal: toggle Key numbers / Revenue / Calendar / Leads / Retention / Locations; saved per device) · spacer · "✓ Last updated now" · **Imports ▾** split (Upload a CSV · Google Contacts · Another CRM) · **Exports ▾** split, primary (Deals CSV · Companies CSV · Print this dashboard) |
| KPI row | 3 × [236 × 136] from [288,162] | **New leads 142** (+9 %, "+18 vs last week") · **Win rate 71 %** (+3 %, "+4 pts vs last month") · **Avg. deal size $25.3k** (info tooltip, −4 %, coral sparkline) |
| Revenue | [288,314,741,453] | "Revenue ⇅" metric picker (Revenue · Open in Reports), **$1,044,685** +22 % vs last year, 1M / 3M / 6M / 1Y; line + area chart Dec → Nov, y axis 0–40k, hover crosshair tooltip |
| Calendar | [1045,162,371,605] | Month select (December); Sun–Sat strip with event dots and an underline on the selected day; scrollable day timeline (9 am → …) with event cards (title, time, attendees, location chip "Kin Café"); coral now-line |
| Bottom row | [288,783,1128,362] | **Leads management** (open-companies button; Status / Sources / Qualification; segmented bar; tiles Open 114 · In progress 62 · Lost 47 · Won 38) · **Retention rate 95 %** +12 % vs last month (SMEs / Startups / Enterprises, Jun–Dec grouped bars, options menu) · **Top customer locations** (dotted world map with zoom ± and pulsing pins; 1. United Kingdom 25 %, 2. Canada 21 %, 3. Japan 13 %) |

Responsive: ≤ 1280 bottom row 2 cols (Locations full width) · ≤ 1080 calendar under the KPIs · ≤ 760 single column.

## 2. Deals — `#/deals` (badge 17)
Screens: `page-deals`, `ix-deals-view-list`, `ix-deals-view-timeline`, `ix-deals-dragging`, `ix-deals-filter`, `mobile-deals`.
- **Action bar:** Ask AI · **Filter** (popover with fieldsets) · **Sort** (Pipeline order · Value high → low · Due date soonest · Recently added) · **Group · Stage ▾** · view switch **List / Kanban / Timeline** · **+ Add new ▾** (split, primary).
- **Kanban (default)** [288,162,1128,798]: 4 columns (LEADS 6 · $177k, DISCOVERY 6 · $160k, DEMO 5 · $89k, WON 5 · $131k), each with a monospace stage label pill, count, total and "…" menu. Deal cards: company logo + name › due date (red when overdue), deal title, priority bars, value chip ("$12k"), service tag, owner avatar, "…" menu. Cards are **draggable between columns**; clicking opens the deal drawer.
- **List:** grouped table by stage. **Timeline:** Gantt rows with bars from created → due and a "today" line.
- Phone: stage switcher chips and one column at a time.

## 3. Notes — `#/notes`, `#/notes/{id}`
Screens: `page-notes`, `ix-notes-view-list`, `page-notes-n1`.
Search · Board / List switch · **New note** · tag filter chips (All 8 …). Board: **Pinned** and **Others** sections of coloured note cards (paper / lime / mint / amber / coral) with title, body excerpt, tags, linked company and a pin button (on hover). The note drawer is an editor: title, body, tags (Enter / comma to add, Backspace removes), linked company, autosave ("Saved" / "Edited 2 h ago" with a pulsing dot while saving).

## 4. Emails — `#/emails`, `#/emails/{id}` (hot badge 4)
Screens: `page-emails`, `page-emails-e1`, `ix-emails-compose`.
Three panes: **rail** 212 w (Compose; folders Inbox 3 · Starred 3 · Sent · Drafts 1 · Archive · Trash; LABELS Client · Lead 2 · Billing 1 · Internal; keyboard hints `j k` move, `e` archive, `s` star, `r` reply) · **list** 380 w ("Inbox — 12 messages · 3 unread", search, select-all, archive / delete, check-for-new-mail; rows with avatar, sender, time, subject, preview, star) · **reader** 504 w (empty state until a message is selected; then header bar, thread and reply). Compose opens a wide modal (To, Subject, Message, Save draft, Send). Phones: single pane with swipe actions on rows and a floating compose button.

## 5. Reports — `#/reports`
Screen: `page-reports`.
- **Calculated value** chart card: "92 records · Company by domains, segmented by categories", legend toggles (Contacts / Deals / Emails / Meetings / +2 more), **stacked bar chart** by domain, Download ▾.
- **Breakdown** table: domains × Sum / Contacts / Deals / Emails / Meetings / Notes (sortable, with a Total row).
- **Insights** builder panel (right): Data source (Company / Deals / Contacts) + Filter (Starred only · Hide lost · Open pipeline only), Metric (Count records / Sum of value), Grouped by (Domains; include empty values), Segmented by (Categories; include values), Visualization (Stacked bar); Discard changes / Save.

## 6. Workflows — `#/workflows`, `#/workflows/{id}`
Screens: `page-workflows`, `page-workflows-w1`, `ix-workflows-new`.
List: stats cards with meters, filters All 5 · Active 4 · Paused 1, **New workflow**; workflow cards (icon chain of steps, name, trigger, runs, active switch with a pulsing dot, "…"). **Editor:** a vertical flow of nodes (TRIGGER "Lead created — Source is Website" → EMAIL step → WAIT 2 days → CONDITION "Replied?" (No → stop) → TASK "Call the lead" → End) linked by animated connectors and "+" insert buttons; side panel with Name, Description, Active, Trigger settings; Test run / Save. Leaving with unsaved edits asks for confirmation.

## 7. Companies — `#/companies`, `#/companies/{id}` (in Favorites)
Screens: `page-companies`, `ix-companies-view-gallery`, `page-companies-co1`.
Action bar: Filter (popover), Sort, **List / Gallery**. **Customer acquisition cost** card (value counter, channel bars with a "best" badge, sparkline) [288,162,1128,248]. Table [289,427,1126,561]: checkbox, star, Company (logo + name), Website, Contact (avatar), Stage pill, …; sortable headers; pagination with 10 / 20 / 50 per page. Selecting rows shows a **floating dark bulk bar** (Change stage ▾ · Star · Delete · ×). Gallery: company cards. **Record drawer (wide):** hero (logo, name, industry · city, stage, domain, open pipeline $12k, won to date, customer since) and editable Details (autosave "Saved"), Deals, People, Notes, Meetings sections.

## 8. Contacts — `#/contacts`, `#/contacts/{id}`
Screens: `page-contacts`, `page-contacts-ct1`.
Search ("people, companies…"), filter seg All 30 · Starred 10 · VIP 9, **Add contact**, Sort menu (Name A → Z …). Table: name + avatar, company, position, email link, quick actions (email, call), star, open. Cards view on phones. **Drawer:** avatar hero, "Head of Brand at Lumio", last touch ("Nov 6 — gone quiet"), Email / Call / Log a touch; Details; Tags (Decision maker, VIP, add tag); Recent emails; Meetings; the company's deals.

## 9. Meetings — `#/meetings`, `#/meetings/{id}` (badge 5)
Screens: `page-meetings`, `ix-meetings-view-day`, `ix-meetings-view-month`, `page-meetings-m1`.
Today / ‹ › / range label ("Nov 29 – Dec 5, 2026") · **Day / Week / Month** · **New meeting**. Week grid with sticky day headers and events coloured by kind (video pine, call amber, on-site coral, chat sky); events can be dragged and resized (grips). Month grid with chips. **Drawer:** title, kind, date/time/length, where, company, Reschedule (date, start, length chips 15 min – 2 h, kind), attendees (add from team / contacts).

## 10. Projects — `#/projects`, `#/projects/{id}` (sidebar group)
Screens: `page-projects`, `page-projects-p1`, `ix-project-task-toggle`.
List: filter All 5 · Active 2 · Review 1, **New project**; project cards (client, status, progress ring + %, budget meter, team avatars, due). **Detail:** "All projects" back link, hero (Lumio rebrand · dates · Status seg Planning / Active / Review / Done · Progress 43 % (3 of 7 tasks) · Budget used 41 % ($19,680 of $48,000) · Days left 31); **Tasks** (checklist with assignee, due, remove; New task row with assignee + due date); **Timeline** (Gantt bars Oct 23 → Jan 1); **Overview**; **Team**.

## 11. Settings — `#/settings/{profile|workspace|notifications|team|billing|integrations}`
Screens: `page-settings-*`, `ix-settings-*`.
Two columns: a **tab list** card (Profile — name, photo, contact · Workspace — studio, currency, year · Notifications — what reaches you · Team — members and seats · Billing — plan, storage, invoices · Integrations — connected tools) with a sliding background, and a panel:
- Profile: avatar + avatar colour picker, name, email, role, phone, time zone; Discard / Save changes; an "All changes saved" / "Unsaved changes" status in the action bar and a dot on the tab.
- Workspace: studio name, currency, fiscal year start; **Danger zone**.
- Notifications: Channels / Activity / Summaries switches (autosave "Saved" chip).
- Team: seats meter, Members 5 (role, remove).
- Billing: Monthly / Yearly (save 20 %) seg, plan tiers Starter / Growth / Scale (radio cards), storage meter, payment method, invoices.
- Integrations: integration cards with connect switches and a filter seg.
Phones: the tab list is its own screen; choosing a tab drills in, with a back link.

## 12. Help Center — `#/help`, `#/help/{article}`
Screens: `page-help`, `page-help-a1`, `ix-help-*`.
Hero card "How can we help, Amara?" with a large search (lime focus ring; quick chips Import contacts · Pipeline · Invite team), category cards (Getting started, Deals & pipeline, Contacts & companies, …, "Browse all 18"), **Popular articles**, **Frequently asked questions** (accordion), a "What's new" timeline, **Contact support** (modal: subject, message, priority Low / Normal / Urgent). Article drawer: title, category, read time, body, "More in …".

## 13. Global overlays
Workspace menu (Fernhill Studio ✓ · Juniper Collective · Workspace settings · Create workspace) · account menu (Profile · Notifications · Billing & plan · Keyboard shortcuts · Reset demo data · Sign out) · notifications popover · search results · Share modal ("Share Dashboard": invite by email + Can view / Can edit, Link + Copy, people list with roles) · storage upgrade modal ("More room for your files": Starter 2 GB included / Growth 10 GB $12/mo / Scale 25 GB $29/mo) · Ask Sprig AI side panel · toasts.

---

## 14. VendTech24 mapping (recommendation)

| Sprig | VendTech24 |
|---|---|
| Dashboard (KPIs, revenue line, calendar, leads segments, retention bars, locations map) | **Fleet overview:** sales KPIs, revenue line, today's service/restock schedule, machine status segments (online / low stock / fault / offline), weekly sales by product category, **machine locations map** with pulsing alerts |
| Deals Kanban | **Service tickets / restock board** (Reported → Assigned → In progress → Done) with drag between columns |
| Companies / Contacts | **Sites / locations** and **site contacts** (record drawers) |
| Meetings | **Technician schedule** (day / week / month; drag to reschedule) |
| Projects | **Rollouts** (new machine installs with tasks and Gantt) |
| Reports | **Report builder** (source: sales / machines / products; group by; segment by) |
| Workflows | **Automations** (e.g. stock < 20 % → create restock task → notify driver) |
| Emails / Notes | Optional: operator inbox, site notes |
| Ask Sprig AI | **Ask VendTech24** about sales and machine health |
| Settings / Help | Keep |
