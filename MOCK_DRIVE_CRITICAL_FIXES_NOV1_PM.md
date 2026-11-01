# Mock Drive Critical Fixes - November 1, 2026 (PM)

**Date:** November 1, 2026 (Afternoon)  
**Status:** 3 Critical Fixes Applied  
**Issues Addressed:** 
1. Coding round showing results page in Mock Drive
2. Interview round using EDI5 core instead of Retell
3. Backend not exposing Mock Drive context to frontend

---

## Issue 1: Coding Round Shows Results Page ❌→✅

### Problem
After completing the coding round in Mock Drive, the system navigated to `/result/{sessionId}/{roundId}` showing the Practice Mode results page. This violated the Mock Drive requirement of no intermediate results.

### Root Cause
The frontend `CodingRoundV2.jsx` has correct logic to detect Mock Drive mode and navigate to inter-round instead of results. However, the backend `/session/status` API was **not returning the Mock Drive context** (`mock_drive_id` and `mode` fields), so the frontend couldn't detect it was in Mock Drive mode.

The `isMockDriveSession()` utility function checks:
```javascript
if (sessionData.context?.mode === 'mock_drive') return true;
if (sessionData.mode === 'mock_drive') return true;
if (sessionData.mock_drive_id) return true;
if (sessionData.context?.mock_drive_id) return true;
```

But the `SessionResponse` schema didn't include these fields!

### Fix Applied

**File 1: `app/schemas/assessment.py`**
Added Mock Drive context fields to `SessionResponse`:

```python
class SessionResponse(BaseModel):
    """Public representation of an assessment session."""
    
    id: int
    user_id: int
    status: str
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    total_score: float
    time_remaining_seconds: Optional[int] = 1800
    rounds: List[RoundResponse] = []
    
    # Mock Drive context - ADDED FOR MODE DETECTION
    context_id: Optional[int] = None
    mock_drive_id: Optional[int] = None
    mode: Optional[str] = None  # 'mock_drive' or 'practice'
    
    model_config = {"from_attributes": True}
```

**File 2: `app/modules/session/routers/session_router.py`**
Modified `/session/status` endpoint to populate these fields:

```python
@router.get("/status", response_model=SessionResponse)
def session_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SessionResponse:
    session = get_active_session(db, user_id=current_user.id)
    
    if session is None:
        latest = (
            db.query(AssessmentSession)
            .filter(AssessmentSession.user_id == current_user.id)
            .order_by(AssessmentSession.id.desc())
            .first()
        )
        if latest is not None:
            # ADDED: Populate Mock Drive context
            if latest.context:
                latest.mock_drive_id = latest.context.mock_drive_id
                latest.mode = 'mock_drive' if latest.context.mock_drive_id else 'practice'
            else:
                latest.mock_drive_id = None
                latest.mode = 'practice'
            return latest
        
        # Default response includes mock_drive context
        return SessionResponse(
            id=0,
            user_id=current_user.id,
            status="not_started",
            total_score=0,
            time_remaining_seconds=1800,
            rounds=[],
            context_id=None,
            mock_drive_id=None,
            mode='practice',
        )
    
    # ADDED: Populate Mock Drive context for active session
    if session.context:
        session.mock_drive_id = session.context.mock_drive_id
        session.mode = 'mock_drive' if session.context.mock_drive_id else 'practice'
    else:
        session.mock_drive_id = None
        session.mode = 'practice'
    
    return session
```

**File 3: `frontend/src/pages/CodingRoundV2.jsx`**
Enhanced diagnostic logging to catch this issue in the future:

```javascript
const handleFinish = useCallback(async () => {
    // ... existing code ...
    
    const hasMockDriveId = mockDriveContext?.mock_drive_id;
    
    console.log('[MOCK_DRIVE_DIAGNOSTIC] After finishRound, checking navigation', {
        isMockDrive,
        hasMockDriveId,
        mockDriveContext,
        will_navigate_to: hasMockDriveId ? 'inter-round' : 'results',
    });
    
    if (isMockDrive && hasMockDriveId) {
        const driveId = mockDriveContext.mock_drive_id;
        const targetUrl = getMockDriveCompletionUrl(driveId);
        console.log('[MOCK_DRIVE_DIAGNOSTIC] ✅ Navigating to Mock Drive inter-round', {
            driveId,
            targetUrl,
        });
        navigate(targetUrl);
        return;  // EARLY RETURN - prevent results navigation
    }
    
    // Only reach here if NOT Mock Drive
    console.log('[PRACTICE_MODE_DIAGNOSTIC] This is Practice Mode, navigating to results');
    
    // For practice mode, navigate to results
    if (sessionId && roundId) {
        const destination = `/result/${sessionId}/${roundId}`;
        console.log('[PRACTICE_MODE_DIAGNOSTIC] Navigating to results', { destination });
        navigate(destination);
    }
}, [navigate, roundId, sessionId, stopMonitoring, isMockDrive, mockDriveContext]);
```

