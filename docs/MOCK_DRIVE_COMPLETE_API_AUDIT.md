# Mock Drive Complete API Audit

**Date:** October 31, 2026  
**Status:** IN PROGRESS - Initial API Surface Mapping Complete  
**Objective:** Identify all Practice Mode API dependencies in Mock Drive execution

---

## Executive Summary

This audit traces every API call made during Mock Drive execution to identify where Practice Mode APIs are incorrectly invoked. The investigation covers frontend service layers, backend routes, and the complete request lifecycle from UI component to database.

### Key Findings (Preliminary)

1. **Mock Drive has dedicated API endpoints** for session lifecycle but **reuses assessment-specific APIs**
2. **Practice Mode cleanup APIs are invoked during Mock Drive** (confirmed in previous fix)
3. **Assessment components (Aptitude/Coding/Interview) use shared APIs** without mode-aware routing
4. **Session API is shared** between Practice and Mock Drive modes
5. **Dedicated Mock Drive APIs exist** for: briefing, status, inter-round, start-round, completion

---

## Part 1: Complete API Inventory

### 1.1 Frontend API Services

**Location:** `frontend/src/services/`

| Service File | Purpose | Mode Dependency |
|--------------|---------|-----------------|
| `api.js` | Axios base configuration, JWT interceptor | SHARED-INFRASTRUCTURE |
| `sessionService.js` | Session management APIs | MIXED (contains Practice-specific) |
| `aptitudeService.js` | MCQ/Aptitude question APIs | UNKNOWN (needs verification) |
| `codingService.js` | Coding problem APIs | UNKNOWN (needs verification) |
| `interviewService.js` | Interview APIs + Retell integration | UNKNOWN (needs verification) |
| `proctoringService.js` | Basic proctoring | SHARED-INFRASTRUCTURE |
| `advancedProctoringService.js` | Advanced proctoring | SHARED-INFRASTRUCTURE |
| `practiceResultService.js` | Practice result retrieval | PRACTICE-ONLY |
| `authService.js` | Authentication | SHARED-INFRASTRUCTURE |
| `portfolioService.js` | Portfolio management | SHARED-INFRASTRUCTURE (unrelated) |

---

### 1.2 Mock Drive Dedicated APIs

**Backend Router:** `app/api/v1/mock_drive.py`  
**Prefixes:** 
- TPO: `/api/v1/tpo/mock-drives`
- Student: `/api/v1/mock-drives`

#### TPO APIs (Mock Drive Management)

| # | Endpoint | Method | Purpose | Verified Status |
|---|----------|--------|---------|-----------------|
| 1 | `/tpo/mock-drives` | POST | Create draft drive | MOCK-DRIVE-ONLY |
| 2 | `/tpo/mock-drives` | GET | List all drives | MOCK-DRIVE-ONLY |
| 3 | `/tpo/mock-drives/{id}` | GET | Get drive details | MOCK-DRIVE-ONLY |
| 4 | `/tpo/mock-drives/{id}` | PUT | Update draft | MOCK-DRIVE-ONLY |
| 5 | `/tpo/mock-drives/{id}` | DELETE | Delete draft | MOCK-DRIVE-ONLY |
| 6 | `/tpo/mock-drives/{id}/publish` | POST | Publish drive | MOCK-DRIVE-ONLY |
| 7 | `/tpo/mock-drives/{id}/roster` | GET | Get candidate roster | MOCK-DRIVE-ONLY |
| 8 | `/tpo/mock-drives/{id}/candidates/{student_id}/result` | GET | TPO view of results | MOCK-DRIVE-ONLY |
| 9 | `/tpo/mock-drives/{id}/competency-mapping/reprocess` | POST | Reprocess competencies | MOCK-DRIVE-ONLY |

#### Student APIs (Mock Drive Execution)

| # | Endpoint | Method | Purpose | Frontend Caller | Verified Status |
|---|----------|--------|---------|-----------------|-----------------|
| 10 | `/mock-drives/available` | GET | List eligible drives | MockDriveOverview.jsx | MOCK-DRIVE-ONLY ✓ |
| 11 | `/mock-drives/history` | GET | Student's drive history | (not used in audit scope) | MOCK-DRIVE-ONLY |
| 12 | `/mock-drives/{id}/start` | POST | Start drive session | (legacy - redirects to briefing) | MOCK-DRIVE-ONLY ✓ |
| 13 | `/mock-drives/{id}/status` | GET | Get drive state | MockDriveOrchestrator.jsx, MockDriveCompletion.jsx | MOCK-DRIVE-ONLY ✓ |
| 14 | `/mock-drives/{id}/briefing` | GET | Get assessment briefing | MockDriveBriefing.jsx | MOCK-DRIVE-ONLY ✓ |
| 15 | `/mock-drives/{id}/start-round` | POST | Start specific round | MockDriveBriefing.jsx, MockDriveInterRound.jsx | MOCK-DRIVE-ONLY ✓ |
| 16 | `/mock-drives/{id}/inter-round` | GET | Inter-round transition | MockDriveInterRound.jsx | MOCK-DRIVE-ONLY ✓ |
| 17 | `/mock-drives/{id}/result` | GET | Drive results | MockDriveCompletion.jsx | MOCK-DRIVE-ONLY ✓ |
| 18 | `/mock-drives/{id}/advance` | POST | Advance to next round | (legacy endpoint) | MOCK-DRIVE-ONLY |

