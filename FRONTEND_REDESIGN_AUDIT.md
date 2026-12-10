# EDI-5 Frontend Redesign Audit

Audit date: 2026-12-05  
Scope: frontend modernization only. Backend and environment files are protected.

## 1. Baseline and protection boundary

The repository is a full-stack application with a React/Vite frontend and a Python/FastAPI-style backend.

Baseline branch: `feature/divesh...origin/feature/divesh`

The worktree already contains uncommitted changes before this audit. Existing changes include backend source files, frontend source files, reports, scripts, and tests. They are user-owned and must not be discarded, reset, or reformatted.

Protected paths:

- `app/` — backend application, routers, services, models, schemas, middleware, auth, and WebSocket handlers.
- `alembic/` — database migration source.
- `database/` — database schemas and SQL scripts.
- `create_database_schema.sql`, `update_proctoring_schema.sql`, `test.db` — database artifacts.
- `.env` — backend secrets and runtime configuration; values were not read or changed.
- `uploads/`, `logs/` — runtime data and logs; not frontend source.
- Backend documentation and scripts are read-only for this task unless a documentation-only change is explicitly requested.

Frontend modification boundary:

- `frontend/src/`
- `frontend/public/`
- `frontend/index.html`
- `frontend/package.json` and `frontend/package-lock.json` only if a frontend dependency is explicitly justified.
- Frontend-specific Vite/ESLint configuration only when required by the redesign.

No backend file may be modified to accommodate a frontend visual or integration change.

## 2. Current architecture

### Entry points

- `frontend/index.html` — browser document entry point.
- `frontend/src/main.jsx` — React 19 root, `StrictMode`, and global CSS import.
- `frontend/src/App.jsx` — BrowserRouter route registry and route guards.
- `frontend/src/services/api.js` — Axios instance, `/api/v1` base URL, JWT request interceptor, and 401 redirect handling.
- `app/main.py` — backend runtime entry point and API router composition.

### Frontend layers

| Layer | Location | Responsibility |
|---|---|---|
| Routing and access | `src/App.jsx`, `src/components/*Route.jsx` | URL mapping, authentication and role gates |
| Pages/workflows | `src/pages/` | Dashboard, assessment, interview, portfolio, auth, and public views |
| Layout/navigation | `src/components/*Layout.jsx`, `src/components/*Sidebar.jsx`, `src/components/Navbar.jsx` | Role-specific shells and responsive navigation |
| Reusable UI | `src/components/`, `src/components/shared/`, `src/components/coding/`, `src/components/result-dashboard/` | Assessment controls, feedback, charts, editor, proctoring, and result widgets |
| State and behavior | `src/hooks/`, page-local React state, `localStorage` | Auth/session state, timers, proctoring, media and UI state |
| API clients | `src/services/` | HTTP services, multipart upload, result mapping, and Retell client integration |
| Styling | `src/index.css`, `src/App.css`, Tailwind v4 classes | Design tokens, global base styles, utility classes, and page styles |
| Tests/utilities | `src/**/*.test.js`, `frontend/tests/` | Utility tests and one faculty page test; no configured frontend test runner |

### Functional domains

- Public landing and public digital portfolio.
- Authentication and registration.
- Student dashboard, profile, analytics, resume, portfolio, practice, mock drive, and results.
- MCQ/aptitude, coding, descriptive/interview, proctoring, and result workflows.
- Faculty dashboard and practice assessment management.
- TPO dashboard, students, mock drives, readiness, and analytics.
- Admin analytics, candidate reports, question review/pools, proctoring, and interviewer management.

## 3. Route inventory

Routes are declared in `frontend/src/App.jsx`.

### Public/authentication

- `/` — Landing page.
- `/login` — Student/general login.
- `/register` — Registration.
- `/admin/login` — Admin login.
- `/portfolio/public/:shareToken` — Public recruiter-facing portfolio.

### Student shell and analytics

- `/home` — Student home dashboard.
- `/dashboard` — Compatibility redirect to `/home`.
- `/profile` — Authenticated profile.
- `/analytics` — Student analytics.
- `/resume-upload` — Resume upload and interview setup.

### Practice and assessment

