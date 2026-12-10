# Session Management Analysis and Implementation Plan

## Executive Summary

After analyzing the codebase, I've identified the architecture and root causes of the session management issues. This document outlines the existing system, problems, and comprehensive solutions.

## Part 1: Existing Architecture Analysis

### Current Session Management Structure

The platform uses a **unified session management system** with:

**Core Tables:**
1. `assessment_contexts` - Container for assessment attempts (mode: practice/mock_drive)
2. `assessment_sessions` - Individual session instances
3. `assessment_rounds` - Individual rounds within sessions
4. `faculty_practice_assignments` - Faculty assignments
5. `faculty_practice_round_attempts` - Links assignments to rounds

**Key Services:**
1. `session_service.py` - Core session lifecycle
2. `mock_drive_service.py` - Mock drive orchestration
3. `faculty_practice_assignment_service.py` - Faculty assignments
4. Practice router in `app/modules/practice/routers/practice_router.py`

### How Each Assessment Type Currently Works

#### A. Faculty Assigned Assessments
- Uses `AssessmentContext` with `purpose="faculty_assignment:{id}"`
- Creates `FacultyPracticeRoundAttempt` links
- Uses practice router with assignment parameters
- **Issue**: Interferes with independent practice sessions (409 conflicts)
- **Issue**: Sequential enforcement not consistently applied

#### B. Student Practice Mode
- Uses `AssessmentContext` with `mode="practice"`
- Independent rounds via `/practice/start`
- **Issue**: Practice sessions block faculty assignments
- **Issue**: Abandon endpoint not working (404)

#### C. Mock Drive
- Uses `AssessmentContext` with `mode="mock_drive"` and `mock_drive_id`
- Central orchestrator: `advance_mock_drive_round()`
- Round sequence via `_enabled_rounds_in_order()`
- **CRITICAL ISSUE**: MCQ repeats instead of progressing

## Part 2: Root Cause Analysis

### Critical Bug: MCQ Round Repeating in Mock Drive

**Root Causes Identified:**

1. **Session Resumption Logic** (Line ~757 in mock_drive_service.py)
   ```python
   if existing_session is not None:
       rounds = _enabled_rounds_in_order(drive)
       active_round = session_service.get_active_round(db, existing_session.id)
       if active_round:
           # Returns to current active round
   ```
   - When MCQ completes but `advance_mock_drive_round()` fails, next round isn't created
   - On page reload, still finds "first enabled round" = MCQ

2. **Round Completion Without Advancement**
   - MCQ completion endpoint may not be calling `advance_mock_drive_round()`
   - Or advancement succeeds but frontend doesn't navigate correctly

3. **Frontend Navigation Issues**
   - After MCQ completion, frontend may not receive next round info
   - May be redirecting back to generic `/mock-drive` which restarts MCQ

### Session Conflicts Between Assessment Types

**Current Problem:**
- All three types use same `get_active_session()` check
- Having ANY active session blocks starting other assessments
- 409 "Conflict" errors prevent legitimate parallel workflows

**Example Scenario:**
```
Student has active practice MCQ session
  → Tries to start faculty assignment
    → Backend: get_active_session() finds practice session
      → Returns 409 "Finish active assessment first"
        → Student stuck!
```

## Part 3: Implementation Plan

### Phase 1: Separate Session Contexts ✓ (Partially Done)

**Current State:**
- Contexts already have `mode` field
- Already have `mock_drive_id` and `purpose` fields
- **Need**: Better isolation logic

**Action Items:**
1. Update `get_active_session()` to accept context filter
2. Create context-specific session getters:
   - `get_active_practice_session()`
   - `get_active_assignment_session(assignment_id)`
   - `get_active_mock_drive_session(mock_drive_id)`

### Phase 2: Fix Mock Drive Orchestration

**Critical Fixes:**

1. **Ensure `advance_mock_drive_round()` is Always Called**
   - After MCQ `/aptitude/finish`
   - After Coding `/coding/submit` (last problem)
   - After Interview completion
   
2. **Fix Round Progression Logic**
   ```python
   def advance_mock_drive_round():
       # 1. Validate current round is completed
       # 2. Get next round from enabled_rounds
       # 3. Create AssessmentRound for next
       # 4. Return next round info with redirect
   ```

3. **Frontend Navigation**
   - MCQ finish → Check response for `next_round`
   - If `next_round` exists → Navigate to onboarding
   - If `completed` → Navigate to results