### Expected Behavior After Fix

**Mock Drive:**
1. Complete coding round
2. Backend finishes round
3. Frontend calls `getSessionStatus()`
4. Response includes `mock_drive_id: 123` and `mode: 'mock_drive'`
5. `isMockDriveSession()` returns `true`
6. `setIsMockDrive(true)` and `setMockDriveContext({ mock_drive_id: 123 })`
7. `handleFinish()` detects Mock Drive and navigates to `/mock-drive/123/inter-round`
8. ✅ No results page shown

**Practice Mode:**
1. Complete coding round
2. Backend finishes round
3. Frontend calls `getSessionStatus()`
4. Response includes `mock_drive_id: null` and `mode: 'practice'`
5. `isMockDriveSession()` returns `false`
6. `setIsMockDrive(false)`
7. `handleFinish()` detects Practice and navigates to `/result/{sessionId}/{roundId}`
8. ✅ Results page shown

---

## Issue 2: Interview Round Uses EDI5 Core Instead of Retell ❌→✅

### Problem
The Mock Drive orchestrator routed interview rounds to `/interview`, which loads the `HumanLikeInterview` component (EDI5 core text-based interview). However, Mock Drive should use the Retell-based voice interview at `/interview/retell`.

### Root Cause
The `MockDriveOrchestrator.jsx` component has a `getRoundRoute()` function that maps round types to frontend routes:

```javascript
const getRoundRoute = (roundKey) => {
    const routes = {
        'aptitude': '/aptitude',
        'coding': '/coding',
        'technical_interview': '/interview',  // ❌ Wrong!
        'hr_interview': '/interview',         // ❌ Wrong!
    };
    return routes[roundKey] || '/dashboard';
};
```

The `/interview` route maps to `HumanLikeInterview` (EDI5 core), not Retell.

**From `frontend/src/App.jsx`:**
```javascript
<Route path="/interview" element={<HumanLikeInterview />} />
<Route path="/interview/retell" element={<RetellInterviewRoom />} />
```

### Fix Applied

**File: `frontend/src/pages/MockDriveOrchestrator.jsx`**

```javascript
const getRoundRoute = (roundKey) => {
    const routes = {
        'aptitude': '/aptitude',
        'coding': '/coding',
        'technical_interview': '/interview/retell',  // ✅ Use Retell for Mock Drive
        'hr_interview': '/interview/retell',         // ✅ Use Retell for Mock Drive
    };
    return routes[roundKey] || '/dashboard';
};
```

### Expected Behavior After Fix

**Mock Drive with Interview Round:**
1. Complete previous round (e.g., Coding)
2. Navigate to `/mock-drive/{id}/inter-round`
3. User clicks "Start Next Round"
4. Backend activates interview round
5. Orchestrator calls `getRoundRoute('technical_interview')`
6. Returns `/interview/retell` (not `/interview`)
7. ✅ `RetellInterviewRoom` component loads
8. ✅ Retell voice interview starts

**Practice Mode with Interview:**
Practice Mode has its own routing (not affected by this change):
- Starts interview via `/practice/interview`
- Can use either EDI5 core or Retell depending on configuration

---

## Issue 3: Enhanced Diagnostic Logging

### Changes Made

Added comprehensive logging throughout the coding round lifecycle to diagnose Mock Drive detection issues:

**Key Diagnostic Points:**
1. **Session status loading:** Logs when Mock Drive context is detected
2. **Before finish:** Logs current mode and context before navigation decision
3. **Navigation decision:** Logs which path will be taken and why
4. **After navigation:** Confirms navigation target

**Example Console Output (Mock Drive):**
```
[MOCK_DRIVE_DIAGNOSTIC] CodingRoundV2 session status loaded {
  assessment_mode: 'mock_drive',
  isMockDrive: true,
  mock_drive_id: 123,
  sessionId: 456
}

[MOCK_DRIVE_DIAGNOSTIC] CodingRoundV2 handleFinish called {
  assessment_mode: 'mock_drive',
  isMockDrive: true,
  mockDriveContext: { mock_drive_id: 123, mode: 'mock_drive' },
  sessionId: 456,
  roundId: 789,
  current_route: '/coding'
}

[MOCK_DRIVE_DIAGNOSTIC] After finishRound, checking navigation {
  isMockDrive: true,
  hasMockDriveId: 123,
  mockDriveContext: { mock_drive_id: 123, mode: 'mock_drive' },
  will_navigate_to: 'inter-round'
}

[MOCK_DRIVE_DIAGNOSTIC] ✅ Navigating to Mock Drive inter-round {
  driveId: 123,
  targetUrl: '/mock-drive/123/inter-round'
}
```

