# TPO Dashboard — Complete Documentation

**Repository:** Multi-Round-Assessment  
**Branch / commit baseline:** `feature/akshada` / `d80b9424568f4f38419405d9ca6c1bd140f34568`  
**Documentation date:** 2026-12-04  
**Status:** Evidence-based, source-verified.

---

## 1. Document Purpose and Scope

This document describes every feature, workflow, UI component, API integration, permission rule, and metric definition currently implemented in the TPO (Training and Placement Officer) Dashboard of the EDI5 application. It is written for developers, testers, project evaluators, and new team members who need to understand the dashboard without exploring the codebase.

Evidence labels used throughout:

- **[Verified in source]** – directly confirmed in the current code.
- **[Backend-supported]** – backed by a real backend endpoint.
- **[Database-backed]** – traced to a model or query.
- **[Partially implemented]** – only some parts of the workflow exist.
- **[Demo data]** – frontend display-only fixture, not persisted or backend-generated.
- **[Not verified]** – insufficient evidence found.
- **[Not implemented]** – no implementation found.

---

## 2. Dashboard Overview

The TPO Dashboard is a multi-page React application spread across five routes, all sharing the `TPOLayout` sidebar/navbar wrapper. It gives a Training and Placement Officer:

- An institution-wide candidate pool view with live eligibility calculations.
- Mock Drive (placement simulation) lifecycle management: draft → publish → active → completed.
- A candidate directory with filtering, sorting, and a detailed student drawer.
- A readiness analytics page (drive activity + competency readiness + skill gaps + assessment evidence).
- An analytics page (recruitment KPIs, charts, competency insights, exports).

All TPO data is institution-wide. Faculty department scoping does not apply.

---

## 3. User Role and Access Requirements

### Frontend route protection

**File:** `frontend/src/App.jsx`, `frontend/src/components/RoleRoute.jsx`

All five TPO routes use `RoleRoute allowedRoles: ['tpo', 'admin']`.

```
/tpo/dashboard      → TPODashboard.jsx
/tpo/students       → TPOStudentsPage.jsx
/tpo/mock-drives    → TPOMockDrivesPage.jsx
/tpo/readiness      → TPOReadinessPage.jsx
/tpo/analytics      → TPOAnalyticsPage.jsx
```

`RoleRoute` reads role from `localStorage.role` (or from `JSON.parse(localStorage.user).role`). An unauthorized role is redirected to its own dashboard (faculty → `/faculty/dashboard`, student → `/dashboard`). Missing token → `/login`.

**[Verified in source]** `RoleRoute.jsx`, `App.jsx`.

### Backend role enforcement

All TPO-relevant endpoints enforce their own authorization independent of the frontend guard.

| Endpoint group | Check | Allowed roles |
|---|---|---|
| `GET /tpo/mock-drives/**` (read/write) | `_require_tpo_or_admin(current_user)` | `tpo`, `admin` |
| `POST /tpo/mock-drives/**` | Same | `tpo`, `admin` |
| `GET /mock-drives/**` (student side) | `_require_student` | `student` only |
| `GET /report/admin/cohort-stats` | `check_admin(current_user)` | `tpo`, `admin` |
| `GET /report/admin/analytics/overview` | `check_admin(current_user)` | `tpo`, `admin` |
| `GET /report/admin/readiness/overview` | `check_admin(current_user)` | `tpo`, `admin` |
| `GET /profile/cohort/students` | inline check | `faculty`, `tpo`, `admin` |
| `GET /profile/me` | `get_current_user` | Any authenticated |
| `POST /auth/register` | None (open) | Any; used by TPO to create students |

Error response on unauthorized: HTTP 403 with detail string.

**[Verified in source]** `app/api/v1/mock_drive.py`, `app/modules/report/routers/report_router.py`.

---

## 4. Navigation and Sidebar Structure

**Component:** `frontend/src/components/TPOLayout.jsx`

The layout is a hover-expandable desktop rail (collapsed: 80 px / `w-20`; expands to 256 px / `w-64` on hover or focus-within) plus a mobile drawer toggled by `TPOMenuButton`.

| Nav label | Icon | Route |
|---|---|---|
| Dashboard | Home | `/tpo/dashboard` |
| Drives | Target | `/tpo/mock-drives` |
| Candidates | Users | `/tpo/students` |
| Readiness | Gauge | `/tpo/readiness` |
| Analytics | AlertCircle | `/tpo/analytics` |
| TPO Profile | Target | `/profile` |

Logout: `Navbar` calls `onLogout={() => navigate('/login')}`. This is a client-side redirect only — no server-side token invalidation endpoint was identified.

Mobile sidebar: full-width drawer (`w-72`), opened by `TPOMenuButton`, closed by Escape key or backdrop click. Focus is returned to the trigger button on close.

**[Verified in source]** `TPOLayout.jsx` `navItems` array, `closeSidebar`, Navbar `onLogout`.

---

## 5. Page 1: TPO Dashboard Landing (`/tpo/dashboard`)

**File:** `frontend/src/pages/TPODashboard.jsx` (~763 lines)

### 5.1 Data loaded on mount

`loadTPOData()` runs all fetches in a single `Promise.all`:

| Fetch | Endpoint | On error |
|---|---|---|
| TPO profile | `GET /profile/me` | Throws; sets global error |
| Candidate list | `GET /profile/cohort/students` | `attentionAvailability.students = false` |
| Cohort stats | `GET /report/admin/cohort-stats` | `attentionAvailability.stats = false` |
| Drive list | `GET /tpo/mock-drives` | `attentionAvailability.drives = false` |
| Readiness overview | `GET /report/admin/readiness/overview` | `attentionAvailability.readiness = false` |

After the main fetch, up to 6 of the most recent non-draft drives have their rosters sampled: `GET /tpo/mock-drives/{id}/roster` for each. `rosterSample` tracks `{checked, total, failed}`.

Availability flags gate display: when a source is unavailable, the dependent KPI/section shows "—" or an amber notice.

A "Refresh Roster" button re-calls `loadTPOData()`. **[Verified in source]** `TPODashboard.jsx` `loadTPOData()`.

### 5.2 KPI cards (data-testid `kpi-grid`)

| Card | Value | Calculation | Source |
|---|---|---|---|
| Eligible Candidate Pool | Count of eligible students | `summarizeEligibility(students, {minimumCgpa: 7.0, maximumBacklogs: 0})` — frontend | `candidateEligibility` util |
| Total Registered Pool | `students.length` | All students in cohort | `/profile/cohort/students` |
| Placement Drives Completed | Count of `drives.filter(d => d.status === 'completed')` | Frontend | `/tpo/mock-drives` |
| Institution-wide Assessment Average | `cohortStats.avg_overall_score.toFixed(1)%` | Backend (mean of `AssessmentSession.total_score` for completed sessions) | `/report/admin/cohort-stats` |

Sub-captions show denominator details (e.g., "X ineligible · Y unknown · CGPA ≥ 7.0 and no backlogs").  
When a source is unavailable, the value shows "—" and the sub-caption explains the unavailability.

