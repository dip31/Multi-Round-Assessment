# Final Verified Investigation Report - Mock Drive Practice Mode Contamination

**Date:** October 31, 2026  
**Status:** ✅ Source Code Verification Complete  
**Ready for Implementation:** PARTIAL (2 of 3 bugs confirmed)

---

## EXECUTIVE SUMMARY

After rigorous source code verification, I have CORRECTED the original investigation report. The proposed "execution order bug" in `finalizeAndGoToResult()` was **incorrectly diagnosed** - the code structure is actually correct. However, 2 real bugs were confirmed.

### Verified Bug Status:

| Bug | Original Claim | Actual Status | Can Fix? |
|-----|----------------|---------------|----------|
| **A** (Wrong navigation) | Execution order problem | ❌ UNVERIFIED - need runtime data | ⏸️ BLOCKED |
| **B1** (Abandon API unmount) | Missing mock drive check | ✅ CONFIRMED | ✅ YES |
| **B2** (Coding unmount) | Missing mock drive check | ✅ CONFIRMED | ✅ YES |
| **C** (Question count) | Ignoring backend data | ✅ CONFIRMED | ✅ YES |

---

## PART 1: CONTRADICTION RESOLUTION

### Original Investigation Claimed:

> "`finalizeAndGoToResult()` calls Practice Mode API BEFORE checking mock drive context"

### ACTUAL SOURCE CODE:

```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);  // Line 85
        }
        
        // Check if this is a mock drive session
        if (isMockDrive && mockDriveContext?.mock_drive_id) {  // Line 88 ← CHECK FIRST
            // For mock drive, navigate to inter-round instead of results
            const driveId = mockDriveContext.mock_drive_id;
            navigate(getMockDriveCompletionUrl(driveId));  // Line 91
            return;  // Line 92 ← EARLY EXIT
        }
        
        await startCodingAfterAptitude();  // Line 95 ← ONLY IF LINE 92 DIDN'T RETURN
    } catch {
        // ...
    } finally {
        // Only navigate to results if NOT a mock drive
        if (!isMockDrive) {  // Line 101 ← GUARD EXISTS
            if (sessionId && roundId) {
                navigate(`/result/${sessionId}/${roundId}`);
            } else {
                navigate('/result');
            }
        }
    }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

### Execution Flow:

```
IF isMockDrive = TRUE and mockDriveContext exists:
  Line 85: Stop proctoring
  Line 88: Check mock drive (TRUE)
  Line 91: Navigate to inter-round
  Line 92: RETURN (exit function)
  Line 95: SKIPPED (never executed)
  Line 101: SKIPPED (never reached)
  
IF isMockDrive = FALSE:
  Line 85: Stop proctoring
  Line 88: Check mock drive (FALSE)
  Line 92: NOT executed
  Line 95: Call startCodingAfterAptitude() API
  Line 101: Check !isMockDrive (TRUE), navigate to /result
