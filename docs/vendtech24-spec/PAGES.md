# PAGES.md — Page-by-page layout and functionality

Viewport 1440 × 900, dark theme, unless noted. Rects are `[x, y, w, h]` in page pixels **[M]** (live DOM). The content column runs from x = 294 to 1410 (1116 px wide) and every page header sits at y = 98.
Routing: `/{page}/{tab}` with the History API (no hash). Unknown paths fall back to Dashboard; unknown tabs fall back to the first tab. The document title is `"{Tab} · {Page} — Kovra"`. [M]

Every page shares: the **sidebar** (active item highlighted by the sliding pill), the **top bar** (breadcrumb `Kovra › Page`), and a **page header** (`.phead`: H1 with the character reveal, a muted sub-title, actions on the right). Pages with tabs show a **tab bar** at y = 173 (45 h).

---

## 1. Dashboard — `/dashboard`
Screens: `desktop-dark-dashboard`, `desktop-light-dashboard`, `mobile-dashboard`, `tablet-dashboard`, `laptop1180-dashboard`, `film-entrance-*`.

| Region | Rect | Content |
|---|---|---|
| Header | [294, 98, 1116, 59] | H1 "Overview", sub "Here is the summary of overall data"; actions **This month ▾** (soft button → range menu: This week / This month ✓ / This quarter / This year) and **↻ Reset Data** (soft) |
| Account row `.accts` | [294, 179, 1116, 172] | 3 × account cards (360 w): **Main balance** (hot, −7.9 %, "See details"), **Savings vault** (+7.6 %, "View summary"), **Investment portfolio** (+4.7 %, sparkline, "Analyze performance"). Each has a "…" menu: Send money · Exchange · Copy account number |
| Middle row `.dash__mid` | [294, 369, 1116, 381] | **My Wallet** card (458 w): "Today 1 USD = 0.9412 EUR", **+ Add New** (primary sm, magnetic → "Open a wallet" modal), 2 × 2 wallet tiles USD / EUR / CAD / JPY (JPY inactive), each with a "…" menu (Set inactive · Close wallet). **Cash Flow** card (641 w): label + total (34 px counter), Monthly / Yearly segmented control (accent variant), bar chart May–Nov with the current month selected, floating tooltip (month, Cashflow, Inflow, Outflow) |
| Recent Activities | [294, 768, 1116, 480] | Header with search input + **Filter** (popover: Status Completed / Pending / Failed, Show all). Table: checkbox, Activity (avatar + name + category), Reference, Date, Time, Amount, Status, "…" (View receipt · Copy reference). 6 rows; "View all transactions →" link |
| Page height | 1312 px | |

Functionality: row click → receipt drawer; checkbox → selection bar (count, net total, Export, Clear); bar hover/click → tooltip glides; Monthly ↔ Yearly re-scales bars and re-counts the total; Reset Data restores the demo (not exercised: destructive by design).
Responsive: ≤ 1080 container → Wallet and Cash Flow stack; ≤ 860 → account cards 2-up with Main balance spanning; ≤ 760 → single column, table rows become cards.

## 2. Analytics — `/analytics/{overview|income|spending}` (nav badge 7)
Header: H1 "Analytics", sub "Where the studio's money comes from and where it goes"; actions **3M / 6M / 12M** segmented + **Export**. Tabs: Overview · Income · Spending.

**Overview** (`desktop-dark-analytics-overview`, h 1226)
- KPI row [294, 240, 1116, 153]: Money in · Money out · Net · Kept of every dollar (each with a delta vs the previous period).
- Row `2fr 1fr` [294, 411, 1116, 436]: **Money in vs out** area chart (732 w, legend In / Out, hover guide + tooltip) · **Insights** list (366 w, tone icons, 11 items).
- **Where the money went** [294, 865, 1116, 297]: total for 30 days, 2-column category rows (icon, name, meter, amount, %), "All categories" link → Spending tab.

**Income** (`…-analytics-income`): **By client** (client rows with meters), **Biggest client** (ring with share %), **Still owed** (open invoices, link → Invoices), **In and out, month by month** (paired bars).
**Spending** (`…-analytics-spending`): **Budgets this month** (category rows with budget meters; warn/bad colours when near or over), **Largest payments** (clickable rows → receipt drawer).