**[Verified in source]** `TPODashboard.jsx` KPI grid block.

### 5.3 Active Placement Drives Pipeline

Displays up to 3 non-completed drives sorted by status priority (active → published → draft). Each card shows:

- Company name, target role.
- Status badge.
- Eligibility criteria (CGPA ≥ N, backlogs ≤ N).
- Eligible branches list.
- **Per-drive eligible/ineligible/unknown candidate count** — computed frontend by calling `summarizeEligibility(students, {minimumCgpa: d.minimum_cgpa, maximumBacklogs: d.maximum_backlogs, eligibleBranches: d.eligible_branches})`.
- Stage sequence (round type labels joined with →).
- "Open roster" link to `/tpo/mock-drives`.

Empty state: "No active drives yet" with link to drive management.

**[Verified in source]** `TPODashboard.jsx` pipeline section.

### 5.4 Quick Actions

| Button | Action | Endpoint |
|---|---|---|
| Add Student | Opens modal dialog | `POST /auth/register` with role `student` |
| Add Company | Opens `CompanyPatternModal` | `GET /tpo/company-data/blueprint?company_name=...&role=...` |
| Export Data | Downloads CSV | Re-fetches `GET /profile/cohort/students`; client-side CSV build |

#### Add Student dialog

Fields: Full name (required), Email (required, regex-validated), Initial password (min 8 chars).

Calls `POST /auth/register` with `{name, email, password, role: 'student'}`.

Error handling: 409 → "Email already registered."; backend `detail` string shown for other errors; network error fallback message.

On success: closes dialog, shows Toast, re-calls `loadTPOData({silent: true})`.

**[Verified in source]** `submitStudent()`, `TPODashboard.jsx`.

#### Export Data

Re-fetches `/profile/cohort/students`. Builds CSV with headers:  
`Name, Email, Roll Number, Department, CGPA, Backlogs, Graduation Year, Target Role, Session Status, Aptitude, Coding, Interview, Overall Score`.

Includes metadata rows (generated_at, source, scope, record_count). Guards against spreadsheet formula injection via `csvEscape()`. BOM-prefixed UTF-8. Filename: `tpo-cohort-YYYY-MM-DD.csv`.

Disables button during export; shows Toast on success or error.

**[Verified in source]** `handleExport()`, `TPODashboard.jsx`.

#### Invite Members

**[Not implemented]** The "Invite Members" button is commented out in source (`TPODashboard.jsx` ~lines 525–530). Comment reads "the backend has no invitation or members workflow endpoint".

#### CompanyPatternModal

**[Verified in source — component exists]** `frontend/src/components/CompanyPatternModal.jsx`. Opens when "Add Company" is clicked. Interacts with `GET /tpo/company-data/blueprint` to look up or create company patterns. Full internal detail not fully inspected.

### 5.5 Upcoming Deadlines

A static empty state: "No upcoming deadlines to show." — no backend deadline data source is connected.

**[Not implemented / UI only]** `TPODashboard.jsx` deadlines section.

### 5.6 Most Active Recruitment Drives

Lists up to 5 drives ranked by `total_participants` descending (then `completed_count`), from the roster sample (`rosterSample.checked` ≤ 6 most recent non-draft drives).

Each row shows drive company name, target role, enrolled count, completed count.

Explicit caveat text in UI: "Ranked by enrolled candidates among the N most recent non-draft drive rosters checked (M non-draft drives exist). This is a recent sample, not an all-drive ranking."

Error: amber notice if roster fetch failed. Empty: "No candidate activity recorded in the checked drives."

**[Verified in source]** `TPODashboard.jsx` most-active section, `activityRows` useMemo.

### 5.7 Placement Intelligence

**Component:** Built from `buildPlacementIntelligence()` and `placementIntelligenceUnavailable()` in `frontend/src/utils/placementIntelligence.js`.

Renders a list of action items, each with: title, "What this means" paragraph, "Recommended action" paragraph, link. Items are derived from the loaded dashboard data (students, drives, rosters, cohort stats, readiness). Empty state: "Everything looks up to date — There are no new placement-related actions requiring attention right now."

**[Verified in source]** `TPODashboard.jsx` Placement Intelligence section. `placementIntelligence.js` internals not fully inspected.

### 5.8 Loading and error states

- `loading = true` → `PageSkeleton` variant="light" cardCount=4.
- Per-section unavailability: amber borders/backgrounds with descriptive messages.
- Toast component for transient success/error notifications.
- Global error (profile fetch fails) → all sections degrade gracefully.

---

## 6. Page 2: TPO Students (`/tpo/students`)

**File:** `frontend/src/pages/TPOStudentsPage.jsx` (~290 lines)

### 6.1 Data loaded

`Promise.all` of:
- `GET /profile/me` (TPO profile)
- `GET /profile/cohort/students` (full institution-wide student list)
- `GET /report/admin/cohort-stats` (for future use; assigned to `cohortStats` state which is not currently rendered on this page)

Loading state: `PageSkeleton` variant="light" cardCount=4.

### 6.2 Summary KPI mini-cards

Computed by `summarizeCandidates(students)` from `frontend/src/utils/candidatePool.js`:

| Card | Metric |
|---|---|
| Total candidates | `students.length` |
| Eligible | CGPA ≥ 7.0 and backlogs = 0 |
| Conditional | CGPA ≥ 7.0 but has backlogs, or CGPA unknown |
| With backlogs | Backlogs count > 0 |

**[Verified in source]** `TPOStudentsPage.jsx` summary section, `candidatePool.js`.

### 6.3 Filters

Client-side filtering via `filterAndSortCandidates(students, {...})` from `candidatePool.js`:

| Filter | Control |
|---|---|
| Search | Text (matches name, email, roll number) |
| Department | Select (distinct departments from loaded students) |
| Eligibility | Select (from `eligibilityOptions` = distinct results of `candidateEligibility(student)`) |
| CGPA min | Number input |
| CGPA max | Number input |
| Backlogs | Select (any / none / has / unknown) |
| Sort field | Select (name / department / target_role / cgpa / backlogs) |
| Sort direction | Buttons (asc / desc) |
| Page size | Select (10 / 25 / 50) |

Filter panel toggles via a sidebar button. "Clear filters" resets all.

### 6.4 Student table

Columns: Student (name, email, roll), Department, CGPA, Backlogs, Target role, Status badge, View action.

Duplicate-name handling: students with identical normalized display names appear after unique-name students.

Pagination: Previous / Next with page N of M.

### 6.5 Student detail drawer (View action)

Shows:
- CGPA, 10th marks, 12th marks, backlogs, gender (default: 'Male' if unset), nationality (default: 'Indian' if unset), date of birth, graduation year, mobile, college email.
- **Drive Eligibility Check** — three hardcoded benchmark rules:
  1. Google SDE: CGPA ≥ 8.0, 0 backlogs
  2. Amazon SDE: CGPA ≥ 7.5, 0 backlogs
  3. TCS Prime: CGPA ≥ 6.5, ≤ 1 backlog
  
  These are **[Demo data / frontend fixture]**, not driven by real mock drive configurations.

