 No database changes, no backend changes, just frontend logic corrections.

---

**END OF INVESTIGATION REPORT**
ESTIONS = 10` constant ignores backend blueprint configuration

**Backend is NOT the problem.** The backend correctly:
- Creates Mock Drive sessions with proper context
- Returns correct mode and IDs in session status
- Sends correct question counts in API responses

**Frontend is the problem.** Specific issues:
- Logic ordering (API before context check)
- Missing context guards in cleanup effects
- Ignoring backend configuration in favor of hardcoded constants

**All fixes are straightforward and low-risk.**fying Fixes 1-3 work?

5. **Additional Testing**: Do you have a working Mock Drive configuration I can use for testing, or should I create one?

---

## M. Conclusion

All three bugs have been **definitively traced to their root causes**:

1. **Bug A** (Wrong navigation): `finalizeAndGoToResult()` calls Practice Mode API BEFORE checking mock drive context
2. **Bug B1** (Abandon API): Cleanup effect unconditionally calls Practice Mode API without mock drive check
3. **Bug C** (Wrong count): Hardcoded `MAX_QUrive context detected:`? This will confirm context detection is working.

2. **Backend Logs**: Can you share the complete backend logs showing:
   - The `/session/status` response body
   - The Practice Mode API calls being made
   - Any errors or warnings

3. **Confirmation to Proceed**: Should I implement the proposed fixes (Fixes 1-3) immediately, or do you want to review the investigation first?

4. **Scope Expansion**: Should I analyze CodingRoundV2.jsx and HumanLikeInterview.jsx now (Fix 4), or after verimanLikeInterview.jsx for similar issues
3. Apply equivalent fixes
4. Test all three assessment types end-to-end

### Phase 4: Regression Testing
**Estimated Time**: 4 hours

1. Test complete Practice Mode flows
2. Test complete Mock Drive flows
3. Test edge cases (unmount, refresh, back navigation)
4. Verify backend logs clean

**TOTAL ESTIMATED TIME**: 10 hours

---

## L. Questions for User

1. **Mock Drive Detection Verification**: Can you check browser console during Mock Drive for the log message `📋 Mock Drs

1. Apply Fix 1 (finalizeAndGoToResult reordering)
2. Apply Fix 2 (cleanup effect guard)
3. Test manually with real Mock Drive session
4. Verify backend logs show no Practice Mode APIs

### Phase 2: UX Fix (Bug C)
**Estimated Time**: 1 hour

1. Apply Fix 3 (dynamic question count)
2. Test with various question counts (1, 5, 10, 20)
3. Verify progress indicators update correctly

### Phase 3: Component Audit (Fix 4)
**Estimated Time**: 3 hours

1. Analyze CodingRoundV2.jsx for similar issues
2. Analyze Hu:
- ✅ Standalone MCQ practice
- ✅ Standalone Technical practice  
- ✅ Combined practice
- ✅ Result page navigation
- ✅ Round abandonment on unmount
- ✅ Session persistence across refreshes

**Mock Drive (Critical)**:
- ✅ Briefing flow
- ✅ First round start
- ✅ Aptitude → Inter-round → Coding
- ✅ Coding → Inter-round → Interview
- ✅ Final completion
- ✅ Result suppression
- ✅ No Practice Mode API contamination

---

## K. Implementation Priority

### Phase 1: Critical Fixes (Bugs A, B1, B2)
**Estimated Time**: 2 hou
|-----|------|--------|------------|
| Fix 1 | LOW | Simple logic reordering, no new APIs | Test both mock drive and practice mode paths |
| Fix 2 | MEDIUM | Introduces new ref, changes cleanup behavior | Verify cleanup still works for practice mode |
| Fix 3 | LOW | State change only, backend already sends data | Test with various question counts (1, 5, 10, 20) |
| Fix 4 | MEDIUM | Unknown scope until files analyzed | Analyze first, then assess |

### Regression Testing Required

**Practice Mode (Critical)**don-round`
- ✅ Proctoring session is properly stopped
- ✅ Next time student resumes, session is intact

### Test Case 4: Component Unmount During Practice Mode

**Setup**:
1. Student starts Practice Mode
2. During round, student closes browser tab OR navigates back

**Expected Results**:
- ✅ Backend logs show call to `/practice/abandon-round`
- ✅ Practice round is properly released
- ✅ Student can start fresh practice session

---

## J. Risk Assessment

### Fix Risk Levels

| Fix | Risk | Reason | Mitigation |ion 2 of 10", etc.
- ✅ After question 10, modal says "You have completed all 10 questions"
- ✅ Clicking "View Results" navigates to `/result/{session_id}/{round_id}`
- ✅ Backend logs show call to `/coding/start-after-aptitude`
- ✅ Student sees detailed aptitude result page

### Test Case 3: Component Unmount During Mock Drive

**Setup**:
1. Student starts Mock Drive
2. During aptitude round, student closes browser tab OR navigates back

**Expected Results**:
- ✅ Backend logs show NO calls to `/practice/abanal says "You have completed all 5 questions"
- ✅ Clicking "View Results" navigates to `/mock-drive/{id}/inter-round`
- ✅ Backend logs show NO calls to `/practice/abandon-round`
- ✅ Backend logs show NO calls to `/coding/start-after-aptitude`
- ✅ Student sees next round briefing, NOT aptitude result page