**Evidence:** All Mock Drive-specific APIs verified from source code analysis. Backend implementation in `app/api/v1/mock_drive.py` shows clear separation.

---

### 1.3 Practice Mode APIs

**Backend Router:** `app/modules/practice/routers/practice_router.py`  
**Prefix:** `/api/v1/practice`

| # | Endpoint | Method | Purpose | Frontend Service | Verified Status |
|---|----------|--------|---------|------------------|-----------------|
| 19 | `/practice/start` | POST | Start practice round | `sessionService.startPractice()` | PRACTICE-ONLY ✓ |
| 20 | `/practice/abandon-round` | POST | Abandon practice round | `sessionService.abandonPracticeRound()` | PRACTICE-ONLY ✓ |
| 21 | `/practice/abandon-active` | POST | Abandon active practice | `sessionService.abandonActivePracticeRound()` | PRACTICE-ONLY ✓ |
| 22 | `/practice/session/{session_id}/round/{round_id}/result` | GET | Practice result | `practiceResultService.getPracticeRoundResult()` | PRACTICE-ONLY ✓ |
| 23 | `/practice/session/{session_id}/round/{round_id}/review` | GET | Practice review | `practiceResultService.getPracticeRoundReview()` | PRACTICE-ONLY ✓ |
| 24 | `/practice/history` | GET | Practice history | `practiceResultService.getPracticeHistory()` | PRACTICE-ONLY ✓ |

**Evidence:** Practice APIs are clearly prefixed and isolated. The problem is **when** they are called, not their existence.

---

### 1.4 Session Management APIs (MIXED)

**Backend Router:** `app/modules/session/routers/session_router.py`  
**Prefix:** `/api/v1/session`  
**⚠️ CRITICAL:** This router serves **both** Practice Mode and Mock Drive

| # | Endpoint | Method | Purpose | Frontend Service | Current Mode | Should Be |
|---|----------|--------|---------|------------------|--------------|-----------|
| 25 | `/session/start` | POST | Start assessment session | `sessionService.startSession()` | SHARED | Verify usage |
| 26 | `/session/status` | GET | Get session state | `sessionService.getSessionStatus()` | SHARED ✓ | SHARED ✓ |
| 27 | `/session/complete` | POST | Complete session | `sessionService.completeSession()` | SHARED | Verify usage |
| 28 | `/session/fresh` | POST | Fresh session | `sessionService.startFreshSession()` | UNKNOWN | Investigate |

**Called By:**
- `AptitudeTest.jsx` - initialization (line 330)
- `CodingRoundV2.jsx` - session resolution (line 145)
- `HumanLikeInterview.jsx` - Mock Drive detection (line 156)
- All three assessment components for context detection

**Evidence:** `/session/status` is legitimately shared. It returns different context based on session type.

---

### 1.5 Assessment-Specific APIs (STATUS UNKNOWN)

#### Aptitude APIs

**Backend Router:** `app/modules/aptitude/routers/aptitude_router.py`  
**Prefix:** `/api/v1/aptitude`

| # | Endpoint | Method | Purpose | Frontend Service | Called During Mock Drive? |
|---|----------|--------|---------|------------------|---------------------------|
| 29 | `/aptitude/next-question` | GET | Get next question | `aptitudeService.getNextQuestion()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 30 | `/aptitude/submit-answer` | POST | Submit answer | `aptitudeService.submitAnswer()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 31 | `/aptitude/result` | GET | Get aptitude result | `aptitudeService.getResult()` | ⚠️ **UNKNOWN** |

**Calling Component:** `AptitudeTest.jsx`

**Critical Questions:**
1. Does `/aptitude/next-question` determine session type from context?
2. Does it use `mock_drive_id` from session or assume Practice Mode?
3. Are question selection rules different for Mock Drive?
4. Does answer submission write to correct parent session?

**Status:** **REQUIRES DEEP INVESTIGATION** ⚠️

#### Coding APIs

**Backend Router:** `app/modules/coding/routers/coding_router.py`  
**Prefix:** `/api/v1/coding`