**[Verified in source]** `TPOStudentsPage.jsx` student drawer.

---

## 7. Page 3: TPO Mock Drives (`/tpo/mock-drives`)

**File:** `frontend/src/pages/TPOMockDrivesPage.jsx` (~85KB)

This is the most complex page. The following is based on the inspected API surface and partially inspected component structure.

### 7.1 Data loaded

```
GET /profile/me
GET /profile/cohort/students
GET /report/admin/cohort-stats
GET /tpo/mock-drives[?status=...]
```

Blueprint auto-discovery: `GET /tpo/company-data/blueprint?company_name=...&role=...` (300ms debounce on company/role field changes).

### 7.2 Status tabs

`STATUS_TABS = ['all', 'draft', 'published', 'active', 'completed']`

Each tab triggers `GET /tpo/mock-drives?status={tab}` (or no status param for 'all'). Page size: 10.

**[Verified in source]** `TPOMockDrivesPage.jsx` STATUS_TABS constant.

### 7.3 Drive cards

Each drive shows:
- Company name, target role.
- Status badge (draft / published / active / completed) with color coding.
- Blueprint chip: "Blueprint v{version}" when `blueprint_id` is set.
- Action buttons: Edit, Publish, Delete.

### 7.4 Create / Edit drive form

Fields:

| Field | Validation |
|---|---|
| Company name | Required for blueprint lookup |
| Target role | Required |
| Description | Optional |
| Minimum CGPA | Numeric |
| Maximum backlogs | Numeric |
| Eligible branches | Multi-value |
| Selected rounds | At least one required |
| Round configurations | Per-round: `question_count` and other settings |
| Blueprint ID | Required for new drives; must be `parseInt`; must be `approved` blueprint |

Blueprint auto-attach: when company_name and target_role are entered, the form automatically queries `GET /tpo/company-data/blueprint?company_name=...&role=...`. If a blueprint is found, it auto-fills `blueprint_id`, `selected_rounds`, and `round_configurations` from `blueprint.blueprint_data.rounds`. Changing company/role clears the blueprint.

Validation on save:
- `target_role` required.
- New drives require an approved `blueprint_id` ("Generate and approve an assessment blueprint in Pattern Manager before saving a new drive").
- At least one selected round.

**[Verified in source]** `TPOMockDrivesPage.jsx` blueprint auto-attach useEffect lines ~199–255, submit block.

### 7.5 Publish drive

Button: "Publish" (only on draft drives).

Calls `POST /tpo/mock-drives/{id}/publish`.

Backend validates completeness before transitioning status from `draft` to `published`.

**[Verified in source]** `TPOMockDrivesPage.jsx` publish action; `app/api/v1/mock_drive.py` `publish_drive` endpoint.

### 7.6 Delete drive

Confirm dialog (`window.confirm` or similar). Calls `DELETE /tpo/mock-drives/{id}` → 204 No Content.

**[Verified in source]** `app/api/v1/mock_drive.py` `delete_drive`.

### 7.7 Roster view

"View Roster" on a drive: `GET /tpo/mock-drives/{id}/roster`. Response is processed by a `summarizeRoster` helper (not fully inspected).

**[Verified in source — endpoint exists]** `app/api/v1/mock_drive.py` `get_drive_roster`.

### 7.8 Candidate result view (TPO access)

`GET /tpo/mock-drives/{drive_id}/candidates/{student_id}/result`

Returns the candidate's consolidated result (same data as the student's own result view). Grants staff read access. Returns 404 if no result exists.

**[Verified in source]** `app/api/v1/mock_drive.py` `get_candidate_drive_result`.

### 7.9 Competency mapping reprocess

`POST /tpo/mock-drives/{id}/competency-mapping/reprocess`

Idempotent recovery operation for completed contexts whose evidence→competency mapping is pending, failed, or not yet tracked. Uses pinned snapshots; never reruns assessments or changes scores.

**[Verified in source]** `app/api/v1/mock_drive.py` `reprocess_competency_mappings`.

### 7.10 Backend mock drive endpoints (complete table)

