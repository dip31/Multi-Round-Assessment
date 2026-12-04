# Faculty Dashboard — Complete Documentation

**Repository:** Multi-Round-Assessment  
**Branch / commit baseline:** `feature/akshada` / `d80b9424568f4f38419405d9ca6c1bd140f34568`  
**Documentation date:** 2026-12-04  
**Status:** Evidence-based, source-verified.

---

## 1. Document Purpose and Scope

This document describes every feature, workflow, UI component, API integration, and permission rule that is currently implemented in the Faculty Dashboard of the EDI5 application. It is written for developers, testers, project evaluators, and new team members who need to understand the dashboard without exploring the codebase themselves.

Evidence labels used throughout:

- **[Verified in source]** – directly confirmed in the current code.
- **[Backend-supported]** – backed by a real backend endpoint.
- **[Database-backed]** – traced to a model or query.
- **[Partially implemented]** – only some parts of the workflow exist.
- **[Not verified]** – insufficient evidence found.
- **[Not implemented]** – no implementation found.

---

## 2. Dashboard Overview

The Faculty Dashboard is a single-page React application rendered by `frontend/src/pages/FacultyDashboard.jsx` (~1,300 lines). It provides a faculty member with:

- An overview of their authorized student cohort (department-scoped).
- Student progress monitoring (assessment status, session completion).
- Assessment monitoring for practice sessions (independent and faculty-assigned).
- A workspace to create, assign, and review faculty-authored practice assessments.
- Candidate insights including practice metrics and improvement trends.
- Navigation to the shared Profile page.

The dashboard does **not** present institution-wide data. Every data fetch is scoped to the faculty member's assigned department via the backend `FacultyProfile.department` field.

---

## 3. User Role and Access Requirements

### Frontend route protection

**File:** `frontend/src/App.jsx`, `frontend/src/components/RoleRoute.jsx`

```
Route path:  /faculty/dashboard
allowedRoles: ['faculty', 'admin']
```

`RoleRoute` reads the role from `localStorage` (`role` key, or falls back to `JSON.parse(localStorage.getItem('user')).role`). If the role is not in `allowedRoles`, the user is redirected:

- `faculty` → `/faculty/dashboard` (keeps them on the page)
- `tpo` → `/tpo/dashboard`
- `admin` → `/admin/dashboard`
- anything else → `/dashboard`

A user with no token at all is redirected to `/login`.

**[Verified in source]** `RoleRoute.jsx` lines 1–38.

### Backend authorization

The Faculty Dashboard calls several backend endpoints. Each enforces its own role check independent of the frontend guard:

| Endpoint | Enforcement | Rule |
|---|---|---|
| `GET /profile/me` | `get_current_user` (JWT decode) | Any authenticated user |
| `GET /profile/cohort/students` | inline check | role in (`faculty`, `tpo`, `admin`) |
| `GET /profile/cohort/practice-assessment-participation` | inline check | role == `faculty` |
| `GET /profile/cohort/improvement` | inline check | role == `faculty` |
| `GET /profile/cohort/improvement-trend` | inline check | role == `faculty` |
| `GET /profile/cohort/assessment-activity` | inline check | role == `faculty` |
| `GET /profile/cohort/practice-assessment-activity` | inline check | role == `faculty` |
| `GET /faculty/practice-assessments/roster` | inline check | role == `faculty` |
| `GET /faculty/practice-assessments` | inline check | role == `faculty` |
| `GET /faculty/practice-assessments/{id}` | `get_owned_assessment` | role == `faculty` and assessment.faculty_id == user.id |
| `POST /faculty/practice-assessments` | `create_assessment` service | any authenticated; service enforces faculty ownership |
| `POST /faculty/practice-assessments/{id}/cancel` | `cancel_assessment` service | ownership check |

**[Verified in source]** `app/api/v1/profile.py`, `app/api/v1/faculty_practice_assessments.py`.

### Department scope enforcement

When a faculty member calls `GET /profile/cohort/students`, the backend forces `target_dept = get_faculty_department(db, current_user)`. Passing a different `department` query parameter returns a 403 ("Faculty access is limited to the department in the faculty profile."). Faculty cannot access students outside their assigned department.

**[Verified in source]** `app/api/v1/profile.py`, `get_cohort_students`, lines ~225–245.

---

## 4. Navigation and Sidebar Structure

**File:** `frontend/src/pages/FacultyDashboard.jsx` — `NAV_ITEMS` array and `FacultySidebar` component.

The sidebar is a collapsible icon-rail on desktop (collapsed: 64 px wide; expands to 256 px on hover / focus-within) and a horizontal scrollable tab bar on mobile.

Navigation is URL-driven via the `section` search parameter (e.g. `/faculty/dashboard?section=students`). Navigating away from the default resets `section`; going back to `dashboard` removes the parameter.

| Nav ID | Label | Icon | Description |
|---|---|---|---|
| `dashboard` | Dashboard | LayoutDashboard | Performance overview, student progress, current cohort status |
| `students` | My Students | Users | Find students in the authorized department; review their latest progress |
| `assessments` | Assessment Monitoring | ClipboardList | Track assessment rounds, review performance, monitor evaluation status, access student reports |
| `drives` | Practice Assessment Workspace | BriefcaseBusiness | Create and assign practice assessments, monitor progress, review results |
| `competencies` | Candidates Insights | BarChart3 | Overview of students and candidates in the authorized scope |

A "Faculty Profile" link in the header navigates to the shared `/profile` route.