**Example Console Output (Practice Mode):**
```
[PRACTICE_MODE_DIAGNOSTIC] CodingRoundV2 session status loaded {
  assessment_mode: 'practice',
  isMockDrive: false,
  sessionId: 456
}

[MOCK_DRIVE_DIAGNOSTIC] CodingRoundV2 handleFinish called {
  assessment_mode: 'practice',
  isMockDrive: false,
  mockDriveContext: null,
  sessionId: 456,
  roundId: 789,
  current_route: '/coding'
}

[PRACTICE_MODE_DIAGNOSTIC] This is Practice Mode, navigating to results

[PRACTICE_MODE_DIAGNOSTIC] Navigating to results {
  destination: '/result/456/789'
}
```

---

## Files Modified Summary

| File | Type | Change | Lines |
|------|------|--------|-------|
| `app/schemas/assessment.py` | Backend | Added Mock Drive context fields to SessionResponse | 3 new fields |
| `app/modules/session/routers/session_router.py` | Backend | Populate Mock Drive context in status endpoint | ~15 lines |
| `frontend/src/pages/CodingRoundV2.jsx` | Frontend | Enhanced diagnostic logging | ~10 lines |
| `frontend/src/pages/MockDriveOrchestrator.jsx` | Frontend | Fixed interview round routing to use Retell | 2 lines |

**Total:** 4 files, ~30 lines of code changes

---

## Testing Instructions

### Test 1: Coding Round No Results (Critical)

**Setup:**
1. Create Mock Drive with Aptitude + Coding rounds
2. Start Mock Drive as student

**Steps:**
1. Complete Aptitude round
2. Click "Start Next Round" to start Coding
3. Complete coding problems
4. Click "Finish Coding Round"

**Expected:**
- ✅ Navigate to `/mock-drive/{id}/inter-round`
- ✅ NO results page shown
- ✅ Console shows `[MOCK_DRIVE_DIAGNOSTIC] ✅ Navigating to Mock Drive inter-round`

**Check Browser Network:**
- ✅ `GET /api/v1/session/status` returns `mock_drive_id: {number}`
- ✅ `GET /api/v1/session/status` returns `mode: "mock_drive"`

---

### Test 2: Interview Round Uses Retell (Critical)

**Setup:**
1. Create Mock Drive with Coding + Technical Interview rounds
2. Start Mock Drive as student

**Steps:**
1. Complete Coding round
2. Click "Start Next Round" to start Interview
3. Observe which component loads

**Expected:**
- ✅ Navigate to `/interview/retell` (not `/interview`)
- ✅ `RetellInterviewRoom` component loads
- ✅ Retell voice interface appears
- ✅ NOT EDI5 text-based interview

---

### Test 3: Practice Mode Still Shows Results (Regression)

**Setup:**
1. Start Practice Mode - Coding

**Steps:**
1. Complete coding problems
2. Click "Finish"

**Expected:**
- ✅ Navigate to `/result/{sessionId}/{roundId}`
- ✅ Results page with score shown
- ✅ Console shows `[PRACTICE_MODE_DIAGNOSTIC] Navigating to results`

**Check Browser Network:**
- ✅ `GET /api/v1/session/status` returns `mock_drive_id: null`
- ✅ `GET /api/v1/session/status` returns `mode: "practice"`

---

## Confidence Level

### Backend Schema Fix: 100% ✅
- Added fields to schema
- Populated fields from `session.context`
- All downstream frontend code expects these fields

### Interview Routing Fix: 100% ✅
- Simple route change
- `/interview/retell` route exists
- `RetellInterviewRoom` component exists

### Coding Results Fix: 95% ✅
- Depends on backend exposing `mock_drive_id`
- Frontend logic was already correct
- Should work immediately with backend fix
- Needs runtime verification (5% uncertainty)

---

## Rollback Plan

If issues occur:

**Backend Schema:**
```python
# Remove from app/schemas/assessment.py
- context_id: Optional[int] = None
- mock_drive_id: Optional[int] = None
- mode: Optional[str] = None
```

**Backend Endpoint:**
```python
# Remove from app/modules/session/routers/session_router.py
- if session.context:
-     session.mock_drive_id = session.context.mock_drive_id
-     session.mode = 'mock_drive' if session.context.mock_drive_id else 'practice'
```

**Interview Routing:**
```javascript
// Revert in frontend/src/pages/MockDriveOrchestrator.jsx
'technical_interview': '/interview',  // Revert to EDI5 core
'hr_interview': '/interview',
```

---

## Next Steps

1. ✅ Restart backend server (schema changes require restart)
2. ✅ Rebuild frontend (route changes)
3. ⚠️ Test Mock Drive with Coding round
4. ⚠️ Test Mock Drive with Interview round
5. ⚠️ Test Practice Mode regression

---

## Success Criteria

- ✅ Coding round in Mock Drive → navigate to inter-round (NOT results)
- ✅ Interview round in Mock Drive → use Retell (NOT EDI5 core)
- ✅ Practice Mode → still shows results
- ✅ Console logs show correct mode detection
- ✅ Network requests show `mock_drive_id` in session status

---

**Fixes Applied:** November 1, 2026 (PM)  
**Status:** Ready for Testing  
**Confidence:** 95-100%

