# Code2Hire (`/admin/jobs` & Job Management) — QA Automation Bug & Error Report

**Target Application:** `https://beta.code2hire.ai/admin/jobs` (Code2Hire `V02.01.13`)  
**Test Framework:** Cypress `16.5.1` + Mocha/Chai + `cypress-mochawesome-reporter`  
**Execution Mode:** Headless (`npx cypress run`, Electron 150, `1440×900` desktop viewport)  
**HTML Report:** `cypress/reports/index.html`  
**JSON Report:** `cypress/reports/index.json`

---

## 1. Execution Summary (Latest Run)

| Spec File | Module Covered | Total | Passed | Failed | Skipped | Duration |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `cypress/e2e/tests/01_auth_session.cy.js` | Authentication & Session Handling | 10 | 10 | 0 | 0 | 28s |
| `cypress/e2e/tests/02_admin_jobs_dashboard.cy.js` | Jobs Dashboard & Listing (`/admin/jobs`) | 13 | 12 | 1 | 0 | 34s |
| `cypress/e2e/tests/03_search_filter.cy.js` | Search & Filter (`/admin/jobs`) | 10 | 9 | 1 | 0 | 22s |
| `cypress/e2e/tests/04_create_edit_job.cy.js` | Create & Edit Job Flows (`/app/jobs/new`, `/app/jobs/:id`) | 8 | 7 | 1 | 0 | 42s |
| `cypress/e2e/tests/05_status_actions_errors.cy.js` | Status Toggles, Actions, Modals & Error Audit | 8 | 6 | 2 | 0 | 39s |
| **Total** | **All Modules** | **49** | **44** | **5** | **0** | **2m 47s** |

### Global Console & Network Audit Observations
- **Live Read-Only & Navigation Flows (`GET` endpoints):** No `console.error`, no uncaught exceptions, and zero unexpected `4xx/5xx` API responses were observed across `/admin/jobs`, `/admin/companies`, `/admin/rounds`, `/admin/reports`, `/admin/users`, `/app/jobs`, `/app/jobs/new`, or `/app/jobs/:id` during normal positive flows.
- **Unauthenticated Protection:** Direct `GET /api/platform/jobs` without a session correctly returns HTTP `401`, and navigating to `/admin/jobs` unauthenticated redirects to `/login?next=%2Fadmin%2Fjobs`.
- **Architecture Note:** `/admin/jobs` is a read-only cross-company listing (`"Every company's jobs. Open support access from the company to work on one."`). Job Create/Edit/Close/Archive workflows live in the company workspace (`/app/jobs`, `/app/jobs/new`, `/app/jobs/:id`), entered via **Support access** from `/admin/companies/:id`.

---

## 2. Discovered Bugs & Defects (Categorized by Module)

### Module: Search & Filter (`/admin/jobs`)

#### BUG-01: `Clear filters` resets visual inputs and status, but triggers API fetch with stale `q` search query
- **Severity:** High
- **Test Case:** `03_search_filter.cy.js` → `combines search + status filter and resets all filters via Clear filters button`
- **Steps to Reproduce:**
  1. Log in as superadmin (`super@code2hire.ai`) and open `/admin/jobs`.
  2. Change the `Status` dropdown (`select[aria-label="Status"]`) to `Live` (`live`).
  3. Type `Developer` into the `Search…` input (`input[aria-label="Search"]`) and wait for `GET /api/platform/jobs?q=Developer&sort=created&dir=desc&page=1&size=25&status=live` to finish.
  4. Click the `Clear filters` button in `div.tbl-bar`.
- **Expected Result:**
  - Both the search term (`q`) and status filter (`status`) are cleared in application state and UI, and the app fetches `GET /api/platform/jobs?sort=created&dir=desc&page=1&size=25` (returning all unfiltered jobs).
- **Actual Result:**
  - The search input visually clears to empty (`Search...`) and the status dropdown resets to `Status: all`, **but** the request fired on click is `GET /api/platform/jobs?q=Developer&sort=created&dir=desc&page=1&size=25`. The table remains filtered by `Developer` while displaying an empty search bar (UI-to-data state mismatch).
- **Network / Assertion Log:**
  - Request observed after clicking `Clear filters`: `GET 200 https://beta.code2hire.ai/api/platform/jobs?q=Developer&sort=created&dir=desc&page=1&size=25`
  - Assertion failure: `AssertionError: expected 'https://beta.code2hire.ai/api/platform/jobs?q=Developer&sort=created&dir=desc&page=1&size=25' to not include 'q=Developer'`
- **Evidence Screenshot:** `cypress/screenshots/03_search_filter.cy.js/Module 3 Search & Filter (adminjobs) -- Status Filter & Combined Reset Behavior -- combines search + status filter and resets all filters via Clear filters button (failed).png`

