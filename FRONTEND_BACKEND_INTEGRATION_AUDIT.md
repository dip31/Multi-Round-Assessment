# EDI-5 Frontend–Backend Integration Audit

Audit date: 2026-12-05  
Scope: document existing frontend contracts; do not modify backend implementation, schemas, migrations, auth, middleware, or environment configuration.

## 1. Transport and authentication contract

Source: `frontend/src/services/api.js` and `frontend/src/services/authService.js`.

- Axios base URL is `${VITE_API_BASE_URL}/api/v1` when `VITE_API_BASE_URL` exists; otherwise `/api/v1`.
- Default request header is `Content-Type: application/json`.
- Every request receives `Authorization: Bearer <localStorage.access_token>` when a token exists.
- HTTP 401 removes `access_token` and redirects to `/login`, or `/admin/login` for admin paths.
- Auth login/register/me and advanced-proctoring requests have redirect exceptions.
- Multipart requests override content type in their service call; redesign must preserve this behavior.
- Auth state is persisted in `localStorage` keys including `access_token`, `user`, `role`, `user_email`, `email`, `user_name`, and `full_name`.
- Role gates are frontend route guards only; backend authorization remains authoritative and protected.

## 2. Service and endpoint inventory

The following are existing frontend calls observed in `frontend/src/services/`. HTTP methods and URL paths are frozen contracts unless the backend source independently proves otherwise.

### Authentication — `authService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register user with name, email, password, role |
| POST | `/auth/login` | Login with email/password and persist returned token/user/role |
| GET | `/auth/me` | Refresh current user details after login |

### Core session/practice — `sessionService.js`, `practiceResultService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/session/start` | Start assessment session |
| GET | `/session/status?t=<timestamp>` | Poll session state without stale caching |
| POST | `/session/complete` | Complete session |
| POST | `/coding/start-after-aptitude` | Transition from aptitude to coding |
| POST | `/session/fresh` | Start a fresh session |
| POST | `/practice/start` | Start practice with payload |
| POST | `/practice/abandon-round` | Abandon current practice round |
| POST | `/practice/abandon-active` | Abandon active practice |
| GET | `/practice/session/{sessionId}/round/{roundId}/result` | Fetch round result |
| GET | `/practice/session/{sessionId}/round/{roundId}/review` | Fetch answer review |
| GET | `/practice/history` | Fetch practice history |

### Aptitude — `aptitudeService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/aptitude/next-question` | Fetch next question with query parameters |
| POST | `/aptitude/submit-answer` | Submit answer payload |
| GET | `/aptitude/result` | Fetch aptitude result |

### Coding — `codingService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/coding/problems` | Fetch coding problems |
| POST | `/coding/start` | Start coding round |
| POST | `/coding/run` | Execute code with payload |
| POST | `/coding/submit` | Submit code with payload |
| GET | `/coding/submission/{id}` | Fetch submission details |
| POST | `/coding/finish` | Finish coding round |

### Interview and Retell — `interviewService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/interview/resume/upload` | Upload resume for interview setup |
| GET | `/interview/pool/{poolId}` | Fetch question pool |
| PUT | `/interview/pool/{poolId}/approve` | Approve question pool |
| GET | `/interview/interviewers` | Fetch available interviewers |
| POST | dynamic `/interview/...` start URL | Start interview using selected mode/configuration |
| GET | `/interview/voice-modes` | Fetch available voice modes |
| GET | `/interview/session/{interviewId}/next` | Fetch next question |
| GET | `/interview/session/{interviewId}/status` | Fetch interview status |
| POST | `/interview/session/{interviewId}/respond` | Submit transcript, response time, and behavioral snapshot |
| POST | `/interview/stt` | Multipart audio transcription |
| POST | `/interview/tts` | Text-to-speech request |
| GET | `/interview/session/{interviewId}/report` | Fetch interview report |
| POST | `/interview/session/{interviewId}/retell-transcript` | Persist Retell transcript |
| POST | `/interview/session/{interviewId}/finalize-transcript` | Finalize transcript |
| POST | `/interview/advanced-proctoring/analyze-frame?session_id={id}` | Multipart frame analysis |
| POST | `/interview/advanced-proctoring/log-event` | Log advanced proctoring event |
| GET | `/interview/interviewers/manage?{params}` | Admin interviewer list |
| GET | `/interview/interviewers/manage/{interviewerId}` | Admin interviewer details |
| POST | `/interview/interviewers` | Create interviewer |
| PATCH | `/interview/interviewers/manage/{interviewerId}` | Update interviewer |
| DELETE | `/interview/interviewers/manage/{interviewerId}` | Delete interviewer |
| POST | `/interview/interviewers/preview-voice?voice_id=...&text=...` | Preview configured voice |
| GET | `/interview/interviewers/voices` | List voice options |

Retell browser integration is implemented through `retell-client-js-sdk` in `interviewService.js`. Its frontend event contract uses the SDK `update` event for cumulative transcript snapshots, plus agent start/stop, call end, and error listeners. This event handling and deduplication logic must remain intact during visual changes.