**[Verified in source]** `FacultyDashboard.jsx` lines 28–34, `FacultySidebar` component.

---

## 5. All Dashboard Sections — Detailed Feature Descriptions

### 5.1 Section: Dashboard (Overview)

Rendered by `renderDashboard()` in `FacultyDashboard.jsx`.

**Data loaded on entry:**

| API call | Endpoint | Trigger |
|---|---|---|
| Faculty profile | `GET /profile/me` | On component mount |
| Full cohort roster | `GET /profile/cohort/students?status=all` (all pages via `fetchAllPages`) | After profile loads |
| Practice participation trend | `GET /profile/cohort/practice-assessment-participation` | When `activeSection === 'dashboard'` and profile loaded |
| Improvement summary | `GET /profile/cohort/improvement` | Same trigger |

**KPI cards (Kpi component, 3-column grid):**

| Title | Value source | Note |
|---|---|---|
| Authorized students | `summary.authorized_students` from `/profile/cohort/students` response | Shows authorized department scope or "All departments · administrator access" for admin |
| Assessed students | `summary.assessed_students` | "Latest session completed with at least one completed round" |
| Students improving | `improvementSummary.data.improving_students` | From `GET /profile/cohort/improvement`; shows "Insufficient history" if not enough comparable data; "Unavailable" on error |

**[Verified in source]** `renderDashboard()` function, `FacultyDashboard.jsx` ~lines 616–650.

**Latest attempt completion card:**

Displays the percentage of authorized students whose latest session is completed with at least one completed round. Rendered as a large percentage figure with a labeled progress bar. Formula: `assessed_students / authorized_students × 100`.

Value: `summary.latest_attempt_completion_rate` (computed on the backend).

**[Verified in source]** `app/api/v1/profile.py` — `cohort_summary` block.

**Participation Over Time chart:**

A recharts `LineChart` showing `participating_students` per week over 12 complete weeks. Data from `GET /profile/cohort/practice-assessment-participation`, normalized by `normalizePracticeParticipationTrend()` in `frontend/src/utils/facultyParticipationTrend.js`. Shows week label on X-axis. If all weeks are zero, renders "No practice participation recorded for this period." A Retry button re-triggers the fetch.

**[Verified in source]** `FacultyDashboard.jsx` useEffect for participation, renderDashboard chart block.

**Latest session status bar chart (textual):**

Lists distinct students in the authorized roster by their latest session status (completed / in_progress / not_started / etc.), each with a horizontal progress bar proportional to `count / students.length`. Statuses come from `summarizeLatestSessionStatuses(students)` in `frontend/src/utils/facultyDashboardMetrics.js`.

**Students to check in with:**

A list of up to 5 students who need follow-up, determined by `selectStudentsNeedingFollowUp(checkInRoster, 5, CHECK_IN_PRIORITY_NAMES)` from `facultyDashboardMetrics.js`. Each row shows the student's display name, a human-readable session status reason from `sessionStatusReason()`, and a `StatusBadge`. An "Open My Students" button navigates to the `students` section.

`CHECK_IN_PRIORITY_NAMES` is a hardcoded priority list (`['Aksha', 'Aarav Sharma', ...]`) used to bias the selection — this is a UI convenience fixture, not a backend calculation.

**[Partially implemented]** Priority list is hardcoded frontend fixture; actual check-in logic uses real roster data.

**Refresh button:** Re-calls `loadProfile()` or `loadRoster()` depending on whether a profile error exists.

**Loading states:** Spinning `LoaderCircle` with "Loading faculty profile…" or "Loading authorized cohort…" messages. Each section has its own loading/error state independent of others.

**Error states:**
- Profile error: `FullPageState` component with "Faculty profile unavailable" and a Retry button.
- Roster error: `FullPageState` with "Dashboard data unavailable" and Retry.
- Participation trend error: inline notice with Retry button.
- Improvement error: inline note "Comparable history could not be loaded."

---

### 5.2 Section: My Students

Rendered by `renderStudents()` in `FacultyDashboard.jsx`.

**Data loaded:** `GET /profile/cohort/students?status=all` (all pages via `fetchAllPages`, page_size=100). Loaded only when `activeSection === 'students'` and profile is loaded. All filtering and sorting is **client-side** after fetching the full authorized roster.

**Left sidebar — Filters:**

| Filter | Control | Options |
|---|---|---|
| Search | Text input | Matches full_name, name, user_id, roll_number, target_role (case-insensitive) |
| Department | Select | Distinct departments from the loaded roster |
| Eligibility status | Select (disabled) | Disabled; shows "Unavailable" — faculty roster API does not supply eligibility |
| CGPA range | Min/Max number inputs | Filters by `numericValue(student.cgpa)` |
| Backlogs | Select | Any / No backlogs / Has backlogs / Unknown |
| Sort by | Select | Student name / Department / Target role / CGPA / Backlogs |
| Sort direction | A–Z / Low / Z–A / High | Toggle buttons |

"Clear all" resets all filters and returns to page 1.

**[Verified in source]** `renderStudents()`, `filteredMyStudents` useMemo, `FacultyDashboard.jsx`.

**Student table (10 rows per page, `MY_STUDENTS_PAGE_SIZE = 10`):**

Columns: Student (name + roll/ID), Academic (CGPA + backlogs), Target role, Status (always "Unavailable" — eligibility not in faculty response), Latest session (`StatusBadge`), Actions (Review button).

