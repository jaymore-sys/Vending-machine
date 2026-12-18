# Production readiness — dashboard work (items 1–4)

Written 18 Dec 2026. What the dashboard still needs before daily real use, and exactly what each change does.
Razorpay (waiting for credentials) and Part 9 (arriving from the backend) are tracked separately; item 1 and item 2 are planned to land together with Part 9 because they touch the same code.

Status key: ⏳ planned · 🔧 in progress · ✅ done

---

## 1. Load data in pages, not all at sign-in ⏳

**Problem today.** After sign-in `src/data/live.ts` downloads every order, payment, refund, stock receipt, ledger line, adjustment and refill task, plus details for each. Sign-in already takes about 10 s with test data; it grows with every sale and every client.

**What changes**
- Long lists ask the API for one page at a time, with the filters the user picked (date range, machine, status, search) and the sort column. The API already supports `?page=&limit=&sort=` and filters on these lists.
  - Orders, Payments, Refunds (Sales)
  - Stock ledger, Stock receipts, Adjustments (Inventory)
  - Refill history (Refills)
  - Resolved alerts (Alerts → Resolved / All)
  - Machine activity
- Short setup lists stay loaded at sign-in (they are small and every screen uses them): roles, users, warehouses, locations, groups, models, machines + slots, brands, categories, products, warehouse stock, open alerts, open refill tasks.
- Home page figures and reports switch to the Part 9 endpoints (`/dashboard/summary`, `/reports/{name}`) instead of being added up in the browser from all orders.
- The table component (`DataTable`) gets a "server" mode: page buttons, sort and filters send a new request; a loading row shows while it waits. One component, one more variant — no second table.
- CSV export asks the API for the file (`?format=csv`) instead of building it from what is on screen.

**Result.** Sign-in loads only what the first screen needs; lists open in about a second whatever the size of the database.

**Files.** `src/data/live.ts`, `src/data/api.ts`, `src/components/table.tsx` (DataTable), `src/pages/Sales.tsx`, `Stock.tsx`, `Refills.tsx`, `Alerts.tsx`, `MachineAdmin.tsx` (activity), `Dashboard.tsx`, `Reports.tsx`.

**Checks.** Each list: first page, next page, sort, every filter, search, export — as Administrator and as client Admin; compare totals with the API.

---

## 2. Remove demo leftovers ⏳

**What changes**
- Machine → Service tab: remove "Simulated sale" (real machines now create real orders).
- Admin → System settings: remove the "Demo data in this browser" card and its "Reset all data" button.
- Once Part 9 is connected: remove the last demo collections (app releases, rollouts, settings, audit log, generated/scheduled reports) from browser storage, the sample-data generator (`seed`), `resetDemo`, and the "Demo data" label in the top bar.
- Old browser storage from the demo period is cleared once on the next visit.

**Result.** Nothing on the site shows or saves made-up data; every number comes from the database.

**Files.** `src/data/db.ts`, `src/data/api.ts`, `src/pages/MachineDetail.tsx`, `src/pages/Admin.tsx`, `src/components/layout.tsx`.

**Checks.** Every page loads with no demo label; nothing written to browser storage except per-browser conveniences (theme, pinned reports, alert "read" marks, table columns).

---

## 3. Behave well when something fails ⏳

**What changes**
- **Server unreachable** (no internet, API down): a banner at the top — "Can't reach the server. Retrying…" — that retries on its own and disappears when the connection is back. Buttons that save are disabled while it shows, so no change is lost silently.
- **Data didn't fully load** (one list failed at sign-in): a banner "Some data didn't load" with a Retry button, instead of an empty page that looks like "no data".
- **Session expired**: one clear message "Your session ended, please sign in again", then the sign-in page, returning to the same page after sign-in.
- **Error messages**: the API's message is shown in plain words for the common codes (already partly done); unknown errors show "Something went wrong" plus the request ID to send to the backend team.
- **Too many sign-in attempts** (the API blocks after 10 a minute): "Too many attempts, wait a minute" instead of a network error.

**Result.** The user always knows whether the problem is their connection, their permissions or the server, and what to do.

**Files.** `src/data/auth.ts`, `src/data/live.ts`, `src/state/app.tsx`, `src/components/layout.tsx`, `src/pages/Login.tsx`.

**Checks.** Block the API in the browser during use, during sign-in and while saving; expire the session; wrong password 11 times on a QA account (not the real one).

---

## 4. Security headers on the website ⏳

**What these are.** Instructions the website sends to the browser with every page, telling it what the page is allowed to do. They don't change how the dashboard looks or works; they stop other sites and injected code from misusing it.

**Today** the site sends only `upgrade-insecure-requests` (from Hostinger).

**What changes** — added to `.htaccess` (the hosting config in the repo root):

| Header | What it stops |
|---|---|
| `Strict-Transport-Security` | Browsers never open the site over plain http again, even if someone types http:// |
| `Content-Security-Policy` | The page may only load its own code, and talk only to `api.vendtech24.com`. Code injected from anywhere else is blocked |
| `X-Frame-Options` / `frame-ancestors` | Another website can't show the dashboard inside a hidden frame to trick users into clicking (clickjacking) |
| `X-Content-Type-Options: nosniff` | The browser won't treat a file as a script unless it is one |
| `Referrer-Policy` | Page addresses (machine codes, order numbers) aren't sent to other sites |
| `Permissions-Policy` | The page can't use camera, microphone or location |
| http → https redirect | Any http:// link goes to https:// |

The one inline script (the preloader) is allowed by its exact fingerprint (hash), recalculated by `npm run site`, so no other inline code can run.

**Files.** `.htaccess`, `app/package.json` (site script), a small script to write the hash.

**Checks.** Sign-in, every page, product images, preloader, CSV download, PDF print; the browser console shows no blocked requests; headers checked with `curl -I`.

---

## Order of work

1. Item 4 (small, independent) and item 3.
2. Part 9 connection together with items 1 and 2.
3. Then: automated tests, responsive check on real data, staging site.

Each item is tested on a local build against the real API, pushed, put live, and recorded in `DEVELOPMENT_PROGRESS.md`. This file is updated as each item moves to ✅.