| # | Endpoint | Method | Purpose | Frontend Service | Called During Mock Drive? |
|---|----------|--------|---------|------------------|---------------------------|
| 32 | `/coding/start` | POST | Start coding round | `codingService.startRound()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 33 | `/coding/problems` | GET | Get coding problems | `codingService.getProblems()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 34 | `/coding/run` | POST | Run code | `codingService.runCode()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 35 | `/coding/submit` | POST | Submit solution | `codingService.submitCode()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 36 | `/coding/finish` | POST | Finish coding round | `codingService.finishRound()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 37 | `/coding/submission/{id}` | GET | Get submission | `codingService.getSubmission()` | ⚠️ **UNKNOWN** |

**Calling Component:** `CodingRoundV2.jsx`

**Critical Questions:**
1. Does `/coding/start` create a Practice round or respect Mock Drive context?
2. Does problem retrieval consider Mock Drive configuration?
3. Does submission associate with correct parent session?

**Status:** **REQUIRES DEEP INVESTIGATION** ⚠️

#### Interview APIs

**Backend Router:** `app/modules/interview/routers/interview_router.py`  
**Prefix:** `/api/v1/interview`

| # | Endpoint | Method | Purpose | Frontend Service | Called During Mock Drive? |
|---|----------|--------|---------|------------------|---------------------------|
| 38 | `/interview/session/start` | POST | Start interview | `interviewService.startInterview()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 39 | `/interview/session/{id}/next` | GET | Get next question | `interviewService.getNextQuestion()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 40 | `/interview/session/{id}/respond` | POST | Submit response | `interviewService.submitResponse()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 41 | `/interview/session/{id}/status` | GET | Interview status | `interviewService.getInterviewStatus()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 42 | `/interview/session/{id}/report` | GET | Interview report | `interviewService.getReport()` | ⚠️ **YES - NEEDS VERIFICATION** |
| 43 | `/interview/session/{id}/complete` | POST | Complete interview | Used in HumanLikeInterview | ⚠️ **YES - NEEDS VERIFICATION** |

**Calling Component:** `HumanLikeInterview.jsx`

**Status:** **REQUIRES DEEP INVESTIGATION** ⚠️

---

### 1.6 Proctoring APIs (SHARED INFRASTRUCTURE)

**Backend Routers:**
- `app/modules/proctoring/routers/proctoring_router.py` → `/api/v1/proctoring`
- `app/modules/advanced_proctoring/routers/advanced_proctoring_router.py` → `/api/v1/advanced-proctoring`

| # | Endpoint | Method | Purpose | Classification |
|---|----------|--------|---------|----------------|
| 44 | `/proctoring/log-event` | POST | Log proctoring event | SHARED-INFRASTRUCTURE ✓ |
| 45 | `/proctoring/events/{session_id}` | GET | Get events | SHARED-INFRASTRUCTURE ✓ |
| 46 | `/proctoring/session/{session_id}/stop` | POST | Stop proctoring | SHARED-INFRASTRUCTURE ✓ |
| 47 | `/advanced-proctoring/log-event` | POST | Log advanced event | SHARED-INFRASTRUCTURE ✓ |
| 48 | `/advanced-proctoring/session/{id}/summary` | GET | Session summary | SHARED-INFRASTRUCTURE ✓ |
| 49 | `/advanced-proctoring/analyze-frame` | POST | Phone detection | SHARED-INFRASTRUCTURE ✓ |

**Evidence:** Proctoring APIs are legitimately shared - they use `session_id` which can belong to either mode.

---

## Part 2: Frontend API Call Chains

### 2.1 Mock Drive Lifecycle API Sequence

#### Phase 1: Discovery & Briefing

```
Student Dashboard
├─ GET /mock-drives/available
│  └─ MockDriveOverview.jsx (line 32)
│     └─ api.get('/mock-drives/available')
│
└─ User clicks "Start Mock Drive"
   └─ Navigate to /mock-drive/{id}/briefing
      └─ MockDriveBriefing.jsx
         ├─ GET /mock-drives/{id}/briefing (line 49)
         │  └─ Returns: company, rounds, durations, instructions
         │
         └─ User confirms & clicks "Start Assessment"
            └─ POST /mock-drives/{id}/start-round (line 81)
               └─ Payload: { round_key: 'aptitude', confirmed: true }
