# Mock Drive Target API Architecture

**Date:** November 1, 2026  
**Status:** RECOMMENDATIONS  
**Audit Reference:** `MOCK_DRIVE_COMPLETE_API_AUDIT.md`

---

## Executive Summary

After completing a comprehensive API audit of the Mock Drive and Practice Mode execution flows, we have determined that **the current architecture is fundamentally sound and requires minimal changes**. The assessment APIs are already mode-aware through session context resolution, and the only confirmed contamination (cleanup calling Practice APIs) has been fixed.

### Key Findings

1. ✅ **Assessment APIs are mode-aware** via session context (no refactoring needed)
2. ✅ **Shared APIs are legitimately shared** by design (correct architecture)
3. ✅ **Practice Mode contamination limited to cleanup** (already fixed October 31, 2026)
4. ✅ **Session ownership is correctly implemented** via `AssessmentContext`
5. ⚠️ **Minor improvements recommended** for explicit mode validation and logging

---

## Architecture Assessment

### Current Design (VALIDATED ✅)

```
┌─────────────────────────────────────────────────────────────┐
│                   SESSION CREATION LAYER                     │
│  (Mode Separation Happens Here)                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Mock Drive Flow              Practice Mode Flow            │
│  ────────────────              ──────────────────            │
│  POST /mock-drives/{id}/       POST /practice/start         │
│       start-round                                            │
│         ↓                            ↓                       │
│  Creates AssessmentSession     Creates AssessmentSession    │
│  with context_id → MockDrive   with context_id = NULL       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              SHARED ASSESSMENT EXECUTION LAYER               │
│  (Mode-Aware via Session Context)                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Aptitude APIs         Coding APIs        Interview APIs    │
│  ──────────────        ────────────       ──────────────    │
│  /aptitude/next        /coding/start      /interview/start  │
│  /aptitude/submit      /coding/submit     /interview/next   │
│  /aptitude/finish      /coding/finish     /interview/       │
│                                            respond           │
│                                                              │
│  All APIs:                                                   │
│  1. Resolve user's active session                           │
│  2. Read context.mock_drive_id if present                   │
│  3. Apply mode-specific configuration                       │
│  4. Write to active session's rounds                        │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                  SESSION COMPLETION LAYER                    │
│  (Mode Separation Resumes)                                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Mock Drive Flow                Practice Mode Flow          │
│  ────────────────                ──────────────────          │
│  /mock-drives/{id}/advance       /practice/abandon-round    │
│  /mock-drives/{id}/result        /practice/.../result       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Why This Architecture Is Correct

1. **Separation of Concerns**
   - Mode-specific logic: session creation and completion
   - Shared logic: assessment execution (questions, submissions, scoring)

2. **Code Reusability**
   - Single assessment implementation serves both modes
   - No duplication of aptitude/coding/interview logic
   - Easier maintenance and feature additions

3. **Explicit Context Propagation**
   - Session context carries `mock_drive_id` when needed
   - Assessment APIs read context to determine behavior
   - No hidden global state or implicit assumptions

4. **Frontend Navigation Control**
   - Frontend determines navigation based on `isMockDrive` flag
   - Backend doesn't dictate UI flow
   - Clean separation between business logic and presentation

---

## Recommended Improvements

### Priority 1: Documentation and Logging (LOW EFFORT, HIGH VALUE)

**Goal:** Make mode-aware behavior explicit and debuggable

#### 1.1 Add Mode Context Logging

**Location:** `app/services/session_service.py`

```python
def get_user_active_round(db: Session, user_id: int, round_type: str = "aptitude"):
    """Return an active round owned by the authenticated user."""
    active_session = get_active_session(db, user_id)
    if active_session is None:
        return None
    
    # NEW: Log session mode for debugging
    is_mock_drive = is_mock_drive_session(db, active_session)
    logger.debug(
        f"[SESSION_RESOLUTION] user_id={user_id} session_id={active_session.id} "
        f"is_mock_drive={is_mock_drive} round_type={round_type}"
    )
    
    return db.query(AssessmentRound).filter(
        AssessmentRound.session_id == active_session.id,
        AssessmentRound.round_type == round_type,
        AssessmentRound.status == "active",
    ).first()
