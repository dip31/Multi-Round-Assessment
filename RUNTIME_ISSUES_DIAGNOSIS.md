# Runtime Issues Diagnosis

**Date:** November 1, 2026  
**Status:** 2 Runtime Errors Identified

---

## Issue 1: ReferenceError in Coding Round ✅ FIXED

**Error:**
```
CodingRoundV2.jsx:45 Uncaught ReferenceError: Cannot access 'isMockDrive' before initialization
```

**Root Cause:**
- Line 45: `useEffect()` depends on `isMockDrive`
- Line 52: `isMockDrive` is declared with `useState`
- **JavaScript hoisting:** Variables declared with `useState` are not hoisted
- Effect tries to access variable before it's declared

**Fix Applied:**
Moved state declarations before the useEffect that depends on them:

```javascript
// BEFORE (BROKEN):
const assessmentModeRef = useRef(null);
useEffect(() => {
  assessmentModeRef.current = isMockDrive ? 'mock_drive' : 'practice';
}, [isMockDrive]);
const [isMockDrive, setIsMockDrive] = useState(false);  // ← Too late!

// AFTER (FIXED):
const [mockDriveContext, setMockDriveContext] = useState(null);
const [isMockDrive, setIsMockDrive] = useState(false);  // ← Declared first
const assessmentModeRef = useRef(null);
useEffect(() => {
  assessmentModeRef.current = isMockDrive ? 'mock_drive' : 'practice';
}, [isMockDrive]);  // ← Can now access isMockDrive
```

**File Modified:** `frontend/src/pages/CodingRoundV2.jsx` lines 39-51

**Status:** ✅ FIXED

---

## Issue 2: 404 on Aptitude Next Question ⚠️ REQUIRES INVESTIGATION

**Error:**
```
API Error in getNextQuestion: AxiosError: Request failed with status code 404
No active aptitude round found on test start. Redirecting to dashboard.
```

**Endpoint:** `GET /api/v1/aptitude/next-question`

**Error Response:** 404 Not Found (from backend)

**Backend Error Detail:** 
> "No active aptitude round. Start a session first via POST /api/v1/session/start"

---

### Root Cause Analysis

#### What Happened

1. User navigated to `/aptitude` page
2. Component initialized and called `getSessionStatus()`
3. Session status returned successfully
4. Component called `fetchQuestion()` → `getNextQuestion()`
5. Backend returned 404: "No active aptitude round"
6. Component detected `questionCount === 0`, redirected to dashboard

#### Why It Happened

The backend requires an **active aptitude round** to exist before calling `/aptitude/next-question`.

**From backend (`app/modules/aptitude/routers/aptitude_router.py` line 600-605):**
```python
def _require_active_round(db: Session, user_id: int):
    """Return the user's active aptitude round or raise 404."""
    active_round = get_user_active_round(db, user_id, round_type="aptitude")
    if active_round is None:
        raise HTTPException(
            status_code=404,
            detail="No active aptitude round. Start a session first via POST /api/v1/session/start",
        )
    return active_round
```

**The question:** How did the user get to `/aptitude` without an active round?

---

### Investigation Questions

#### Question 1: How was the user trying to start the assessment?

**Scenario A: Practice Mode**
- Expected flow:
  1. Click "Start Aptitude Practice"
  2. Frontend calls `POST /api/v1/practice/start`
  3. Backend creates session + round
  4. Navigate to `/aptitude`
  5. Component calls `/aptitude/next-question` ✅

**Scenario B: Mock Drive**
- Expected flow:
  1. Start Mock Drive
  2. Complete briefing
  3. Click "Start Assessment"
  4. Frontend calls `POST /api/v1/mock-drives/{id}/start-round`
  5. Backend creates session + round
  6. Navigate to `/mock-drive/{id}/orchestrator`
  7. Orchestrator routes to `/aptitude`
  8. Component calls `/aptitude/next-question` ✅

**Scenario C: Direct Navigation (PROBLEM)**
- User navigates directly to `/aptitude` (bookmark, manual URL, back button)
- No session created
- No round created
- Component tries to fetch questions → 404 ❌

---

#### Question 2: Did the round creation fail?

**Possible Causes:**
1. **Practice Mode:** `POST /practice/start` failed or wasn't called
2. **Mock Drive:** `POST /mock-drives/{id}/start-round` failed or wasn't called
3. **Session expired:** Round was created but expired before component loaded
4. **Backend bug:** Round creation succeeded but `get_user_active_round()` can't find it

---

#### Question 3: Is the session status check insufficient?

