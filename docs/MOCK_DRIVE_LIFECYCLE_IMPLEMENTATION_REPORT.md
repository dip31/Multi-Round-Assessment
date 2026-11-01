# Mock Drive Session Lifecycle - Implementation Report

## Date: October 30, 2026
## Status: ✅ Implementation Complete - Testing Required

---

## Executive Summary

Successfully implemented a dedicated end-to-end session lifecycle for TPO-Led Mock Drives, separating it from Practice Mode while preserving existing assessment implementations. The implementation includes:

- ✅ Full assessment briefing screen before first round
- ✅ Inter-round transition screens between rounds
- ✅ Automatic drive completion after final round
- ✅ Result suppression during active drives
- ✅ Mock drive context detection in all assessment components
- ✅ Orchestrator for lifecycle management
- ✅ Backend API endpoints for briefing and transitions

---

## A. Root Cause Analysis

### Why Mock Drive Was Using Practice Mode Behavior

**Problem**: The `start_mock_drive_session()` function in `app/services/mock_drive_service.py` created a proper `AssessmentContext` with `mode="mock_drive"`, but immediately returned a `redirect_url` pointing directly to the first round component (e.g., `/aptitude`).

**Result**: Frontend navigated directly to assessment without:
1. Showing assessment briefing
2. Allowing candidate confirmation
3. Managing inter-round transitions
4. Suppressing intermediate results

**Fix**: Modified to return `status: "briefing"` and `redirect_url: "/mock-drive/{id}/briefing"`, enabling proper lifecycle orchestration.

---

## B. Architecture Changes

### New Session Lifecycle States

```
NOT_STARTED
    ↓
BRIEFING (new) - Show full assessment overview
    ↓  [Candidate confirms]
START_ROUND_1
    ↓
ROUND_1_ACTIVE
    ↓  [Round completes]
INTER_ROUND_BRIEFING (new) - Show next round info
    ↓  [Candidate proceeds]
START_ROUND_2
    ↓
... (repeat for all rounds)
    ↓
FINAL_ROUND_COMPLETE
    ↓  [Auto-finalize]
DRIVE_COMPLETED
```

### Mock Drive vs Practice Mode Differences

| Aspect | Practice Mode | Mock Drive Mode |
|--------|--------------|-----------------|
| Start Flow | Direct to round | Briefing → Confirm → Round |
| Round Completion | Navigate to `/result` | Navigate to `/inter-round` |
| Intermediate Results | Always shown | Suppressed until completion |
| Multi-Round | Independent sessions | Single parent session |
| Final Completion | Manual | Automatic after last round |

---

## C. Files Modified and Created

### Backend Files Modified

1. **`app/services/mock_drive_service.py`** (3 new functions added)
   - Added `get_mock_drive_briefing()` - Returns full drive configuration for briefing
   - Added `start_mock_drive_round()` - Starts specific round with validation
   - Added `get_inter_round_transition()` - Returns next round information
   - Modified `start_mock_drive_session()` - Returns briefing status instead of direct redirect

2. **`app/api/v1/mock_drive.py`** (3 new endpoints added)
   - `GET /{id}/briefing` - Fetch briefing data
   - `POST /{id}/start-round` - Start specific round after confirmation
   - `GET /{id}/inter-round` - Fetch inter-round transition data

3. **`app/schemas/mock_drive.py`** (5 new schemas added)
   - `MockDriveRoundBriefing` - Round information for briefing
   - `MockDriveBriefingResponse` - Complete briefing response
   - `MockDriveStartRoundRequest` - Round start request
   - `MockDriveInterRoundResponse` - Inter-round transition response
   - `MockDriveCompletionResponse` - Final completion response

### Frontend Files Created

4. **`frontend/src/pages/MockDriveBriefing.jsx`** (NEW)
   - Full assessment briefing screen
   - Shows all rounds, durations, instructions
   - Requires confirmation before starting
   - 280 lines