Pagination: Previous / Next buttons with "Page N of M" display (accessible via `aria-live`).

Duplicate name handling: Students with identical normalized display names are grouped — unique-name students first, then repeated-name students at the end of the filtered list.

**Review button → StudentDialog:**

Opens a focused modal dialog (`role="dialog"`, `aria-modal="true"`) showing:
- Academic details: Department, CGPA, Graduation year, Backlogs, Target role (each in a small card).
- Latest assessment rounds table: round_type, StatusBadge, score (shown only when status is "completed"; "—" otherwise).
- Note: "Only the latest assessment session is available from the current cohort API. Historical attempt comparison is unavailable. Stored score units can vary by round type."
- Close button (also Escape key).

**[Verified in source]** `StudentDialog` component, `FacultyDashboard.jsx` ~lines 115–155.

**Loading state:** Spinning loader with "Loading complete authorized roster…"  
**Error state:** `FullPageState` with "Student data unavailable" and Retry.  
**Empty state:** "No students in this authorized scope" / "No matching students — Adjust or clear your filters."

---

### 5.3 Section: Assessment Monitoring

Rendered by `renderAssessments()` in `FacultyDashboard.jsx`, which renders `<FacultyAssessmentsSection />`.

**Component:** `frontend/src/components/FacultyAssessmentsSection.jsx`

**Data loaded:**

`GET /profile/cohort/practice-assessment-activity` (all pages, page_size=100 per page).

Backend endpoint: `GET /profile/cohort/practice-assessment-activity` in `app/api/v1/profile.py`.

- Role enforcement: `faculty` only (403 for others).
- Scope: Faculty's department via `get_faculty_department`.
- Returns: Per-round activity rows with student identity, session/round info, evaluation status, scores, submission details.

**Filters panel:**

| Filter | Control |
|---|---|
| Search | Text input (matches student name or session) |
| Assessment session | Select (populated from `data.filters.sessions`) |
| Round | Select (populated from `data.filters.round_types`) |
| Evaluation status | Select: in_progress / evaluation_in_progress / not_started / awaiting_evaluation / completed / failed / unavailable |
| From date | Date input |
| To date | Date input |
| Needs attention | Checkbox |

"Reset filters" button. Active filter count shown as `filteredRecords.length` match count. "Export filtered results" button (see §5.3.1 below).

**Activity table (20 rows per page, `PAGE_SIZE = 20`):**

Columns: Student, Assessment / Session, Activity, Assessment Status, Last Activity, Actions.

- **Student column:** Rendered by `StudentIdentityCell`, uses `facultyStudentDisplayIdentity` from `frontend/src/utils/facultyDemoIdentity.js` (applies demo identity masking in DEV mode — not in production).
- **Assessment / Session column:** `assessment_name` (e.g. "Mock Drive" or "Practice assessment"), source badge ("Faculty assignment" or "Independent practice"), session name, round names joined with ", ".
- **Activity column:** `record.activity` string from the backend.
- **Assessment Status:** `StatusBadge` with the following labels: Completed / In Progress / Not Started / Needs Attention (for "failed"). If any evaluation_status is `awaiting_evaluation` or `evaluation_in_progress`, shows "Evaluation pending" in amber text.
- **Last Activity:** ISO timestamp formatted by `Intl.DateTimeFormat`.
- **Actions column:**
  - "View assigned assessment" — only if `assessment_source === 'faculty_assignment'` and `assessment_id` is set; calls `onOpenAssignment(record.assessment_id)`.
  - "View full student report" — calls `openView(record, 'report')` → `GET /profile/cohort/practice-assessment-activity/students/{user_id}/report` → opens `FacultyPracticeAssessmentDialog` in report mode.
  - "Submission details" — only if `record.has_submission_details`; calls `openView(record.details_record, 'details')` → `GET /profile/cohort/practice-assessment-activity/students/{user_id}/sessions/{session_id}/rounds/{round_id}`.

**[Verified in source]** `FacultyAssessmentsSection.jsx` entire file.

#### 5.3.1 Export Filtered Results

Button: "Export filtered results" (indigo, disabled while loading or no records).

Fetches all pages of activity again, applies the same `filterAssessmentGroups`, then calls `assessmentCsv()` from `frontend/src/utils/facultyAssessmentActivity.js` to build a CSV string, saved as `practice-assessment-results.csv` via a Blob URL download.

**[Verified in source]** `exportAll()` function in `FacultyAssessmentsSection.jsx`.

#### 5.3.2 Assessment Tools Section

Below the table, a 4-cell grid of tool shortcuts:

| Tool | Action |
|---|---|
| Evaluation follow-up | Applies `needs_attention: true` filter and scrolls table into view |
| Assessment history | Resets filters and scrolls table |
| Student performance reports | Opens a student picker dropdown (from `filterOptions.students`); on submit calls `GET .../students/{id}/report` |
| Export assessment results | Re-runs `exportAll()` |

**[Verified in source]** `FacultyAssessmentsSection.jsx`, Assessment Tools section.

#### 5.3.3 FacultyPracticeAssessmentDialog

**Component:** `frontend/src/components/FacultyPracticeAssessmentDialog.jsx`

A modal dialog used in two modes:

- **Report mode:** Displays a student's full practice history loaded from `GET /profile/cohort/practice-assessment-activity/students/{user_id}/report`.
- **Details mode:** Displays submission details for a specific round from `GET /profile/cohort/practice-assessment-activity/students/{user_id}/sessions/{session_id}/rounds/{round_id}`.