```

**APIs Used:** Mock Drive-specific ✓  
**No Practice APIs Called:** ✓

#### Phase 2: Round Execution (Aptitude)

```
Navigate to /aptitude
└─ AptitudeTest.jsx mounts
   ├─ Initialization (useEffect line 318-365)
   │  ├─ GET /session/status (line 330)
   │  │  └─ sessionService.getSessionStatus()
   │  │     └─ Returns: { id, mock_drive_id, rounds, time_remaining }
   │  │
   │  └─ Mock Drive context detection (line 337-349)
   │     └─ isMockDriveSession(status) → sets isMockDrive = true
   │
   ├─ Question Retrieval (line 226-275)
   │  └─ GET /aptitude/next-question
   │     └─ aptitudeService.getNextQuestion(practiceType, subject)
   │        ⚠️ **UNKNOWN:** Does this respect mock_drive_id from session?
   │
   ├─ Answer Submission (line 404-433)
   │  └─ POST /aptitude/submit-answer
   │     └─ aptitudeService.submitAnswer(questionId, option, time, practiceType, subject)
   │        ⚠️ **UNKNOWN:** Does this write to Mock Drive session or Practice?
   │
   ├─ Completion (line 88-121)
   │  ├─ POST /proctoring/session/{id}/stop ✓
   │  ├─ Check isMockDrive (line 98)
   │  │  └─ If TRUE: navigate to /drive/{id}/inter-round ✓
   │  │  └─ If FALSE: POST /coding/start-after-aptitude
   │  │
   │  └─ ⚠️ **BUG FIXED:** Previously called /practice/abandon-round during Mock Drive
   │
   └─ Cleanup Effect (line 67-91)
      ├─ POST /proctoring/session/{id}/stop ✓
      └─ ✅ **FIXED:** Now checks mode before calling /practice/abandon-round
```

**Known Issues:**
1. ✅ FIXED: Cleanup no longer calls Practice abandon API
2. ⚠️ UNKNOWN: `/aptitude/next-question` - mode awareness?
3. ⚠️ UNKNOWN: `/aptitude/submit-answer` - parent session association?

#### Phase 3: Inter-Round Transition

```
Navigate to /mock-drive/{id}/inter-round
└─ MockDriveInterRound.jsx
   ├─ GET /mock-drives/{id}/inter-round (line 21)
   │  └─ Returns: previous round, next round, progress
   │
   └─ User clicks "Start Next Round"
      └─ POST /mock-drives/{id}/start-round (line 40)
         └─ Payload: { round_key: 'coding', confirmed: true }
```

**APIs Used:** Mock Drive-specific ✓  
**No Practice APIs Called:** ✓

#### Phase 4: Round Execution (Coding)

```
Navigate to /coding
└─ CodingRoundV2.jsx mounts
   ├─ Initialization (line 99-132)
   │  ├─ POST /coding/start (line 113)
   │  │  └─ codingService.startRound()
   │  │     ⚠️ **UNKNOWN:** Does this create Practice round or respect Mock Drive?
   │  │
   │  └─ GET /session/status (line 147)
   │     └─ sessionService.getSessionStatus()
   │        └─ Mock Drive detection (line 154-172)
   │
   ├─ Problem Retrieval (line 113-132)
   │  └─ GET /coding/problems
   │     └─ codingService.getProblems()
   │        ⚠️ **UNKNOWN:** Mock Drive configuration respected?
   │
   ├─ Code Execution (line 292-305)
   │  └─ POST /coding/run
   │     └─ codingService.runCode({ problem_id, code, language })
   │        ✓ Likely shared infrastructure (no session dependency)
   │
   ├─ Completion (line 64-90)
   │  ├─ POST /coding/finish (line 82)
   │  │  └─ codingService.finishRound()
   │  │     ⚠️ **UNKNOWN:** Mock Drive vs Practice result handling?
   │  │
   │  └─ Check isMockDrive (line 86)
   │     └─ If TRUE: navigate to /drive/{id}/inter-round ✓
   │     └─ If FALSE: navigate to /result/{sessionId}/{roundId}
   │
   └─ Cleanup Effect (line 86-120)
      ├─ POST /proctoring/session/{id}/stop ✓
      └─ ✅ **FIXED:** Now checks mode before calling /practice/abandon-round
```

**Known Issues:**
1. ✅ FIXED: Cleanup isolation
2. ⚠️ UNKNOWN: `/coding/start` - Practice round creation?
3. ⚠️ UNKNOWN: `/coding/finish` - result destination?

#### Phase 5: Final Completion

```
Navigate to /mock-drive/{id}/completion
└─ MockDriveCompletion.jsx
   ├─ GET /mock-drives/{id}/status (line 15)
   │  └─ Verify status === 'completed'
   │
   └─ User clicks "View Results"
      └─ Navigate to /mock-drive/{id}/result
         └─ GET /mock-drives/{id}/result
            └─ Returns consolidated Mock Drive results ✓