---

### Module: Create / Edit Job (`/app/jobs/:id` via Support Access)

#### BUG-02: Edit Job modal fails silently with no UI error feedback when `PATCH /api/jobs/:id` returns HTTP 500
- **Severity:** High
- **Test Case:** `04_create_edit_job.cy.js` → `handles failed Edit Job API save (500) gracefully without closing modal silently`
- **Steps to Reproduce:**
  1. Enter Support Access for a company via `/admin/companies` → `Open support access` → `/app/jobs`.
  2. Open any job detail page (`/app/jobs/:id`, e.g., `/app/jobs/166`) and click `Edit job`.
  3. Modify the `Job title` field so `Save changes` becomes enabled.
  4. Click `Save changes` when `PATCH /api/jobs/166` fails with HTTP `500` (`{"detail":"Database update failed"}`).
- **Expected Result:**
  - The modal remains open and displays a clear error alert, banner, or toast informing the user that saving failed.
- **Actual Result:**
  - The modal stays open with `Changed: Title` and `Save changes` enabled, **but zero error message, alert, or toast is displayed anywhere in the UI** (verified over the full 12s retry window). Users receive no feedback that their save failed.
- **Network / Assertion Log:**
  - Stubbed response triggered by UI action: `PATCH 500 /api/jobs/166`
  - Assertion failure: `AssertionError: Timed out retrying after 12000ms: expected false to be true` (no error text or `[role="alert"]` / `.err` rendered).
- **Evidence Screenshot:** `cypress/screenshots/04_create_edit_job.cy.js/Module 4 Create & Edit Job Flows (via Support Access) -- Edit Job Modal, Tabs & Discard Guard (appjobsid) -- handles failed Edit Job API save (500) gracefully without closing modal silently (failed).png`

#### BUG-03: Form field element IDs (`#f1`, `#f2`, …) regenerate when switching tabs inside Edit Job modal
- **Severity:** Medium
- **Observed In:** `04_create_edit_job.cy.js` (initial run when targeting `#f1` after switching `Details` → `Skills` → `History` → `Details` inside `div.modal[role="dialog"]`).
- **Steps to Reproduce:**
  1. Open `Edit job` modal on `/app/jobs/:id`.
  2. Inspect the `Job title *` input (`id="f1"` on initial mount).
  3. Switch to `Skills`, then `History`, then back to `Details`.
- **Expected Result:**
  - Stable, deterministic field IDs or `name` attributes across tab transitions for accessibility, browser autofill, and testability.
- **Actual Result:**
  - Remounting the `Details` tab causes the form helper to increment IDs (`#f1` no longer exists on `Details` after switching tabs).
- **Note:** Automated tests were updated to locate the input via its `<label>` (`Job title`) rather than the dynamic ID.

---

### Module: Status Toggles & Delete / Archive Actions (`/app/jobs/:id` via Support Access)

#### BUG-04: `Close job` executes immediately without confirmation and throws an unhandled Promise rejection (`unhandledrejection`) on HTTP 500
- **Severity:** High
- **Test Case:** `05_status_actions_errors.cy.js` → `shows error feedback if Close job API returns HTTP 500 without unhandled rejection`
- **Steps to Reproduce:**
  1. Open a live job detail page via Support Access (`/app/jobs/166`).
  2. Click the `Close job` button in the top action bar.
  3. Observe confirmation behavior and application behavior when `POST /api/jobs/166/close` returns HTTP `500`.
- **Expected Result:**
  1. A confirmation dialog should prompt the user before closing a live job (consistent with `Archive` and `Sign out`).
  2. A `500` API error should be caught cleanly by the UI handler without leaking an unhandled Promise rejection to `window`.
- **Actual Result:**
  1. Clicking `Close job` immediately sends `POST /api/jobs/166/close` with **no confirmation modal**.
  2. When `POST /api/jobs/166/close` returns HTTP `500`, the red error toast `"Something went wrong on our side. Please try again."` renders, **and** the application throws an uncaught **`unhandledrejection`** into `window`.
- **Console / Uncaught Exception Log:**
  - Network: `POST 500 /api/jobs/166/close`
  - Uncaught exception: `unhandledrejection: Error: Something went wrong on our side. Please try again.` at `https://beta.code2hire.ai/app/jobs/166`
  - Assertion failure: `AssertionError: BUG: Close job 500 triggers an unhandled Promise rejection in application code: expected 1 to equal 0`
