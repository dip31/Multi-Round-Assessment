# Mock Drive Fixes - Implementation Checklist

**IMPORTANT**: This is an INVESTIGATION-ONLY document. DO NOT implement these changes without explicit user approval.

---

## Fix 1: AptitudeTest.jsx - Reorder finalizeAndGoToResult

**Location**: `frontend/src/pages/AptitudeTest.jsx`, lines 81-106

**Current Problem**: Practice Mode API called before mock drive check

**Change**: Replace entire `finalizeAndGoToResult` function with:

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
        
        // For mock drive, navigate to inter-round instead of results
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
    } catch {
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

---

## Fix 2: AptitudeTest.jsx - Guard Cleanup Effect

**Location**: `frontend/src/pages/AptitudeTest.jsx`, lines 50-79

**Current Problem**: Unconditionally calls Practice Mode abandon API on unmount

**Changes**:

1. **ADD** after line 49 (after other ref declarations):
```javascript
// Track mock drive status in ref for cleanup closure
const isMockDriveRef = useRef(false);
```

2. **ADD** after line 65 (after other tracking effects):
```javascript
// Keep mock drive ref synchronized with state
useEffect(() => {
    isMockDriveRef.current = isMockDrive;
}, [isMockDrive]);
```

3. **MODIFY** lines 66-79 - Change cleanup effect to:
```javascript
useEffect(() => {
    return () => {
        stopMonitoringRef.current?.();
        if (sessionIdRef.current) {
            void stopProctoringSession(sessionIdRef.current).catch((error) => {
                console.debug('Unable to finalize proctoring session during unmount:', error);
            });
        }
        
        // ONLY call Practice Mode abandon API if NOT a mock drive
        if (roundIdRef.current && !isMockDriveRef.current) {
            void abandonPracticeRound(roundIdRef.current, 'aptitude').catch((error) => {
                console.debug('Unable to release practice round during unmount:', error);
            });
        }
    };
}, []);
```

---

## Fix 3: AptitudeTest.jsx - Dynamic Question Count

**Location**: `frontend/src/pages/AptitudeTest.jsx`, multiple locations

**Current Problem**: Hardcoded MAX_QUESTIONS = 10 ignores backend configuration

**Changes**:

1. **REMOVE** line 14:
```javascript
const MAX_QUESTIONS = 10;  // DELETE THIS LINE
```

2. **ADD** after line 30 (with other useState declarations):
```javascript
const [maxQuestions, setMaxQuestions] = useState(10); // Default fallback
```

3. **MODIFY** lines 240-245 - Update question data handler:
```javascript
console.log('🔍 DEBUG: Calling getNextQuestion with practiceType:', practiceType, 'subject:', subject);
const data = await getNextQuestion(practiceType, subject);
console.log('🔍 DEBUG: Received question data:', data);
setQuestion(data);

// Extract configured question count from backend response
if (data.max_questions) {
    setMaxQuestions(data.max_questions);
    console.log('🔍 DEBUG: Set maxQuestions to:', data.max_questions);
}

testHasStartedRef.current = true;
startTimeRef.current = Date.now();
```

4. **REPLACE ALL** occurrences of `MAX_QUESTIONS` with `maxQuestions`:
   - Line 215: `if (questionCountRef.current >= maxQuestions) {`
   - Line 218: `message: \`You have completed all ${maxQuestions} questions in this round. Click below to review your results.\``
   - Line 619: `<span>Question {displayCount} of {maxQuestions}</span>`
   - Line 625: `style={{ width: \`\${(displayCount / maxQuestions) * 100}%\` }}`
   - Line 655: `Question {displayCount} of {maxQuestions}`
   - Line 681: `{Array.from({ length: maxQuestions }).map((_, i) => {`

---

## Verification Steps

### After Applying Fixes

1. **Start Mock Drive with 5 Questions**
   - [ ] UI shows "Question 1 of 5", "Question 2 of 5", etc.
   - [ ] Completion message says "completed all 5 questions"
   - [ ] Clicking "View Results" navigates to `/mock-drive/{id}/inter-round`
   - [ ] Backend logs show NO `/practice/abandon-round` calls
   - [ ] Backend logs show NO `/coding/start-after-aptitude` calls

2. **Start Practice Mode**
   - [ ] UI shows "Question 1 of 10", "Question 2 of 10", etc.
   - [ ] Completion message says "completed all 10 questions"
   - [ ] Clicking "View Results" navigates to `/result/{session}/{round}`
   - [ ] Backend logs show `/coding/start-after-aptitude` call
   - [ ] Result page displays correctly

3. **Component Unmount During Mock Drive**
   - [ ] Close browser tab mid-session
   - [ ] Backend logs show NO `/practice/abandon-round` calls
   - [ ] Resume session works correctly

4. **Component Unmount During Practice**
   - [ ] Close browser tab mid-session
   - [ ] Backend logs show `/practice/abandon-round` call
   - [ ] Can start new practice session

---

## Additional Files to Check

After verifying fixes in AptitudeTest.jsx, analyze these files for similar issues:

1. **frontend/src/pages/CodingRoundV2.jsx**
   - Check for similar `finalizeAndGoToResult` pattern
   - Check for cleanup effect calling Practice APIs
   - Check for hardcoded constants

2. **frontend/src/pages/HumanLikeInterview.jsx**
   - Check for similar completion handling
   - Check for cleanup effect calling Practice APIs
   - Check for hardcoded configurations

---

## Risk Assessment

| Fix | Risk Level | Reason |
|-----|-----------|--------|
| Fix 1 | LOW | Logic reordering only, no new APIs |
| Fix 2 | MEDIUM | Changes cleanup behavior, test thoroughly |
| Fix 3 | LOW | State management, backend already sends data |

---

## Rollback Plan

If issues occur after deployment:

1. **Git revert** the commit containing these changes
2. **Emergency fix**: Comment out the mock drive context checks (lines 88-94 in old code) to restore Practice Mode behavior
3. **Investigation**: Check browser console for errors, verify session status API response

---

**END OF CHECKLIST**
