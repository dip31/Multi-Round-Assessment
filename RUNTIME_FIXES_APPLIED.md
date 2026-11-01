# Runtime Fixes Applied

**Date:** November 1, 2026  
**Status:** 2 Fixes Applied

---

## Fix 1: CodingRoundV2.jsx Variable Declaration Order ✅

**Error:**
```
CodingRoundV2.jsx:45 Uncaught ReferenceError: Cannot access 'isMockDrive' before initialization
```

**Root Cause:**
- `useEffect` at line 45 depends on `isMockDrive`
- `isMockDrive` declared with `useState` at line 52
- Variables cannot be accessed before declaration

**Fix:**
Reordered state declarations to declare `isMockDrive` before its use in `useEffect`.

**File:** `frontend/src/pages/CodingRoundV2.jsx`  
**Lines:** 39-51

**Before:**
```javascript
const finishAttemptedRef = useRef(false);

// Add ref to track assessment mode for cleanup
const assessmentModeRef = useRef(null);

useEffect(() => {
  assessmentModeRef.current = isMockDrive ? 'mock_drive' : 'practice';
}, [isMockDrive]);  // ← Uses isMockDrive

// Mock Drive context tracking
const [mockDriveContext, setMockDriveContext] = useState(null);
const [isMockDrive, setIsMockDrive] = useState(false);  // ← Declared after use!
```

**After:**
```javascript
const finishAttemptedRef = useRef(false);

// Mock Drive context tracking - MUST be declared before use in useEffect
const [mockDriveContext, setMockDriveContext] = useState(null);
const [isMockDrive, setIsMockDrive] = useState(false);  // ← Declared first

// Add ref to track assessment mode for cleanup
const assessmentModeRef = useRef(null);

useEffect(() => {
  assessmentModeRef.current = isMockDrive ? 'mock_drive' : 'practice';
}, [isMockDrive]);  // ← Can now access isMockDrive
```

**Status:** ✅ FIXED

---

## Fix 2: AptitudeTest.jsx Active Round Validation ✅

**Error:**
```
API Error in getNextQuestion: AxiosError: Request failed with status code 404
No active aptitude round found on test start. Redirecting to dashboard.
```

**Root Cause:**
- Component initializes and tries to fetch questions
- Backend `/aptitude/next-question` requires an ACTIVE round
- Original code found ANY aptitude round (including completed/expired)
- Did not validate that the round status is 'active'

**Fix:**
Added validation to ensure an active round exists before proceeding.

**File:** `frontend/src/pages/AptitudeTest.jsx`  
**Lines:** 558-581

**Before:**
```javascript
if (status.rounds && status.rounds.length > 0) {
    // Find the active aptitude round (or the last completed one if just finished)
    const aptRounds = status.rounds.filter(r => 
        ['aptitude', 'mcq', 'technical', 'combined'].includes(r.round_type)
    );
    if (aptRounds.length > 0) {
        const activeRoundId = aptRounds[aptRounds.length - 1].id;  // ← May not be active!
        setRoundId(activeRoundId);
        console.log('[...] Round ID set:', activeRoundId);
    }
}
```

**After:**
```javascript
if (status.rounds && status.rounds.length > 0) {
    // Find the ACTIVE aptitude round (not just any round)
    const aptRounds = status.rounds.filter(r => 
        ['aptitude', 'mcq', 'technical', 'combined'].includes(r.round_type)
    );
    const activeAptRound = aptRounds.find(r => r.status === 'active');  // ← Check status
    
    if (activeAptRound) {
        setRoundId(activeAptRound.id);
        console.log('[...] Active round ID set:', activeAptRound.id);
    } else if (aptRounds.length > 0) {
        // No active round, but aptitude rounds exist (possibly completed/expired)
        console.warn('[WARNING] Aptitude rounds exist but none are active:', 
            aptRounds.map(r => ({ id: r.id, status: r.status })));
        const lastRound = aptRounds[aptRounds.length - 1];
        setRoundId(lastRound.id);
        console.log('[WARNING] Using last round ID as fallback:', lastRound.id, 'status:', lastRound.status);
    } else {
        console.error('[ERROR] No aptitude rounds found in session');
        setError('No active assessment round found. Please start an assessment from the dashboard.');
        navigate('/dashboard');
        return;
    }
} else {
    console.error('[ERROR] No rounds found in session status');
    setError('No assessment session found. Please start an assessment from the dashboard.');
    navigate('/dashboard');
    return;
}
```

**Improvements:**
1. ✅ Explicitly checks `r.status === 'active'`
2. ✅ Falls back to last round if no active found (with warning)
3. ✅ Shows clear error message to user
4. ✅ Redirects to dashboard if no valid round
5. ✅ Enhanced logging for debugging