### Profile and resume — `profileService.js`, `resumeService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/profile/me` | Fetch profile |
| GET | `/profile/student/me` | Fetch student profile |
| PUT | `/profile/student/me` | Update student profile |
| GET | `/profile/resumes` | List resumes |
| POST | `/profile/resumes` | Multipart resume upload |
| DELETE | `/profile/resumes/{resumeId}` | Delete resume |
| GET | `/profile/resumes/{resumeId}/file` | Download/preview resume file |

### Portfolio — `portfolioService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/portfolio/me` | Fetch current portfolio |
| PUT | `/portfolio/me` | Update portfolio profile/content |
| POST/PUT/DELETE | `/portfolio/project`, `/portfolio/project/{id}` | Manage projects |
| POST/DELETE | `/portfolio/certification`, `/portfolio/certification/{id}` | Manage certifications |
| POST/DELETE | `/portfolio/experience`, `/portfolio/experience/{id}` | Manage experience |
| POST/DELETE | `/portfolio/achievement`, `/portfolio/achievement/{id}` | Manage achievements |
| POST/DELETE | `/portfolio/research`, `/portfolio/research/{id}` | Manage research |
| POST/DELETE | `/portfolio/patent`, `/portfolio/patent/{id}` | Manage patents |
| PUT | `/portfolio/external-profiles` | Update external profile links |
| GET/POST | `/portfolio/sharing` | Fetch or update sharing settings |
| GET | `/portfolio/public/{shareToken}` | Fetch authorized public portfolio |
| GET | `/mock-drives/available` | Fetch drives displayed in portfolio/student flow |

### Reporting — `reportService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/report/analytics` | Student analytics |
| GET | `/report/student-analytics` | Student-specific analytics |

### Proctoring — `proctoringService.js`, `advancedProctoringService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/proctoring/log-event` | Best-effort proctoring event logging |
| GET | `/proctoring/events/{sessionId}` | Fetch proctoring events |
| POST | `/proctoring/session/{sessionId}/stop` | Stop proctoring session |
| POST | `/advanced-proctoring/log-event` | Log advanced event |
| GET | `/advanced-proctoring/session/{sessionId}/summary` | Fetch summary |
| GET | `/advanced-proctoring/high-risk-sessions` | Fetch high-risk sessions with params |
| GET | `/advanced-proctoring/session/{sessionId}/violations` | Fetch violations |
| GET | `/advanced-proctoring/event-types` | Fetch event type metadata |

### Admin question management — `adminQuestionService.js`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/questions` | List/filter questions |
| GET | `/admin/questions/{questionId}` | Fetch question |
| PUT | `/admin/questions/{questionId}/status` | Change question status |
| POST | `/admin/questions/{questionId}/feedback` | Submit review feedback |

## 3. Backend route families observed

Backend source inspection confirms route families for auth, profile, portfolio, aptitude, practice, session, coding, interview, proctoring, reports, mock drives, TPO/company data, and admin functionality. Interview source also contains frontend transcript WebSocket handling and Retell custom-LLM WebSocket handling. These backend files are protected and serve as read-only contract evidence.

## 4. Contract preservation rules for the redesign

- Keep all endpoint paths, methods, query parameter names, payload field names, multipart behavior, and response field access unchanged unless a frontend-only bug is demonstrated against the existing backend contract.
- Keep JWT storage, request interceptor behavior, 401 handling, role gates, and logout cleanup intact.
- Keep assessment timers, proctoring event cadence, coding editor/execution, media recording, Retell listeners, transcript deduplication, and submission transitions behaviorally unchanged.
- Reuse service modules from pages/components; do not move API calls into duplicated component-local implementations.
- Display real response data only. Loading, empty, and error states may use placeholders; production metrics and chart values must not be fabricated.
- If a desired UI state has no backend field or endpoint, document it as a limitation rather than changing backend code.

## 5. Verification plan

Static verification:

- Compare all modified paths against the protected backend list.
- Search the frontend diff for endpoint, payload, auth, WebSocket, timer, and submission changes.
- Run frontend lint and build.
- Run the repository's available frontend utility tests; note that `npm test` is currently a placeholder script.

Runtime verification, requiring a running backend and appropriate accounts:

- Login, logout, `/auth/me`, and role-based redirects for student, faculty, TPO, and admin.
- Student dashboard, profile, resume upload/download, portfolio CRUD/sharing, analytics, practice start/answer/result, mock drive transitions, aptitude, coding run/submit/finish, interview question/response/report, Retell call lifecycle, transcript updates, proctoring event logging, and public portfolio access.
- Faculty/TPO/admin dashboards and management actions using real API responses.
- Mobile navigation, assessment layout, coding editor, interview media, charts, tables, modal, error, and empty states.

## 6. Current verification status

- Static contract inventory: complete for observed frontend service modules.
- Live API verification: pending; no running backend session or test accounts were provided.
- Frontend build/test verification: pending until implementation batches are complete.
- Backend protection: no backend changes made by this audit.

The baseline production build was also rerun after the shared token/root foundation: it passes. The baseline lint command still fails with 140 errors and 25 warnings in pre-existing frontend source; this is not treated as a successful lint result.