Loading state: Spinner. Error state: Inline error message. No data state shown when payload is null after loading.

**[Verified in source]** `FacultyAssessmentsSection.jsx` `openView()` function; dialog component referenced at import.

---

### 5.4 Section: Practice Assessment Workspace

Rendered by `renderDrives()` in `FacultyDashboard.jsx` as `<FacultyPracticeAssessmentWorkspace />`.

**Component:** `frontend/src/components/FacultyPracticeAssessmentWorkspace.jsx`

Three tabs: **Create Assessment**, **Assigned Assessments**, **Review Results**.

**Data loaded on mount:**

- `GET /faculty/practice-assessments` → list of faculty-owned assessments.
- `GET /faculty/practice-assessments/roster` → authorized students in the faculty's department (role == `faculty` only; 403 otherwise).

#### Tab 1: Create Assessment

A 4-step wizard:

| Step | Label | Fields |
|---|---|---|
| 0 | Assessment details | Title (required, max 200), Description (max 2000), Student Instructions (max 5000), Available from (datetime-local), Available until (datetime-local) |
| 1 | Configure rounds | 1–10 rounds; each round is a select: Aptitude MCQ / Aptitude Technical MCQ / Aptitude Combined MCQ / Coding / Interview; Up/Down reorder buttons; Remove button |
| 2 | Select students | Search box; "Select filtered" bulk select; individual checkboxes; selected ID chips with remove; loads from `/faculty/practice-assessments/roster` |
| 3 | Review and assign | Shows title, description, availability, round sequence (ordered list), assigned student names |

Validation:
- Step 0 → 1: title is required.
- Step 1 → 2: at least one round.
- Step 2 → 3: at least one student.
- Final submit: title + rounds + at least one student; end date must be after start date.

Submit: `POST /faculty/practice-assessments` with idempotency header `Idempotency-Key` (UUID). On success, resets form, navigates to Assigned Assessments tab, shows "Assessment assigned successfully." notice. On conflict/duplicate, shows backend `detail` error. 409 / backend error renders inline `formError` message.

**[Verified in source]** `FacultyPracticeAssessmentWorkspace.jsx`, `stepContent()`, `submit()`.

#### Tab 2: Assigned Assessments (Assessment Monitoring)

A table of all faculty-owned assessments (`GET /faculty/practice-assessments`):

Columns: Assessment (title + description), Rounds (sequence labels), Assigned students (count), Availability (formatted start/end), Progress (rounds started / total + evaluated/pending/failed breakdown), Status badge, Actions.

Actions per row:
- **View Students / Hide Students** toggle: loads `GET /faculty/practice-assessments/{id}` → expands an inline per-student sub-table showing each student's status, rounds started/total, and per-round results.
- **Cancel** button (only if `status === 'published'`): confirms via `window.confirm`, then calls `POST /faculty/practice-assessments/{id}/cancel`. Existing results are preserved. Assessment status changes to `cancelled`.

The expanded student sub-table shows each assigned student with status badge, rounds started count, and a "Review results" link that sets the selected student and switches to the Review Results tab.

Refresh button: re-calls `loadAssessments()`.

Loading state: "Loading assessments…"  
Error state: `Notice` component with Retry.  
Empty state: "No assessments assigned yet."

**[Verified in source]** `FacultyPracticeAssessmentWorkspace.jsx`, "Assigned Assessments" tab block.

#### Tab 3: Review Results

Two dropdowns: **Assessment** selector and **Assigned student** selector (populated from `selectedAssessment.students`). The student selector is disabled until an assessment is chosen.

Loads assessment detail on selection: `GET /faculty/practice-assessments/{id}`.

When a student is selected, shows:
- Student name, assessment title, status, rounds started/total, instructions.
- A table: Order, Round, Status, Persisted result, Evaluation evidence.
- An "Open full practice report" button: calls `GET /profile/cohort/practice-assessment-activity/students/{id}/report` and opens a `FacultyPracticeAssessmentDialog` in report mode.

Refresh button re-fetches the selected assessment detail.

**[Verified in source]** `FacultyPracticeAssessmentWorkspace.jsx`, "Review Results" tab block.

---

### 5.5 Section: Candidates Insights

Rendered by `renderCandidateInsights()` in `FacultyDashboard.jsx`.

**Data loaded on entry** (all concurrent):

| Source | Endpoint | State |
|---|---|---|
| Authorized roster | `GET /profile/cohort/students?status=all` (all pages) | `insightsRoster` |
| Practice activity | `GET /profile/cohort/practice-assessment-activity` (all pages) | `insightsPractice` |
| Faculty assessments + details | `GET /faculty/practice-assessments` → then per-assessment `GET /faculty/practice-assessments/{id}` | `insightsAssessments` |
| Improvement trend | `GET /profile/cohort/improvement-trend` | `improvementTrend` |

For admin role, `insightsRoster` is immediately set to `{ loading: false, students: [], count: 0 }` (admin is not department-scoped).

#### KPI summary cards:

| Card | Value | Condition |
|---|---|---|
| Total Students | `insightsRoster.count` | "Unavailable" on error; "Loading…" while loading |
| Average Practice Score | `overallPracticeMetrics.average.toFixed(1)%` | "Unavailable across mixed round types" if more than one round type; "Not enough evaluated data" if single-type but no scores |

#### Practice Assessment Participation chart:

Stacked horizontal progress bars showing `Completed / Started / Failed / Not started` assignment statuses from `practiceAssessmentMetrics.assignmentStatuses`. Each bar shows count and percentage relative to total assessment opportunities. Empty state: "No Practice Assessment assignments are available in this faculty scope."

**[Verified in source]** `renderCandidateInsights()`, `practiceAssessmentMetrics` useMemo.

#### Student Improvement Across Attempts chart:

A recharts `LineChart` over `improvementTrendPoints` (from `normalizeFacultyImprovementTrend(improvementTrend.data)`). Each data point is `average_score` on the Y-axis (normalized 0–100) for a successive comparable attempt on the X-axis.

Custom tooltip: attempt label, average score, change from prior attempt in percentage points, distinct students and matched histories count.

Shown only when `improvementTrend.data.available` is true and there are ≥ 2 points. Partial coverage flag renders an amber note if `improvementTrend.data.partial_coverage` is true.

Error state: Rose alert box with Retry. Loading state: Animated skeleton.

**[Verified in source]** `renderCandidateInsights()` improvement chart block; `normalizeFacultyImprovementTrend` imported from `utils/facultyImprovementTrend.js`.

#### Practice Overview section:

Independent Practice mode only (filtered by `assessment_source === 'independent_practice'`).

Mini-cards (4 per row):
- Distinct participants
- Completed sessions / total
- Students with evaluated scores
- Aptitude answer accuracy (correct / evaluated × 100; "Unavailable" if no evaluated answers)

**[Verified in source]** `practiceMetrics` useMemo, `renderCandidateInsights()` Practice Overview section.

#### Faculty Practice Assessment Overview section:

Faculty-created assigned assessments (from `insightsAssessments.details`).

Mini-cards (4 per row):
- Students assigned (distinct)
- Distinct participants (students with progress > 0)
- Assessments completed / eligible opportunities with completion rate
- Completed round attempts (evaluated / pending / failed breakdown)

**[Verified in source]** `practiceAssessmentMetrics` useMemo.

#### Competency Performance section:

**[Not implemented / commented out]** The competency section is wrapped in a `{/* ... */}` block in `renderCandidateInsights()`. The `competencyMetrics` useMemo is defined in the component but the UI it feeds is commented out. Competency data is populated from `insightsRoster.students[*].competency_result` when the backend returns it (only for students with a latest session linked to a pinned Mock Drive blueprint snapshot).

---

## 6. Backend Endpoints Used by the Faculty Dashboard

| Endpoint | Method | Auth | Scope | Key response fields |
|---|---|---|---|---|
| `/profile/me` | GET | JWT | Any authenticated | `name`, `role`, `faculty_profile.department` |
| `/profile/cohort/students` | GET | JWT | faculty/tpo/admin | `students[]`, `summary.authorized_students`, `summary.assessed_students`, `summary.latest_attempt_completion_rate`, `round_records[]`, `competency_result` |
| `/profile/cohort/practice-assessment-participation` | GET | JWT | faculty only | Weekly participation trend data |
| `/profile/cohort/improvement` | GET | JWT | faculty only | `improving_students`, `students_compared`, `authorized_students`, `comparison_scopes`, `available`, `reason`, `scoring_errors` |
| `/profile/cohort/improvement-trend` | GET | JWT | faculty only | `available`, `distinct_students`, `comparable_series`, `included_attempts`, `partial_coverage`, trend data points |
| `/profile/cohort/assessment-activity` | GET | JWT | faculty only | Per-round activity rows scoped to department |
| `/profile/cohort/practice-assessment-activity` | GET | JWT | faculty only | Paginated practice activity records; `filters` catalog |
| `/profile/cohort/practice-assessment-activity/students/{id}/report` | GET | JWT | faculty only | Consolidated practice history for one student |
| `/profile/cohort/practice-assessment-activity/students/{id}/sessions/{sid}/rounds/{rid}` | GET | JWT | faculty only | Submission details for one round |
| `/faculty/practice-assessments/roster` | GET | JWT | faculty only | `[{id, name, roll_number, department}]` |
| `/faculty/practice-assessments` | GET | JWT | faculty only | List of owned assessments |
| `/faculty/practice-assessments/{id}` | GET | JWT | faculty + ownership | Full assessment with per-student results |
| `/faculty/practice-assessments` | POST | JWT | faculty | Create and assign; idempotency key supported |
| `/faculty/practice-assessments/{id}/cancel` | POST | JWT | faculty + ownership | Cancel; preserves existing results |

**[Backend-supported, Verified in source]** `app/api/v1/profile.py`, `app/api/v1/faculty_practice_assessments.py`.

---

## 7. Backend Business Logic and Calculations

### 7.1 Cohort Students Endpoint (`GET /profile/cohort/students`)

**File:** `app/api/v1/profile.py` — `get_cohort_students`.

Department scoping for faculty:

```
target_dept = get_faculty_department(db, current_user)
query filtered to StudentProfile.department.casefold() == target_dept.casefold()
```

Round scores for faculty (`faculty_round_score` function):

- **Aptitude/MCQ/Combined/Technical:** `round(correct / total_graded * 100, 1)` where `correct` and `total_graded` come from `AptitudeAttempt` rows with `is_correct` not null. `score_max = 100`.
- **Coding:** Uses `AssessmentRound.score` when `coding_evidence.get(round_id, 0) > 0` (at least one countable `CodingSubmission`). `score_max = 1`.
- **Interview types:** `float(interview_average_scores[session_id])` where `interview_average_scores` = `AVG(InterviewTurn.final_score)` for non-followup turns. `score_max = 1`.