### Phase 3: Faculty Assignment Sequential Enforcement

**Fixes Needed:**

1. **Session Isolation**
   - Don't block on unrelated practice sessions
   - Only check for assignment-specific active session

2. **Sequential Validation**
   - Already exists in `validate_assigned_round_start()`
   - Ensure frontend respects locked state

3. **Completion Linking**
   - Ensure `finalize_faculty_assigned_attempt()` is called
   - Create next round link after completion

### Phase 4: Independent Practice Mode

**Fixes Needed:**

1. **Remove Session Blocking**
   - Practice should not interfere with assignments
   - Should allow multiple practice sessions (different rounds)

2. **Fix Abandon Endpoint**
   - Verify `/practice/abandon-active` is registered
   - Implement fallback to `/practice/abandon-round`

3. **Independent Lifecycle**
   - Each practice attempt is completely separate
   - No parent session needed
   - No orchestration needed

## Part 4: Detailed Implementation Steps

### Step 1: Update Session Service (session_service.py)

```python
def get_active_session_for_context(
    db: Session, 
    user_id: int, 
    context_mode: Optional[str] = None,
    context_purpose: Optional[str] = None,
    mock_drive_id: Optional[int] = None
) -> Optional[AssessmentSession]:
    """Get active session filtered by context."""
    query = db.query(AssessmentSession).filter(
        AssessmentSession.user_id == user_id,
        AssessmentSession.status == "in_progress"
    )
    
    if context_mode or context_purpose or mock_drive_id:
        query = query.join(AssessmentContext)
        
        if context_mode:
            query = query.filter(AssessmentContext.mode == context_mode)
        if context_purpose:
            query = query.filter(AssessmentContext.purpose == context_purpose)
        if mock_drive_id:
            query = query.filter(AssessmentContext.mock_drive_id == mock_drive_id)
    
    return query.first()
```

### Step 2: Update Practice Router

**In `/practice/start`:**
```python
# Instead of:
existing_session = get_active_session(db, current_user.id)

# Use:
if assigned:
    # Check only assignment sessions
    existing_session = get_active_session_for_context(
        db, current_user.id, 
        context_purpose=f"faculty_assignment:{assigned[0].id}"
    )
else:
    # Check only practice sessions
    existing_session = get_active_session_for_context(
        db, current_user.id,
        context_mode="practice",
        context_purpose="practice"  # Exclude faculty assignments
    )
```

### Step 3: Fix Mock Drive Round Completion

**In aptitude router (after MCQ finish):**
```python
@router.post("/aptitude/finish")
def finish_aptitude():
    # ... existing logic ...
    
    # Check if this is part of mock drive
    session = get_session(...)
    if session.context and session.context.mock_drive_id:
        # Advance to next round
        from app.services.mock_drive_service import advance_mock_drive_round
        result = advance_mock_drive_round(
            db, 
            session.context.mock_drive_id,
            current_user.id
        )
        return {
            **standard_response,
            "mock_drive_next": result  # Include next round info
        }
```

**In coding router (after last submission):**
```python
@router.post("/coding/submit")
def submit_coding():
    # ... existing logic ...
    
    # Check if all problems solved
    if is_last_problem_complete():
        # Check mock drive
        if session.context and session.context.mock_drive_id:
            result = advance_mock_drive_round(...)
            return {
                **standard_response,
                "mock_drive_next": result
            }
```

**In interview router (after interview complete):**
```python
@router.post("/interview/complete")
def complete_interview():
    # ... existing logic ...
    
    if session.context and session.context.mock_drive_id:
        result = advance_mock_drive_round(...)
        return {
            **standard_response,
            "mock_drive_next": result
        }
```

### Step 4: Update Frontend Navigation

**After MCQ:**
```javascript
const response = await api.post('/aptitude/finish');
if (response.data.mock_drive_next) {
    const next = response.data.mock_drive_next;
    if (next.next_round) {
        // Navigate to next round onboarding
        navigate(`/mock-drive-inter-round`, { 
            state: { 
                currentRound: next.current_round,
                nextRound: next.next_round 
            } 
        });
    } else if (next.status === 'completed') {
        navigate('/mock-drive-completion');
    }
}
```

### Step 5: Fix Abandon Endpoint (Already Implemented in Previous Session)

The fallback mechanism is already in place.