**File:** `app/api/v1/mock_drive.py`

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/tpo/mock-drives` | POST | tpo/admin | Create draft |
| `/tpo/mock-drives` | GET | tpo/admin | List (with optional status filter) |
| `/tpo/mock-drives/{id}` | GET | tpo/admin | Get one drive |
| `/tpo/mock-drives/{id}` | PUT | tpo/admin | Update draft |
| `/tpo/mock-drives/{id}` | DELETE | tpo/admin | Delete draft (204) |
| `/tpo/mock-drives/{id}/publish` | POST | tpo/admin | Publish draft |
| `/tpo/mock-drives/{id}/competency-mapping/reprocess` | POST | tpo/admin | Reprocess pending/failed mappings |
| `/tpo/mock-drives/{id}/roster` | GET | tpo/admin | Derived candidate roster |
| `/tpo/mock-drives/{id}/candidates/{student_id}/result` | GET | tpo/admin | Staff access to candidate result |
| `/mock-drives/available` | GET | student only | Student-eligible drives |
| `/mock-drives/history` | GET | student only | Student's started drives |
| `/mock-drives/{id}/start` | POST | student only | Create session |
| `/mock-drives/{id}/status` | GET | student only | Current drive state |
| `/mock-drives/{id}/result` | GET | student only | Student result |
| `/mock-drives/{id}/advance` | POST | student only | Complete round + activate next |

---

## 8. Page 4: TPO Readiness (`/tpo/readiness`)

**File:** `frontend/src/pages/TPOReadinessPage.jsx` (~98KB)

This is the most comprehensive analytics page.

### 8.1 Data loaded

Single endpoint: `GET /report/admin/readiness/overview{?period,company,role,drive_status}`

```javascript
const res = await api.get(`/report/admin/readiness/overview${buildQuery(filters)}`);
```

Filters are built into query string params:
- `period`: 7 | 30 | 90 | all (default: all)
- `company`: string
- `role`: string
- `drive_status`: string

On filter change, the drive table collapses back to 10 rows.

Loading state: `PageSkeleton` variant="light" cardCount=4.  
Refreshing state (data already loaded): spinner + "Refreshing…" button text; page does not blank out.  
Error state: displays error message with Retry (401/403 shows "You are not authorized…").

### 8.2 Page header

Breadcrumb: TPO → Readiness.  
Buttons: Dashboard (navigate back), TPOMenuButton (mobile), Export JSON, Refresh.

**Export JSON**: client-side only; serializes `data` payload (coverage, assessment_performance, drive_activity, kpis, readiness_over_time, readiness_distribution, by_drive, by_department, skill_gaps, filters_applied, generated_at) as JSON Blob download.

**[Verified in source]** `handleExport()` in `TPOReadinessPage.jsx`.

### 8.3 Filters panel

| Control | Options / Behavior |
|---|---|
| Reporting period | Last 7 days / Last 30 days / Last 90 days / All time |
| Company | Populated from `data.filters.companies` (real data) |
| Role | Populated from `data.filters.roles` |
| Drive status | Populated from `data.filters.drive_statuses` |

All filter changes immediately re-fetch from the backend and collapse the drive table.

### 8.4 Section 1 — Drive Activity

#### Activity KPI cards (data-testid `activity-kpis`)

| Card | Display value | Metric definition |
|---|---|---|
| Drives in Scope | `activityKpis.drives_in_scope` | Count of published/active/completed drives matching filters; drafts excluded |
| Participants Enrolled | `activityKpis.participants_enrolled` | Distinct students with an `AssessmentContext` on in-scope drives in the period |
| Participants Completed | `activityKpis.participants_completed` | Distinct participants with ≥1 completed context |
| Completion Rate | `activityKpis.completion_rate`% | `completed_participants / enrolled_participants × 100`; shown as "—" (not 0%) when denominator is zero |

Sub-captions show: draft count excluded; in-progress count; "Unavailable — no eligible participants (never rendered as 0%)".

**[Verified in source]** `TPOReadinessPage.jsx` Activity KPIs block; `report_router.py` activity_rows accumulator.

#### Drive Status Distribution chart

A recharts `PieChart` (donut) showing drive counts by status (draft/published/active/completed). Color map: draft=#cbd5e1, published=#0ea5e9, active=#8b5cf6, completed=#10b981.

Empty state: "No drives match the current filters." with explicit note "never a zero-filled or invented distribution."

**[Verified in source]** `TPOReadinessPage.jsx` drive-status-card section; `STATUS_COLORS`.

#### Participation Over Time chart

A recharts `LineChart` with enrolled and completed lines over dates from `data.drive_activity` (or derived chart data). Empty state: "No historical activity data for this period."

**[Verified in source]** `TPOReadinessPage.jsx` participation chart section.

#### Drive Readiness Table (id `drive-readiness-table`)

Default: 10 rows. "View All Drives (N)" expand toggle (data-testid `drive-toggle`).

Column groups:
- **Activity (participants & contexts):** Participants, Completed, Completion rate, Contexts
- **Competency readiness (scored evidence):** Scored candidates, Scored attempts, Avg readiness (attempt-weighted)

| Column | Metric definition | Null display |
|---|---|---|
| Company | `d.company_name` | — |
| Role | `d.target_role` | — |
| Status | `d.status` | — |
| Participants | Distinct students with any context on this drive | `—` |
| Completed | Distinct participants with a completed context | `—` |
| Completion rate | `completed_participants / participants × 100`% | `—` (never 0%) when no participants |
| Contexts | Attempt-context record count (can exceed participants) | `—` |
| Scored candidates | Distinct candidates with valid persisted readiness evidence | `—` |
| Scored attempts | Eligible evaluated attempts contributing to average | `—` |
| Avg readiness | `round(sum(overall_scores) / count, 2)` | "Evidence unavailable" when scored_attempts=0; "—" otherwise |

**Demo data flag:** `withReadinessDemoValues(sortedTableDrives)` from `frontend/src/utils/readinessDemoData.js` decorates rows with `readiness_is_demo=true` to add illustrative display-only values to the table. Rows with `readiness_is_demo=true` show `sr-only` "demo" text and tooltip "Illustrative display-only value; not persisted." These values are **not** produced by the backend and have no bearing on KPI calculations.

**[Demo data]** `readinessDemoData.withReadinessDemoValues`; **[Verified in source]** `TPOReadinessPage.jsx` drive table rendering.

---

### 8.5 Section 2 — Assessment Evidence and Readiness

#### Readiness KPI cards (data-testid `readiness-kpis`)

| Card | Display | Source | Null/Unavailable rendering |
|---|---|---|---|
| Average Readiness | Formatted from `kpiDisplay(kpis?.average_readiness)` | Backend: mean of `overall_score` across scored attempts | "Unavailable" with sub-reason |
| Assessment Coverage | `assessmentCoverageKpiValue(evidenceSummary)` | Frontend: usable scored rounds / all completed rounds | "Unavailable" if denominator is 0 |
| Candidates Needing Assessment | `candidatesNeedingAssessmentKpi(coverage, assessment)` | Frontend: distinct candidates with completed activity but no usable scored attempt | "Unavailable" if no completed contexts |
| Scoring Follow-up | `scoringFollowupKpiValue(coverage, evidenceSummary)` | Frontend: completed rounds requiring follow-up (see §8.7) | "Unavailable" if no completed contexts |

All four KPI computations are in `frontend/src/utils/readinessFormatting.js`.

**[Verified in source]** `TPOReadinessPage.jsx` readiness-kpis block; `readinessFormatting.js` imported functions.

#### "Competency readiness is unavailable" notice

Shown when `hasScoredEvidence === false` (i.e., `coverage.scored_attempts === 0`).

Shows a funnel of counts (data-testid `readiness-funnel-counts`):
```
{coverage.completed_contexts} completed attempts ·
{coverage.contexts_with_snapshot} pinned snapshots ·
{coverage.contexts_with_configured_competencies} with configured competencies ·
{coverage.contexts_with_evidence_mappings} with mapped evidence
```

Reason clause from `readinessNoticeReason(coverage)` explains which pipeline step is the bottleneck.

**[Verified in source]** `TPOReadinessPage.jsx` readiness-evidence-notice block.

#### Completion & Scoring Summary (sub-section)

A progress bar showing `evidenceSummary.value`% (numerator = completed rounds with valid scores / denominator = all completed rounds).

Sub-line: "Completed rounds: N · Rounds with valid scores: N · Completed rounds without usable scores: N"

A table (per assessment type):

| Column | Meaning |
|---|---|
| Assessment | Aptitude / Coding / Interview |
| Completed Rounds | Count of completed rounds of this type |
| Valid Scores | Rounds with a usable score result |
| Score Coverage | Valid Scores / Completed × 100% |
| Candidates Assessed | Distinct students with a valid score |
| Average Score | Mean score (blank "—" if no scores) |

Empty state: "No completed assessment rounds in scope."

**[Verified in source]** `toAssessmentEvidenceSummary()` from `readinessCharts.js`; `TPOReadinessPage.jsx` assessment-coverage section.

---

### 8.6 Skill Gaps section (data-testid `section-readiness` → `skill-gaps`)

An assessment-type selector tabs the skill gap data by: `all` / `aptitude` / `coding` / `interview`.

Summary cards (data-testid `skill-gap-summary`):

| Card | Meaning |
|---|---|
| Competencies Assessed | Competencies with countable mapped evidence |
| Competencies Unassessed | Configured competencies without countable evidence |
| Average Competency Score | Mean across assessed competency scores (null → "—") |
| Largest Competency Gap | 100 − avg score for the worst-performing competency |

**Demo data flag:** When `import.meta.env.DEV && import.meta.env.VITE_TPO_COMPETENCY_GAPS_DEMO === 'true'` and the user selects the Coding type, `codingSkillGapPresentation()` from `frontend/src/utils/competencyGapDemoData.js` injects demo competency gaps for display purposes only.

**[Demo data — DEV only]** `codingSkillGapPresentation`.

Largest Demonstrated Competency Gaps table:

| Column | Meaning |
|---|---|
| Competency | Competency name |
| Avg Score | Mean normalized score / 100 |
| Gap to 100 | 100 − avg score |
| Assessed Attempts | Count of attempts with evidence / eligible attempts |
| Coverage | assessed/eligible percentage |
| Evidence Items | Total mapped evidence records |
| Evidence Sources | "Aptitude" and/or "Coding" |

Empty states:
- "No competencies are configured for this assessment scope." (when `configuration_known && configured_competencies === 0`)
- "No demonstrated competency gaps yet" with explanation about pinned blueprints.

**[Verified in source]** `TPOReadinessPage.jsx` skill-gaps section; `skillGapRows()` from `readinessFormatting.js`.

---

### 8.7 Backend: `GET /report/admin/readiness/overview`

**File:** `app/modules/report/routers/report_router.py` — `get_readiness_overview`.

**Role check:** `check_admin(current_user)` → role must be `tpo` or `admin`.

**Drive filter:** `MockDrive.status IN ('published', 'active', 'completed')`. Drafts always excluded. Filters: company, role (target_role), drive_status, period.

**Period cutoff:** `now(UTC) − N days` applied to `AssessmentContext.created_at`.

**Participant definition:** Distinct `student_id` values per drive in `AssessmentContext` rows with `purpose = 'mock_drive'`. Each student is one participant regardless of attempt count.

**Completion buckets per drive (mutually exclusive):**

```
completed_p:    participants with any ctx.status == 'completed'
in_progress_p:  participants with 'active' but not 'completed'
not_started_p:  len(participants) - completed_p - in_progress_p
```

**Eligible scored attempt pipeline:** For each completed context:

1. Must have pinned `blueprint_snapshot`.
2. Must have an associated `AssessmentSession` (latest by id).
3. `score_session_competencies(db, session)` from `app/services/competency_scoring_service.py` must return a non-null `overall_score`.
4. Scoring exceptions → `followup_scoring_error` counter; attempt skipped.

**avg_readiness per drive:**
```python
round(sum(drive_scores) / len(drive_scores), 2)  # or null if no scores
```

**completion_rate:**
```python
round(completed_p / len(drive_participants) * 100, 1)  # null, never 0, at zero denominator
```

**Scoring Follow-up classification (mutually exclusive per completed context):**

| Reason | Condition |
|---|---|
| `followup_missing_snapshot` | No `blueprint_snapshot` on the context |
| `followup_no_competencies` | `required_competency_count == 0` |
| `followup_scoring_error` | Exception during `score_session_competencies` |
| `followup_no_mappings` | No competency has `evidence_count > 0` |
| `followup_no_usable_score` | `overall_score is None` for unclassified reason |

**Historical assessment evidence (Section 2 metrics) — exact scales:**

| Assessment type | Scale | Formula |
|---|---|---|
| Aptitude | 0–100 accuracy % | `correct graded responses / graded responses × 100` from `AptitudeAttempt` where `is_correct IS NOT NULL`. Ungraded/missing excluded from denominator, never counted as wrong. |
| Coding | 0–1 score | Persisted `AssessmentRound.score` written by `finalize_coding_round`; counted only when ≥1 countable submission (score recorded AND status NOT IN (`internal_error`, `running`) per scoring policy d1-v1). |
| Interview | 0–1 score | `mean(InterviewTurn.final_score)` over non-followup turns of the latest completed interview round per session. Repeated rounds on the same session not double-counted. |

A completed round without a persisted result = "no result" → `rounds_with_results < completed_rounds`. Never counted as 0.

**Key design rule (from docstring):** "EDI5 persists no placement/offer outcomes and defines no institutional readiness threshold, so those metrics are returned as explicitly unavailable rather than invented."

**[Database-backed, Verified in source]** `report_router.py` lines ~1045–1385.

---

## 9. Page 5: TPO Analytics (`/tpo/analytics`)

**File:** `frontend/src/pages/TPOAnalyticsPage.jsx` (~740 lines)

### 9.1 Data loaded

Single endpoint: `GET /report/admin/analytics/overview{?period,company,role,drive_status}`

```javascript
const res = await api.get(`/report/admin/analytics/overview${buildQuery(filters)}`);
```

Same filter parameters as readiness. Filters apply to all KPIs, charts, tables, and exports.

Loading state: `PageSkeleton`. Error state: alert box with Retry. Empty state: "No analytics data available."

### 9.2 Filters panel

| Filter | Options |
|---|---|
| Reporting period | Last 7 / 30 / 90 days / All time |
| Company | From `data.filters.companies` |
| Job role | From `data.filters.roles` |
| Drive status | From `data.filters.drive_statuses` |

Note at right: "Filters apply to KPIs, charts, tables and exports."

### 9.3 KPI cards

| Card | Value | Notes |
|---|---|---|
| Total Drives | `kpis.total_drives` | Published/active/completed matching filters |
| Enrolled Candidates | `kpis.enrolled_candidates` | Distinct students with an attempt context |
| Candidate Completion Rate | `kpis.completion_rate`% | "—" when null |
| Passed Candidates | `kpis.passed_candidates` | Explicitly "Not tracked" when null — backend design decision |

**[Verified in source]** `TPOAnalyticsPage.jsx` KPI cards; `get_analytics_overview` docstring: "passed_candidates is always None: EDI5 persists no authoritative pass/hire outcome".

### 9.4 Recruitment Activity Trend

A recharts `LineChart` showing `enrolled` and `completed` over `data.activity_trend` (by date).

Empty state: "No historical activity in the selected period."

### 9.5 Round-wise Performance

A recharts `BarChart` (enrolled/completed bars per round type) + a table:

| Column | Meaning |
|---|---|
| Round | `round_label` |
| Completed | completed / enrolled |
| Avg Score | Average score or "No scores" |
| Scored candidates | `score_count` |

Empty state: "No round data available."

### 9.6 Candidate Conversion Funnel

Horizontal progress bars per `data.funnel.stages`:
- Each stage shows: stage name, count, conversion %.
- Bar width proportional to conversion % (minimum 2% for visibility).

Empty state: "No funnel data available."

### 9.7 Competency by Department

A stacked horizontal `BarChart` from `compChartData`.

**Mode toggle:** Weight vs Average Score (button pair, `compMode` state).

- **Weight mode:** Each bar segment = `comp.weight_pct` for that department.
- **Score mode:** Each bar segment = `comp.avg_score` for that department.

Competency names from `data.competency_by_department.departments[*].competencies[*].competency_name`.

Empty state: "No department-linked competency data configured or scored yet." (when `!compByDept.available || compChartData.length === 0`)

**[Verified in source]** `TPOAnalyticsPage.jsx` competency chart section.

### 9.8 Competency Evidence Coverage

Stat tiles for 10 counters from `data.competency_coverage`:

| Tile label | Backend field |
|---|---|
| Eligible contexts | `eligible_contexts` |
| No session found | `contexts_without_session` |
| Missing pinned snapshot | `contexts_without_snapshot` |
| No competency configuration | `contexts_without_competencies` |
| Mapping pending | `mapping_statuses.pending` |
| Mapping failed | `mapping_statuses.failed` |
| No countable mapped evidence | `contexts_without_countable_evidence` |
| Final scores available | `final_scored_contexts` |
| Provisional scores available | `provisional_scored_contexts` |
| Scoring errors | `scoring_errors` |

Each tile renders "Unavailable" if the value is null.

Empty state (data-testid `competency-coverage-empty`): "No eligible assessment contexts match the current filters." shown when `eligible_contexts === 0`.

**[Verified in source]** `TPOAnalyticsPage.jsx` competency-coverage section.

### 9.9 Competency Insights table

| Column | Field |
|---|---|
| Competency | `c.competency_name` |
| Avg Score | `c.avg_score` or "Unavailable" |
| Evidence Coverage | `c.coverage_rate`% |
| Assessed | `c.assessed / c.total` |
| Top Department | `c.top_department` or "—" |

Empty state: "No competency insights available."

### 9.10 Drive Performance Comparison table

Sortable by click on column headers (client-side): company_name, target_role, enrolled, completed, completion_rate, status. Sort direction toggles (asc ↔ desc).

Pagination: 8 rows per page (`DRIVE_PAGE_SIZE = 8`), Previous/Next buttons with "Page N of M".

"View" link in each row navigates to `/tpo/mock-drives?drive={drive_id}`.

### 9.11 Reports & Exports

Client-side export from already-loaded filtered response data.

| Report type | Columns |
|---|---|
| Drive Report | drive_id, company_name, target_role, status, enrolled, completed, completion_rate |
| Candidate List | drive_id, company_name, target_role, enrolled, completed, completion_rate |
| Summary Report | metric / value pairs (total_drives, enrolled_candidates, completion_rate, passed_candidates) |
| Competency Report | competency_id, competency_name, avg_score, evidence_count, coverage_rate, top_department |

Formats: CSV or JSON.

Row count preview: "Export N rows" button (disabled when 0).

CSV: formula-injection guarded via `csvEscape()`; metadata rows prepended (generated_at, filters). UTF-8 BOM.

JSON: embeds `generated_at` + `filters` metadata.

Toast on success. Data comes from `data.drives`, `data.competency_insights`, `data.kpis`, or `data.funnel` depending on type.

**[Verified in source]** `TPOAnalyticsPage.jsx` `handleExport()`.

---

### 9.12 Backend: `GET /report/admin/analytics/overview`

**File:** `app/modules/report/routers/report_router.py` — `get_analytics_overview`.

**Role check:** `check_admin(current_user)` → `tpo` or `admin` only.

**Drive filter:** Same as readiness (published/active/completed; drafts excluded; period cutoff on `AssessmentContext.created_at`).

**Key response fields computed:**

```python
kpis = {
    "total_drives": len(drives),
    "enrolled_candidates": len(enrolled_total),
    "completion_rate": round(completed / enrolled * 100, 1) if enrolled else None,
    "passed_candidates": None   # always null — no pass outcome tracked
}
```

**round_performance:** Per `round_type`: `enrolled` (count of sessions with this round type), `completed`, `avg_score` (mean of `AssessmentRound.score`), `score_count`.

**activity_trend:** Grouped by date from AssessmentContext creation timestamps within the period.

**funnel.stages:** Sequential counts for enrolled → aptitude → coding → interview.

**competency_by_department:** Aggregated from `score_session_competencies` per context, grouped by `StudentProfile.department`.

**competency_insights:** Per `competency_id`: `avg_score`, `evidence_count`, `coverage_rate`, `assessed`, `total`, `top_department`.

**competency_coverage:** Counts of contexts in each pipeline state (no session / no snapshot / no competencies / no countable evidence / mapping statuses / scoring errors / final_scored / provisional_scored).

**[Database-backed, Verified in source]** `report_router.py` `get_analytics_overview`.

---

## 10. Cohort Stats (`GET /report/admin/cohort-stats`)

**File:** `app/modules/report/routers/report_router.py` — `get_cohort_stats`.

Used by both TPO Dashboard and TPO Students page.

**Calculations:**

```python
total_candidates = COUNT(User.role == 'student')
avg_aptitude  = AVG(AssessmentRound.score WHERE round_type='aptitude' AND status='completed')
avg_coding    = AVG(AssessmentRound.score WHERE round_type='coding'   AND status='completed')
avg_interview = AVG(AssessmentRound.score WHERE round_type='interview' AND status='completed')
avg_overall   = AVG(AssessmentSession.total_score WHERE status='completed')
completed_sessions = COUNT(AssessmentSession WHERE status='completed')