```

**Benefits:**
- Easier debugging of mode-related issues
- Clear audit trail in logs
- No runtime performance impact (debug level)

#### 1.2 Document Session Context Architecture

**Create:** `docs/SESSION_CONTEXT_ARCHITECTURE.md`

**Contents:**
- How `AssessmentContext` links sessions to Mock Drives
- Session resolution logic for assessment APIs
- Mode-aware configuration sources (blueprints, policies, Mock Drive configs)
- Examples of correct API usage from frontend

---

### Priority 2: Explicit Mode Validation (MEDIUM EFFORT, MEDIUM VALUE)

**Goal:** Fail fast if Practice APIs are called during Mock Drive

#### 2.1 Add Mode Guard Decorator

**Location:** `app/core/guards.py` (NEW FILE)

```python
from functools import wraps
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.services.session_service import get_active_session, is_mock_drive_session

def require_practice_mode(func):
    """Decorator to ensure endpoint is only called during Practice Mode."""
    @wraps(func)
    async def wrapper(*args, db: Session = None, current_user = None, **kwargs):
        if db is None or current_user is None:
            # Cannot validate without dependencies
            return await func(*args, **kwargs)
        
        active_session = get_active_session(db, current_user.id)
        if active_session and is_mock_drive_session(db, active_session):
            raise HTTPException(
                status_code=400,
                detail="This Practice Mode endpoint cannot be called during Mock Drive. "
                       "Use Mock Drive-specific endpoints instead."
            )
        
        return await func(*args, db=db, current_user=current_user, **kwargs)
    return wrapper
```

#### 2.2 Apply Guard to Practice Endpoints

**Location:** `app/modules/practice/routers/practice_router.py`

```python
from app.core.guards import require_practice_mode

@router.post("/practice/start")
@require_practice_mode
async def start_practice(...):
    ...

@router.post("/practice/abandon-round")
@require_practice_mode
async def abandon_round(...):
    ...
```

**Benefits:**
- Prevents accidental Practice API calls during Mock Drive
- Clear error messages for developers
- Backwards compatible (only adds validation)

**Trade-offs:**
- Extra database query per request (negligible performance impact)
- Requires dependency injection in all Practice endpoints

**Recommendation:** **OPTIONAL** - Only implement if Practice API misuse becomes a recurring issue.

---

### Priority 3: Explicit Session Context Assertions (LOW EFFORT, LOW VALUE)

**Goal:** Fail fast if assessment APIs are called without an active session

#### 3.1 Add Session Requirement Validator

**Location:** `app/modules/aptitude/routers/aptitude_router.py`

```python
def _require_active_session_with_context(db: Session, user_id: int):
    """Return active session or raise 404 with context information."""
    active_session = get_active_session(db, user_id)
    if active_session is None:
        raise HTTPException(
            status_code=404,
            detail="No active assessment session. Start Mock Drive or Practice Mode first."
        )
    
    is_mock_drive = is_mock_drive_session(db, active_session)
    logger.info(
        f"[APTITUDE_SESSION_CONTEXT] user_id={user_id} session_id={active_session.id} "
        f"is_mock_drive={is_mock_drive}"
    )
    return active_session