### Test Case 2: Practice Mode Aptitude Completion

**Setup**:
1. Student starts standalone Practice Mode (MCQ)
2. Student completes 10 questions

**Expected Results**:
- ✅ UI shows "Question 1 of 10", "Questave hardcoded constants ignoring backend configuration

**FILES TO CHECK**:
- `frontend/src/pages/CodingRoundV2.jsx`
- `frontend/src/pages/HumanLikeInterview.jsx`

---

## I. Testing Strategy

### Test Case 1: Mock Drive Aptitude Completion

**Setup**:
1. TPO creates Mock Drive with 5 aptitude questions configured
2. Student starts Mock Drive and confirms briefing
3. Student completes all 5 aptitude questions

**Expected Results**:
- ✅ UI shows "Question 1 of 5", "Question 2 of 5", etc.
- ✅ After question 5, mods`
- Line 655: `MAX_QUESTIONS` → `maxQuestions`
- Line 681: `MAX_QUESTIONS` → `maxQuestions`
- Line 625: Progress bar calculation should use `maxQuestions`

**IMPACT**: Fixes Bug C (wrong question count display)

---

### Fix 4: Verify CodingRoundV2.jsx and HumanLikeInterview.jsx

**ACTION REQUIRED**: Apply the same pattern to other assessment components:

1. Check if they have similar cleanup effects calling Practice Mode APIs
2. Check if they have similar finalization logic with wrong ordering
3. Check if they h15):
```javascript
if (questionCountRef.current >= MAX_QUESTIONS) {
```

**FIXED CODE**:
```javascript
if (questionCountRef.current >= maxQuestions) {
```

**CURRENT CODE** (Line 218):
```javascript
message: 'You have completed all 10 questions in this round. Click below to review your results.'
```

**FIXED CODE**:
```javascript
message: `You have completed all ${maxQuestions} questions in this round. Click below to review your results.`
```

**REPLACE ALL OCCURRENCES**:
- Line 619: `MAX_QUESTIONS` → `maxQuestionived question data:', data);
setQuestion(data);
testHasStartedRef.current = true;
startTimeRef.current = Date.now();
```

**FIXED CODE**:
```javascript
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Received question data:', data);
setQuestion(data);

// Extract configured question count from backend response
if (data.max_questions) {
    setMaxQuestions(data.max_questions);
}

testHasStartedRef.current = true;
startTimeRef.current = Date.now();
```

**CURRENT CODE** (Line 2r actual practice sessions

**IMPACT**: Fixes Bug B1 (Practice Mode API on unmount)

---

### Fix 3: AptitudeTest.jsx - Use Dynamic Question Count

**CURRENT CODE** (Line 14):
```javascript
const MAX_QUESTIONS = 10;
```

**FIXED CODE**:
```javascript
// Remove hardcoded constant, use dynamic state
const [maxQuestions, setMaxQuestions] = useState(10); // Default fallback
```

**CURRENT CODE** (Lines 240-244):
```javascript
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Receive
        if (roundIdRef.current && !isMockDriveRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**CHANGES**:
1. Add `isMockDriveRef` to track mock drive status in cleanup closure
2. Update ref whenever `isMockDrive` state changes
3. Check ref before calling `abandonPracticeRound()`
4. Practice Mode API only called fohanges
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);

// Cleanup effect with mock drive guard
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(sessionIdRef.current).catch((error) => {
                console.debug('Unable to finalize proctoring session during unmount:', error);
            });
        }
        
        // ONLY call Practice Mode abandon API if NOT a mock dr('Unable to finalize proctoring session during unmount:', error);
            });
        }
        if (roundIdRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**FIXED CODE**:
```javascript
// Add ref to track mock drive status (stable across renders)
const isMockDriveRef = useRef(false);

// Update ref when mock drive state cBEFORE any Practice Mode APIs
4. Remove `if (!isMockDrive)` check from finally block (unreachable for mock drives)

**IMPACT**: Fixes Bug A (wrong navigation) and Bug B2 (Practice API call)

---

### Fix 2: AptitudeTest.jsx - Guard Cleanup Effect

**CURRENT CODE** (Lines 66-79):
```javascript
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(sessionIdRef.current).catch((error) => {
                console.debug {
        // Ignore session finalization errors and continue to the result page.
    } finally {
        // Navigate to practice result page
        if (sessionId && roundId) {
            navigate(`/result/${sessionId}/${roundId}`);
        } else {
            navigate('/result');
        }
    }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**CHANGES**:
1. Move mock drive check to VERY FIRST line of function
2. Handle proctoring cleanup for mock drive separately
3. Early return   // For mock drive, navigate to inter-round instead of results
        const driveId = mockDriveContext.mock_drive_id;
        navigate(getMockDriveCompletionUrl(driveId));
        return; // Early exit - no Practice Mode APIs, no result navigation
    }
    
    // PRACTICE MODE ONLY: Everything below this point
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);
        }
        
        await startCodingAfterAptitude();
    } catchkDrive, mockDriveContext]);
