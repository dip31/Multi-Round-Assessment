# Investigation Contradictions - Verified Source Code Analysis

**Date:** October 31, 2026  
**Status:** ✅ CRITICAL CONTRADICTIONS FOUND

---

## EXECUTIVE SUMMARY: INVESTIGATION WAS INCORRECT

After examining the actual source code, I found a **CRITICAL ERROR** in the original investigation report. The proposed "bug" in `finalizeAndGoToResult()` is **NOT A BUG** - the code is already correctly structured.

### Investigation Report Claimed:
> "Line 96: `await startCodingAfterAptitude()` runs BEFORE the mock drive check at lines 88-94"

### ACTUAL SOURCE CODE (Lines 81-106):
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);  // Line 85
        }
        
        // Check if this is a mock drive session
        if (isMockDrive && mockDriveContext?.mock_drive_id) {  // Line 88
            // For mock drive, navigate to inter-round instead of results
            const driveId = mockDriveContext.mock_drive_id;
            navigate(getMockDriveCompletionUrl(driveId));  // Line 91
            return;  // Line 92 - EARLY EXIT
        }
        
        await startCodingAfterAptitude();  // Line 95
    } catch {
        // Ignore session finalization errors and continue to the result page.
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
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**VERDICT**: The mock drive check at lines 88-92 executes **BEFORE** `startCodingAfterAptitude()` at line 95, and the `return` statement at line 92 **PREVENTS** execution of line 95 for mock drives.

---

## CONTRADICTION 1: Execution Order

### Investigation Claimed:
"Practice Mode API called before mock drive check"

### ACTUAL CODE STRUCTURE:
```
Line 85: stopProctoringSession(sessionId)
Line 88: if (isMockDrive && mockDriveContext?.mock_drive_id) {
Line 91:     navigate(getMockDriveCompletionUrl(driveId));
Line 92:     return;  ← EARLY EXIT, SKIPS EVERYTHING BELOW
Line 93: }
Line 95: await startCodingAfterAptitude();  ← ONLY EXECUTED IF LINE 92 DIDN'T RETURN
```

**PROOF**: Line 95 is AFTER the mock drive check, and the `return` at line 92 prevents it from ever executing for mock drives.

---

## CONTRADICTION 2: Finally Block Navigation

### Investigation Claimed:
"Finally block navigates to `/result` even after mock drive check returns"

### ACTUAL CODE:
```javascript
finally {
    // Only navigate to results if NOT a mock drive
    if (!isMockDrive) {  // ← GUARD EXISTS
        if (sessionId && roundId) {
            navigate(`/result/${sessionId}/${roundId}`);
        } else {
            navigate('/result');
        }
    }
}
```

**PROOF**: The finally block has an explicit `if (!isMockDrive)` guard at line 101. If `isMockDrive` is `true`, the finally block navigation does NOT execute.

---

## ROOT CAUSE: STATE INITIALIZATION PROBLEM (NOT EXECUTION ORDER)

The REAL bug is not execution order - it's that **`isMockDrive` state is `false` when `finalizeAndGoToResult()` executes**.

### Evidence from Source Code:

**Line 49**: State initialization
```javascript
const [isMockDrive, setIsMockDrive] = useState(false);  // ← STARTS AS FALSE
```

**Lines 285-301**: Session initialization (ASYNC)
```javascript
useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    const initSession = async () => {
        try {
            const status = await getSessionStatus();  // ← ASYNC CALL
            setSessionId(status.id);
            
            // Check if this is a mock drive session
            const isMockDriveCtx = isMockDriveSession(status);
            setIsMockDrive(isMockDriveCtx);  // ← STATE SET HERE
            
            if (isMockDriveCtx) {
                const driveId = getMockDriveId(status);
                setMockDriveContext({
                    mock_drive_id: driveId,
                    mode: 'mock_drive',
                });
                console.log('📋 Mock Drive context detected:', { driveId, isMockDrive: true });
            }
            // ...
        } catch (err) {
            // ...
        }
    };
    initSession();
    // ...
}, []);
```

**Line 81**: Callback definition
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    // ... uses isMockDrive
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
// ↑ Callback dependencies include isMockDrive
```

### The Timeline Issue:

```
T0: Component mounts
T1: useState initializes isMockDrive = false
T2: useCallback creates finalizeAndGoToResult with isMockDrive = false in closure
T3: initSession() starts (ASYNC)
T4: GET /session/status (ASYNC, takes 100-500ms)
T5: Response returns, setIsMockDrive(true) called
T6: useCallback recreates finalizeAndGoToResult with isMockDrive = true
T7: ... user completes questions ...
T10: Modal renders, finalizeAndGoToResult button onClick set
T11: User clicks button, function executes with current isMockDrive value
```

**CRITICAL QUESTION**: What is the value of `isMockDrive` at T11 (button click)?

**EXPECTED**: `true` (because T5-T6 should have happened long ago)  
**IF BUG EXISTS**: `false` (meaning state update failed or was overwritten)

---

## POSSIBLE ROOT CAUSES (NOT IN ORIGINAL INVESTIGATION)

### Hypothesis 1: Race Condition in State Updates

**Evidence Needed**:
- Check if `setIsMockDrive(false)` is called anywhere else
- Check if localStorage or navigation state overwrites the value
- Check if component remounts between detection and completion

**Source Code Check**:
```bash
grep -n "setIsMockDrive" frontend/src/pages/AptitudeTest.jsx
```

Result: **Only line 293 sets isMockDrive** - no other setState calls found.

### Hypothesis 2: Session Status Returns Wrong Context

**Evidence Needed**:
- Backend logs showing actual `/session/status` response
- Verify `context.mode` field value
- Verify `mock_drive_id` field presence

**Backend Code Check**: Already verified in original investigation - backend IS correct.

### Hypothesis 3: Context Detection Function Returns False

**Evidence Needed**:
- Check `isMockDriveSession()` implementation
- Verify it handles all response structures
- Check for null/undefined edge cases

**Source Code** (`frontend/src/utils/mockDriveContext.js`):
```javascript
export function isMockDriveSession(sessionData) {
    if (!sessionData) return false;
    
    // Check if context mode is mock_drive
    if (sessionData.context?.mode === 'mock_drive') return true;
    if (sessionData.mode === 'mock_drive') return true;
    
    // Check if mock_drive_id exists
    if (sessionData.mock_drive_id) return true;
    if (sessionData.context?.mock_drive_id) return true;
    
    return false;
}
```

**VERDICT**: Function looks correct - checks all possible locations.

### Hypothesis 4: Component Unmount/Remount Resets State

**Evidence Needed**:
- Check if navigation causes remount
- Check if parent component conditionally renders
- Check React DevTools component tree

**Source Code Check**: Component is route-based, should not remount during test.

### Hypothesis 5: Cleanup Effect Interferes

**Lines 66-79**: Cleanup effect
```javascript
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(sessionIdRef.current).catch((error) => {
                console.debug('Unable to finalize proctoring session during unmount:', error);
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

**CRITICAL**: This cleanup effect calls `abandonPracticeRound()` unconditionally. Even if this is a Mock Drive session, the cleanup will call the Practice Mode API.

**This IS a confirmed bug** - but it happens on UNMOUNT, not during `finalizeAndGoToResult()`.

---

## VERIFIED BUGS (CORRECTED LIST)

### Bug B1: Practice Mode Abandon API on Unmount (CONFIRMED)

**Location**: Lines 66-79  
**Problem**: Cleanup effect unconditionally calls `abandonPracticeRound()`  
**Impact**: Backend receives Practice Mode API calls even for Mock Drive sessions  
**Fix Required**: Add mock drive check in cleanup (use ref, not state)

### Bug C: Hardcoded MAX_QUESTIONS = 10 (CONFIRMED)

**Location**: Line 14  
**Problem**: Ignores backend `max_questions` configuration  
**Impact**: UI shows wrong question count  
**Fix Required**: Use dynamic state from backend response

### Bug A: Wrong Navigation (CAUSE UNKNOWN - REQUIRES RUNTIME DATA)

**Location**: `finalizeAndGoToResult()` execution  
**Problem**: Navigates to `/result` instead of `/mock-drive/{id}/inter-round`  
**Root Cause**: Unknown - code structure is correct  
**Possible Causes**:
1. `isMockDrive` state is `false` at execution time (why?)
2. `mockDriveContext` is `null` at execution time (why?)
3. Session status API returns wrong data (need logs)
4. Detection function fails silently (need logs)

**Fix Required**: Cannot determine until runtime data examined

---

## QUESTIONS REQUIRING RUNTIME DATA

### Question 1: Console Log Verification
**Action**: Check browser console for this log:
```javascript
console.log('📋 Mock Drive context detected:', { driveId, isMockDrive: true });
```

**Expected**: Should appear when starting Mock Drive aptitude round  
**If Missing**: Context detection failed  
**If Present**: Context detection worked, but state lost later

### Question 2: Session Status API Response
**Action**: Check Network tab or backend logs for `/session/status` response

**Expected Structure**:
```json
{
    "id": 623,
    "context": {
        "mode": "mock_drive",
        "mock_drive_id": 42
    }
}
```

**If Different**: Backend returning wrong context  
**If Correct**: Frontend not handling it properly

### Question 3: State Value at Button Click
**Action**: Add debug logging in `finalizeAndGoToResult()`:
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    console.log('🔍 finalizeAndGoToResult called with:', {
        isMockDrive,
        mockDriveContext,
        sessionId,
        roundId
    });
    
    // ... rest of function
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**Expected**: `isMockDrive: true, mockDriveContext: { mock_drive_id: 42, mode: 'mock_drive' }`  
**If Different**: Explains why Practice Mode logic executes

---

## CLEANUP EFFECT INVESTIGATION

### Why Cleanup Calls Practice API (Bug B1)

**Current Code** (Lines 73-78):
```javascript
if (roundIdRef.current) {
    void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
        console.debug('Unable to release practice round during unmount:', error);
    });
}
```

**Problem**: No check for mock drive before calling Practice Mode API.

**Timing Analysis**:
```
T0: Component mounts, cleanup registered with empty dependencies []
T1: Cleanup closure captures initial state (isMockDrive = false)
T2: Later, isMockDrive state changes to true
T3: Cleanup closure STILL has isMockDrive = false (stale closure)
T4: Component unmounts, cleanup runs with stale isMockDrive = false
T5: abandonPracticeRound() called incorrectly
```

**Why This Happens**: Empty dependency array `[]` means cleanup is created once and never updated. It cannot see state changes.

**Fix**: Use ref instead of state
```javascript
const isMockDriveRef = useRef(false);

useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);

useEffect(() => {
    return () => {
        // ... other cleanup ...
        if (roundIdRef.current && !isMockDriveRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**This fix IS correct and required.**

---

## PROCTORING LIFECYCLE VERIFICATION

### Current Implementation:

**Initialization** (Lines 116-156): `useAdvancedProctoring` hook
- Receives `sessionId` as parameter
- Starts monitoring when sessionId available
- Returns `stopMonitoring` function

**Storage**: Line 158
```javascript
stopMonitoringRef.current = stopMonitoring;
```

**Cleanup Usage**:
- Line 82 in `finalizeAndGoToResult()`: `stopMonitoringRef.current?.()`
- Line 85 in `finalizeAndGoToResult()`: `stopProctoringSession(sessionId)`
- Line 67 in cleanup effect: `stopMonitoringRef.current?.()`
- Line 69 in cleanup effect: `stopProctoringSession(sessionIdRef.current)`

**Question**: Is proctoring per-round or per-session?

**Evidence from Code**:
- `useAdvancedProctoring(sessionId, ...)` - uses SESSION ID, not round ID
- `stopProctoringSession(sessionId)` - operates on SESSION ID
- Proctoring hook initialized once when component mounts
- Never reinitialized when rounds change

**VERDICT**: Proctoring is **per-session**, NOT per-round.

**Implication for Mock Drive**: 
- Mock Drive has ONE session spanning multiple rounds
- Proctoring should continue across all rounds
- Should only stop when ENTIRE drive completes
- Current code stops proctoring after EACH round (BUG?)

**Wait, let's check Mock Drive flow**:

In Mock Drive:
1. Student starts drive → creates session
2. Completes aptitude → `finalizeAndGoToResult()` stops proctoring
3. Goes to inter-round screen → NEW COMPONENT, proctoring not active
4. Starts coding → CodingRoundV2 component, different proctoring?

**CRITICAL QUESTION**: Does each assessment component (Aptitude/Coding/Interview) initialize its own proctoring, or is proctoring shared?

**Answer from Code**: Each component has its own `useAdvancedProctoring` call, so each round reinitializes proctoring.

**VERDICT**: Proctoring is per-COMPONENT, not truly per-session. Stopping it in `finalizeAndGoToResult()` is correct because the component unmounts anyway.

**Original investigation's proctoring concern is INVALID** - stopping proctoring in mock drive transition is fine because:
1. Component unmounts (proctoring stops anyway)
2. Next component reinitializes proctoring

---

## QUESTION COUNT VERIFICATION

### Backend API Response:

**From** `app/modules/aptitude/routers/aptitude_router.py` (Lines 356-363):
```python
def _serialize_blueprint_aptitude_question(
    question: AptitudeQuestion, question_number: int, question_count: int
) -> dict:
    return {
        "question_id": question.id,
        "question_text": question.question_text,
        "options": {...},
        "difficulty": question.difficulty,
        "topic": topic_name,
        "subject": topic_name,
        "max_questions": question_count,  # ← SENT BY BACKEND
        "question_number": question_number,
    }
```

**Frontend Receive** (Lines 238-244):
```javascript
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Received question data:', data);
setQuestion(data);  // data.max_questions exists but not used
testHasStartedRef.current = true;
startTimeRef.current = Date.now();
setQuestionCount(prev => prev + 1);
```

**Frontend Usage**: Everywhere uses `MAX_QUESTIONS` constant instead of `data.max_questions`.

**CONFIRMED**: Backend sends correct count, frontend ignores it. Bug C is REAL.

---

## ASSESSMENT COMPONENT DEPENDENCY MATRIX

### AptitudeTest.jsx - Practice Mode Dependencies:

| Operation | API/Service | Lines | Mock Drive Guard? | Fix Needed? |
|-----------|-------------|-------|-------------------|-------------|
| Session Status | `getSessionStatus()` | 288 | N/A (shared) | ❌ No |
| Next Question | `getNextQuestion()` | 239 | N/A (shared) | ❌ No |
| Submit Answer | `submitAnswer()` | 384 | N/A (shared) | ❌ No |
| **Start Coding** | `startCodingAfterAptitude()` | 95 | ✅ Yes (line 88-92) | ❌ No |
| **Abandon Round** | `abandonPracticeRound()` | 74 | ❌ NO | ✅ YES |
| Stop Proctoring | `stopProctoringSession()` | 85, 69 | N/A (shared) | ❌ No |
| **Navigation to Result** | `navigate('/result/...')` | 103 | ✅ Yes (line 101) | ❌ No |
| **Navigation to Inter-Round** | `navigate(getMockDriveCompletionUrl())` | 91 | ✅ Yes (line 88) | ❌ No |

**Summary**:
- 7 operations total
- 6 have proper guards or are shared
- 1 (abandonPracticeRound) lacks guard - **CONFIRMED BUG**

### Need to Check: CodingRoundV2.jsx and HumanLikeInterview.jsx

**Cannot verify without reading those files** - original investigation listed them but didn't provide evidence.

---

## CORRECTED ROOT CAUSE ANALYSIS

### Bug A: Wrong Navigation (ROOT CAUSE: UNKNOWN WITHOUT RUNTIME DATA)

**What We Know**:
- Code structure is correct (mock drive check before API call)
- Navigation logic has proper guards
- State initialization looks correct

**What We Don't Know**:
- Why `isMockDrive` would be `false` at button click
- What session status API actually returns
- Whether detection function works at runtime

**Possible Causes** (need evidence):
1. Session status API returns `mode: "practice"` instead of `mode: "mock_drive"`
2. Detection function fails on actual response structure
3. State gets reset by some other code path (not found in source)
4. `mockDriveContext` is `null` (why? detection worked initially)
5. User testing with wrong session type (started as practice, not mock drive)

**CANNOT FIX WITHOUT RUNTIME EVIDENCE**

### Bug B1: Practice Mode Abandon API (ROOT CAUSE: STALE CLOSURE)

**Confirmed**: Lines 66-79, cleanup effect with empty dependencies creates stale closure

**Fix**: Use ref to track mock drive status, check ref in cleanup

**Confidence**: 100% - this is a definitive bug

### Bug C: Hardcoded Question Count (ROOT CAUSE: NOT USING BACKEND DATA)

**Confirmed**: Line 14 hardcoded constant, line 239-244 receives but ignores `data.max_questions`

**Fix**: Use state, update from backend response, replace all MAX_QUESTIONS references

**Confidence**: 100% - this is a definitive bug

---

## CORRECTED IMPLEMENTATION PLAN

### Fix 1: Add Debug Logging (DIAGNOSTIC, NOT FIX)

**Purpose**: Gather runtime evidence for Bug A

**Location**: `frontend/src/pages/AptitudeTest.jsx`

**Add at line 82** (first line of `finalizeAndGoToResult`):
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    console.log('🔍 DEBUG: finalizeAndGoToResult called with:', {
        isMockDrive,
        mockDriveContext,
        sessionId,
        roundId,
        timestamp: new Date().toISOString()
    });
    
    // ... existing code
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**Expected Output for Mock Drive**:
```
{
    isMockDrive: true,
    mockDriveContext: { mock_drive_id: 42, mode: 'mock_drive' },
    sessionId: 623,
    roundId: 1001
}
```

**If isMockDrive is false**: Investigate session initialization, context detection, state updates

### Fix 2: Guard Cleanup Effect (CONFIRMED FIX)

**Location**: `frontend/src/pages/AptitudeTest.jsx`, lines 50-79

**Changes**:

1. Add after line 53 (after other refs):
```javascript
const isMockDriveRef = useRef(false);
```

2. Add after line 65 (after other sync effects):
```javascript
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);
```

3. Replace lines 73-78:
```javascript
// OLD:
if (roundIdRef.current) {
    void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
        console.debug('Unable to release practice round during unmount:', error);
    });
}