**Current Code (`AptitudeTest.jsx` lines 507-545):**
```javascript
const status = await getSessionStatus();
setSessionId(status.id);

// ... mode detection ...

if (status.rounds && status.rounds.length > 0) {
    const aptRounds = status.rounds.filter(r => 
        ['aptitude', 'mcq', 'technical', 'combined'].includes(r.round_type)
    );
    if (aptRounds.length > 0) {
        const activeRoundId = aptRounds[aptRounds.length - 1].id;
        setRoundId(activeRoundId);
    }
}
```

**Problem:** 
- Code checks if rounds exist in session
- But doesn't check if any round is **active** (status === 'active')
- Could be finding a completed round instead of active round

---

### Diagnostic Steps

#### Step 1: Check Session Status Response

**Add logging before fetchQuestion:**

```javascript
console.log('[DEBUG] Session status:', JSON.stringify(status, null, 2));
console.log('[DEBUG] Active rounds:', status.rounds?.filter(r => r.status === 'active'));
```

**What to look for:**
- Does `status.rounds` exist?
- Are there any rounds with `status === 'active'`?
- Is there an aptitude round with `status === 'active'`?

#### Step 2: Check Backend Logs

**Look for:**
- Was `POST /practice/start` or `POST /mock-drives/{id}/start-round` called?
- Did it succeed?
- Was a round created?
- Is `get_user_active_round()` finding the round?

#### Step 3: Check Browser Network Tab

**Verify request sequence:**
1. `GET /api/v1/session/status` - Response?
2. Was there a `POST /practice/start` or `POST /mock-drives/{id}/start-round`?
3. `GET /api/v1/aptitude/next-question` - 404 response

---

### Possible Fixes

#### Fix Option 1: Add Round Status Validation

**In `AptitudeTest.jsx` after getting session status:**

```javascript
// Check if there's an ACTIVE aptitude round
const activeAptRound = status.rounds?.find(r => 
    ['aptitude', 'mcq', 'technical', 'combined'].includes(r.round_type) &&
    r.status === 'active'  // ← Check status
);

if (!activeAptRound) {
    console.error('[ERROR] No active aptitude round found in session');
    console.log('[DEBUG] Available rounds:', status.rounds);
    
    // Redirect based on mode
    if (isMockDriveSession(status)) {
        const driveId = getMockDriveId(status);
        navigate(`/mock-drive/${driveId}/orchestrator`, { replace: true });
    } else {
        navigate('/dashboard', { replace: true });
    }
    return;
}

setRoundId(activeAptRound.id);
```

---

#### Fix Option 2: Start Round Automatically for Practice Mode

**If Practice Mode and no active round:**

```javascript
if (!activeAptRound && !isMockDriveSession(status)) {
    // Practice Mode - try to start a round
    try {
        await startPractice('aptitude');  // Or appropriate type
        // Retry initialization
        const newStatus = await getSessionStatus();
        // ... continue with newStatus ...
    } catch (err) {
        console.error('Failed to start practice round:', err);
        navigate('/dashboard', { replace: true });
        return;
    }
}
```

---

#### Fix Option 3: Improve Error Message

**Instead of silent redirect, show clear error:**

```javascript
if (!activeAptRound) {
    setError('No active assessment round found. Please start an assessment from the dashboard.');
    setLoading(false);
    return;  // Don't call fetchQuestion
}
```

---

### Recommended Next Steps

1. **Immediate:** Add diagnostic logging to see session status details
2. **Check:** Browser Network tab - what API calls were made before error?
3. **Verify:** Was the user following Practice Mode or Mock Drive flow?
4. **Fix:** Add active round validation before calling fetchQuestion
5. **Test:** Verify both Practice Mode and Mock Drive flows work

---

### Questions for User

1. **How did you start the assessment?**
   - Through Practice Mode dashboard?
   - Through Mock Drive briefing?
   - Direct URL navigation?

2. **What API calls happened before the error?**
   - Check Browser DevTools → Network tab
   - Was there a `POST /practice/start` or `POST /mock-drives/{id}/start-round`?
   - What was the response?

3. **What does the session status show?**
   - Add `console.log('[DEBUG] Session status:', status)` after `getSessionStatus()`
   - Share the logged object

---

### Status

**Issue 1 (Coding ReferenceError):** ✅ FIXED  
**Issue 2 (Aptitude 404):** ⚠️ REQUIRES MORE INFORMATION

**Next:** Need to understand how the user started the assessment to determine correct fix.

---

**Diagnosis Complete - Awaiting User Input**
