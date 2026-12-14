# Code2Hire Recruiter E2E QA Execution & Defect Report

**Target Application:** `https://beta.code2hire.ai/login` (Code2Hire `V02.01.13`)  
**Account Tested:** `rahul@acme.test` (Acme Technologies — Recruiter / Interviewer)  
**Browser & Viewport:** Desktop Chrome `159` (`npx cypress run --browser chrome --headless`), `1920×1080`  
**Automation Spec:** `cypress/e2e/tests/06_recruiter_e2e_workflow.cy.js`  
**HTML Report:** `cypress/reports/index.html`  
**JSON Report:** `cypress/reports/index.json`  
**Execution Video:** `cypress/videos/06_recruiter_e2e_workflow.cy.js.mp4`

---

## 1. Executive Summary

- **Final E2E Chrome Run (`1920×1080`):** **10 / 10 tests passed** (`0` failed, `0` skipped, duration `24s`).
- **End-to-End Flow Verified:** Login as `rahul@acme.test` → Hira AI Job Drafting (`POST /api/jobs/draft` `200 OK` in `6,736ms`) → Skills & `Level 2` / `Must-have` configuration → Round 3 switch to `AI interview · Hira` → Job Details & `Create and publish` (`● Live`) → `+ Add candidate` onboarding → Immediate **Talent pool** visibility (without hard refresh) & job assignment → Candidate pipeline selection & **Invite to next round** scheduling.
- **Console & Network Health (`1920×1080` E2E run):** Zero `console.error` events, zero uncaught exceptions, and zero HTTP `4xx/5xx` responses across the entire flow.
- **Defects Identified Across E2E & Responsive Audits:** **5 UI/UX/Functional defects** documented below (including stale Round 3 name on dropdown switch, `Ask Hira` / sticky-header overlap at `1280×720` laptop width, `+ Add candidate` accessibility & on-blur shift, and indistinguishable duplicate job titles in Talent Pool assignment).

---

## 2. Structured Test Case Matrix

| Test ID | Module | Scenario | Key Steps Executed | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-E2E-01** | Module A: Auth & Navigation | Recruiter login & dashboard load | Open `/login`, enter `rahul@acme.test` + password, click **Sign in**, verify greeting, click **New job with Hira**. | Login returns `200`, dashboard shows `"Good morning, Rahul"`, navigates to `/app/jobs/new`. | `POST /api/auth/login` returned `200`, `h1` rendered `"Good morning, Rahul"`, navigated to `/app/jobs/new`. | **PASS** |
| **TC-E2E-02** | Module B: Step 1 (Describe) | AI job drafting with Hira | Enter `"QA testing"` in JD textarea, click **Draft with Hira**, wait for `/api/jobs/draft`. | `POST /api/jobs/draft` returns `200` and populates Step 2. | Returned `HTTP 200` in `6,736 ms`; advanced cleanly to Step 2. | **PASS** |
| **TC-E2E-03** | Module B: Step 2 (Skills) | AI defaults, `Level 2` & `Must-have` selection | Verify Title `"QA Test Engineer"` & Level `"Mid"`, set all skill levels to `Level 2`, check all `Must-have` boxes, scroll & audit overlap/clipping, click **Next**. | Title/level match, all skills updated to `Level 2` & `Must-have`, no overlap at `1920×1080`, advances to Step 3. | All assertions passed; `Level 2` & `Must-have` applied to all populated QA skills; zero overlap at `1920×1080` (see `DEF-E2E-02` for `1280×720`). | **PASS** |
| **TC-E2E-04** | Module B: Step 3 (Rounds) | Switch Round 3 to `AI interview · Hira` | Verify Round 3 defaults to `live`, switch to `ai_interview`, verify `Isha` sub-options remove cleanly, check round name sync & overlap, click **Next**. | Dropdown updates to `AI interview · Hira`, `div.isha-help` removes, advances to Step 4. | Dropdown & `Isha` sub-options updated cleanly; however, when AI drafts `"Live ..."` in Round 3 title, title stays stale (`DEF-E2E-01`). | **PASS** *(with `DEF-E2E-01`)* |
| **TC-E2E-05** | Module B: Step 4 (Details) | Populate job metadata & deadline | Set Location `Bengaluru`, Work mode `hybrid`, Team `Engineering`, Visibility `private`, Salary `1200000`–`1800000`, Hires `1`, Deadline `2026-12-31`, audit scroll geometry, click **Next**. | All fields accept valid values without overlap/clipping and advance to Step 5. | All fields populated and validated; advanced cleanly to Step 5. | **PASS** |
| **TC-E2E-06** | Module B: Step 5 (Review) | Publish Live job & check duplicate/state reset | Verify summary tags (`QA Test Engineer`, `Bengaluru`), click **Create and publish**, verify single `POST /api/jobs` + `POST /api/jobs/:id/publish`, check `● Live` badge & wizard reset on `/app/jobs/new`. | Single `POST /api/jobs` (`200`), job publishes (`● Live`), revisiting `/app/jobs/new` shows empty form. | Published `QA Test Engineer` cleanly (`1` `POST /api/jobs` call), `span.chip.good` showed `Live`, wizard cleared on revisit. | **PASS** |
| **TC-E2E-07** | Module C: Add Candidate | Header `+ Add candidate` onboarding | Click `+ Add candidate`, fill letters-only Full Name, Email, Phone, City `Bengaluru`, expand `More details`, add Headline, Experience (`4`), Skills (`Cypress`, `API Testing`, `SQL`), Resume text, submit & close share-link modal. | `POST /api/candidates` returns `200`/`201`, displays confirmation link modal, closes cleanly. | `POST /api/candidates` returned `200`, confirmation modal (`"<Name> added"`) appeared and closed cleanly. | **PASS** |
| **TC-E2E-08** | Module C: Talent Pool | Immediate sync & assign to `QA Test Engineer` | Click **Talent pool** (no hard refresh), search candidate, check row checkbox, click **Add to a job**, select newly created `QA Test Engineer` by ID, click **Add**. | Candidate appears immediately without reload; assignment API succeeds (`200`/`201`). | `GET /api/talent-pool` returned `200`; candidate appeared immediately; linked to `QA Test Engineer` (`200`/`201`). | **PASS** |
| **TC-E2E-09** | Module D: Pipeline & Invite | Select candidate & send round invitation | Open **Jobs** → newly created `QA Test Engineer` (`Live`), select candidate checkbox, click **Invite to next round**, select Round 4 (`Live interview`), select Interviewer & future `When`, click **Send invites**. | Invite modal submits (`200`/`201`), closes, and displays confirmation toast / stage update. | Invite sent (`200`/`201`), modal closed, and pipeline/notification confirmation verified. | **PASS** |
| **TC-E2E-10** | Cross-Module Audit | UI overlap, header clipping & error audit | Flush `e2e_findings.json` and assert zero console errors, zero `4xx/5xx` APIs, and zero `1920×1080` geometry defects. | Clean execution with zero runtime/API errors. | Passed in final `1920×1080` run; see Section 3 for defects found across runs & `1280×720` viewport. | **PASS** |