## Part 5: Testing Plan

### Test Suite 1: Mock Drive Multi-Round
1. Create 3-round mock drive (MCQ → Coding → Interview)
2. Start mock drive
3. Complete MCQ → Verify advances to Coding onboarding
4. Complete Coding → Verify advances to Interview onboarding
5. Complete Interview → Verify drive marked complete
6. Verify no MCQ restart at any point

### Test Suite 2: Faculty Assignments
1. Create single-round assignment → Verify completes immediately
2. Create 3-round assignment → Verify sequential enforcement
3. Try starting while practice active → Should work (not 409)
4. Complete round 1 → Round 2 unlocks
5. Try skipping to round 3 → Should fail (409)

### Test Suite 3: Practice Mode
1. Start MCQ practice → Complete
2. Start Coding practice immediately → Should work
3. Start MCQ practice again → Should create new session
4. Have active practice → Start assignment → Should work
5. Test abandon-active endpoint

### Test Suite 4: Regression Tests
- All existing assessments still work
- Dashboards still show correct data
- Results generation works
- Scoring works

## Part 6: Database Verification Queries

```sql
-- Verify Mock Drive session structure
SELECT 
    ac.id as context_id,
    ac.mode,
    ac.mock_drive_id,
    ass.id as session_id,
    ass.status as session_status,
    ar.id as round_id,
    ar.round_type,
    ar.canonical_round_key,
    ar.status as round_status
FROM assessment_contexts ac
JOIN assessment_sessions ass ON ass.context_id = ac.id
LEFT JOIN assessment_rounds ar ON ar.session_id = ass.id
WHERE ac.mock_drive_id = ?
ORDER BY ar.id;

-- Verify Faculty Assignment structure
SELECT
    fpa.id as assignment_id,
    fpar.id as round_attempt_id,
    ac.purpose,
    ass.id as session_id,
    ar.id as round_id,
    ar.round_type,
    ar.status
FROM faculty_practice_assignments fpa
JOIN faculty_practice_round_attempts fpar ON fpar.assignment_id = fpa.id
JOIN assessment_sessions ass ON ass.id = fpar.session_id
JOIN assessment_rounds ar ON ar.id = fpar.round_id
LEFT JOIN assessment_contexts ac ON ac.id = ass.context_id
WHERE fpa.student_id = ?;

-- Verify Practice sessions are independent
SELECT
    ac.id as context_id,
    ac.mode,
    ac.purpose,
    ass.id as session_id,
    ar.round_type,
    ar.practice_type
FROM assessment_contexts ac
JOIN assessment_sessions ass ON ass.context_id = ac.id
JOIN assessment_rounds ar ON ar.session_id = ass.id
WHERE ac.mode = 'practice' 
  AND ac.student_id = ?
ORDER BY ass.id DESC
LIMIT 10;
```

## Part 7: Success Criteria

✅ **Mock Drive:**
- 3-round mock drive completes all rounds
- Each round's onboarding shows before starting
- No MCQ restart after completion
- Session remains consistent across refreshes

✅ **Faculty Assignments:**
- Single-round assignments complete immediately
- Multi-round assignments enforce sequence
- No interference from practice sessions

✅ **Practice Mode:**
- All rounds independently accessible
- Multiple simultaneous practice sessions possible
- No interference with assignments or mock drives

✅ **No Regressions:**
- Existing assessments work
- Dashboards work
- Results generation works
- Scoring works

## Implementation Priority

1. **CRITICAL**: Fix mock drive round progression (Phase 2)
2. **HIGH**: Separate session contexts (Phase 1)
3. **HIGH**: Fix faculty assignment conflicts (Phase 3)
4. **MEDIUM**: Complete practice mode independence (Phase 4)
5. **ONGOING**: Testing and verification (Part 5)

## Estimated Changes

- **Backend Files**: 5-7 files
- **Frontend Files**: 8-10 files
- **Database**: No schema changes needed
- **Tests**: 20+ new test cases

## Next Steps

1. Implement Session Context Separation (1-2 hours)
2. Fix Mock Drive Progression (2-3 hours)
3. Update Frontend Navigation (1-2 hours)
4. Test All Three Workflows (2-3 hours)
5. Write Documentation (1 hour)

**Total Estimated Time**: 7-11 hours

---

This plan ensures we fix the root causes systematically without breaking existing functionality.