- **Evidence Screenshot:** `cypress/screenshots/05_status_actions_errors.cy.js/Module 5 Status Toggles, Actions, Modals & Global Error Audit -- Status Toggles & Archive Error Handling (Stubbed APIs) -- shows error feedback if Close job API returns HTTP 500 without unhandled rejection (failed).png`

#### BUG-05: `Archive` job throws an unhandled Promise rejection and shows no visible error feedback when `POST /api/jobs/:id/archive` returns HTTP 500
- **Severity:** High
- **Test Case:** `05_status_actions_errors.cy.js` → `handles Archive action confirmation and stubbed 500 failure safely`
- **Steps to Reproduce:**
  1. Open a job detail page via Support Access (`/app/jobs/166`).
  2. Click `Archive` and confirm the action in the confirmation modal (`button.btn.primary`).
  3. Observe UI state and console/window errors when `POST /api/jobs/166/archive` returns HTTP `500`.
- **Expected Result:**
  - The error is caught cleanly without throwing an unhandled Promise rejection, and a visible error toast or alert informs the user that archiving failed.
- **Actual Result:**
  - The confirmation modal closes, an **`unhandledrejection`** (`Error: Something went wrong on our side. Please try again.`) is thrown to `window`, and **no error message/toast is visible on the page** (verified across 12s retry window).
- **Console / Uncaught Exception Log:**
  - Network: `POST 500 /api/jobs/166/archive`
  - Uncaught exception: `(uncaught exception) Error: Something went wrong on our side. Please try again.`
  - Assertion failure: `AssertionError: Timed out retrying after 12000ms: expected false to be true` (no visible error feedback found in `body`).
- **Evidence Screenshot:** `cypress/screenshots/05_status_actions_errors.cy.js/Module 5 Status Toggles, Actions, Modals & Global Error Audit -- Status Toggles & Archive Error Handling (Stubbed APIs) -- handles Archive action confirmation and stubbed 500 failure safely (failed).png`

---

### Module: Jobs Dashboard & Listing (`/admin/jobs`)

#### BUG-06: Intermittent pagination state mismatch — `page=2` API succeeds but UI pager stays on Page 1 (`1–25 of 167`)
- **Severity:** Medium
- **Test Case:** `02_admin_jobs_dashboard.cy.js` → `navigates between page 1 and page 2 using pager controls`
- **Steps to Reproduce:**
  1. Open `/admin/jobs` and wait for initial jobs list (`page=1`, `size=25`).
  2. Click the `Next page` button (`button[aria-label="Next page"]`).
- **Expected Result:**
  - `GET /api/platform/jobs?...&page=2&size=25` returns page 2 records, the UI range updates to `26–50 of 167`, active button `button.on` displays `2`, and `Previous page` becomes enabled.
- **Actual Result:**
  - Intermittently (observed in 2 of 3 test runs), `GET /api/platform/jobs?sort=created&dir=desc&page=2&size=25` returns HTTP `200` with `{ page: 2, total: 167, items: [25 items] }`, **yet** the UI pager remains stuck displaying `1–25 of 167`, active page button `1`, and `Previous page` disabled.
- **Network / Assertion Log:**
  - Logged response: `Page 2 response page=2, total=167, count=25`
  - Assertion failure: `Timed out retrying after 12000ms: expected <button.on> to contain text '2', but the text was '1'`
- **Evidence Screenshot:** `cypress/screenshots/02_admin_jobs_dashboard.cy.js/Module 2 Jobs Dashboard & Listing (adminjobs) -- Pagination, Density & Column Controls -- navigates between page 1 and page 2 using pager controls (failed).png`

---

## 3. Additional Observations (Low / Performance & Architectural Notes)

- **OBS-01 (Low / UX — Responsive Sidebar):** During initial browser inspection at narrow split-pane widths (`~620–636px`), `aside[aria-label="Main navigation"]` collapsed/moved off-canvas without a visible hamburger toggle in `header.top`. In Cypress desktop (`1440×900`) and tablet (`768×1024`) viewports, no horizontal overflow occurred (`scrollWidth <= clientWidth + 2`).
- **OBS-02 (Info — Read-Only Platform View):** `/admin/jobs` itself has no Create/Edit/Delete controls; users must navigate to `/admin/companies` → select a company → `Open support access` → `/app/jobs`.
- **OBS-03 (Low / Performance — Sign Out Landing Redirect):** After confirming `Sign Out`, the app redirects to `https://beta.code2hire.ai/` (`/`), whose heavy landing page assets took `18–32s` to fire `window.onload` in headless Electron (`pageLoadTimeout` in [cypress.config.js](file:///C:/Users/Ravina/.gemini/antigravity/scratch/code2hire-jobs-qa/cypress.config.js) was increased to `60000ms` so the test no longer times out).