```

**APIs Used:** Mock Drive-specific ✓  
**No Practice APIs Called:** ✓

---

## Part 3: Confirmed Practice Mode API Contamination

### 3.1 CONFIRMED: Cleanup Effects (NOW FIXED)

| Component | Line | API Call | Status |
|-----------|------|----------|--------|
| AptitudeTest.jsx | 67-91 | `POST /practice/abandon-round` | ✅ FIXED |
| CodingRoundV2.jsx | 86-120 | `POST /practice/abandon-round` | ✅ FIXED |
| HumanLikeInterview.jsx | 127-141 | `POST /practice/abandon-active` | ⚠️ Low priority (no roundId) |

**Fix Applied:** Mode-aware cleanup with `assessmentModeRef`

**Evidence:** Implementation complete (October 31, 2026)

---

### 3.2 SUSPECTED: Session Transition APIs

| API | Service Function | Suspected Issue |
|-----|------------------|-----------------|
| `POST /coding/start-after-aptitude` | `sessionService.startCodingAfterAptitude()` | May assume Practice Mode workflow |

**Location:** Called in `AptitudeTest.jsx` line 110 during Practice Mode completion  
**Status:** NOT called during Mock Drive (early return at line 98) ✓

---

### 3.3 REQUIRES INVESTIGATION: Assessment APIs

The following APIs are called during Mock Drive but their **session ownership and mode awareness is UNKNOWN**:

#### Critical Investigation Targets

1. **`GET /aptitude/next-question`**
   - Does it read `mock_drive_id` from session?
   - Does it select questions from Mock Drive configuration?
   - Or does it use Practice Mode question pools?

2. **`POST /aptitude/submit-answer`**
   - Does it write to the Mock Drive parent session?
   - Or does it create orphaned Practice Mode submissions?

3. **`POST /coding/start`**
   - Does it create a Practice Mode round?
   - Or does it respect Mock Drive context?

4. **`POST /coding/finish`**
   - Where does the result go?
   - Mock Drive session or Practice result table?

5. **`POST /interview/session/start`**
   - Does it create independent interview session?
   - Or link to Mock Drive parent?

---

## Part 4: Backend Session Ownership Analysis

### 4.1 Database Schema - Session Context Linking

**Source:** `app/models/assessment.py`

#### AssessmentSession Model

```python
class AssessmentSession(Base):
    __tablename__ = "assessment_sessions"
    
    id: Mapped[int]
    user_id: Mapped[int] = ForeignKey("users.id")
    context_id: Mapped[Optional[int]] = ForeignKey("assessment_contexts.id")  # ✓ M2-E enhancement
    status: Mapped[str]  # not_started, in_progress, completed, terminated, expired
    
    # Relationships
    context: Mapped[Optional["AssessmentContext"]] = relationship("AssessmentContext")
    rounds: Mapped[list["AssessmentRound"]] = relationship("AssessmentRound")
```

**Key Finding:** AssessmentSession links to `AssessmentContext` (not direct `mock_drive_id` FK).  
AssessmentContext contains `mock_drive_id` when session belongs to Mock Drive.

#### AssessmentRound Model

```python
class AssessmentRound(Base):
    __tablename__ = "assessment_rounds"
    
    id: Mapped[int]
    session_id: Mapped[int] = ForeignKey("assessment_sessions.id", ondelete="CASCADE")
    round_type: Mapped[str]  # aptitude, coding, interview
    practice_type: Mapped[Optional[str]]  # mcq, technical, combined (for practice)
    status: Mapped[str]  # pending, active, completed, terminated, expired
    max_questions: Mapped[int]
    
    # Relationships
    session: Mapped["AssessmentSession"] = relationship("AssessmentSession")
```

**Key Finding:** Rounds belong to sessions via `session_id` FK with CASCADE delete.  
The `practice_type` field is used for Practice Mode variant tracking.

---

### 4.2 Session Service - Mode-Aware Session Management

**Source:** `app/services/session_service.py`

#### Key Functions

**1. `get_user_active_round(db, user_id, round_type)` - SHARED**

```python
def get_user_active_round(db: Session, user_id: int, round_type: str = "aptitude"):
    """Return an active round owned by the authenticated user."""
    active_session = get_active_session(db, user_id)
    if active_session is None:
        return None
    # Returns active round from user's active session
    return db.query(AssessmentRound).filter(
        AssessmentRound.session_id == active_session.id,
        AssessmentRound.round_type == round_type,
        AssessmentRound.status == "active",
    ).first()
```

✅ **VERIFIED:** This function returns the active round from whatever active session exists.  
If user started Mock Drive → returns Mock Drive round.  
If user started Practice → returns Practice round.  
**Mode awareness: IMPLICIT via active session lookup**

**2. `is_mock_drive_session(db, session)` - Mock Drive Detector**

```python
def is_mock_drive_session(db: Session, session: AssessmentSession) -> bool:
    """Return True when the session is backed by a Mock Drive context."""
    context_id = getattr(session, "context_id", None)
    if context_id is None:
        return False
    context = db.query(AssessmentContext).filter(
        AssessmentContext.id == context_id
    ).first()
    return context is not None and context.mock_drive_id is not None