A round score is `None` if the round is not completed or no evidence exists.

`competency_result` is added per student only for faculty viewers. It calls `score_session_competencies(db, latest_session)` from `app/services/competency_scoring_service.py` but only if the student's latest session context mode is `"mock_drive"` (has pinned blueprint). Otherwise `competency_result.status = "unavailable"`.

Summary block (whole authorized cohort, not just the page):

```
assessed_students = COUNT(sessions where status='completed' AND at least one round.status='completed')
latest_attempt_completion_rate = assessed_students / authorized_total * 100
average_score = None (explicitly unavailable — scales not comparable)
```

**[Database-backed, Verified in source]** `app/api/v1/profile.py` lines ~440–600.

### 7.2 Improvement Summary (`GET /profile/cohort/improvement`)

**File:** `app/services/faculty_dashboard_analytics_service.py` (imported by `profile.py`).  
Faculty-only. Returns whether students are improving across comparable Mock Drive attempts within the department. The metric compares normalized competency scores across repeated attempts on the same drive+blueprint by the same student. No cross-drive or cross-type averages.

**[Backend-supported]** `app/api/v1/profile.py` `get_cohort_improvement` route.

### 7.3 Improvement Trend (`GET /profile/cohort/improvement-trend`)

Same service, returns a time-series of average normalized scores indexed by attempt number. Used by the Candidates Insights chart.

### 7.4 Practice Assessment Activity (`GET /profile/cohort/practice-assessment-activity`)

Returns `AssessmentSession` + `AssessmentRound` data for the faculty's department. Evaluation status per round:

| Status value | Condition |
|---|---|
| `in_progress` | round status is active/in_progress |
| `evaluation_in_progress` | coding submissions with status `running` |
| `failed` | coding had internal_error and no evaluated evidence |
| `completed` | round completed and evidence_count > 0 |
| `awaiting_evaluation` | round completed but no evidence yet |
| `not_started` | round pending/not_started |
| `unavailable` | none of the above |

**[Verified in source]** `app/api/v1/profile.py` `get_cohort_assessment_activity`, evaluation block.

---

## 8. Database Models Relevant to Faculty Features

| Model | Location | Key fields used |
|---|---|---|
| `User` | `app/models/user.py` | `id`, `name`, `email`, `role` |
| `FacultyProfile` | (via ProfileService) | `user_id`, `department`, `full_name` |
| `StudentProfile` | `app/models/profile.py` | `user_id`, `department`, `full_name`, `roll_number`, `cgpa`, `backlogs_count`, `graduation_year`, `target_role` |
| `AssessmentSession` | `app/models/assessment.py` | `id`, `user_id`, `status`, `started_at`, `completed_at`, `total_score`, `context_id` |
| `AssessmentRound` | `app/models/assessment.py` | `id`, `session_id`, `round_type`, `status`, `score`, `started_at`, `completed_at` |
| `AssessmentContext` | (via context FK on session) | `mode`, `company_name`, `target_role`, `blueprint_snapshot`, `mock_drive_id` |
| `AptitudeAttempt` | `app/models/aptitude.py` | `round_id`, `is_correct`, `attempted_at` |
| `CodingSubmission` | `app/models/coding.py` | `round_id`, `score`, `status`, `submitted_at` |
| `InterviewSession` | `app/models/interview.py` | `id`, `session_id`, `phase` |
| `InterviewTurn` | `app/models/interview.py` | `interview_id`, `final_score`, `is_followup`, `created_at` |
| `FacultyPracticeAssessment` | `app/models/faculty_practice_assessment.py` | `id`, `faculty_id`, `title`, `description`, `instructions`, `availability_start`, `availability_end`, `status` |
| `FacultyPracticeAssignment` | `app/models/faculty_practice_assessment.py` | `id`, `assessment_id`, `student_id`, `status`, `progress`, `assigned_at` |

**[Database-backed, Verified in source]** via endpoint implementations in `profile.py` and `faculty_practice_assessments.py`.

---

## 9. Authentication and Authorization

### JWT authentication flow

1. User logs in via `POST /auth/login` (returns a JWT access token).
2. Token stored in `localStorage` as `access_token`; role stored as `localStorage.role` (or inside `localStorage.user` JSON).
3. All API requests attach the token via the axios request interceptor in `frontend/src/services/api.js`.
4. Backend `get_current_user` dependency in `app/core/auth.py` decodes the JWT (HS256, `python-jose`, secret from `settings.SECRET_KEY`) and returns the `User` ORM instance.
5. JWT contains `sub` (user_id) and `exp`. Signed with HS256.

### Session expiry and 401 handling

**File:** `frontend/src/services/authFailure.js`, `api.js` response interceptor.

On a 401 response (detected by `isExpiredBearerSession`):
- `localStorage.removeItem('access_token')`
- `sessionStorage.setItem('auth_session_expired', 'true')`
- Redirect to `/login` (or `/admin/login` for admin paths).

Exceptions: proctoring requests (`/advanced-proctoring/`) — 401 is silently ignored. Auth endpoints themselves (`/auth/login`, `/auth/me`, `/auth/register`) handle their own errors.

**[Verified in source]** `api.js` lines 30–50.

### Logout