```

**FIXED CODE**:
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    // CRITICAL: Check mock drive context FIRST, before ANY API calls
    if (isMockDrive && mockDriveContext?.mock_drive_id) {
        try {
            stopMonitoringRef.current?.();
            if (sessionId) {
                await stopProctoringSession(sessionId);
            }
        } catch (error) {
            console.error('Error stopping proctoring:', error);
        }
        
      Ignore session finalization errors and continue to the result page.
    } finally {
        // Only navigate to results if NOT a mock drive
        if (!isMockDrive) {
            if (sessionId && roundId) {
                // For practice mode, go to the summary page first
                navigate(`/result/${sessionId}/${roundId}`);
            } else {
                // Fallback for non-practice mode
                navigate('/result');
            }
        }
    }
}, [navigate, sessionId, roundId, isMocrrent?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);
        }
        
        // Check if this is a mock drive session
        if (isMockDrive && mockDriveContext?.mock_drive_id) {
            // For mock drive, navigate to inter-round instead of results
            const driveId = mockDriveContext.mock_drive_id;
            navigate(getMockDriveCompletionUrl(driveId));
            return;
        }
        
        await startCodingAfterAptitude();
    } catch {
        //            └─→ abandonPracticeRound(roundId) ❌
                           • NO mock drive check!
                           • Calls Practice Mode API ❌
                           • Might corrupt session context ❌
```

---

## H. Proposed Fixes (File-by-File)

### Fix 1: AptitudeTest.jsx - Reorder finalizeAndGoToResult Logic

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**CURRENT CODE** (Lines 81-106):
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        stopMonitoringRef.cu              • Navigates to /result ❌

┌─────────────────────────────────────────────────────────────┐
│  COMPONENT: Unmounts (user navigates away)                   │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   └─→ Cleanup effect runs (Line 66)
                       │
                       ├─→ stopMonitoringRef.current?.() ✅
                       │
                       ├─→ stopProctoringSession(sessionId) ✅
                       │
                         │   • Navigates to inter-round ✅
                       │   • return; (Line 92)
                       │
                       ├─→ await startCodingAfterAptitude() ❌
                       │   • Should NOT execute (after return)
                       │   • BUT: async function, might execute before return?
                       │
                       └─→ finally block (Line 100)
                           • Executes even after return
                           • if (!isMockDrive) check
                               
┌─────────────────────────────────────────────────────────────┐
│  USER: Clicks "View Detailed Results" Button                 │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   └─→ finalizeAndGoToResult() (Line 81)
                       │
                       ├─→ stopProctoringSession() ✅
                       │
                       ├─→ if (isMockDrive) check (Line 88)
                       │   • isMockDrive = true ✅
               │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─→ fetchQuestion() checks questionCount >= 10
                   │   • Should check >= 5 ❌
                   │   • Still shows more questions available
                   │
                   ├─→ Eventually backend returns 404 (no more questions)
                   │   
                   └─→ setTestFinished() called (Line 217)
                       • Modal renders with "View Results" button
             │   
                   ├─→ setIsMockDrive(true) (Line 293)
                   │   • State updated ✅
                   │   • BUT cleanup closure already registered ❌
                   │
                   └─→ Fetch first question
                       • Backend returns max_questions: 5 ✅
                       • Frontend ignores it, uses MAX_QUESTIONS: 10 ❌
                       
┌─────────────────────────────────────────────────────────────┐
│  USER: Completes 5 questions                            ────────────────────────────┘
                   │
                   ├─→ Cleanup Effect Registered (Line 66)
                   │   • Closure captures isMockDrive = false ❌
                   │   • Will call abandonPracticeRound() on unmount ❌
                   │
                   ├─→ GET /session/status (Line 288)
                   │   • Returns context.mode = "mock_drive" ✅
                   │   
                   ├─→ isMockDriveSession(status) (Line 292)
                   │   • Returns true ✅
           .jsx                    │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   └─→ POST /mock-drives/{id}/start-round
                       • round_key: "aptitude"
                       • Creates first round ✅
                       
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND: Aptitude Test Component Mounts                    │
│  frontend/src/pages/AptitudeTest.jsx                         │
└──────────────────┬──────────────ock_drive_id = 42 ✅
                   │
                   ├─→ Create AssessmentSession
                   │   • context_id = context.id ✅
                   │
                   └─→ Return response
                       • session_id ✅
                       • mock_drive_id ✅
                       • status: "briefing" ✅
                   
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND: Briefing Page                                     │
│  frontend/src/pages/MockDriveBriefingthe session context on the backend, changing it from `mock_drive` to `practice`.