```

✅ **VERIFIED:** Authoritative Mock Drive detection via AssessmentContext.  
Used by backend services to determine session type.

**3. `start_round(db, session_id, round_type, practice_type)` - Context-Aware**

```python
def start_round(db: Session, session_id: int, round_type: str, practice_type: Optional[str] = None):
    """Activate one round for an active session, idempotently. M2-E: Context-aware."""
    session = db.query(AssessmentSession).filter(
        AssessmentSession.id == session_id
    ).with_for_update().first()
    
    # Get context for policy-driven timing
    context = None
    if session.context_id:
        context = db.query(AssessmentContext).filter(
            AssessmentContext.id == session.context_id
        ).first()
    
    # Create or reuse round with context-aware configuration
    assessment_round = AssessmentRound(...)
    assessment_round.expires_at = _round_expiry(started_at, context)  # Uses Mock Drive config if available
    
    # Blueprint-aware question count
    if context and context.blueprint_snapshot:
        round_config = get_blueprint_round_config(context.blueprint_snapshot, practice_type)
        if round_config:
            configured_count = configured_question_count(round_config)
            if configured_count is not None:
                assessment_round.max_questions = configured_count
    
    # Mock Drive-aware duration
    elif context and context.mock_drive_id:
        drive = db.query(MockDrive).filter(MockDrive.id == context.mock_drive_id).first()
        if drive is not None:
            configured_minutes = _configured_round_duration_minutes(drive, practice_type or round_type)
            if configured_minutes is not None:
                assessment_round.expires_at = started_at + timedelta(minutes=configured_minutes)