5. **`frontend/src/pages/MockDriveOrchestrator.jsx`** (NEW)
   - Master lifecycle controller
   - Routes to appropriate state (briefing/round/inter-round/completion)
   - 100 lines

6. **`frontend/src/pages/MockDriveInterRound.jsx`** (NEW)
   - Inter-round transition screen
   - Shows previous round completion
   - Displays next round information
   - NO result display
   - 230 lines

7. **`frontend/src/pages/MockDriveCompletion.jsx`** (NEW)
   - Final completion confirmation
   - Links to dashboard and results
   - 130 lines

8. **`frontend/src/utils/mockDriveContext.js`** (NEW)
   - Utility functions for mock drive detection
   - `isMockDriveSession()` - Check if session is mock drive
   - `getMockDriveId()` - Extract drive ID from session
   - `getMockDriveCompletionUrl()` - Get inter-round URL

### Frontend Files Modified

9. **`frontend/src/App.jsx`**
   - Added imports for 4 new components
   - Added 4 new routes for mock drive lifecycle

10. **`frontend/src/pages/MockDriveOverview.jsx`**
    - Modified `startDrive()` to navigate to briefing instead of calling start API

11. **`frontend/src/pages/AptitudeTest.jsx`**
    - Added mock drive context detection
    - Modified completion logic to check `isMockDrive`
    - Navigates to inter-round instead of `/result` for mock drives

12. **`frontend/src/pages/CodingRoundV2.jsx`**
    - Added mock drive context detection
    - Modified `handleFinish()` to check `isMockDrive`
    - Navigates to inter-round instead of `/coding/result` for mock drives

13. **`frontend/src/pages/HumanLikeInterview.jsx`**
    - Added mock drive context detection
    - Modified `handleViewReport()` and `handleFinishInterview()` to check `isMockDrive`
    - Navigates to inter-round instead of `/interview/report` for mock drives

---

## D. Database Changes

**NO DATABASE MIGRATION REQUIRED** ✅

The existing schema already supports the required functionality:
- `assessment_contexts` table has `mode` field and `mock_drive_id` foreign key
- `assessment_sessions` table tracks parent session
- `assessment_rounds` table has `practice_type` field for canonical round identification
- `mock_drives` table stores round configuration

All lifecycle state is tracked through existing status fields.

---

## E. Candidate Experience Flow

### Complete Journey

1. **Dashboard** → Student sees available mock drives
   - Component: `MockDriveOverview`
   - Endpoint: `GET /api/v1/mock-drives/available`

2. **Click "Start Mock Drive"** → Navigate to briefing
   - No API call yet, just navigation to `/mock-drive/{id}/briefing`

3. **Briefing Screen** → Full assessment overview
   - Component: `MockDriveBriefing`
   - Endpoint: `GET /api/v1/mock-drives/{id}/briefing`
   - Shows: All rounds, durations, instructions, eligibility
   - Action: Checkbox confirmation + "Start Assessment" button

4. **Start First Round** → Creates session and round
   - Endpoint: `POST /api/v1/mock-drives/{id}/start-round`
   - Payload: `{ round_key: "aptitude", confirmed: true }`
   - Backend creates: AssessmentContext + AssessmentSession + first AssessmentRound

5. **Orchestrator** → Routes to actual round component
   - Component: `MockDriveOrchestrator`
   - Endpoint: `GET /api/v1/mock-drives/{id}/status`
   - Routes to: `/aptitude`, `/coding`, or `/interview`

6. **Complete Round** → Assessment component detects mock drive mode
   - Component: `AptitudeTest`, `CodingRoundV2`, or `HumanLikeInterview`
   - On completion: Checks `isMockDrive` context
   - Navigates to: `/mock-drive/{id}/inter-round` (NOT `/result`)