- `/practice`, `/practice/mcq`, `/practice/technical-mcq`, `/practice/combined-mcq`, `/practice/coding`, `/practice/interview` — Practice overview/entry points.
- `/aptitude` — Aptitude assessment.
- `/coding` — Coding assessment.
- `/coding/result` — Coding result.
- `/instructions` — Assessment instructions.
- `/result` — General result page.
- `/result/:sessionId/:roundId` — Practice summary.
- `/practice/result/:sessionId/:roundId` — Practice result dashboard.

### Interviews

- `/interview` — Human-like interview.
- `/interview/retell` — Retell interview room.
- `/interview/report/:interviewId` — Interview report.

### Mock drive

- `/mock-drive` — Available mock drives/overview.
- `/mock-drive/available`, `/mock-drive/applications`, `/mock-drive/assessments`, `/mock-drive/interviews`, `/mock-drive/results` — Compatibility views currently routed to the overview.
- `/mock-drive/:driveId/briefing` — Drive briefing.
- `/mock-drive/:driveId/orchestrator` — Round orchestration.
- `/mock-drive/:driveId/inter-round` — Inter-round state.
- `/mock-drive/:driveId/completion` — Drive completion.

### Portfolio

- `/portfolio` — Portfolio builder.
- `/portfolio/profile`, `/portfolio/resume`, `/portfolio/projects`, `/portfolio/skills`, `/portfolio/verification`, `/portfolio/certifications`, `/portfolio/experience`, `/portfolio/research`, `/portfolio/assessment` — Portfolio builder sections, currently rendered by the same portfolio page.

### Faculty

- `/faculty/dashboard` — Faculty dashboard.

### TPO

- `/tpo/dashboard` — TPO dashboard.
- `/tpo/students` — TPO students.
- `/tpo/mock-drives` — TPO mock drive management.
- `/tpo/readiness` — Placement readiness.
- `/tpo/analytics` — TPO analytics.

### Admin

- `/admin/dashboard` — Admin analytics dashboard.
- `/admin/analytics` — Candidate reports.
- `/admin/review` — Question review.
- `/admin/pools` — Question pools.
- `/admin/proctoring` — Proctoring dashboard.
- `/admin/interviewers` — Interviewer management.

The wildcard route redirects unknown paths to `/login`.

## 4. Dashboard and shell inventory

| Role | Primary pages | Shell/navigation observations |
|---|---|---|
| Student | `Home`, `Analytics`, `Profile`, `PracticeOverview`, mock-drive pages, portfolio, results | `StudentLayout`/`StudentSidebar` and `StudentModeLayout` coexist; student sidebar currently exposes only Dashboard, Portfolio, Analytics plus profile/sign-out. |
| Faculty | `FacultyDashboard` | Uses faculty-specific page/layout patterns; requires shared shell alignment and route-preserving navigation audit. |
| TPO | `TPODashboard`, `TPOStudentsPage`, `TPOMockDrivesPage`, `TPOReadinessPage`, `TPOAnalyticsPage` | `TPOLayout` has a hover-expand desktop rail and mobile drawer, with a separate `Navbar`. |
| Admin | `AdminAnalyticsDashboard`, `AdminCandidateReports`, `AdminReview`, `AdminPools`, `AdminProctoringDashboard`, `InterviewerManagement` | `AdminLayout` contains a dark fixed sidebar and emoji navigation; admin route protection is separate from role routes. |

Shared shell candidates: sidebar rail/drawer, header, page heading, card, status badge, loading/empty/error states, modal, toast, table, pagination, filters, and chart containers.

## 5. Design-system findings

Current global tokens in `src/index.css`:

- Background: `#F8FAFC`.
- Surface: `#FFFFFF`.
- Border: `#E2E8F0`.
- Primary text: `#0F172A`.
- Secondary text: `#475569`.
- Main accent/primary: `#4F46E5` (indigo), with `#4338CA` as a dark variant.
- Secondary accent: `#0284C7` (sky blue).
- Success/warning/error: `#10B981` / `#F59E0B` / `#EF4444`.
- Typography: Inter, JetBrains Mono, and an unused Syne import in the Google Fonts request.

The established brand accent is currently indigo rather than a conventional blue. The redesign must first confirm the intended EDI-5 blue from existing brand assets and usage, then consolidate tokens without inventing a new brand identity.

Inconsistencies to address in the design-system phase:

- Indigo, sky, blue, and violet accents are mixed across layouts and pages.
- `AdminLayout` uses a dark sidebar while student/TPO surfaces use light shells.
- `StudentSidebar`, `StudentModeSidebar`, `TPOLayout`, and `AdminLayout` duplicate navigation behavior and styling.
- `App.css` still contains Vite starter styles (`#root` max-width/padding, logo animation, generic `.card`) that can constrain or conflict with full-screen application layouts.
- Global utility classes include a gradient and glass-panel treatment even though the target direction calls for restrained gradients and limited glassmorphism.
- Loading skeletons and Toast components are duplicated in both root and `shared/` locations.
- Pages use a mixture of Tailwind classes, inline SVG, emoji icons, and Lucide icons.
- Some page copy and classes still refer to `AIPlacement`, while the requested product identity is EDI-5.

## 6. Responsive/accessibility findings

Positive existing patterns:

- TPO includes a mobile drawer, Escape handling, focus restoration, and `aria` labels.
- Student navigation includes desktop/mobile variants.
- Many pages use responsive Tailwind grid/flex classes.
- `prefers-reduced-motion` is present for the starter animation, but not yet a unified app-wide motion policy.

Risks to verify during implementation:

- Fixed sidebars and route-specific shells may produce inconsistent content offsets.
- Coding editor, result charts, tables, proctoring video, and interview panels need dedicated tablet/mobile layouts rather than simple shrinking.
- Multiple navigation implementations may differ in focus, active-state, and mobile behavior.
- Emoji navigation in the admin shell is not visually consistent and may be less predictable for assistive technology.
- The root `#root` width constraint in `App.css` is unsuitable for full-screen dashboards.
- Browser-level visual testing is not currently represented by a configured frontend test command.

## 7. Protected integration and backend boundary summary

Frontend communication is centralized through Axios at `/api/v1`, with JWT attached from `localStorage.access_token`. Backend route families include auth, profile/resume, portfolio, aptitude, session/practice, coding, interview, proctoring, reporting, mock drives, TPO/company data, and admin endpoints. Interview functionality also uses the Retell browser SDK and backend-supported realtime transcript paths.

Integration details are recorded separately in `FRONTEND_BACKEND_INTEGRATION_AUDIT.md`.

## 8. Proposed implementation sequence

1. Freeze current state and re-check frontend/backend path boundaries before every implementation batch.
2. Establish a single token source and shared shell primitives while preserving existing endpoint and route contracts.
3. Consolidate duplicated navigation and feedback primitives behind role-aware composition, not by changing authorization rules.
4. Modernize student, faculty, TPO, and admin dashboards one at a time, validating their existing data calls after each batch.
5. Modernize assessment, coding, interview, proctoring, mock-drive, resume, and portfolio workflows without changing timing, submission, evaluation, or media contracts.
6. Modernize public portfolio and recruiter-facing states using only fields returned by the existing API.
7. Add restrained transitions, reduced-motion handling, mobile layouts, and accessibility polish.
8. Run frontend lint/build/tests and browser verification; compare the final diff against the protected backend path list.

## 9. Audit limitations and open questions

- No authenticated accounts or live backend session were provided, so role-by-role browser verification is pending.
- No frontend E2E runner is configured; `package.json` currently reports placeholder test scripts.
- API response schemas were inferred from frontend usage and existing backend route declarations; live payload verification requires a running backend and test accounts.
- Existing worktree changes make it unsafe to attribute all current behavior to the redesign until the baseline diff is preserved.

## 10. Baseline verification recorded during audit

- `npm run build`: passed. Vite transformed 2,596 modules and emitted a production bundle. Vite reported a pre-existing chunk-size warning for the main JavaScript bundle.
- `npm run lint`: failed on the existing source tree with 140 errors and 25 warnings across many components/pages/services. The findings include unused variables, hook rules, component declarations during render, and an undefined function reference. They are recorded as baseline debt and were not mass-fixed during the audit because doing so would expand scope into assessment/interview behavior.
- Protected backend diff check: the pre-existing backend changes remain limited to `app/modules/coding/services/coding_service.py`, `app/modules/interview/routers/interview_router.py`, `app/services/groq_service.py`, and `app/services/rag_service.py`; no audit or design-system change touched those files.