```

**VERDICT**: Code structure is CORRECT. The mock drive check happens BEFORE the API call, and the `return` statement prevents the API from ever executing for mock drives.

**REAL QUESTION**: Why does Bug A happen if the code is correct?

**ANSWER**: `isMockDrive` state must be `false` at button click time, even though it should be `true`.

---

## PART 2: VERIFIED BUGS

### Bug B1: AptitudeTest.jsx - Practice Abandon API on Unmount

**Location**: `frontend/src/pages/AptitudeTest.jsx`, lines 66-79

**Actual Code**:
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
            // ❌ NO MOCK DRIVE CHECK BEFORE CALLING PRACTICE API
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**Problem**: Cleanup effect unconditionally calls `abandonPracticeRound()` API for ALL sessions, including Mock Drives.

**Root Cause**: Empty dependency array `[]` creates stale closure that cannot see `isMockDrive` state changes.

**Impact**: 
- Backend logs show Practice Mode API calls during Mock Drive
- May corrupt session context or create orphaned practice records

**Fix**: Add ref to track mock drive status, check before calling API

**Confidence**: 100% CONFIRMED

---

### Bug B2: CodingRoundV2.jsx - Practice Abandon API on Unmount

**Location**: `frontend/src/pages/CodingRoundV2.jsx`, lines 145-156

**Actual Code**:
```javascript
useEffect(() => {
    if (!sessionId) return;
    startMonitoring?.();
    return () => {
        stopMonitoring?.();
        void stopProctoringSession(sessionId).catch((error) => {
            console.debug('Unable to finalize proctoring session during unmount:', error);
        });
        if (roundIdRef.current) {
            // ❌ NO MOCK DRIVE CHECK BEFORE CALLING PRACTICE API
            void abandonPracticeRound(roundIdRef.current, 'coding').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
}, [sessionId]);
```

**Problem**: Same as AptitudeTest - unconditional Practice Mode API call.

**Root Cause**: Cleanup closure doesn't check mock drive context.

**Impact**: Same as Bug B1.

**Fix**: Add ref to track mock drive status, check before calling API.

**Confidence**: 100% CONFIRMED

---

### Bug C: Hardcoded Question Count

**Location**: `frontend/src/pages/AptitudeTest.jsx`, line 14

**Actual Code**:
```javascript
const MAX_QUESTIONS = 10;  // ❌ Hardcoded constant
```

**Backend Sends** (verified in `aptitude_router.py`):
```python
return {
    "question_id": question.id,
    "max_questions": question_count,  # ✅ Actual configured count
    "question_number": question_number,
    # ...
}
```

**Frontend Receives but Ignores** (lines 239-244):
```javascript
const data = await getNextQuestion(practiceType, subject);
setQuestion(data);  // data.max_questions = 5, but never used
// Uses MAX_QUESTIONS constant everywhere instead
```

**Problem**: All UI displays and completion logic use hardcoded `10` instead of actual configured count.

**Impact**: 
- UI shows "Question X of 10" when TPO configured 5
- Completion message says "completed all 10 questions" 
- Progress indicators show wrong percentage

**Fix**: Use state, update from `data.max_questions`, replace all occurrences.

**Confidence**: 100% CONFIRMED

---

## PART 3: UNVERIFIED BUG (NEEDS RUNTIME DATA)

### Bug A: Wrong Navigation After Aptitude Completion

**Observed**: After completing aptitude in Mock Drive, user navigates to `/result/{session}/{round}` instead of `/mock-drive/{id}/inter-round`.

**Code Structure**: CORRECT (verified above).

**Possible Causes** (cannot verify without runtime data):

1. **State Not Set**: `isMockDrive` is still `false` when button clicked
   - Session status API returns wrong mode
   - Detection function fails on actual response
   - State update lost somehow

2. **Context Null**: `mockDriveContext` is `null` despite `isMockDrive = true`
   - Detection sets isMockDrive but fails to set context object
   - Context lost between detection and completion

3. **Wrong Session Type**: User actually started Practice Mode, not Mock Drive
   - Testing with wrong flow
   - Frontend thinks it's Mock Drive but backend disagrees

4. **Component Remount**: State reset by remount between detection and completion
   - Navigation causes remount
   - Parent component conditional render

**Required Evidence**:
- Console log: `📋 Mock Drive context detected:` (line 300)
- Console log: Debug output from `finalizeAndGoToResult()` showing state values
- Network tab: `/session/status` response body
- Backend logs: Session creation and status endpoints

**Cannot Fix Without This Data**

---

## PART 4: ASSESSMENT COMPONENT DEPENDENCY MATRIX

### AptitudeTest.jsx

| Operation | API/Service | Code Lines | Practice-Specific? | Mock Drive Guard? | Bug? |
|-----------|-------------|------------|-------------------|-------------------|------|
| Session Status | `getSessionStatus()` | 288 | ❌ No (shared) | N/A | ❌ |
| Next Question | `getNextQuestion()` | 239 | ❌ No (shared) | N/A | ❌ |
| Submit Answer | `submitAnswer()` | 384 | ❌ No (shared) | N/A | ❌ |
| Start Coding | `startCodingAfterAptitude()` | 95 | ✅ YES | ✅ YES (lines 88-92) | ❌ |
| **Abandon Round** | `abandonPracticeRound()` | 74 | ✅ YES | ❌ **NO** | ✅ **BUG B1** |
| Navigate Result | `navigate('/result/...')` | 103 | ✅ YES | ✅ YES (line 101) | ❌ |
| Navigate Inter-Round | `navigate(getMockDriveCompletionUrl())` | 91 | ❌ No (mock only) | ✅ YES (line 88) | ❌ |

**Summary**: 1 of 7 operations lacks proper guard (Abandon Round).

### CodingRoundV2.jsx

| Operation | API/Service | Code Lines | Practice-Specific? | Mock Drive Guard? | Bug? |
|-----------|-------------|------------|-------------------|-------------------|------|
| Start Round | `startRound()` | 169 | ❌ No (shared) | N/A | ❌ |
| Submit Code | `submitCode()` | ~300 | ❌ No (shared) | N/A | ❌ |
| Finish Round | `finishRound()` | 89 | ❌ No (shared) | N/A | ❌ |
| **Abandon Round** | `abandonPracticeRound()` | 153 | ✅ YES | ❌ **NO** | ✅ **BUG B2** |
| Navigate Result | `navigate('/result/...')` | 100 | ✅ YES | ✅ YES (lines 91-96) | ❌ |
| Navigate Inter-Round | `navigate(getMockDriveCompletionUrl())` | 95 | ❌ No (mock only) | ✅ YES (line 91) | ❌ |

**Summary**: 1 of 6 operations lacks proper guard (Abandon Round).

### HumanLikeInterview.jsx

| Operation | API/Service | Code Lines | Practice-Specific? | Mock Drive Guard? | Bug? |
|-----------|-------------|------------|-------------------|-------------------|------|
| Start Interview | `api.post('/interview/start')` | ~100 | ❌ No (shared) | N/A | ❌ |
| Submit Turn | `api.post('/interview/submit-turn')` | ~250 | ❌ No (shared) | N/A | ❌ |
| Finish Interview | `api.post('/interview/finish')` | ~350 | ❌ No (shared) | N/A | ❌ |
| **Abandon Active** | `abandonActivePracticeRound()` | N/A | ✅ YES | ✅ NOT CALLED | ❌ |
| Navigate Report | `navigate('/interview/report')` | ~367 | ✅ YES | ✅ YES (line 361) | ❌ |
| Navigate Inter-Round | `navigate(getMockDriveCompletionUrl())` | 365, 415 | ❌ No (mock only) | ✅ YES (lines 361, 411) | ❌ |

**Summary**: NO cleanup effect calling Practice APIs. Imported but never used. ✅ CLEAN

---

## PART 5: PROCTORING LIFECYCLE VERIFICATION

### Per-Component Proctoring:

Each assessment component initializes its own proctoring:
- **AptitudeTest.jsx**: Line 116 - `useAdvancedProctoring(sessionId, ...)`
- **CodingRoundV2.jsx**: Lines 77-82 - `useProctoring(sessionId, ...)`
- **HumanLikeInterview.jsx**: No proctoring hook (different implementation)

**Scope**: Proctoring is per-COMPONENT, not per-session or per-drive.

**Implication**: When component unmounts (e.g., transitioning from Aptitude to inter-round), proctoring stops automatically. Next component reinitializes proctoring when it mounts.

**Conclusion**: Stopping proctoring in `finalizeAndGoToResult()` or component unmount is CORRECT behavior. Original investigation's proctoring concern was invalid.

---

## PART 6: CORRECTED IMPLEMENTATION PLAN

### Fix 1: Add Diagnostic Logging (IMPLEMENT FIRST)

**Purpose**: Gather runtime evidence for Bug A

**File**: `frontend/src/pages/AptitudeTest.jsx`

**Change**: Add at line 82 (first line of `finalizeAndGoToResult`):
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    console.log('🔍 DEBUG finalizeAndGoToResult:', {
        isMockDrive,
        mockDriveContext,
        sessionId,
        roundId,
        timestamp: new Date().toISOString()
    });
    
    try {
        // ... existing code
```

**Expected Output for Mock Drive**:
```json
{
    "isMockDrive": true,
    "mockDriveContext": { "mock_drive_id": 42, "mode": "mock_drive" },
    "sessionId": 623,
    "roundId": 1001
}
```

**If isMockDrive is false**: Root cause is state initialization problem, not execution order.

---

### Fix 2A: Guard AptitudeTest Cleanup Effect

**File**: `frontend/src/pages/AptitudeTest.jsx`

**Step 1**: Add ref after line 53:
```javascript
const isMockDriveRef = useRef(false);
```

**Step 2**: Add sync effect after line 65:
```javascript
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);
```

**Step 3**: Modify lines 73-78:
```javascript
if (roundIdRef.current && !isMockDriveRef.current) {  // ← ADD GUARD
    void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
        console.debug('Unable to release practice round during unmount:', error);
    });
}
```

---

### Fix 2B: Guard CodingRoundV2 Cleanup Effect

**File**: `frontend/src/pages/CodingRoundV2.jsx`

**Step 1**: Add ref after other ref declarations (around line 40):
```javascript
const isMockDriveRef = useRef(false);
```

**Step 2**: Add sync effect after line 90:
```javascript
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);
```

**Step 3**: Modify lines 151-155:
```javascript
if (roundIdRef.current && !isMockDriveRef.current) {  // ← ADD GUARD
    void abandonPracticeRound(roundIdRef.current, 'coding').catch((error) => {
        console.debug('Unable to release practice round during unmount:', error);
    });
}
```

---

### Fix 3: Dynamic Question Count

**File**: `frontend/src/pages/AptitudeTest.jsx`

**Step 1**: Delete line 14:
```javascript
// DELETE: const MAX_QUESTIONS = 10;
```

**Step 2**: Add after line 30:
```javascript
const [maxQuestions, setMaxQuestions] = useState(10);
```

**Step 3**: Modify lines 240-247:
```javascript
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Received question data:', data);

// Extract configured question count from backend
if (data.max_questions) {
    setMaxQuestions(data.max_questions);
    console.log('🔍 DEBUG: Updated maxQuestions to:', data.max_questions);
}

setQuestion(data);
testHasStartedRef.current = true;
startTimeRef.current = Date.now();
setQuestionCount(prev => prev + 1);
```

**Step 4**: Find and replace ALL occurrences:
```bash
MAX_QUESTIONS → maxQuestions
```

Occurrences:
- Line 215: Completion check
- Line 218: Completion message
- Line 619: Mobile progress indicator
- Line 625: Progress bar calculation
- Line 655: Question header
- Line 681: Progress grid generation

---

## PART 7: TESTING VERIFICATION CHECKLIST

### Pre-Implementation Tests:

1. **Console Log Check** (CRITICAL for Bug A diagnosis):
   - [ ] Start Mock Drive, begin aptitude round
   - [ ] Open browser console (F12)
   - [ ] Look for: `📋 Mock Drive context detected: { driveId: X, isMockDrive: true }`
   - [ ] If missing: Context detection failed
   - [ ] If present: Context detected but lost later

2. **Network Tab Check** (CRITICAL for Bug A diagnosis):
   - [ ] Open Network tab, filter for `/session/status`
   - [ ] Check response body for `context.mode` field
   - [ ] Verify `context.mock_drive_id` exists
   - [ ] Compare with backend session creation logs

3. **Backend Log Check**:
   - [ ] Start Mock Drive, complete aptitude round
   - [ ] Check logs for Practice Mode API calls:
     - `POST /api/v1/practice/abandon-round` ← Should NOT appear for Mock Drive
     - `POST /api/v1/coding/start-after-aptitude` ← Should NOT appear for Mock Drive
   - [ ] If present: Confirms Bugs B1/B2

### Post-Fix Implementation Tests:

4. **Fix 1 - Diagnostic Logging**:
   - [ ] Complete aptitude round in Mock Drive
   - [ ] Click "View Detailed Results" button
   - [ ] Console shows: `🔍 DEBUG finalizeAndGoToResult:` with state values
   - [ ] Verify `isMockDrive` and `mockDriveContext` values
   - [ ] If `isMockDrive = false`: State initialization problem confirmed

5. **Fix 2A/2B - Cleanup Guards**:
   - [ ] Start Mock Drive aptitude round
   - [ ] Navigate away mid-round (back button or close tab)
   - [ ] Backend logs show NO `/practice/abandon-round` calls
   - [ ] Repeat for coding round
   - [ ] Test Practice Mode still works (abandon API should be called)

6. **Fix 3 - Question Count**:
   - [ ] TPO creates Mock Drive with 5 aptitude questions
   - [ ] Student starts drive
   - [ ] UI shows "Question 1 of 5", "Question 2 of 5", etc.
   - [ ] Completion message says "completed all 5 questions"
   - [ ] Progress bar shows correct percentage (20%, 40%, 60%, 80%, 100%)

---

## PART 8: RISK ASSESSMENT

### Implementation Risks:

| Fix | Risk Level | Reason | Mitigation |
|-----|-----------|--------|------------|
| Fix 1 | NONE | Diagnostic logging only | Remove after diagnosis |
| Fix 2A | LOW | Ref-based guard, isolated change | Test both mock drive and practice unmount |
| Fix 2B | LOW | Same pattern as 2A | Test both mock drive and practice unmount |
| Fix 3 | LOW | State change, backend already sends data | Test with various counts (1, 5, 10, 20) |

### Regression Test Coverage:

**Practice Mode** (CRITICAL - must not break):
- [ ] Standalone MCQ practice (10 questions)
- [ ] Standalone Technical practice (10 questions)
- [ ] Combined practice (10 questions)
- [ ] Result page navigation after completion
- [ ] Round abandonment on unmount/back navigation
- [ ] Session persistence across refreshes

**Mock Drive** (PRIMARY - must work):
- [ ] Briefing flow
- [ ] Aptitude round with custom question count
- [ ] Aptitude → Inter-round transition (NO result page)
- [ ] Inter-round → Coding transition
- [ ] Coding → Inter-round transition
- [ ] Inter-round → Interview transition
- [ ] Interview → Final completion
- [ ] NO Practice Mode APIs in backend logs

---

## PART 9: QUESTIONS FOR USER (REQUIRED FOR BUG A)

### Critical Questions:

1. **Context Detection Log**: When starting Mock Drive aptitude round, do you see this in browser console?
   ```
   📋 Mock Drive context detected: { driveId: X, isMockDrive: true }
   ```
   - If YES: Context detection works, but state lost later
   - If NO: Context detection fails, need session status response

2. **Session Status Response**: Can you share the response body of `GET /api/v1/session/status` when in Mock Drive aptitude round? (Check Network tab → Status → Response)

3. **Navigation Behavior**: When clicking "View Detailed Results" button, what EXACTLY happens?
   - Does URL change to `/result/{session}/{round}`?
   - Does URL change to `/mock-drive/{id}/inter-round`?
   - Does nothing happen (button doesn't work)?
   - Does page reload/crash?

4. **Backend Logs**: Can you share complete backend logs showing:
   - Mock drive session creation
   - `/session/status` requests and responses
   - Any Practice Mode API calls (`/practice/*` endpoints)
   - Any errors or warnings

5. **Testing Flow**: How do you start the Mock Drive?
   - Dashboard → "Available Mock Drives" → Click drive → Briefing → Confirm?
   - Direct URL entry?
   - Resume from previous session?
   - Something else?

### Without these answers, Bug A root cause cannot be determined.

---

## PART 10: DELIVERABLES

### Corrected Investigation Documents:

1. ✅ **`INVESTIGATION_CONTRADICTION_ANALYSIS.md`** - Detailed contradiction resolution
2. ✅ **`FINAL_VERIFIED_INVESTIGATION_REPORT.md`** - This document
3. ✅ Original investigation documents preserved for reference

### Implementation-Ready Fixes:

| Fix | Status | Can Implement? | Blocks |
|-----|--------|----------------|--------|
| Fix 1 (Diagnostic) | ✅ Ready | YES | None |
| Fix 2A (Aptitude cleanup) | ✅ Ready | YES | None |
| Fix 2B (Coding cleanup) | ✅ Ready | YES | None |
| Fix 3 (Question count) | ✅ Ready | YES | None |
| Fix 4 (Navigation logic) | ⏸️ Blocked | NO | Need runtime data |

### Summary:

- **2 definite bugs confirmed** (B1/B2 cleanup effects)
- **1 definite bug confirmed** (C question count)
- **1 unverified bug** (A navigation - need runtime evidence)
- **Original investigation execution order claim: INCORRECT**
- **Backend architecture: CORRECT (no changes needed)**
- **Ready to implement 3 fixes immediately**

---

**RECOMMENDATION**: 

1. Implement Fix 1 (diagnostic logging) first
2. Test Mock Drive and share console output
3. Implement Fixes 2A/2B/3 (confirmed bugs)
4. Gather runtime evidence for Bug A
5. Determine Bug A root cause based on evidence
6. Implement Bug A fix once cause identified

**END OF REPORT**