---

## 3. Discovered Defects & UI/Functional Issues

### DEF-E2E-01: Switching Round 3 from `Live interview` to `AI interview · Hira` retains stale `"Live ..."` Round Name
- **Module:** Job Creation Wizard — Step 3 (`Rounds`)
- **Severity:** Medium
- **Steps to Reproduce:**
  1. On `/app/jobs/new`, enter `"QA testing"` and click **Draft with Hira**.
  2. Proceed to Step 3 (`Rounds, in order`).
  3. Observe Round 3 when Hira populates a title containing `"Live"` (e.g., `"Live technical interview with test design exercise"` or `"Live Technical Interview: Test Design and Automation Scenario"` — observed in 4 of 5 live runs).
  4. Change `select[aria-label="Round 3 type"]` from `Live interview` (`live`) to `AI interview · Hira` (`ai_interview`).
- **Expected Result:**
  - In addition to removing `div.isha-help` (`Isha's help`) sub-options, the round name should either update to match `AI interview · Hira` or prompt/flag that the title still says `"Live ..."`.
- **Actual Result:**
  - `div.isha-help` removes cleanly, **but** `input[aria-label="Round 3 name"]` remains unchanged (`"Live technical interview with Isha copilot: test scenario walkthrough"`).
- **Evidence (Observed Logs across runs `task-221`, `task-231`, `task-243`, `task-253`):**
  - `[E2E_FINDING] {"type":"DROPDOWN_STALE_ROUND_NAME","step":"Module B - Step 3","detail":"Switching Round 3 from \"Live interview\" to \"AI interview · Hira\" left round name unchanged as \"Live Technical Interview: Test Design and Automation Scenario\""}`

---

### DEF-E2E-02: Floating `Ask Hira` button overlap & 60px sticky header clipping at standard laptop viewport (`1280×720`)
- **Module:** Job Creation Wizard (Steps 2–5), Talent Pool (`/app/talent`), Job Detail (`/app/jobs/:id`)
- **Severity:** Medium
- **Steps to Reproduce:**
  1. Open `/app/jobs/new` (after `Draft with Hira`), `/app/talent`, or `/app/jobs/98` at `1280×720` viewport.
  2. Inspect bottom-right controls and scroll down inside Steps 2–5.