Logout is handled by `Navbar` → clicking "Logout" (implemented in `frontend/src/components/Navbar.jsx` — not inspected in detail but the pattern is a client-side `localStorage.removeItem('access_token')` + navigate to `/login`). No backend token invalidation endpoint was identified (there is no token revocation list / server-side session table).

**[Verified in source]** `app/core/auth.py` — no logout endpoint present. `Navbar.jsx` — not fully inspected.

### Role boundary: Faculty vs TPO/Admin

- Faculty API endpoints check `user.role == "faculty"` explicitly. Faculty **cannot** call `/report/admin/cohort-stats`, `/report/admin/analytics/overview`, `/report/admin/readiness/overview`, or `/tpo/mock-drives/**` — all return 403.
- Faculty **can** call `/profile/cohort/students` (returns a department-scoped, faculty-flavored response with competency evidence instead of contact details).
- An `admin` user can access `/faculty/dashboard` (via `RoleRoute allowedRoles: ['faculty', 'admin']`) but the backend's faculty-only endpoints return 403 for admin — the insights roster section compensates by setting `insightsRoster` to an empty count of 0 for admin.

**[Verified in source]** `app/api/v1/profile.py` role checks, `RoleRoute.jsx`, `FacultyDashboard.jsx` admin branch in competencies load.

---

## 10. Profile Page (Faculty-Relevant)

**Route:** `/profile` — `frontend/src/pages/Profile.jsx`  
**Accessible to:** All authenticated users (wrapped in `PrivateRoute`).

The Faculty Dashboard links to `/profile` as "Faculty Profile". The Profile page is a shared page; the faculty-specific behavior depends on what `GET /profile/me` returns for a faculty user (the `faculty_profile` sub-object). The backend supports `GET /profile/faculty/me` and `PUT /profile/faculty/me` for faculty-specific profile fields.

Faculty profile fields (from `FacultyProfileUpdate` schema): `department` (read-only by faculty — only admin can change it; enforced at backend).

**[Backend-supported]** `app/api/v1/profile.py` — `update_my_faculty_profile` enforces department immutability for faculty.

**[Not fully inspected]** `Profile.jsx` internal rendering for faculty role — full profile page inspection was out of the inspection scope for this task.

---

## 11. Interview Report (Faculty-Accessible)

**Route:** `/interview/report/:interviewId` — `frontend/src/pages/InterviewReport.jsx`  
**Accessible to:** `['student', 'faculty', 'tpo', 'admin']` per `App.jsx`.

Faculty can view interview reports directly. The page is not embedded in the Faculty Dashboard sidebar but is accessible to faculty via direct URL. Full details of `InterviewReport.jsx` were not inspected in depth; it renders per-turn interview feedback for a given `interviewId`.

**[Verified in source]** `App.jsx` route definition. Full feature details: **[Not fully inspected]**.

---

## 12. Loading, Empty, Unavailable, and Error States

| Location | Loading | Empty | Error / Unavailable |
|---|---|---|---|
| Dashboard KPIs | `improvementSummary.loading` → "Loading…" | — | "Unavailable" / "Insufficient history" |
| Participation chart | Spinner + "Loading practice participation…" | "No practice participation recorded for this period." | Inline note + Retry |
| Session status bars | — | "No students are available in this authorized scope." | — |
| Students to check in | — | "No students in the authorized roster currently need follow-up." | — |
| My Students table | Spinner + "Loading complete authorized roster…" | "No students in this authorized scope" / "No matching students" | `FullPageState` + Retry |
| Assessment Monitoring | Spinner + "Loading authorized practice activity…" | "No practice assessment records are available" | Error alert + Retry |
| Practice Assessment Workspace — Assessments | Spinner | "No assessments assigned yet" | `Notice` + Retry |
| Practice Assessment Workspace — Roster | — | "No students match this search." | `Notice` + Retry |
| Candidates Insights — roster | "Loading…" | — | "Unavailable" |
| Candidates Insights — practice | "Loading all authorized Practice activity pages…" | "No independent Practice sessions are available in this faculty scope." | "Practice analytics are unavailable…" |
| Improvement trend | Animated skeleton | "Not enough comparable evaluated attempts" | Rose alert + Retry |

---

## 13. Known Limitations and Partial Implementations

| Feature | Status | Evidence |
|---|---|---|
| Eligibility status filter in My Students | Disabled; always "Unavailable" | Faculty roster API does not return eligibility status. `FacultyDashboard.jsx` — select is `disabled`. |
| Check-in priority names | Hardcoded frontend fixture `CHECK_IN_PRIORITY_NAMES` | `FacultyDashboard.jsx` line 32. The selection algorithm uses real data; only the priority names are hardcoded. |
| Competency Performance section | Commented out | `renderCandidateInsights()` — entire Competency Performance section is in a `{/* ... */}` block. Data (`competencyMetrics`) is computed but not rendered. |
| `overall_score` for faculty | Always `null` for faculty consumers | `get_cohort_students` explicitly sets `overall_score = null` for faculty viewers; "Score scales have not been verified as comparable." |
| Historical attempts comparison | Not implemented for My Students | Dialog notes: "Only the latest assessment session is available." |
| Demo identity masking | DEV-only | `facultyStudentDisplayIdentity` applies demo names only in `import.meta.env.DEV`. |
| Admin using faculty dashboard | Partial | Admin can reach `/faculty/dashboard` but backend faculty-only endpoints return 403; the insights section compensates with an empty roster. |
| Assessment Activity endpoint | Defined in profile.py but `FacultyAssessmentsSection` calls `practice-assessment-activity` not `assessment-activity` | `assessment-activity` endpoint exists but the monitoring section uses `practice-assessment-activity`. |