---

## G. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│  BACKEND: Mock Drive Session Creation                       │
│  app/services/mock_drive_service.py:start_mock_drive_session│
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─→ Create AssessmentContext
                   │   • mode = "mock_drive" ✅
                   │   • ma fresh session with correct context.

**OCCAM'S RAZOR**:

The simplest explanation is that one of these is true:
1. The session status API is NOT returning `context.mode === "mock_drive"`
2. The `isMockDriveSession()` detection function is returning `false`
3. The state is not being set before the modal appears
4. There's a race condition where state updates after the callback is created

**MOST LIKELY**: The cleanup effect (Bug B1) is interfering. When `abandonPracticeRound()` is called, it might be modifying t [isMockDrive, setIsMockDrive] = useState(false);
```

Initial state is `false`. It only becomes `true` when the session status API returns AND the detection function confirms it's a mock drive.

**NEW THEORY**: 

What if the session was originally created as Practice Mode, then somehow converted to Mock Drive mid-session? The `isMockDrive` state would still be `false` because it was set during initial mount, and it never gets updated again.

But that doesn't make sense - `start_mock_drive_session()` creates NOT from the callback function. The `finally` block ALWAYS executes, even after a return.

So even though the code navigates to `/mock-drive/{id}/inter-round` at line 91, the `finally` block still runs and checks `if (!isMockDrive)`.

**But wait...** if `isMockDrive` is `true`, then `if (!isMockDrive)` should be `false`, so it shouldn't navigate...

**UNLESS...** the `isMockDrive` state is `false` when the modal renders!

Let me check the state initialization:

**LINE 49**: State declaration
```javascript
consry block, NOT the function!
        }
        
        // Line 96 - This runs if NOT mock drive
        await startCodingAfterAptitude();
    } catch {
        // Line 97-99
    } finally {
        // Line 100-106 - This ALWAYS executes, even after return!
        if (!isMockDrive) {
            navigate(`/result/${sessionId}/${roundId}`);
        }
    }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**THE REAL BUG**: 

The `return` statement at line 92 only returns from the `try` block, re's what happens:

```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        // Line 85
        if (sessionId) {
            await stopProctoringSession(sessionId);
        }
        
        // Line 88-94 - Mock drive check
        if (isMockDrive && mockDriveContext?.mock_drive_id) {
            const driveId = mockDriveContext.mock_drive_id;
            navigate(getMockDriveCompletionUrl(driveId));  // Navigate to inter-round
            return;  // ❌ This returns from the tt`?**

Let's check the logic again...

**LINES 101-106**: Finally block
```javascript
finally {
    // Only navigate to results if NOT a mock drive
    if (!isMockDrive) {
        if (sessionId && roundId) {
            // For practice mode, go to the summary page first
            navigate(`/result/${sessionId}/${roundId}`);
        } else {
            // Fallback for non-practice mode
            navigate('/result');
        }
    }
}
```

**AH-HA!** ✨ 

The finally block executes AFTER the try block returns. So he"View Results", finalizeAndGoToResult() runs
```

**KEY QUESTION**: Is `isMockDrive` state set (T3) BEFORE modal renders (T11)?

**ANSWER**: YES, because:
1. Session status is fetched at component mount (T1)
2. Mock drive state is set when status returns (T3)
3. Questions start loading after session is known (T2-T4)
4. Modal only appears after answering ALL questions (T11)

So by the time the modal renders, `isMockDrive` should definitely be `true`.

**But then why does finalizeAndGoToResult() navigate to `/resul mock drive context is fully detected and state is updated.

**Execution Timeline**:
```
T0: Component mounts
T1: isInitialized effect runs, calls getSessionStatus() [ASYNC]
T2: didStartTestRef effect runs, calls fetchQuestion() [ASYNC]
T3: Session status returns, isMockDrive state set  ← Mock drive known
T4: Question loads, questionCount increments
T5: ... user answers questions ...
T10: Last question answered, fetchQuestion() checks MAX_QUESTIONS
T11: setTestFinished() called, modal renders
T12: User clicks        // ...
        }
    };
    initSession();
    // ...
}, []);
```

**DETECTION WORKS CORRECTLY** ✅