- **Expected Result:**
  - Action buttons (`Next`, `New link`, `Columns`) and form inputs should remain unobstructed by the floating `Ask Hira` button (`button.ask-fab`), and scrolled elements should clear the 60px sticky `header.top` (`scroll-margin-top`).
- **Actual Result:**
  - At `1920×1080` Desktop Chrome, the centered layout leaves enough margin so `Ask Hira` does not overlap form controls.
  - At laptop viewport (`1280×720`, observed during browser exploration `subagent 88e465e3`), `button.ask-fab` (`x: 1140..1260, y: 604..652`) occluded Step 2 skill rows 3–4, Step 3 `Next`, Step 4 Client name (`#f14`), Talent Pool row 5 `New link`, and Job 98 `Columns` button; scrolling caused the 60px sticky header to clip Step 2 skill rows (`y: 38..76`), Step 4 Location (`y: 8.4..46.4`), and Job 98 `tablist`.

---

### DEF-E2E-03: `+ Add candidate` modal accessibility (`label[for]`) & on-blur validation layout shift
- **Module:** Candidate Onboarding (`+ Add candidate` modal)
- **Severity:** Low
- **Steps to Reproduce:**
  1. Click `+ Add candidate` in the top header.
  2. Focus `Full name *` (leaving it empty) and click `▸ More details (optional)`.
  3. Also inspect `label[for]` associations for `Full name`, `Email`, and `Phone`.
- **Expected Result:**
  - `label[for]` should point directly to each `<input>` element, and clicking `▸ More details` should expand the optional section on the first click without shifting away under the cursor.
- **Actual Result:**
  - `label[for]` points to wrapper containers (`div.picker` / `div.input-group`) instead of `<input>`.
  - Blurring empty `Full name *` injects `"This is required."` (`span.field-err[role="alert"]`), pushing `▸ More details` downward so the initial click misses (`aria-expanded` remains `"false"`).

---

### DEF-E2E-04: Duplicate job titles are indistinguishable in Talent Pool `Add N person to a job` dropdown
- **Module:** Talent Pool (`/app/talent` → `Add to a job`)
- **Severity:** Low
- **Steps to Reproduce:**
  1. Publish more than one `Live` job titled `"QA Test Engineer"`.
  2. In `/app/talent`, select a candidate and click **Add to a job**.
  3. Open the `Live job` `<select>` dropdown.
- **Expected Result:**
  - Each option should include a distinguishing identifier (e.g., job ID, team, or creation date) when multiple live jobs share the same title.
- **Actual Result:**
  - Multiple identical `"QA Test Engineer"` `<option>` labels appear with no distinguishing metadata (causing `cy.select('QA Test Engineer')` in `task-263` to fail on ambiguous matches until switched to select by job `id` value).

---

### DEF-E2E-05: In-flight `GET` requests aborted (`status: 0`) during rapid SPA route navigation
- **Module:** Global Navigation / Inbox & Jobs Fetchers
- **Severity:** Low
- **Observed In:** Browser exploration network audit (`subagent 88e465e3`).
- **Details:** Rapidly navigating across `/app/today`, `/app/jobs`, `/app/talent`, and `/app/jobs/98` left 4 in-flight `GET` requests (`/api/inbox/notifications`, `/api/inbox/today`, `/api/jobs?...`, `/api/jobs/98/applications?...`) aborted with `status: 0` (non-fatal; no `4xx/5xx` or console errors observed).

---

### DEF-E2E-06: Step 4 `Team` dropdown permits invalid team selection / `No team`, failing late at Step 5 with HTTP `403`
- **Module:** Job Creation Wizard — Step 4 (`Details`) & Step 5 (`Review`)
- **Severity:** Medium
- **Observed In:** Combined Electron run (`06_recruiter_e2e_workflow.cy.js` → `TC-E2E-06`) & `/api/company` inspection.
- **Details:** `/api/company` returns `"job_no_team": false` and `"job_teams": [1]` (`Engineering`) for `rahul@acme.test`. However, Step 4 does not enforce/disable unauthorized `"No team"` or other team options in the `Team` dropdown, allowing the user to reach Step 5 (`Create and publish`) before rejecting with `POST /api/jobs` → `HTTP 403 {"error":"You can create jobs only in your own team."}`.

---

## 4. Automation Artifacts Created
- **Page Objects (`cypress/e2e/pages/`):**
  - `RecruiterDashboardPage.js`
  - `JobWizardPage.js` (updated with resilient label-based locators)
  - `AddCandidateModal.js`
  - `TalentPoolPage.js`
  - `JobDetailPage.js` (updated with pipeline checkbox & `Invite to next round` modal locators)
- **E2E Spec:** `cypress/e2e/tests/06_recruiter_e2e_workflow.cy.js`
- **Reports:** `cypress/reports/index.html`, `cypress/reports/index.json`, `cypress/reports/e2e_findings.json`