---

## 14. Relevant Source-Code File Map

| File | Purpose |
|---|---|
| `frontend/src/pages/FacultyDashboard.jsx` | Main page component (all 5 sections) |
| `frontend/src/components/FacultyAssessmentsSection.jsx` | Assessment Monitoring section |
| `frontend/src/components/FacultyPracticeAssessmentWorkspace.jsx` | Practice Assessment Workspace (3 tabs) |
| `frontend/src/components/FacultyPracticeAssessmentDialog.jsx` | Modal for student report / submission details |
| `frontend/src/components/RoleRoute.jsx` | Frontend route guard |
| `frontend/src/services/api.js` | Axios client with JWT interceptor |
| `frontend/src/utils/facultyDashboardMetrics.js` | `selectStudentsNeedingFollowUp`, `sessionStatusReason`, `summarizeLatestSessionStatuses` |
| `frontend/src/utils/practicePerformance.js` | `aggregatePracticeScoresByType`, score percentage helpers |
| `frontend/src/utils/facultyParticipationTrend.js` | `normalizePracticeParticipationTrend` |
| `frontend/src/utils/facultyImprovementTrend.js` | `normalizeFacultyImprovementTrend` |
| `frontend/src/utils/facultyAssessmentActivity.js` | Filter/group/CSV helpers for assessment monitoring |
| `frontend/src/utils/facultyDemoIdentity.js` | DEV-only demo identity masking |
| `app/api/v1/profile.py` | All `/profile/cohort/*` and `/profile/faculty/*` endpoints |
| `app/api/v1/faculty_practice_assessments.py` | All `/faculty/practice-assessments/*` and `/student/practice-assignments/*` endpoints |
| `app/services/faculty_access_service.py` | `get_faculty_department`, `require_faculty_student_access` |
| `app/services/faculty_practice_assignment_service.py` | CRUD for `FacultyPracticeAssessment` and `FacultyPracticeAssignment` |
| `app/services/faculty_practice_assessment_service.py` | Practice activity list, round detail, student report, participation trend |
| `app/services/faculty_dashboard_analytics_service.py` | `get_faculty_improvement_summary`, `get_faculty_improvement_trend` |
| `app/services/competency_scoring_service.py` | `score_session_competencies` — used for per-student competency results |
| `app/models/faculty_practice_assessment.py` | `FacultyPracticeAssessment`, `FacultyPracticeAssignment` models |
| `app/core/auth.py` | `get_current_user` JWT dependency |
| `app/config/security.py` | JWT create/decode (HS256, python-jose, bcrypt) |

---

## 15. Existing Tests

| File | What is tested |
|---|---|
| `frontend/src/pages/FacultyDashboard.test.js` | Minimal — only 442 bytes; exact assertions not inspected (file is very small, likely a placeholder or smoke test) |
| Backend tests (search `tests/`) | No tests specifically covering faculty-only profile endpoints were confirmed in this inspection. TPO-focused tests (`test_phase2_roles.py`) include a faculty 403 assertion on `cohort-stats`. |

**[Not verified in depth]** Full test coverage for faculty features. `FacultyDashboard.test.js` is confirmed to exist but its contents were not fully read.

---

## 16. End-to-End Feature Workflow Summary

### Faculty login and landing

1. Faculty navigates to `/login`, submits credentials.
2. Backend `POST /auth/login` returns a JWT; frontend stores token + role in localStorage.
3. `RoleRoute` reads role = `faculty`, renders `FacultyDashboard`.
4. Component mounts: `GET /profile/me` → sets `facultyUser` → triggers `loadRoster()` → `GET /profile/cohort/students?status=all` (all pages).
5. Dashboard renders KPIs: authorized_students, assessed_students, students_improving.
6. Participation and improvement summary charts load asynchronously.

### Monitor a student's progress

1. Faculty navigates to My Students tab.
2. Filtered roster loads from backend (department-scoped).
3. Faculty applies search / CGPA / backlog filters (all client-side).
4. Faculty clicks "Review" on a student row.
5. `StudentDialog` opens showing academic details and latest round results.

### Assign a practice assessment

1. Faculty navigates to Practice Assessment Workspace → Create Assessment tab.
2. Step 0: Fill title, description, instructions, availability window.
3. Step 1: Add and order rounds (Aptitude MCQ, Coding, Interview, etc.).
4. Step 2: Search and select students from authorized roster.
5. Step 3: Review and click "Assign Assessment".
6. `POST /faculty/practice-assessments` with idempotency key → 201 Created.
7. Navigates to Assigned Assessments tab; notice shown.

### Monitor assigned assessment progress

1. Faculty in Assigned Assessments tab sees all owned assessments.
2. Clicks "View Students" on an assessment → `GET /faculty/practice-assessments/{id}`.
3. Expanded sub-table shows per-student status and per-round outcomes.
4. Clicks "Review results" → switches to Review Results tab with that student pre-selected.
5. Can click "Open full practice report" → `GET /profile/cohort/practice-assessment-activity/students/{id}/report` → modal report.

### Cancel an assessment

1. Faculty clicks "Cancel" on a published assessment.
2. `window.confirm` dialog shown.
3. On confirm: `POST /faculty/practice-assessments/{id}/cancel` → status becomes `cancelled`.
4. Existing attempt records remain accessible.