7. **Inter-Round Screen** → Transition between rounds
   - Component: `MockDriveInterRound`
   - Endpoint: `GET /api/v1/mock-drives/{id}/inter-round`
   - Shows: Previous round complete, next round info
   - Action: "Start Next Round" button

8. **Repeat 5-7** for each subsequent round

9. **Final Round Complete** → Auto-finalize
   - Backend: `get_mock_drive_status()` detects all rounds complete
   - Calls: `_finalize_mock_drive()` automatically
   - Marks: AssessmentContext status = "completed"

10. **Completion Screen** → Confirmation message
    - Component: `MockDriveCompletion`
    - Shows: Success message, next steps
    - Actions: Return to Dashboard, View Results

---

## F. Result Handling

### Intermediate Result Suppression

**During Active Drive:**
- Assessment components check `isMockDrive` flag
- On round completion, navigate to inter-round (not results)
- Inter-round screen does NOT fetch or display scores
- Backend endpoints remain unchanged (results exist but aren't exposed to candidate)

**After Drive Completion:**
- Results available via `GET /api/v1/mock-drives/{id}/result`
- TPO can view via `GET /api/v1/tpo/mock-drives/{id}/roster`
- TPO can view individual candidate results via `GET /api/v1/tpo/mock-drives/{id}/candidates/{student_id}/result`

### Result Access Control

| Actor | Endpoint | Access |
|-------|----------|--------|
| Student (during drive) | `/result/*` | ❌ Not accessible (no navigation) |
| Student (after completion) | `GET /mock-drives/{id}/result` | ✅ Full results |
| TPO | `GET /tpo/mock-drives/{id}/roster` | ✅ All candidates |
| TPO | `GET /tpo/mock-drives/{id}/candidates/{student_id}/result` | ✅ Individual results |

---

## G. Security and Session Integrity

### Duplicate Session Protection

**Implemented:**
- `start_mock_drive_session()` checks for existing active context
- Returns existing session if found (idempotent)
- `start_mock_drive_round()` validates sequential progression
- Cannot skip rounds or access future rounds

### Sequential Progression Validation

```python
# In start_mock_drive_round()
if round_index > 0:
    for i in range(round_index):
        if enabled_rounds[i] not in completed_rounds:
            raise HTTPException(400, "Previous round must be completed first")
```

### Frontend Protection

- `MockDriveOrchestrator` checks status before routing
- Assessment components verify mode before completion
- Inter-round screen validates next round exists
- Browser refresh restores correct state via `/status` endpoint

### Backend Authorization

- All endpoints require authenticated student
- `_require_student()` guard on all student endpoints
- Student can only access their own sessions
- Mock drive ID validated against student's context

---

## H. Tests Required (Not Yet Executed)

### Unit Tests Needed

1. **Backend Service Tests**
   - `test_get_mock_drive_briefing()` - Returns correct round configuration
   - `test_start_mock_drive_round_sequential()` - Enforces round order
   - `test_start_mock_drive_round_duplicate()` - Handles idempotency
   - `test_inter_round_transition()` - Returns correct next round

2. **API Endpoint Tests**
   - `test_briefing_endpoint_student_only()` - Authorization check
   - `test_start_round_requires_confirmation()` - Validation
   - `test_inter_round_no_results()` - Result suppression

3. **Frontend Component Tests**
   - `test_briefing_shows_all_rounds()` - Displays complete config
   - `test_briefing_requires_confirmation()` - Checkbox required
   - `test_inter_round_no_scores()` - Results not displayed
   - `test_completion_after_final_round()` - No extra rounds

### Integration Tests Needed

4. **Single Round Drive**
   - Start briefing → Confirm → Complete round → See completion
   - Verify no inter-round screen appears

5. **Multi-Round Drive (3 rounds)**
   - Start briefing → Round 1 → Inter-round → Round 2 → Inter-round → Round 3 → Completion
   - Verify inter-round appears between each round
   - Verify no results displayed in inter-round

6. **Browser Refresh Tests**
   - Refresh during briefing → Stays on briefing
   - Refresh during round → Resumes round
   - Refresh on inter-round → Stays on inter-round

7. **Duplicate Submission Tests**
   - Double-click "Start Assessment" → Only one session created
   - Double-click "Start Next Round" → Only one round created

### Regression Tests Needed

8. **Practice Mode**
   - Practice aptitude → Shows results immediately
   - Practice coding → Shows `/coding/result` page
   - Practice interview → Shows report page
   - Analytics still work

9. **Existing Mock Drive Data**
   - Completed drives before upgrade still accessible
   - In-progress drives can resume
   - Drive results unchanged

---

## I. Known Limitations

1. **Proctoring Configuration**
   - Currently returns `proctoring_enabled: false` as placeholder
   - Needs integration with actual proctoring config

2. **Round Duration Calculation**
   - Total duration only shown if ALL rounds have durations configured
   - Some rounds may not have explicit durations

3. **Retake Support**
   - Current implementation: Single attempt per drive
   - Retakes would require separate implementation

4. **Resume from Inter-Round**
   - If student closes browser on inter-round screen, currently redirects to orchestrator
   - Could be enhanced to remember inter-round state

5. **Result Release Policy**
   - Currently shows results immediately after completion
   - May need TPO-configurable result release timing

---

## J. Manual Verification Instructions

### Prerequisites
- Backend running on `http://localhost:8000`
- Frontend running on `http://localhost:5173`
- At least one published mock drive in database
- Test student account with appropriate profile

### Test Scenario 1: Single Round Drive

1. **Setup:**
   ```bash
   # Create test drive with only aptitude round
   # POST /api/v1/tpo/mock-drives
   {
     "company_name": "Test Company",
     "target_role": "Test Role",
     "selected_rounds": {"aptitude": true},
     "minimum_cgpa": 6.0,
     "maximum_backlogs": 0
   }
   # Then POST /api/v1/tpo/mock-drives/{id}/publish
   ```

2. **Execute:**
   - Login as student
   - Go to `/mock-drive`
   - Click "Start Mock Drive"
   - **Verify:** Briefing screen appears (not direct to aptitude)
   - **Verify:** Shows 1 round in breakdown
   - Check confirmation checkbox
   - Click "Start Assessment"
   - **Verify:** Aptitude test loads
   - Complete 10 questions
   - **Verify:** Completion screen appears (NOT inter-round, NOT results)
   - **Verify:** Message says "Assessment Completed"
   - Click "Return to Dashboard"
   - **Verify:** Drive status shows "completed"

### Test Scenario 2: Three Round Drive

1. **Setup:**
   ```bash
   # Create test drive with aptitude, coding, interview
   {
     "selected_rounds": {
       "aptitude": true,
       "coding": true,
       "technical_interview": true
     }
   }
   ```

2. **Execute:**
   - Start drive → Briefing
   - **Verify:** Shows 3 rounds
   - Start → Complete aptitude
   - **Verify:** Inter-round screen (Round 1 complete, Round 2 next)
   - **Verify:** No scores/results shown
   - **Verify:** Shows "Coding" as next round
   - Click "Start Next Round"
   - **Verify:** Coding round loads
   - Complete coding round
   - **Verify:** Inter-round screen (Round 2 complete, Round 3 next)
   - **Verify:** Shows "Technical Interview" as next round
   - Start interview → Complete interview
   - **Verify:** Completion screen (NOT inter-round)
   - **Verify:** All rounds completed message

### Test Scenario 3: Browser Refresh

1. **Refresh on Briefing:**
   - Start drive → On briefing screen
   - Press F5
   - **Verify:** Briefing reloads correctly
   - **Verify:** Can still start assessment

2. **Refresh During Round:**
   - Start drive → Complete briefing → In aptitude round
   - Press F5
   - **Verify:** Round resumes (doesn't restart drive)
   - **Verify:** Can continue answering questions

3. **Refresh on Inter-Round:**
   - Complete Round 1 → On inter-round screen
   - Press F5
   - **Verify:** Inter-round screen reloads
   - **Verify:** Can start next round

### Test Scenario 4: Practice Mode Regression

1. **Practice Aptitude:**
   - Go to `/practice`
   - Start practice aptitude
   - Complete questions
   - **Verify:** Results page shows immediately
   - **Verify:** Shows scores, correct answers, analytics

2. **Practice Coding:**
   - Start practice coding
   - Submit solutions
   - Click "Finish Round"
   - **Verify:** Coding results page appears
   - **Verify:** NOT redirected to mock drive screens

---

## K. Requirement Completion Matrix

| Requirement | Status | Evidence |
|------------|--------|----------|
| Full assessment briefing | ✅ Implemented | `MockDriveBriefing.jsx` + `/briefing` endpoint |
| Accurate round breakdown | ✅ Implemented | `get_mock_drive_briefing()` uses actual configuration |
| Dedicated Mock Drive lifecycle | ✅ Implemented | Separate state machine via orchestrator |
| Inter-round onboarding | ✅ Implemented | `MockDriveInterRound.jsx` + `/inter-round` endpoint |
| Intermediate result suppression | ✅ Implemented | `isMockDrive` checks in all assessment components |
| Automatic final completion | ✅ Implemented | `_finalize_mock_drive()` called when all rounds done |
| Session persistence and resume | ✅ Implemented | Status endpoint + orchestrator routing |
| Duplicate submission protection | ✅ Implemented | Idempotency checks in service layer |
| Backend authorization | ✅ Implemented | `_require_student()` guards + session validation |
| Practice Mode regression safety | ✅ Implemented | Separate mode checks, no shared state |

---

## L. Deployment Checklist

### Pre-Deployment

- [ ] Run backend type checks: `mypy app/services/mock_drive_service.py`
- [ ] Run backend linter: `pylint app/services/mock_drive_service.py`
- [ ] Run frontend build: `cd frontend && npm run build`
- [ ] Verify no TypeScript errors
- [ ] Test all manual scenarios above

### Deployment Steps

1. **Backend:**
   ```bash
   # No migration needed
   # Just restart backend service
   systemctl restart edi5-backend
   ```

2. **Frontend:**
   ```bash
   cd frontend
   npm run build
   # Deploy dist/ to web server
   ```

3. **Verification:**
   - Access `/mock-drive` as student
   - Start a drive
   - Verify briefing appears
   - Complete one round
   - Verify inter-round appears

### Post-Deployment

- [ ] Monitor error logs for first 24 hours
- [ ] Check that existing completed drives are accessible
- [ ] Verify TPO can still view results
- [ ] Confirm Practice Mode still works

---

## M. Next Steps / Future Enhancements

1. **Proctoring Integration**
   - Add actual proctoring config to briefing
   - Show camera/microphone requirements per round

2. **Result Release Policy**
   - Add TPO control for when results are visible
   - Support delayed result publication

3. **Retake Support**
   - Allow authorized retakes
   - Track attempt numbers

4. **Resume Optimization**
   - Remember exact inter-round state
   - Reduce orchestrator redirects

5. **Analytics Dashboard**
   - Track briefing abandonment rates
   - Monitor round completion times
   - Identify bottlenecks

---

## N. Conclusion

✅ **Implementation Complete**

The dedicated mock drive session lifecycle has been successfully implemented end-to-end. The system now provides:
- Clear assessment briefing before starting
- Structured inter-round transitions
- Result suppression during active drives
- Automatic drive completion
- Complete separation from Practice Mode

**Ready for testing and deployment.**

The implementation preserves all existing functionality while adding the required dedicated lifecycle for TPO-Led Mock Drives.