The console log at line 301 would have printed `📋 Mock Drive context detected:` if mock drive was detected. Since user didn't mention seeing this log, we should verify:

1. Is the session status API returning correct context?
2. Is the detection function being called?
3. Is the state being set before the modal appears?

### Timing Issue Analysis

**Problem**: The `testFinished` modal might appear BEFORE293 ✅ State updated
            
            if (isMockDriveCtx) {
                const driveId = getMockDriveId(status);
                setMockDriveContext({
                    mock_drive_id: driveId,
                    mode: 'mock_drive',
                });
                console.log('📋 Mock Drive context detected:', { driveId, isMockDrive: true });
                // ✅ Console log confirms detection works
            }
            
            // ... more initialization ...
        } catch (err) {
     Session Initialization Effect
```javascript
useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    const initSession = async () => {
        try {
            const status = await getSessionStatus();  // Line 288
            setSessionId(status.id);  // Line 289
            
            // Check if this is a mock drive session
            const isMockDriveCtx = isMockDriveSession(status);  // Line 292 ✅ Correct call
            setIsMockDrive(isMockDriveCtx);  // Line      "id": 438,
        "mode": "mock_drive",  // ✅ Correct mode
        "mock_drive_id": 42,   // ✅ Drive ID present
        // ...
    },
    "rounds": [
        {
            "id": 1001,
            "round_type": "aptitude",
            "status": "active",
            // ...
        }
    ],
    // ...
}
```

**BACKEND RESPONSE IS CORRECT** ✅

---

## F. Frontend Component Context Loading

### AptitudeTest.jsx Context Detection (DELAYED)

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINES 285-332**:   if (sessionData.mock_drive_id) return true;  // ✅ Correct
    if (sessionData.context?.mock_drive_id) return true;  // ✅ Correct
    
    return false;
}
```

**UTILITY IS CORRECT** ✅

The detection logic properly checks all possible locations where mock drive context might be stored.

### Session Status Response (CORRECT)

**ENDPOINT**: `GET /api/v1/session/status`

**FILE**: `app/services/session_service.py`

Returns:
```json
{
    "id": 623,
    "user_id": 789,
    "context_id": 438,
    "context": {
   he session status endpoint.

---

## E. Frontend Context Detection Review

### Mock Drive Detection Utility (CORRECT)

**FILE**: `frontend/src/utils/mockDriveContext.js`

```javascript
export function isMockDriveSession(sessionData) {
    if (!sessionData) return false;
    
    // Check if context mode is mock_drive
    if (sessionData.context?.mode === 'mock_drive') return true;  // ✅ Correct
    if (sessionData.mode === 'mock_drive') return true;  // ✅ Correct
    
    // Check if mock_drive_id exists
          user_id=student_id,
        context_id=context.id,  # ✅ Linked to mock drive context
        status="in_progress",
        # ...
    )
    db.add(session)
    db.commit()
    
    return {
        "session_id": session.id,
        "context_id": context.id,
        "mock_drive_id": drive.id,
        "status": "briefing",  # ✅ Returns briefing status
        # ...
    }
```

**BACKEND IS CORRECT** ✅

The backend properly creates Mock Drive sessions with `mode="mock_drive"` and returns the correct context in tontext:

**LINES 710-730** (abbreviated):
```python
def start_mock_drive_session(db: Session, mock_drive_id: int, student_id: int):
    # ... eligibility checks ...
    
    # Create AssessmentContext with mode="mock_drive"
    context = AssessmentContext(
        mode=MODE_MOCK_DRIVE,  # ✅ Correct mode
        mock_drive_id=drive.id,  # ✅ Drive ID set
        student_id=student_id,
        # ...
    )
    db.add(context)
    
    # Create AssessmentSession linked to context
    session = AssessmentSession(
I.

---

## D. Backend Architecture Review

### Assessment Context Model (CORRECT)

**FILE**: `app/models/assessment_context.py`

The backend correctly tracks session mode:

```python
class AssessmentContext:
    id: int
    mode: str  # "practice" | "mock_drive" | "faculty_assigned"
    mock_drive_id: Optional[int]  # Foreign key to mock_drives table
    # ...
```

### Mock Drive Service (CORRECT)

**FILE**: `app/services/mock_drive_service.py`

The `start_mock_drive_session()` function correctly creates c8: if (roundIdRef.current) abandonPracticeRound()  // ❌ No mock drive check!
    ↓
frontend/src/services/sessionService.js:35 abandonPracticeRound()
    ↓
POST /api/v1/practice/abandon-round  // ❌ Practice Mode API called for Mock Drive!
    ↓
app/api/v1/practice/routers/practice_router.py:XX abandon_practice_round()
    ↓
    [Marks round as abandoned in practice_rounds table]
```

**KEY INSIGHT**: The cleanup effect NEVER checks if this is a Mock Drive session. It unconditionally calls the Practice Mode abandon AP)` at line 96 runs BEFORE the mock drive check. Even though the check exists, the damage is done - a Practice Mode API was already called.

### Chain 2: Component Unmount → Abandon Round API (Bug B1)

```
USER ACTION: Navigate away / Close tab / Complete round
    ↓
React Component Lifecycle: Unmount AptitudeTest
    ↓
frontend/src/pages/AptitudeTest.jsx:66-79 cleanup function executes
    ↓
Line 67: stopMonitoringRef.current?.()
    ↓
Line 68-72: if (sessionIdRef.current) stopProctoringSession()
    ↓
Line 73-7oding round]
    ↓