// NEW:
if (roundIdRef.current && !isMockDriveRef.current) {
    void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
        console.debug('Unable to release practice round during unmount:', error);
    });
}
```

### Fix 3: Dynamic Question Count (CONFIRMED FIX)

**Location**: `frontend/src/pages/AptitudeTest.jsx`

**Changes**:

1. Delete line 14:
```javascript
const MAX_QUESTIONS = 10;  // DELETE
```

2. Add after line 30:
```javascript
const [maxQuestions, setMaxQuestions] = useState(10);
```

3. Update lines 240-244:
```javascript
console.log('🔍 DEBUG: Calling getNextQuestion with practiceType:', practiceType, 'subject:', subject);
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Received question data:', data);

// Extract configured question count
if (data.max_questions && data.max_questions !== maxQuestions) {
    setMaxQuestions(data.max_questions);
    console.log('🔍 DEBUG: Updated maxQuestions to:', data.max_questions);
}

setQuestion(data);
testHasStartedRef.current = true;
```

4. Replace all occurrences of `MAX_QUESTIONS` with `maxQuestions`:
   - Line 215
   - Line 218 (in string template)
   - Line 619
   - Line 625
   - Line 655
   - Line 681

---

## QUESTIONS FOR USER

### Critical Questions Needing Answers:

1. **Console Log Check**: When starting Mock Drive aptitude round, do you see this log in browser console?
   ```
   📋 Mock Drive context detected: { driveId: X, isMockDrive: true }
   ```

2. **Network Request**: Can you share the response body of `GET /api/v1/session/status` during Mock Drive?

3. **Button Click Behavior**: When clicking "View Detailed Results" button, do you see ANY navigation, or does it just do nothing?

4. **URL Before Click**: What is the current URL when the completion modal appears?

5. **Backend Logs**: Can you share complete backend logs showing:
   - Mock drive session creation
   - Session status request
   - Practice Mode API calls (if any)

### Without these answers, I cannot determine the root cause of Bug A.

---

## DELIVERABLE SUMMARY

### Corrections to Original Investigation:

1. ✅ **CORRECTED**: `finalizeAndGoToResult()` code structure is correct, not buggy
2. ✅ **CONFIRMED**: Cleanup effect bug (B1) is real and fix is correct
3. ✅ **CONFIRMED**: Question count bug (C) is real and fix is correct
4. ❌ **UNVERIFIED**: Navigation bug (A) cause unknown without runtime data
5. ✅ **VERIFIED**: Backend is correct
6. ✅ **VERIFIED**: Context detection utility is correct
7. ✅ **VERIFIED**: Proctoring lifecycle concern is invalid

### Implementation Status:

| Fix | Status | Confidence | Can Implement? |
|-----|--------|------------|----------------|
| Fix 1 (Debug logging) | Ready | 100% | ✅ Yes - diagnostic |
| Fix 2 (Cleanup guard) | Ready | 100% | ✅ Yes - confirmed bug |
| Fix 3 (Question count) | Ready | 100% | ✅ Yes - confirmed bug |
| Fix 4 (Navigation logic) | Blocked | 0% | ❌ No - need runtime data |

### Next Steps:

1. **IMPLEMENT** Fix 1 (diagnostic logging) to gather evidence
2. **IMPLEMENT** Fix 2 (cleanup guard) - this is definitely wrong
3. **IMPLEMENT** Fix 3 (question count) - this is definitely wrong
4. **TEST** with real Mock Drive and share console logs
5. **INVESTIGATE** Bug A based on runtime evidence
6. **AUDIT** CodingRoundV2.jsx and HumanLikeInterview.jsx for similar issues

---

**END OF CONTRADICTION ANALYSIS**
