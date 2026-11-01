# Mock Drive Practice Mode Investigation - Summary

**Date:** October 31, 2026  
**Status:** ✅ Investigation Complete - Root Causes Identified

---

## Executive Summary

Identified 3 critical bugs where Mock Drive sessions incorrectly invoke Practice Mode APIs and UI flows. All bugs stem from incomplete context detection and hardcoded constants in frontend assessment components.

### Bugs Identified

1. **Bug A**: After aptitude completion, redirects to Practice Mode result page `/result/{session}/{round}` instead of `/mock-drive/{id}/inter-round`
2. **Bug B**: Practice Mode APIs called during Mock Drive:
   - `POST /api/v1/practice/abandon-round` (unmount cleanup)
   - `POST /api/v1/coding/start-after-aptitude` (before navigation)
3. **Bug C**: UI shows "10 questions" when TPO configured 5

---

## Root Causes

### Bug A: Wrong Navigation After Aptitude

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINES 81-106**: `finalizeAndGoToResult()` function

**PROBLEM**: Function executes in wrong order:
```javascript
const finalizeAndGoToResult = useCallback(async () => {
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);
        }
        
        // Mock drive check happens HERE (line 88)
        if (isMockDrive && mockDriveContext?.mock_drive_id) {
            navigate(getMockDriveCompletionUrl(driveId));
            return;  // Returns from try block, NOT function
        }
        
        // ❌ This Practice Mode API runs BEFORE the check above!
        await startCodingAfterAptitude();  // Line 96
    } catch {
        // ...
    } finally {
        // ❌ This always executes, even after return in try block
        if (!isMockDrive) {
            navigate(`/result/${sessionId}/${roundId}`);  // Line 104
        }
    }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**EXECUTION ORDER** (Wrong):
1. Stop proctoring ✅
2. Call `startCodingAfterAptitude()` ❌ (Practice Mode API!)
3. Check mock drive context ❓ (too late!)
4. Navigate to inter-round ✅
5. Finally block executes ❌
6. Navigate to `/result` ❌

**SHOULD BE**:
1. Check mock drive context FIRST ✅
2. If mock drive: skip ALL Practice Mode logic ✅
3. If practice: run Practice Mode APIs, then navigate ✅

**FIX**: Move mock drive check to FIRST line, before ANY async calls.

---

### Bug B1: Practice Mode Abandon API on Unmount

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINES 66-79**: Cleanup effect

**PROBLEM**: Unconditionally calls Practice Mode API on unmount:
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
            // ❌ NO mock drive check before calling Practice Mode API!
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**FIX**: Add mock drive ref and check before calling `abandonPracticeRound()`.

---

### Bug C: Hardcoded Question Count

**FILE**: `frontend/src/pages/AptitudeTest.jsx`

**LINE 14**: Hardcoded constant
```javascript
const MAX_QUESTIONS = 10;  // ❌ Ignores backend configuration
```

**PROBLEM**: Frontend ignores `max_questions` from backend response:

Backend sends:
```json
{
    "question_id": 123,
    "max_questions": 5,  // ✅ Actual config from blueprint
    "question_number": 1
}
```

Frontend ignores it:
```javascript
const data = await getNextQuestion(practiceType, subject);
setQuestion(data);  // data.max_questions = 5, but not used
// Uses MAX_QUESTIONS constant everywhere instead
```

**FIX**: Use `useState` for maxQuestions, update from `data.max_questions`.

---

## Proposed Fixes

### Fix 1: Reorder finalizeAndGoToResult Logic

```javascript
const finalizeAndGoToResult = useCallback(async () => {
    // CRITICAL: Check mock drive FIRST, before ANY API calls
    if (isMockDrive && mockDriveContext?.mock_drive_id) {
        try {
            stopMonitoringRef.current?.();
            if (sessionId) {
                await stopProctoringSession(sessionId);
            }
        } catch (error) {
            console.error('Error stopping proctoring:', error);
        }
        
        // Navigate to inter-round
        const driveId = mockDriveContext.mock_drive_id;
        navigate(getMockDriveCompletionUrl(driveId));
        return; // Early exit - no Practice APIs
    }
    
    // PRACTICE MODE ONLY below this point
    try {
        stopMonitoringRef.current?.();
        if (sessionId) {
            await stopProctoringSession(sessionId);
        }
        await startCodingAfterAptitude();
    } catch {
        // ...
    } finally {
        // Navigate to practice result
        if (sessionId && roundId) {
            navigate(`/result/${sessionId}/${roundId}`);
        } else {
            navigate('/result');
        }
    }
}, [navigate, sessionId, roundId, isMockDrive, mockDriveContext]);
```

**IMPACT**: Fixes Bug A and Bug B2

---

### Fix 2: Guard Cleanup Effect

```javascript
// Add ref to track mock drive status
const isMockDriveRef = useRef(false);

// Update ref when state changes
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);

// Cleanup with guard
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(sessionIdRef.current).catch((error) => {
                console.debug('Unable to finalize proctoring session during unmount:', error);
            });
        }
        
        // ONLY call Practice Mode API if NOT mock drive
        if (roundIdRef.current && !isMockDriveRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

**IMPACT**: Fixes Bug B1

---

### Fix 3: Dynamic Question Count

```javascript
// Replace hardcoded constant with state
const [maxQuestions, setMaxQuestions] = useState(10);

// Update from backend response
const data = await getNextQuestion(practiceType, subject);
setQuestion(data);

if (data.max_questions) {
    setMaxQuestions(data.max_questions);
}

// Use maxQuestions everywhere instead of MAX_QUESTIONS
if (questionCountRef.current >= maxQuestions) {
    setTestFinished({
        reason: 'completed',
        message: `You have completed all ${maxQuestions} questions in this round.`
    });
}
```

**IMPACT**: Fixes Bug C

---

## Backend Architecture Review

**VERDICT**: ✅ Backend is CORRECT

- `start_mock_drive_session()` creates proper `AssessmentContext` with `mode="mock_drive"`
- Session status API returns correct context with mock_drive_id
- Aptitude router sends correct `max_questions` in question response
- Blueprint configuration properly enforced

**ALL BUGS ARE FRONTEND-ONLY**

---

## Testing Strategy

### Test Case 1: Mock Drive Aptitude
1. TPO creates drive with 5 questions
2. Student completes 5 questions
3. **Verify**: UI shows "Question X of 5"
4. **Verify**: Completion navigates to `/mock-drive/{id}/inter-round`
5. **Verify**: NO Practice Mode APIs in backend logs

### Test Case 2: Practice Mode
1. Student starts standalone MCQ practice
2. Completes 10 questions
3. **Verify**: UI shows "Question X of 10"
4. **Verify**: Completion navigates to `/result/{session}/{round}`
5. **Verify**: Practice Mode APIs called correctly

---

## Implementation Priority

### Phase 1: Critical Fixes (2 hours)
- Apply Fix 1 (reorder logic)
- Apply Fix 2 (cleanup guard)
- Test manually with Mock Drive

### Phase 2: UX Fix (1 hour)
- Apply Fix 3 (dynamic count)
- Test with various counts

### Phase 3: Component Audit (3 hours)
- Analyze CodingRoundV2.jsx
- Analyze HumanLikeInterview.jsx
- Apply equivalent fixes

**TOTAL**: 6 hours

---

## Conclusion

All bugs traced to frontend logic errors:
1. Wrong execution order (API before context check)
2. Missing context guards (cleanup without check)
3. Ignoring backend data (hardcoded constants)

**Backend requires NO changes.**  
**Fixes are straightforward and low-risk.**  
**Ready for implementation approval.**