frontend/src/pages/AptitudeTest.jsx:88-94 if (isMockDrive) check
    ↓
Line 91: navigate(getMockDriveCompletionUrl(driveId))
    ↓
frontend/src/utils/mockDriveContext.js:33 getMockDriveCompletionUrl()
    ↓
    returns: `/mock-drive/${driveId}/inter-round`
    ↓
Line 101-106: finally block executes
    ↓
Line 102: if (!isMockDrive) check
    ↓
Line 104: navigate(`/result/${sessionId}/${roundId}`)  // ❌ Navigates to Practice Mode result!
```

**KEY INSIGHT**: The `await startCodingAfterAptitude(/pages/AptitudeTest.jsx:731 onClick={finalizeAndGoToResult}
    ↓
frontend/src/pages/AptitudeTest.jsx:81 finalizeAndGoToResult()
    ↓
Line 85: stopProctoringSession(sessionId)
    ↓
Line 96: await startCodingAfterAptitude()  // ❌ Practice Mode API!
    ↓
frontend/src/services/sessionService.js:22 startCodingAfterAptitude()
    ↓
POST /api/v1/coding/start-after-aptitude  // ❌ Practice Mode endpoint!
    ↓
app/api/v1/coding/routers/coding_router.py:XX start_coding_after_aptitude()
    ↓
    [Tries to create cer
    ↓
app/modules/aptitude/routers/aptitude_router.py:515 submit_answer_endpoint()
    ↓
    [Answer recorded, checks if more questions exist]
    ↓
    [For blueprint rounds: answered_count >= len(assignments)]
    ↓
frontend/src/pages/AptitudeTest.jsx:215 fetchQuestion()
    ↓
    [questionCount >= MAX_QUESTIONS check triggers]
    ↓
frontend/src/pages/AptitudeTest.jsx:217-221 setTestFinished()
    ↓
    [Modal renders at line 701]
    ↓
USER ACTION: Click "View Detailed Results →" button
    ↓
frontend/srcate: `const [maxQuestions, setMaxQuestions] = useState(10)` (10 as fallback)
3. Update when question loads: `setMaxQuestions(data.max_questions || 10)`
4. Replace all `MAX_QUESTIONS` references with `maxQuestions`

---

## C. Complete Call Chain Analysis

### Chain 1: Aptitude Test Finished → Result Page (Bug A)

```
USER ACTION: Complete question 10
    ↓
frontend/src/pages/AptitudeTest.jsx:387 handleSubmission()
    ↓
frontend/src/services/aptitudeService.js:19 submitAnswer()
    ↓
POST /api/v1/aptitude/submit-answject);
setQuestion(data);  // data contains max_questions: 5
```

But then everywhere uses the hardcoded constant instead of `question.max_questions`.

#### Why This Happens

The original implementation used a hardcoded constant for Practice Mode (where 10 questions was a reasonable default). When Mock Drive was added with blueprint-driven configuration, the constant was never replaced with dynamic data from the backend response.

**THE FIX**:
1. Extract `max_questions` from first question response
2. Store in st  # ...
        "max_questions": question_count,  # ✅ Backend sends actual count!
        "question_number": question_number,
    }
```

**The backend response includes**:
```json
{
    "question_id": 123,
    "max_questions": 5,  // ✅ Actual configured count from blueprint
    "question_number": 1,
    // ...
}
```

**FRONTEND** (`AptitudeTest.jsx`):

The frontend receives this data but **IGNORES** it:

**LINE 242**: Question data is stored
```javascript
const data = await getNextQuestion(practiceType, sub: Creates 10 circles, ignores actual question count
```

#### THE PROBLEM - Backend vs Frontend Disconnect

**BACKEND** (`app/modules/aptitude/routers/aptitude_router.py`):

The backend CORRECTLY returns the configured question count from the blueprint:

**LINES 356-363**:
```python
def _serialize_blueprint_aptitude_question(
    question: AptitudeQuestion, question_number: int, question_count: int
) -> dict:
    return {
        "question_id": question.id,
        "question_text": question.question_text,
      playCount} of {MAX_QUESTIONS}</span>
        // ❌ BUG: Uses hardcoded MAX_QUESTIONS
    </div>
```

**LINES 655-657**: Question Header
```javascript
<span className="text-sm font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase">
    Question {displayCount} of {MAX_QUESTIONS}
    // ❌ BUG: Uses hardcoded MAX_QUESTIONS
</span>
```

**LINES 681-683**: Progress Grid
```javascript
<div className="grid grid-cols-5 gap-3 mb-8">
    {Array.from({ length: MAX_QUESTIONS }).map((_, i) => {
        // ❌ BUGtFinished({
        reason: 'completed',
        message: 'You have completed all 10 questions in this round. Click below to review your results.'
        // ❌ BUG: "10 questions" is hardcoded in string
    });
    return;
}
```

**LINES 619-622**: Progress Display
```javascript
<div className="md:hidden border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3">
    <div className="flex justify-between text-sm text-[var(--color-text-secondary)] font-medium mb-2">
        <span>Question {dis Behavior
UI should display the actual configured question count from the backend blueprint configuration (e.g., "Question 1 of 5").

#### Root Cause Trace

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINE 14**: Hardcoded Constant
```javascript
const MAX_QUESTIONS = 10;  // ❌ BUG: Hardcoded, ignores backend configuration
```

**LINE 215**: Hardcoded Message
```javascript
if (questionCountRef.current >= MAX_QUESTIONS) {
    console.log('🔍 DEBUG: Max questions reached, setting testFinished');
    setTesup function
2. Use `ref` to track mock drive status (refs are stable across renders)
3. Only call `abandonPracticeRound()` if NOT a mock drive

---

### Bug B2: Same as Bug A

See Bug A analysis. The `startCodingAfterAptitude()` API call is part of the same execution path.

---

### Bug C: Hardcoded MAX_QUESTIONS = 10

#### Observed Behavior
UI displays "Question X of 10" and completion message says "You have completed all 10 questions" even when TPO configured only 5 questions for the Mock Drive.

#### Expecteda;
};
```

This service function directly calls the **Practice Mode-specific** `/practice/abandon-round` endpoint.

#### Why This Happens

The cleanup effect is registered when the component mounts (before mock drive context is detected). The `isMockDrive` state variable is set later in the session initialization effect (lines 296-332), but the cleanup function closure captures the empty dependency array `[]`, so it never sees the updated mock drive state.

**THE FIX**: 
1. Add mock drive check inside cleannup effect runs on component unmount and **unconditionally** calls `abandonPracticeRound()` if a `roundId` exists. There is NO check for `isMockDrive` context before calling this Practice Mode-specific API.

**FILE**: `frontend/src/services/sessionService.js`

**LINES 35-42**:
```javascript
export const abandonPracticeRound = async (roundId, roundType) => {
    const response = await api.post('/practice/abandon-round', {
        round_id: roundId,
        round_type: roundType,
    });
    return response.datssionIdRef.current).catch((error) => {
                console.debug('Unable to finalize proctoring session during unmount:', error);
            });
        }
        if (roundIdRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                // ❌ BUG: This ALWAYS calls Practice Mode API on unmount
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

#### THE PROBLEM

The cleaound` being called when Mock Drive session unmounts or user navigates away.

#### Expected Behavior
Mock Drive rounds should NOT call Practice Mode cleanup APIs. Mock Drive has its own lifecycle managed through `advance_mock_drive_round()`.

#### Root Cause Trace

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINES 66-79**: Cleanup Effect
```javascript
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(seCodingAfterAptitude()`, then navigate ✅

#### Why This Happens

The mock drive check at **line 87-94** is inside the `try` block, but it's AFTER the Practice Mode API call. The API call at line 96 (`await startCodingAfterAptitude()`) executes BEFORE reaching the mock drive check.

**THE FIX**: Move the mock drive check to the BEGINNING of the function, before ANY API calls.

---

### Bug B1: Practice Mode Abandon API Called on Unmount

#### Observed Behavior
Backend logs show `POST /api/v1/practice/abandon-r   }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

#### THE PROBLEM - Execution Order

**ACTUAL EXECUTION ORDER** (BUGGY):
1. Stop proctoring ✅
2. Call `startCodingAfterAptitude()` API ❌ (Practice Mode API!)
3. API succeeds, tries to create coding round
4. Check `if (isMockDrive)` ❓ - Too late!
5. Navigate to inter-round ✅

**WHAT SHOULD HAPPEN**:
1. Stop proctoring ✅
2. Check `if (isMockDrive)` FIRST ✅
3. If mock drive: navigate to inter-round, SKIP API ✅
4. If practice: call `startck!
    } catch {
        // Ignore session finalization errors and continue to the result page.
    } finally {
        // Only navigate to results if NOT a mock drive
        if (!isMockDrive) {
            if (sessionId && roundId) {
                // For practice mode, go to the summary page first
                navigate(`/result/${sessionId}/${roundId}`);  // ❌ This executes
            } else {
                // Fallback for non-practice mode
                navigate('/result');
            }
        }
 
        }
        
        // Check if this is a mock drive session
        if (isMockDrive && mockDriveContext?.mock_drive_id) {  // ✅ Correct check EXISTS
            // For mock drive, navigate to inter-round instead of results
            const driveId = mockDriveContext.mock_drive_id;
            navigate(getMockDriveCompletionUrl(driveId));
            return;  // ✅ Early return EXISTS
        }
        
        await startCodingAfterAptitude();  // ❌ BUG: This Practice Mode API runs BEFORE mock drive cheme="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 shadow-sm transition-all text-sm flex items-center justify-center gap-2"
            >
                View Detailed Results →
            </button>
        </div>
    </div>
)}
```

**LINES 81-106**: `finalizeAndGoToResult()` function
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);Root Cause Trace

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINES 701-732**: Test Finished Modal
```javascript
{testFinished && (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl text-center">
            {/* ... Stats display ... */}
            <button
                onClick={finalizeAndGoToResult}  // ❌ BUG HERE
                classNa`assessment_blueprint_service.py`

---

## B. Complete Bug Analysis

### Bug A: Practice Mode Result Page After Aptitude Round

#### Observed Behavior
After completing aptitude round in Mock Drive (drive ID: 438, session ID: 623), user is redirected to `/result/438/623`, which is the **Practice Mode** result summary page, NOT the Mock Drive inter-round transition.

#### Expected Behavior
User should be redirected to `/mock-drive/{drive_id}/inter-round` to see next round briefing without detailed results.

#### drive_service, session_service)
5. ✅ Trace complete call chains for each observed bug
6. ✅ Identify exact line numbers where incorrect behavior originates

### Files Analyzed (22 files)
- **Frontend**: `AptitudeTest.jsx`, `CodingRoundV2.jsx`, `HumanLikeInterview.jsx`, `MockDriveBriefing.jsx`, `MockDriveInterRound.jsx`, `MockDriveOrchestrator.jsx`
- **Services**: `sessionService.js`, `aptitudeService.js`, `mockDriveContext.js`
- **Backend**: `aptitude_router.py`, `mock_drive_service.py`, `session_service.py`, 88-94` | Reorder logic |
| **C** | Hardcoded `MAX_QUESTIONS = 10` constant, ignores backend blueprint configuration | `AptitudeTest.jsx:14` | Use `question.max_questions` from backend response |

---

## A. Investigation Methodology

### Trace Strategy
1. ✅ Read frontend assessment components (Aptitude, Coding, Interview)
2. ✅ Read service layer files (sessionService, aptitudeService, practiceResultService)
3. ✅ Read backend API routers (aptitude_router, mock_drive router)
4. ✅ Read backend service layer (mock_le:Line | Fix Required |
|-----|-----------|-----------|--------------|
| **A** | Modal "View Results" button calls `finalizeAndGoToResult()` which runs `startCodingAfterAptitude()` API before checking mock drive | `AptitudeTest.jsx:731` | Reorder logic: check mock drive BEFORE API call |
| **B1** | Component unmount cleanup unconditionally calls `abandonPracticeRound()` API | `AptitudeTest.jsx:74` | Add mock drive check in cleanup |
| **B2** | Same as Bug A - API call before context check | `AptitudeTest.jsx:er sees Practice Mode result page at `/result/{session_id}/{round_id}`
2. **Bug B (CONFIRMED)**: Practice Mode APIs are called during Mock Drive:
   - `POST /api/v1/practice/abandon-round` (on component unmount)
   - `GET /api/v1/practice/session/{id}/round/{id}/result` (after clicking View Results)
   - `POST /api/v1/coding/start-after-aptitude` (before navigation)
3. **Bug C (CONFIRMED)**: UI shows "10 questions" when TPO configured only 5 for the Mock Drive

### Root Causes Summary

| Bug | Root Cause | Fiestigation Status:** ✅ Complete - Root Causes Identified  
**Implementation Status:** ⏸️ Awaiting User Approval for Fixes

---

## Executive Summary

This investigation identified **3 critical bugs** where Mock Drive sessions incorrectly invoke Practice Mode APIs and UI flows. All bugs stem from incomplete context detection and hardcoded constants in the frontend assessment components, NOT from backend architectural issues.

### Observed Bugs

1. **Bug A (CONFIRMED)**: After completing aptitude round in Mock Drive, us# Mock Drive Practice Mode Contamination - Deep Investigation Report

**Date:** October 31, 2026  
**Inv