# Completion rates per canonical round type (aptitude/coding/interview):
# count of distinct students who have completed that round type / total_candidates

# "all_three": students with sessions containing all three canonical types
completion_rates = CompletionRates(
    aptitude  = len(students_completed_aptitude) / total_candidates,
    coding    = len(students_completed_coding)   / total_candidates,
    interview = len(students_completed_interview)/ total_candidates,
    all_three = len(students_all_three)          / total_candidates,
)
```

Returns 0 for all metrics if `total_candidates == 0`.

Round type canonicalization: `mcq` → aptitude; `technical_interview`, `hr_interview`, `communication_interview` → interview.

**[Database-backed, Verified in source]** `report_router.py` `get_cohort_stats`.

---

## 11. TPO Profile Page

**Route:** `/profile` — shared with all roles.  
**Link:** "TPO Profile" button in TPOLayout sidebar and in TPODashboard / TPOStudentsPage headers.

The TPO-specific profile fields come from `tpo_profile` in `GET /profile/me` response:
- `institution` — shown as institution name in dashboard headers ("Engineering College" fallback).

Backend supports:
- `GET /profile/tpo/me` → current TPO profile.
- `PUT /profile/tpo/me` → update TPO profile.

**[Backend-supported]** `app/api/v1/profile.py` `get_my_tpo_profile`, `update_my_tpo_profile`.

**[Not fully inspected]** `Profile.jsx` TPO-specific rendering.

---

## 12. User Management (TPO Capabilities)

The TPO can:

1. **Create student accounts** — `POST /auth/register` with `role: 'student'` from the Add Student dialog on the dashboard landing page.

The TPO **cannot** (no endpoints or UI exist):
- Create or manage faculty accounts.
- Deactivate or delete any user.
- Assign or change roles for existing users.
- Invite users via email (button is commented out).

**[Verified in source]** TPODashboard.jsx `submitStudent()`; `app/modules/auth/routers/auth_router.py` — only `register` endpoint handles role creation (not inspected in full, but referenced from the frontend).

---

## 13. Authentication and Authorization

### JWT flow (same as Faculty)

1. `POST /auth/login` → JWT returned, stored in `localStorage.access_token` and `localStorage.role`.
2. All requests attach `Authorization: Bearer {token}` via axios interceptor (`api.js`).
3. Backend `get_current_user` (HS256, `python-jose`, secret from `settings.SECRET_KEY`) decodes token and returns `User`.
4. Token contains `sub` (user_id) and `exp`. Default expiry: `settings.ACCESS_TOKEN_EXPIRE_MINUTES`.

### Session expiry

On 401, `isExpiredBearerSession` triggers token removal and redirect to `/login`. Exceptions: proctoring requests, auth endpoints.

### Logout

Client-side navigate to `/login` via `Navbar onLogout`. No server-side token invalidation.

### Role boundary: TPO vs Faculty

| Access | TPO | Faculty |
|---|---|---|
| `/report/admin/*` | ✓ (200) | ✗ (403) |
| `/tpo/mock-drives/**` | ✓ (200) | ✗ (403) |
| `/profile/cohort/students` | ✓ institution-wide | ✓ department-scoped only |
| `/profile/cohort/improvement` | ✗ (403) | ✓ |
| `/faculty/practice-assessments/**` | ✗ (403) | ✓ |
| `/faculty/dashboard` route | ✗ (redirected to `/tpo/dashboard`) | ✓ |

**[Verified in source]** `RoleRoute.jsx`, backend role checks in respective files.

---

## 14. Database Models Relevant to TPO Features

| Model | Key fields |
|---|---|
| `User` | `id`, `name`, `email`, `role` |
| `TPOProfile` | `user_id`, `institution` |
| `StudentProfile` | `user_id`, `department`, `full_name`, `roll_number`, `cgpa`, `backlogs_count`, `graduation_year`, `target_role`, `email`, `mobile_no`, `gender`, `date_of_birth` |
| `MockDrive` | `id`, `company_name`, `target_role`, `description`, `minimum_cgpa`, `maximum_backlogs`, `eligible_branches`, `selected_rounds`, `round_configurations`, `blueprint_id`, `status` |
| `AssessmentContext` | `id`, `mock_drive_id`, `student_id`, `purpose`, `mode`, `status`, `blueprint_snapshot`, `created_at`, `completed_at` |
| `AssessmentSession` | `id`, `user_id`, `context_id`, `status`, `started_at`, `completed_at`, `total_score` |
| `AssessmentRound` | `id`, `session_id`, `round_type`, `status`, `score`, `started_at`, `completed_at` |
| `AptitudeAttempt` | `round_id`, `is_correct`, `attempted_at` |
| `CodingSubmission` | `round_id`, `score`, `status`, `submitted_at` |
| `InterviewSession` | `id`, `session_id`, `phase` |
| `InterviewTurn` | `interview_id`, `final_score`, `is_followup`, `created_at` |
| `CompanyHistoricalData` / Blueprint | (via `app/api/v1/company_data.py`) | Company pattern and blueprint records |

**[Database-backed]** via endpoint implementations.

---

## 15. File Downloads and Exports

| Export | Location | Mechanism | Format | Endpoint |
|---|---|---|---|---|
| Cohort CSV (dashboard) | TPODashboard Quick Actions | Client-side from API data | CSV, BOM | `GET /profile/cohort/students` |
| Readiness JSON export | TPOReadinessPage header | Client-side from loaded `data` | JSON | None (from state) |
| Analytics export | TPOAnalyticsPage Reports section | Client-side from loaded `data` | CSV or JSON | None (from state) |

All exports use `downloadBlob()` (Blob URL + temporary anchor element). No server-side export endpoint identified.

---

## 16. Notifications and Status Handling

| Component | Type | Trigger |
|---|---|---|
| `Toast` | Success / Error / Info | Student creation, cohort export, roster fetch failures |
| `attentionAvailability` flags | Per-section amber notices | API fetch failures on dashboard landing |
| `FullPageState` | Full-section error | Not used in TPO pages (uses per-section degradation instead) |
| Session expired redirect | Auto-redirect to `/login` | 401 on any non-proctoring, non-auth endpoint |

---

## 17. Loading, Empty, Unavailable, and Error States

| Location | Loading | Empty | Error / Unavailable |
|---|---|---|---|
| Dashboard landing | `PageSkeleton` | Per-section "—" or empty-state cards | Amber notices per section; toast on global failure |
| Students page | `PageSkeleton` | "No candidates found" | Toast error |
| Mock Drives page | Spinner | "No drives" per tab | Per-action error messages |
| Readiness page | `PageSkeleton` / "Refreshing…" | Per-section empty states; "No drives in scope" | Error box + Retry; 401/403 special message |
| Readiness KPIs | "Unavailable" text | "—" display | `unavailableKpiMeta()` reason strings |
| Readiness drive table | — | "No drives in scope" | Demo values flagged with sr-only text |
| Analytics page | `PageSkeleton` | "No analytics data available" | Error box + Retry |
| Competency coverage | — | "No eligible contexts" | Null tiles show "Unavailable" |
| Drive table | — | "No drives match the current filters" | — |

---

## 18. Known Limitations and Partial Implementations

| Feature | Status | Evidence |
|---|---|---|
| Invite Members | Not implemented — commented out | `TPODashboard.jsx` commented button with note "no invitation endpoint" |
| Upcoming Deadlines | Not implemented — static empty state | `TPODashboard.jsx` |
| Passed Candidates KPI | Intentionally null | Backend `get_analytics_overview` docstring; frontend renders "Not tracked" |
| Shortlisting / candidate selection from roster | Not identified in inspected source | No shortlist endpoint in `mock_drive.py`; no UI action found beyond viewing roster data |
| Faculty/user management by TPO | Not implemented | No UI or endpoint found for TPO to create/edit/deactivate faculty users |
| Most Active Drives ranking | Sample only (≤6 rosters) | UI caveat text; `rosterSample` state |
| Hard-coded eligibility benchmarks (Students page drawer) | Frontend fixture | Google/Amazon/TCS criteria in `TPOStudentsPage.jsx` |
| `avg_readiness` demo values in drive table | Display-only, not persisted | `readinessDemoData.withReadinessDemoValues` unconditionally applied |
| Coding skill gap demo data | DEV + env-var gated | `codingSkillGapPresentation` checks `import.meta.env.DEV && VITE_TPO_COMPETENCY_GAPS_DEMO` |
| TPO profile editing (Profile page) | Backend supported | `PUT /profile/tpo/me` exists; Profile.jsx not fully inspected |
| Interview/report page for TPO | Route accessible | `/interview/report/:interviewId` has allowedRoles including tpo; full page not inspected |
| Logout token invalidation | Client-side only | No backend revocation endpoint found |
| `assessment-activity` vs `practice-assessment-activity` | Separate endpoints | Assessment monitoring in Faculty uses `practice-assessment-activity`; `assessment-activity` also exists but is used differently |

---

## 19. Relevant Source-Code File Map

| File | Purpose |
|---|---|
| `frontend/src/pages/TPODashboard.jsx` | Landing page (KPIs, pipeline, quick actions, placement intelligence) |
| `frontend/src/pages/TPOStudentsPage.jsx` | Candidate directory with filters and drawer |
| `frontend/src/pages/TPOMockDrivesPage.jsx` | Mock drive CRUD, publish, roster, blueprint auto-attach |
| `frontend/src/pages/TPOReadinessPage.jsx` | Readiness analytics (drive activity, competency readiness, skill gaps, evidence) |
| `frontend/src/pages/TPOAnalyticsPage.jsx` | Analytics (KPIs, charts, competency insights, exports) |
| `frontend/src/components/TPOLayout.jsx` | Sidebar navigation, mobile drawer, logout |
| `frontend/src/components/CompanyPatternModal.jsx` | Company/pattern management modal |
| `frontend/src/components/RoleRoute.jsx` | Frontend route guard |
| `frontend/src/services/api.js` | Axios client with JWT interceptor and 401 handler |
| `frontend/src/utils/candidatePool.js` | `filterAndSortCandidates`, `summarizeCandidates`, `candidateEligibility` |
| `frontend/src/utils/candidateEligibility.js` | `candidateEligibility`, `summarizeEligibility` |
| `frontend/src/utils/placementIntelligence.js` | `buildPlacementIntelligence`, `placementIntelligenceUnavailable` |
| `frontend/src/utils/readinessFormatting.js` | KPI display functions, skill gap rows, recommended actions |
| `frontend/src/utils/readinessCharts.js` | Chart dataset helpers (`toDepartmentBars`, `toAssessmentEvidenceSummary`, etc.) |
| `frontend/src/utils/readinessDemoData.js` | `withReadinessDemoValues` — drive table demo decorator |
| `frontend/src/utils/competencyGapDemoData.js` | `codingSkillGapPresentation` — DEV-only coding demo gaps |
| `app/api/v1/mock_drive.py` | All TPO and student mock drive endpoints |
| `app/api/v1/company_data.py` | Company blueprint data endpoints |
| `app/api/v1/profile.py` | `/profile/cohort/students`, `/profile/me`, `/profile/tpo/me` |
| `app/modules/report/routers/report_router.py` | `/report/admin/cohort-stats`, `/report/admin/analytics/overview`, `/report/admin/readiness/overview` |
| `app/services/mock_drive_service.py` | `create_mock_drive`, `publish_mock_drive`, `get_mock_drive_roster`, etc. |
| `app/services/competency_scoring_service.py` | `score_session_competencies` — readiness scoring backbone |
| `app/core/auth.py` | `get_current_user` JWT dependency |
| `app/config/security.py` | JWT create/decode (HS256, python-jose, bcrypt) |

---

## 20. Existing Tests

| File | Coverage |
|---|---|
| `tests/test_readiness_overview.py` | `GET /report/admin/readiness/overview`: authorization (non-tpo 403), metric behavior with seeded competencies |
| `tests/test_report_router.py` | Analytics overview endpoint, cohort-stats via TPO headers (200) |
| `tests/test_phase2_roles.py` | Faculty 403, TPO 200 on cohort-stats; student 403 |
| `tests/test_mock_drive_roster.py` | Roster 200 for TPO; 403 student; 401 unauthenticated; candidate result 200/404/403; faculty 403 on cohort-stats |
| `tests/test_mock_drive_security_isolation.py` | Drive status isolation; competency-mapping/reprocess gated (student 403, TPO passes) |
| `tests/test_mock_drive_blueprint_integration.py` | Create 201; blueprint attach/detach; 422 on unapproved blueprint; 422 on blueprint/drive mismatch; 404 unknown blueprint; publish 200 |
| `tests/test_mock_drive_interview_round_identity.py` | Interview round config in drives |
| `tests/test_mock_drive_interview_bootstrap.py` | Interview round bootstrapping |
| `frontend/src/pages/Analytics.test.js` | Analytics.jsx (admin analytics page — different from TPOAnalyticsPage) |

**No frontend tests** exist for any of the five TPO pages (`TPODashboard.jsx`, `TPOStudentsPage.jsx`, `TPOMockDrivesPage.jsx`, `TPOReadinessPage.jsx`, `TPOAnalyticsPage.jsx`).

**[Verified in source]** `tests/` directory listing; `frontend/src/pages/` listing.

---

## 21. End-to-End Feature Workflow Summary

### TPO login and landing

1. TPO navigates to `/login`, submits credentials.
2. Backend `POST /auth/login` returns JWT; frontend stores token and role.
3. `RoleRoute` reads role = `tpo`, renders `TPODashboard`.
4. `loadTPOData()` fires all 5 parallel fetches + up to 6 roster checks.
5. Dashboard renders KPIs, pipeline, most-active drives, placement intelligence.

### Create and publish a mock drive

1. TPO navigates to Drives → Create button.
2. Fills company_name and target_role → blueprint auto-discovery fires `GET /tpo/company-data/blueprint?...`.
3. If blueprint found, `blueprint_id`, `selected_rounds`, `round_configurations` auto-filled.
4. Fills remaining fields; validates; `POST /tpo/mock-drives` → 201.
5. Drive appears in "draft" tab.
6. TPO clicks Publish → `POST /tpo/mock-drives/{id}/publish` → status becomes "published".
7. Students can now see the drive via `GET /mock-drives/available`.

### Monitor a placement drive

1. TPO navigates to Drives → selects the drive.
2. Clicks "View Roster" → `GET /tpo/mock-drives/{id}/roster`.
3. Sees participant statuses (enrolled, completed, in-progress).
4. Clicks on a candidate → `GET /tpo/mock-drives/{id}/candidates/{student_id}/result`.

### View readiness analytics

1. TPO navigates to Readiness.
2. `GET /report/admin/readiness/overview` loads backend-computed metrics.
3. TPO applies filters (period, company, role, drive_status) — re-fetches on each change.
4. Sections update: Activity KPIs, drive table, readiness KPIs, evidence summary, skill gaps.
5. TPO expands drive table ("View All Drives") to see all drives.
6. TPO clicks "Export JSON" for a full data download.

### View analytics and export reports

1. TPO navigates to Analytics.
2. `GET /report/admin/analytics/overview` loads KPIs, charts, insights.
3. TPO selects report type (Drive / Candidate / Summary / Competency) and format (CSV/JSON).
4. Clicks "Export N rows" → client-side CSV/JSON download.

### Add a new student

1. TPO on Dashboard → Quick Actions → "Add Student".
2. Fills name, email, password in modal.
3. Submits → `POST /auth/register` with `role: 'student'`.
4. On success: modal closes, toast shown, dashboard silently refreshes.