## 3. Transactions — `/transactions/{history|transfer|exchange}`
Header: H1 "Transactions", sub "Every payment in and out of the studio"; actions **Export CSV** (History only) and **Send money** (primary → Send money modal). Tabs: History · Send money · Exchange.

**History** (h 1360): one card [294, 240, 1116, 1056] with a toolbar (search "payee, reference, note"; All / Money in / Money out segmented; category select; status select; sort select Newest / Oldest / Largest), a summary line (count, totals), the full table (16 rows initially) and **Show 30 more · 116 left**.
**Send money**: `1.3fr 1fr` grid — **Pay someone** (from Main balance + available amount; payee search; payee grid: 6 clients, 4 team members, "Someone new") and **Recent transfers** list. Payee click → Send money modal prefilled (To, Amount, Pay by Bank transfer / Card, Note, Cancel / Send). A successful send gives a float-up "−$X" over the balance, a flash and an Undo toast.
**Exchange**: **Convert** form (amount, currency chips EUR / CAD / JPY, live result with flash, Exchange / Buy buttons, magnetic) and **Today's rates** (rows with 14-day sparklines).

## 4. Invoices — `/invoices/{all|clients}` (nav badge 3)
Header: H1 "Invoices", sub "Bill clients, follow them up, see who has paid"; action **New invoice** (primary → wide modal `ix-invoice-new-modal`: **Client** select (autofocused, accent ring) + **Payment terms** select ("Net 30 — due 24 Dec 2026"); line items Description / Qty / Price with a remove ×; "+ Add a line"; **Total** bar (22 px counter, flashes on change); actions Cancel · Save draft · **Send invoice** (primary, paper-plane icon)). Tabs: Invoices · Clients (6).

**Invoices** (h 1809): KPI row (Outstanding · Overdue · Paid this month · Drafts) → card with status chips (All 23 · Drafts 1 · Sent 1 · Viewed 3 · Overdue 3 · Paid 15) + search → table (23 rows). Row or invoice-number click → **invoice drawer**: client, status pill, issued / due / status dates, line items, total, status **steps** (Draft → Sent → Viewed → Paid), actions **Remind** and **Mark as paid** (paid → "PAID" stamp drops in, toast with Undo, balance flash). The URL updates to `/invoices/all/INV-000077` (deep-linkable drawer).
**Clients**: grid of client cards (`auto-fill minmax(290px)`): avatar, name, contact, 3 stats, a paid-vs-owed bar, buttons "N invoices", "Email", "Invoice". Header adds **New client**.

## 5. Recurring — `/recurring/{schedule|calendar}` (nav badge 16)
Header: H1 "Recurring", sub "Retainers, rent, payroll and everything else on a schedule"; action **New recurring**. Tabs: Schedule (16) · Calendar.

**Schedule** (h 1676): KPI row (Coming in a month · Going out a month · Net a month · Next 7 days) → **Schedule** card (search, All / In / Out segmented) with 16 rows: category icon, name + cadence, next run, amount, **switch** (pause/resume, toast), "…".
**Calendar**: `1.7fr 1fr` — month grid (November 2026, prev / Today / next) with per-day in/out dots and totals; side card for the selected day ("Tue, Nov 24 — Nothing scheduled") listing runs, plus a "next up" list.

## 6. Subscriptions — `/subscriptions`
Header: H1 "Subscriptions", sub "The tools Brightwell Studio pays for, and what they cost"; search in the header.
KPI row (Per month · Per year · Unused seats · Next renewal) → status chips (All 8 · Active 7 · Paused 1 · Cancelled 0) → grid of subscription cards (`minmax(300px)`, 360 × 296): mark, name + kind, price per month, seats **stepper** with a usage meter, renewal date, Pause / Cancel (or Resume). Pausing re-orders the cards (Flip) and re-counts the KPIs.

## 7. Feedback — `/feedback/{share|roadmap}`
Header: H1 "Feedback", sub "Tell us what works, what doesn't, and what to build next"; action **Suggest an idea**. Tabs: Share feedback · Roadmap (7).
**Share**: `1.3fr 1fr` — **Send feedback** form (type segmented Idea / Something broke / Praise; 5-star rating; textarea; "may contact me" checkbox; Send) and **You sent** history.
**Roadmap**: 4 lanes (Under review · Planned · Building · Shipped), each with idea cards (vote button with count + title + description). Voting re-sorts with Flip. On mobile a segmented picker shows one lane at a time.