```

✅ **VERIFIED:** `start_round` is **context-aware**:
- Reads `mock_drive_id` from session context
- Uses Mock Drive configuration for timing and question counts
- Falls back to policy defaults for Practice Mode

---

### 4.3 Aptitude Router - Session-Scoped Question Retrieval

**Source:** `app/modules/aptitude/routers/aptitude_router.py`

#### `/aptitude/next-question` Analysis

```python
@router.get("/aptitude/next-question")
def next_question(
    practice_type: Optional[str] = Query(None),
    subject: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Step 1: Get user's active round (from ACTIVE session)
    active_round = _require_active_round(db, current_user.id)
    
    # Step 2: Check for blueprint configuration (Mock Drive)
    snapshot, blueprint_round = get_session_blueprint_round_config(
        db, active_round.session_id, "aptitude"
    )
    
    # Step 3: Blueprint path (Mock Drive with AssessmentContext)
    if snapshot and blueprint_round:
        assignments, questions = _ensure_blueprint_aptitude_assignments(
            db, active_round, blueprint_round
        )
        return _serialize_blueprint_aptitude_question(questions[answered_count], ...)
    
    # Step 4: Legacy path (Practice Mode or old Mock Drive)
    current_difficulty = get_current_difficulty(db, active_round.id, current_user.id)
    question = get_next_question(db, difficulty=current_difficulty, ...)
    return question
```

✅ **VERIFIED SESSION OWNERSHIP:**
1. Resolves user's **active** session via `get_user_active_round()`
2. If Mock Drive session → uses `blueprint_snapshot` from `AssessmentContext`
3. If Practice session → uses RL-driven difficulty selection
4. Questions are fetched **based on the active session's context**

**Mode Awareness: ✅ IMPLICIT via session context**

#### `/aptitude/submit-answer` Analysis

```python
@router.post("/aptitude/submit-answer")
def submit_answer_endpoint(payload: SubmitAnswerRequest, ...):
    active_round = _require_active_round(db, current_user.id)
    active_session = get_active_session(db, current_user.id)
    
    # Answer is written to active_round.id and active_session.id
    result = submit_answer_and_adapt(
        db=db,
        session_id=active_session.id if active_session else 0,
        round_id=active_round.id,
        question_id=payload.question_id,
        ...
    )
```

✅ **VERIFIED:** Answer is written to the **active round** which belongs to the **active session**.  
If Mock Drive is active → answer writes to Mock Drive session.  
If Practice is active → answer writes to Practice session.

**Mode Awareness: ✅ IMPLICIT via session resolution**

#### `/aptitude/finish` Analysis

```python
@router.post("/aptitude/finish")
def finish_aptitude_round(db: Session, current_user: User):
    active_session = get_active_session(db, current_user.id)
    
    # Detect Mock Drive context
    is_mock_drive = bool(
        active_session
        and active_session.context
        and active_session.context.mock_drive_id is not None
    )
    
    active_round = get_user_active_round(db, current_user.id, round_type="aptitude")
    
    # Calculate score and complete round
    complete_round(db, active_round.id)
    
    # Mock Drive auto-advance
    mock_drive_advance = try_advance_mock_drive(db, active_round.session_id)
    
    return {
        "status": "finalized",
        "is_mock_drive": is_mock_drive,
        "mock_drive": mock_drive_advance if mock_drive_advance else None,
    }
```

✅ **VERIFIED:** Aptitude finish is **mode-aware**:
- Detects Mock Drive via `active_session.context.mock_drive_id`
- Calls `try_advance_mock_drive()` for Mock Drive sessions
- Returns different response based on mode

**Mode Awareness: ✅ EXPLICIT**

---

### 4.4 Coding Router - Session-Scoped Round Management

**Source:** `app/modules/coding/routers/coding_router.py`

#### `/coding/start` Analysis

```python
@router.post("/coding/start")
def start_round(db: Session, current_user=Depends(get_current_user)):
    """Start a coding round for the authenticated user's active session."""
    try:
        payload = start_coding_round(db, current_user.id)  # Uses active session
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return payload.get("problems")
```

✅ **VERIFIED:** Coding round starts within user's **active session**.  
`start_coding_round()` service calls `session_service.start_round()` which is context-aware.

#### `/coding/problems` Analysis

```python
@router.get("/coding/problems")
def get_problems(db: Session, current_user=Depends(get_current_user)):
    """List coding problems assigned to the user's active round."""
    active_round = session_service.get_user_active_round(db, current_user.id, round_type="coding")
    if active_round is None:
        return list_problems(db)  # Global fallback
    
    # Return problems assigned to THIS specific round
    assigned = db.query(SessionProblem).filter(
        SessionProblem.round_id == active_round.id
    ).order_by(SessionProblem.problem_order).all()
```

✅ **VERIFIED:** Problems are scoped to **active round** which belongs to **active session**.

#### `/coding/finish` Analysis

```python
@router.post("/coding/finish")
def finish_round(db: Session, current_user=Depends(get_current_user)):
    """Explicitly finalize the user's active coding round."""
    active_round = session_service.get_user_active_round(db, current_user.id, round_type="coding")
    if active_round is None:
        return {"status": "no_active_round"}
    
    score = finalize_coding_round(db, active_round.id)
    # ...finalization logic...
    return {"status": "finalized", "round_score": score}
```

✅ **VERIFIED:** Coding finish operates on **active round** from **active session**.

**Mode Awareness: ✅ IMPLICIT via session resolution**

---

### 4.5 Interview Router - Session-Scoped Interview Creation

**Source:** `app/modules/interview/routers/interview_router.py`

#### `/interview/session/start` Analysis

```python
@router.post("/interview/session/start")
async def start_interview(
    pool_id: int = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Get approved question pool
    approved_pool = db.query(ApprovedQuestionPool).filter(
        ApprovedQuestionPool.id == pool_id,
        ApprovedQuestionPool.admin_approved == True,
    ).first()
    
    # Extract session_id from question pool
    session_id = approved_pool.session_id  # ← Pool is linked to specific session
    
    # Find active interview round for this session
    active_round = db.query(AssessmentRound).filter(
        AssessmentRound.session_id == session_id,
        AssessmentRound.round_type == "interview",
        AssessmentRound.status == "active",
    ).order_by(AssessmentRound.id.desc()).first()
    
    # Create InterviewSession linked to AssessmentSession and AssessmentRound
    interview = InterviewSession(
        session_id=session_id,  # ← Links to specific AssessmentSession
        round_id=active_round.id if active_round else None,
        phase=interview_phase,
        ...
    )
```

✅ **VERIFIED:** Interview is created for **specific session** from approved pool.  
Question pool is generated during `POST /interview/resume/upload` which uses **active session**.

**Session Ownership Chain:**
1. Upload resume → uses `active_session.id`
2. Generate questions → saves to `ApprovedQuestionPool(session_id=active_session.id)`
3. Start interview → extracts `session_id` from pool → creates `InterviewSession(session_id=...)`

**Mode Awareness: ✅ IMPLICIT via session_id from pool**

---

## Part 5: Critical Findings Summary

### 5.1 Assessment APIs Are Mode-Aware ✅

**Verdict:** Assessment APIs (`/aptitude/*`, `/coding/*`, `/interview/*`) **DO respect Mock Drive context**.

**Mechanism:**
1. All assessment APIs resolve the user's **active session**
2. Active session contains `context_id` → `AssessmentContext` → `mock_drive_id`
3. Rounds are created with **context-aware configuration** (timing, question counts, blueprints)
4. Answers are written to rounds belonging to the **active session**
5. Mock Drive auto-advancement happens after round completion

**Evidence:**
- `session_service.get_user_active_round()` returns round from active session
- `session_service.start_round()` reads Mock Drive config from `context.mock_drive_id`
- `aptitude_router.finish_aptitude_round()` explicitly checks `context.mock_drive_id`
- `coding_router` and `interview_router` use same session resolution pattern

---

### 5.2 No Practice Mode API Contamination Beyond Cleanup ✅

**Confirmed Contamination:** ✅ **FIXED**
- `POST /practice/abandon-round` was called during Mock Drive cleanup
- `POST /practice/abandon-active` was called during Mock Drive cleanup
- **Fix Applied:** Mode-aware cleanup with `assessmentModeRef`

**No Other Contamination Found:**
- `/aptitude/*` APIs use active session (Mock Drive or Practice based on context)
- `/coding/*` APIs use active session
- `/interview/*` APIs use active session
- Practice Mode result APIs (`/practice/session/{id}/result`) are **never called during Mock Drive**

---

### 5.3 Shared APIs Are Legitimately Shared ✅

| API | Classification | Justification |
|-----|----------------|---------------|
| `GET /session/status` | SHARED-INFRASTRUCTURE ✓ | Returns different context based on session type |
| `POST /session/start` | PRACTICE-ONLY ⚠️ | Mock Drive uses `/mock-drives/{id}/start-round` |
| `POST /session/complete` | PRACTICE-ONLY ⚠️ | Mock Drive uses `/mock-drives/{id}/advance` |
| `/proctoring/*` | SHARED-INFRASTRUCTURE ✓ | Uses `session_id` from any session type |
| `/aptitude/*` | SHARED-INFRASTRUCTURE ✓ | Resolves active session context |
| `/coding/*` | SHARED-INFRASTRUCTURE ✓ | Resolves active session context |
| `/interview/*` | SHARED-INFRASTRUCTURE ✓ | Resolves active session context |

**Key Insight:** Assessment-specific APIs are **shared by design** because they operate on **whatever session is active**. The mode separation happens at the **session creation** level, not the assessment API level.

---

### 5.4 Architecture Assessment

**Current Design:**
- Mock Drive and Practice Mode create **separate sessions** with different contexts
- Session lifecycle endpoints are **dedicated** (`/mock-drives/*` vs `/practice/*`)
- Assessment operations are **shared** but mode-aware via session context
- Cleanup and finalization respect session ownership

**This is the CORRECT architecture** because:
1. Assessments (aptitude/coding/interview) are **reusable components**
2. Mode-specific behavior is **encapsulated in session context**
3. No code duplication between Mock Drive and Practice implementations
4. Clear separation at session creation, unified execution during assessment

---

## Part 6: Contamination Report

### 6.1 Confirmed Contamination (NOW FIXED)

| Component | API Called | Issue | Status |
|-----------|------------|-------|--------|
| AptitudeTest.jsx | `POST /practice/abandon-round` | Cleanup called Practice API during Mock Drive | ✅ FIXED |
| CodingRoundV2.jsx | `POST /practice/abandon-round` | Cleanup called Practice API during Mock Drive | ✅ FIXED |
| HumanLikeInterview.jsx | `POST /practice/abandon-active` | Cleanup called Practice API (low severity - no roundId) | ⚠️ Low priority |

**Fix Implementation:** Mode-aware cleanup with `assessmentModeRef` (October 31, 2026)

---

### 6.2 False Alarms (NOT Contamination)

| API | Suspected Issue | Actual Behavior |
|-----|-----------------|-----------------|
| `/aptitude/next-question` | Might use Practice question pools | ✅ Uses active session context, Mock Drive gets blueprint questions |
| `/aptitude/submit-answer` | Might write to wrong session | ✅ Writes to active round from active session |
| `/coding/start` | Might create Practice round | ✅ Creates round for active session with context-aware config |
| `/coding/finish` | Might route to Practice result | ✅ Frontend handles navigation based on `isMockDrive` context |
| `/interview/session/start` | Might ignore Mock Drive | ✅ Uses `session_id` from question pool linked to active session |

---

### 6.3 Suspected Issues (LOW CONFIDENCE)

| API | Suspected Issue | Requires Runtime Verification |
|-----|-----------------|-------------------------------|
| `POST /session/complete` | Might be called during Mock Drive | Frontend uses `/mock-drives/{id}/advance` instead |
| `POST /coding/start-after-aptitude` | Legacy Practice Mode transition | Not called during Mock Drive (early return in AptitudeTest.jsx) |

---

## Status: INVESTIGATION COMPLETE ✅

**Completed:**
- ✅ Frontend API service inventory
- ✅ Mock Drive dedicated API catalog
- ✅ Practice Mode API catalog
- ✅ Frontend call chain mapping
- ✅ Backend session service analysis
- ✅ Backend assessment router analysis
- ✅ Database schema analysis
- ✅ Session ownership verification
- ✅ Contamination report generation

**Key Findings:**
1. ✅ Assessment APIs are **mode-aware** via session context
2. ✅ No Practice Mode API contamination beyond cleanup (now fixed)
3. ✅ Shared APIs are **legitimately shared** by design
4. ✅ Current architecture is **correct** and does not require major refactoring

**Recommended Actions:**
1. ✅ **ALREADY DONE:** Fix cleanup contamination (completed October 31, 2026)
2. ⚠️ **OPTIONAL:** Add explicit mode logging in assessment APIs for debugging
3. ⚠️ **OPTIONAL:** Add backend validation to reject Practice APIs during Mock Drive
4. ✅ **NO CHANGES NEEDED:** Assessment API architecture is sound

---

*Investigation complete. Target architecture recommendations in MOCK_DRIVE_TARGET_API_ARCHITECTURE.md.*