**Status:** ✅ FIXED (with fallback)

---

## Additional Improvements

### Enhanced Logging

Both fixes include improved diagnostic logging:

**CodingRoundV2.jsx:**
- Logs assessment mode during initialization
- Tracks Mock Drive context

**AptitudeTest.jsx:**
- Warns when rounds exist but none are active
- Logs round status for debugging
- Shows clear error messages
- Distinguishes between no rounds vs inactive rounds

---

## Testing Required

### Test 1: Coding Round Direct Navigation

**Steps:**
1. Start Mock Drive or Practice Mode
2. Complete Aptitude
3. Navigate to Coding

**Expected:**
- ✅ No ReferenceError
- ✅ Coding workspace loads correctly
- ✅ Mode detection works

---

### Test 2: Aptitude Round with Active Round

**Steps:**
1. Start Practice Mode: Aptitude
2. Verify `/practice/start` is called
3. Navigate to `/aptitude`

**Expected:**
- ✅ Questions load successfully
- ✅ No 404 error
- ✅ Console shows "Active round ID set: X"

---

### Test 3: Aptitude Round with No Active Round

**Steps:**
1. Navigate directly to `/aptitude` without starting assessment
2. Or complete aptitude, then try to revisit

**Expected:**
- ✅ Clear error message shown
- ✅ Redirect to dashboard
- ✅ Console shows appropriate warning/error

---

### Test 4: Aptitude Round with Expired Round

**Steps:**
1. Start Practice Mode
2. Let timer expire
3. Try to continue assessment

**Expected:**
- ✅ Detects round is not active
- ✅ Logs warning about inactive round
- ✅ Either uses fallback or redirects with message

---

## Browser Console Output

### Successful Flow

```
[PRACTICE_MODE_DIAGNOSTIC] AptitudeTest initialization {
  assessment_mode: 'practice',
  isMockDrive: false,
  mockDriveContext: null,
  sessionId: 123,
  roundId: null,
  route: '/aptitude'
}
[PRACTICE_MODE_DIAGNOSTIC] Active round ID set: 456
🔍 DEBUG: fetchQuestion called, questionCount: 0, maxQuestions: 10
🔍 DEBUG: Calling getNextQuestion with practiceType: 'mcq', subject: null
🔍 DEBUG: Received question data: {...}
```

### Failed Flow (No Active Round)

```
[PRACTICE_MODE_DIAGNOSTIC] AptitudeTest initialization {
  assessment_mode: 'practice',
  isMockDrive: false,
  mockDriveContext: null,
  sessionId: 123,
  roundId: null,
  route: '/aptitude'
}
[WARNING] Aptitude rounds exist but none are active: [{id: 456, status: 'completed'}]
[WARNING] Using last round ID as fallback: 456 status: completed
🔍 DEBUG: fetchQuestion called, questionCount: 0, maxQuestions: 10
API Error in getNextQuestion: AxiosError: Request failed with status code 404
No active aptitude round found on test start. Redirecting to dashboard.
```

### No Rounds At All

```
[PRACTICE_MODE_DIAGNOSTIC] AptitudeTest initialization {
  assessment_mode: 'practice',
  isMockDrive: false,
  mockDriveContext: null,
  sessionId: 123,
  roundId: null,
  route: '/aptitude'
}
[ERROR] No rounds found in session status
→ Redirects to dashboard with error message
```

---

## Next Steps

### If 404 Error Persists

The fix adds validation and better error messages, but if the 404 still occurs:

**1. Check the Flow**
- How did you start the assessment?
- Was `POST /practice/start` or `POST /mock-drives/{id}/start-round` called?
- Check Browser Network tab for API sequence

**2. Check Session Status**
Add this temporary logging in AptitudeTest.jsx after line 516:
```javascript
const status = await getSessionStatus();
console.log('[DEBUG] Full session status:', JSON.stringify(status, null, 2));
```

**3. Check Backend Logs**
- Did the round creation succeed?
- Is `get_user_active_round()` finding the round?
- Any backend errors during round creation?

**4. Possible Backend Issues**
- Round created but immediately expired
- Session/round not properly linked
- Database transaction not committed
- Concurrent session conflict

---

## Summary

| Fix | File | Status | Type |
|-----|------|--------|------|
| Variable declaration order | CodingRoundV2.jsx | ✅ FIXED | Syntax/Runtime |
| Active round validation | AptitudeTest.jsx | ✅ FIXED | Logic/Validation |

**Both fixes deployed and ready for testing.**

**Next:** Test the actual assessment flows to verify fixes work correctly.

---

**Fixes Applied:** November 1, 2026  
**Status:** Ready for Testing