## 8. Settings — `/settings/{profile|security|notifications|appearance|data}`
Header: H1 "Settings", sub "Your profile, security and how Kovra looks". 5 tabs.
- **Profile**: profile summary card (avatar, name, role chips, key-value list) + **Personal details** form (name, email, phone, location, role, company; Discard / Save changes).
- **Security**: **Two-step sign-in** switch; **Change password** (password + strength meter of 4 segments, Update password); **Where you're signed in** (sessions with Sign out).
- **Notifications**: "Email me about" switches (Payments received, Overdue invoices, Renewals, Insights, Weekly summary).
- **Appearance** (h 1418): `1fr 300px` — settings rows (Theme, Palette, Primary, Secondary, Tint, Text size, Glow, Heading font, Style, Roundness, Density, Focus ring, Motion; Reset to defaults) + a **sticky live preview** (mini account card, mini bars, primary/secondary buttons, input, link). All changes apply app-wide instantly.
- **Data**: Export transactions, Default currency, Reset the demo data, Sign out everywhere.

## 9. Help center — `/help/{guides|contact}`
Header: H1 "Help center", sub "Answers in a minute, a person within a day". Tabs: Guides · Contact us.
**Guides** (h 1192): hero search card ("How can we help?", 50 h input) → 4 topic cards (Getting started 2 · Invoices 3 · Wallets & exchange 2 · Security 2; selecting one filters the FAQ) → **Common questions** accordion (9 items).
**Contact us**: `1.4fr 1fr` — **Send us a message** form (subject, topic select, message, Send) + **Your tickets** list.

## 10. Sign-in — shown when signed out (after "Log out")
Screens: `ix-logout-to-signin`. Two columns `1.05fr 1fr`:
- **Art panel** (`--panel`, radius 28, margin 14, padding 40): brand, pitch "Every account, wallet and invoice — one calm view." (the accent word is coloured), and two tilted floating tiles (Main balance $28,520.30 +1.5 %; hot "Cash flow · Nov" tile with a mini bar chart).
- **Form**: "Welcome back" (clamp 28–38 px), lead copy, Email, Password (eye toggle), Remember me, Forgot password?, **Sign in** (lg, block), demo-credentials hint, date.
Errors shake the form and show inline messages. On mobile the art panel shrinks and the tiles are hidden.

## 11. Global overlays (any page)
Command palette (⌘K / Ctrl+K / sidebar Search), Notifications, Inbox, Account menu (theme Dark / Light / Match system, Profile, Appearance, Keyboard shortcuts `?`, Log out), Share modal (invite by email with Can view / Can edit, people list, Copy link, Done), Upgrade → **"Choose your plan"** modal (`ix-modal-upgrade-plans`: Monthly ↔ "Yearly · 2 months free" switch; plan radio cards **Pro $16.00/mo** "1 owner · 10 wallets" and **Team $39.00/mo** "5 seats · roles · audit log"; Not now · "Upgrade · $16.00/mo"), Keyboard shortcuts modal (`?`, `ix-keyboard-shortcuts`). Unknown routes render the Dashboard. See `INTERACTIONS.md`.

---

## 12. VendTech24 page mapping (recommendation)

| Kovra page | VendTech24 page | Notes |
|---|---|---|
| Dashboard | **Fleet overview** | Hot card = today's revenue; other cards = cash in machines, cashless share. Wallet tiles → top locations or machine status. Cash flow → sales per day/month. Recent activity → live vend feed |
| Analytics | **Sales analytics** | Tabs: Overview · Products (best sellers, margin) · Machines (uptime, revenue per machine) |
| Transactions | **Sales & payments** | History = vend log; "Send money" → refunds / payouts |
| Invoices | **Billing** | Site-owner commissions, customer invoices |
| Recurring | **Service schedule** | Restock and maintenance runs; the calendar view fits route planning |
| Subscriptions | **Machines & telemetry** | Cards per machine or SIM plan; stepper → slot capacity |
| Feedback | Feedback / roadmap | Keep as is |
| Settings | Settings | Profile, security, notifications, appearance, data |
| Help center | Help | Keep |
| — | **Inventory** (new) | Table + drawer pattern from Transactions / Invoices |
| — | **Machine detail** (new) | Drawer or full page reusing KPI + chart + table patterns |