```

**Benefits:**
- Better error messages for users
- Explicit logging of session context
- Catches edge cases where session is missing

**Recommendation:** **OPTIONAL** - Current error handling is adequate.

---

## Non-Recommendations (DO NOT IMPLEMENT)

### ❌ Separate Assessment APIs for Mock Drive

**Proposed:** Create `/mock-drive/aptitude/*`, `/mock-drive/coding/*`, etc.

**Why NOT:**
- Would duplicate all assessment logic
- No functional benefit (session context already provides mode awareness)
- Increased maintenance burden
- Would require frontend changes with no user-facing improvement

**Verdict:** **REJECT** - Current shared API architecture is correct

---

### ❌ Add `mock_drive_id` to All Assessment Requests

**Proposed:** Pass `mock_drive_id` as query parameter to all assessment APIs

**Why NOT:**
- Session already carries this context via `context_id`
- Would expose internal implementation details to frontend
- Redundant with session-based resolution
- Risk of frontend/backend desynchronization

**Verdict:** **REJECT** - Session context is the authoritative source

---

### ❌ Merge Practice Mode into Mock Drive

**Proposed:** Eliminate Practice Mode, make everything use Mock Drive with `is_practice=true`

**Why NOT:**
- Practice Mode and Mock Drive have fundamentally different workflows
- Practice Mode is simpler and faster for quick skill practice
- Mock Drive requires TPO setup and published drives
- Users expect different experiences (casual practice vs. formal assessment)

**Verdict:** **REJECT** - Both modes serve distinct purposes

---

## Implementation Priority

### Tier 1: Immediate (Already Done ✅)

- ✅ Fix cleanup contamination in `AptitudeTest.jsx`, `CodingRoundV2.jsx`, `HumanLikeInterview.jsx`
- ✅ Add mode-aware cleanup with `assessmentModeRef`
- ✅ Preserve existing Mock Drive orchestrator

**Status:** COMPLETE (October 31, 2026)

---

### Tier 2: Recommended (Optional Enhancements)

#### 2.1 Documentation (1-2 hours)

- [ ] Create `docs/SESSION_CONTEXT_ARCHITECTURE.md`
- [ ] Add inline comments explaining mode-aware behavior in key functions
- [ ] Update API documentation to clarify shared vs. dedicated endpoints

**Value:** High (prevents future confusion)  
**Effort:** Low  
**Risk:** None

#### 2.2 Enhanced Logging (2-3 hours)

- [ ] Add mode context logging to `get_user_active_round()`
- [ ] Add mode context logging to `start_round()`
- [ ] Add mode context logging to assessment API entry points

**Value:** Medium (debugging)  
**Effort:** Low  
**Risk:** None (log level is DEBUG)

---

### Tier 3: Future Consideration (Not Urgent)

#### 3.1 Explicit Mode Guards (4-6 hours)

- [ ] Create `@require_practice_mode` decorator
- [ ] Apply to all Practice Mode endpoints
- [ ] Add integration tests for mode validation

**Value:** Low (contamination already fixed)  
**Effort:** Medium  
**Risk:** Low (could break if dependencies misconfigured)

**Recommendation:** Only implement if Practice API misuse becomes a recurring bug.

---

## Testing Strategy

### Regression Tests (Required)

**Verify the following scenarios:**

#### Test A: Mock Drive Aptitude Round
1. Start Mock Drive with Aptitude configured
2. Verify `/aptitude/next-question` returns blueprint questions
3. Verify `/aptitude/submit-answer` writes to Mock Drive session
4. Verify `/aptitude/finish` advances to next Mock Drive round
5. Verify NO Practice Mode APIs are called

#### Test B: Practice Mode Aptitude Round
1. Start Practice Mode (MCQ)
2. Verify `/aptitude/next-question` uses RL difficulty selection
3. Verify `/aptitude/submit-answer` writes to Practice session
4. Verify completion navigates to `/result` (not Mock Drive flow)

#### Test C: Mock Drive Multi-Round
1. Start Mock Drive with Aptitude → Coding → Interview
2. Complete each round sequentially
3. Verify NO Practice Mode APIs are called at any point
4. Verify session stays active until final completion

#### Test D: Cleanup Isolation
1. Start Mock Drive Aptitude round
2. Navigate away mid-assessment (trigger cleanup)
3. Verify `/practice/abandon-round` is NOT called
4. Verify proctoring session is stopped correctly
5. Return to Mock Drive and verify resumption works

---

## Conclusion

### Current State: ✅ VALIDATED

The existing Mock Drive and Practice Mode API architecture is **correctly implemented** and requires **no major refactoring**. The mode separation occurs at session creation, and assessment APIs are mode-aware through session context resolution.

### Contamination Status: ✅ RESOLVED

The only confirmed API contamination (cleanup calling Practice APIs) has been fixed. No other Practice Mode APIs are invoked during Mock Drive execution.

### Recommended Actions

1. ✅ **COMPLETE:** Cleanup contamination fix (October 31, 2026)
2. ⚠️ **OPTIONAL:** Add mode context logging for debugging
3. ⚠️ **OPTIONAL:** Create architecture documentation
4. ⚠️ **NOT RECOMMENDED:** Separate assessment APIs or refactor shared logic

### Architecture Verdict

**The current shared assessment API architecture is the CORRECT design.** It provides:
- Clear separation of concerns (session lifecycle vs. assessment execution)
- Code reusability (no duplication)
- Mode awareness through explicit context (no hidden state)
- Maintainability (single source of truth for assessment logic)

**No architectural changes are needed.** Focus on documentation and testing to prevent future regressions.

---

## References

- **API Audit:** `docs/MOCK_DRIVE_COMPLETE_API_AUDIT.md`
- **Cleanup Fix:** `docs/MOCK_DRIVE_ISOLATION_FIX_IMPLEMENTATION.md`
- **Testing Guide:** `TESTING_QUICK_REFERENCE.md`
- **Session Service:** `app/services/session_service.py`
- **Assessment Context Model:** `app/models/assessment.py`
