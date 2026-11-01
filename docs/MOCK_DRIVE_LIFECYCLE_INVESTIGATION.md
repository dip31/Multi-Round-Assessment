# Mock Drive Session Lifecycle - Preliminary Investigation Report

## Date: October 30, 2026
## Investigator: Kiro AI Assistant

---

## Executive Summary

The current Mock Drive implementation **reuses Practice Mode's session structure** but navigates directly to assessment components (`/aptitude`, `/coding`, `/interview`) without:
1. A dedicated assessment briefing screen
2. Inter-round onboarding screens
3. Intermediate result suppression
4. Proper lifecycle state management

The architecture already supports the required functionality through `AssessmentContext` and `AssessmentSession`, but the **frontend flow** and **orchestration logic** need to be implemented.

---

## A. Student Dashboard - Mock Drive Start Flow

### Current Implementation

**File**: `frontend/src/pages/MockDriveOverview.jsx`

**Flow**:
1. Student sees available published drives via `/api/v1/mock-drives/available`
2. Clicks "Start Mock Drive" button
3. Frontend calls `POST /api/v1/mock-drives/{id}/start`
4. Backend response includes `redirect_url` (e.g., `/aptitude`)
5. Frontend **immediately navigates** to the first round component

**Key Code**:
```javascript
const startDrive = async (drive) => {
    const response = await api.post(`/mock-drives/${drive.id}/start`);
    const redirectUrl = response.data?.redirect_url;
    if (redirectUrl) {
        navigate(redirectUrl);  // Direct navigation to /aptitude
        return;
    }
    // Fallback logic...
};
```

**Problem**: No briefing screen - jumps straight to assessment.

---

## B. TPO Drive Creation

### Current Implementation

**Backend Files**:
- `app/api/v1/mock_drive.py` - TPO CRUD endpoints
- `app/services/mock_drive_service.py` - Business logic
- `app/models/mock_drive.py` - Data model

**Database Table**: `mock_drives`

**Key Fields**:
- `id` - Primary key
- `company_name`, `target_role`, `description`
- `selected_rounds` - JSONB storing enabled rounds (e.g., `{"aptitude": true, "coding": true}`)
- `status` - draft | published | completed
- `blueprint_id` - Optional link to CompanyBlueprint
- `blueprint_snapshot` - Frozen configuration at publish time
- `minimum_cgpa`, `maximum_backlogs`, `eligible_branches` - Eligibility criteria

**Round Configuration**:
```python
VALID_ROUNDS = {"aptitude", "coding", "technical_interview", "hr_interview"}
ROUND_ORDER = ["aptitude", "coding", "technical_interview", "hr_interview"]
ROUND_TYPE_MAP = {
    "aptitude": "aptitude",
    "coding": "coding",
    "technical_interview": "interview",
    "hr_interview": "interview",
}
ROUND_ROUTES = {
    "aptitude": "/aptitude",
    "coding": "/coding",
    "technical_interview": "/interview",
    "hr_interview": "/interview",
}
```

**TPO Workflow**:
1. Create draft drive → `POST /api/v1/tpo/mock-drives`
2. Select rounds via `selected_rounds` field
3. Optionally attach approved blueprint
4. Publish → `POST /api/v1/tpo/mock-drives/{id}/publish`

---

## C. Practice Mode Session Handling

### Current Architecture

**Models**:
- `AssessmentContext` - Why the assessment exists (mode, purpose, policy)
- `AssessmentSession` - The actual attempt (status, timing, score)
- `AssessmentRound` - Individual round within a session

**Session States**:
- Context: `active` | `completed` | `cancelled`
- Session: `not_started` | `in_progress` | `completed` | `terminated`
- Round: `pending` | `active` | `completed` | `terminated`

**Key Service**: `app/services/session_service.py`
- `create_session()` - Creates AssessmentSession
- `create_round()` - Creates AssessmentRound
- `get_active_round()` - Returns current active round
- `complete_round()` - Marks round as completed
- `complete_session()` - Marks session as completed

**Practice Mode Flow**:
1. Student starts practice from dashboard
2. Creates `AssessmentContext` with `mode="practice"`
3. Creates `AssessmentSession` and first `AssessmentRound`
4. Student completes round
5. Shows result page with scores/analytics
6. Can start another practice session independently

---

## D. Mock Drive Current Behavior - Root Cause Analysis

### Why Mock Drive Behaves Like Practice Mode

**File**: `app/services/mock_drive_service.py:start_mock_drive_session()`

**Current Logic**:
```python
def start_mock_drive_session(db, mock_drive_id, student_id):
    # 1. Create AssessmentContext with mode="mock_drive"
    context = AssessmentContext(
        mode=MODE_MOCK_DRIVE,  # = "mock_drive"
        purpose="mock_drive",
        student_id=student_id,
        mock_drive_id=drive.id,
        # ...
    )
    
    # 2. Create AssessmentSession
    session = session_service.create_session(db, student_id, context.id)
    
    # 3. Create FIRST round immediately
    first_round = enabled_rounds[0]
    assessment_round = session_service.create_round(
        db, session.id, round_type, practice_type=first_round
    )
    
    # 4. Return redirect to first round component
    return {
        "redirect_url": ROUND_ROUTES.get(first_round),  # e.g., "/aptitude"
        # ...
    }
```

**The Problem**:
1. ✅ Creates proper `AssessmentContext` with `mode="mock_drive"`
2. ✅ Creates `AssessmentSession` and first round
3. ❌ **Immediately returns `redirect_url` to round component**
4. ❌ **No briefing state or screen**
5. ❌ **Frontend navigates directly to `/aptitude` or `/coding`**
6. ❌ **Assessment components don't distinguish between practice and mock drive**

---

## E. Assessment Engine Components

### Current Round Components

**Files**:
- `frontend/src/pages/AptitudeTest.jsx` - MCQ assessment
- `frontend/src/pages/CodingRound.jsx` - Coding problems
- `frontend/src/pages/HumanLikeInterview.jsx` - Interview interface

**Component Behavior**:
- Components fetch active session/round on mount
- Handle answer submission
- On completion, call backend completion endpoints
- **Navigate to result pages** (`/result`, `/coding/result`)

**No Mode Awareness**:
- Components don't check if they're in Practice vs Mock Drive mode
- No different behavior for mock drive context
- Always show results after round completion

---

## F. Database Schema

### Existing Tables (Already Support Required Functionality)

**`assessment_contexts`**:
```sql
- id (PK)
- mode (practice | mock_drive | portfolio_verification)
- student_id (FK users.id)
- mock_drive_id (FK mock_drives.id) -- Links to drive
- blueprint_snapshot (JSONB) -- Frozen config
- status (active | completed | cancelled)
- competency_mapping_status -- For final evaluation
- policy_id (FK)
- created_at, completed_at
```

**`assessment_sessions`**:
```sql
- id (PK)
- user_id (FK users.id)
- context_id (FK assessment_contexts.id) -- Links to context
- status (not_started | in_progress | completed | terminated)
- started_at, expires_at, completed_at
- total_score
```

**`assessment_rounds`**:
```sql
- id (PK)
- session_id (FK assessment_sessions.id)
- round_type (aptitude | coding | interview)
- practice_type (aptitude | coding | technical_interview | hr_interview) -- Canonical key
- status (pending | active | completed | terminated)
- score, max_questions
- started_at, expires_at, completed_at
```

**`mock_drives`**:
```sql
- id (PK)
- company_name, target_role, description
- selected_rounds (JSONB) -- {"aptitude": true, "coding": true, ...}
- status (draft | published | active | completed)
- blueprint_id, blueprint_snapshot
- minimum_cgpa, maximum_backlogs, eligible_branches
- created_by_id, created_at, updated_at
```

**✅ Schema Conclusion**: **No migration needed**. Existing schema already supports:
- Parent session (AssessmentContext)
- Individual rounds (AssessmentRounds)
- Drive configuration (MockDrive)
- Round ordering via `practice_type` field

---

## G. Proposed Session Lifecycle

### State Machine

```
NOT_STARTED
    ↓
BRIEFING (new state - frontend only)
    ↓
ROUND_1_ACTIVE
    ↓
ROUND_1_COMPLETED → INTER_ROUND_BRIEFING (new state)
    ↓
ROUND_2_ACTIVE
    ↓
ROUND_2_COMPLETED → INTER_ROUND_BRIEFING
    ↓
... (repeat for all rounds)
    ↓
FINAL_ROUND_COMPLETED
    ↓
DRIVE_COMPLETED (auto-finalize)
```

### Backend State Tracking

Use existing `AssessmentContext.status` and `AssessmentSession.status`:
- Context `active` + Session `in_progress` = Drive in progress
- Context `completed` + Session `completed` = Drive completed
- Track completed rounds via `AssessmentRound.status = 'completed'`

### Frontend State Management

Need new state variable to track:
- `briefing_pending` - Show briefing before first round
- `round_transition` - Show inter-round screen
- Current round index
- Completed rounds list

---

## H. Required Files to Modify

### Backend (Minimal Changes)

1. **`app/services/mock_drive_service.py`**:
   - Modify `start_mock_drive_session()` to return `status: "briefing"` instead of immediate `redirect_url`
   - Add function to get drive briefing data (rounds config, durations, instructions)
   - Modify advance logic to prevent direct next-round start
   - Add function to start specific round after briefing confirmation

2. **`app/api/v1/mock_drive.py`**:
   - Add `GET /{id}/briefing` endpoint - Returns full drive info for briefing screen
   - Add `POST /{id}/start-round` endpoint - Starts specific round after confirmation
   - Modify existing endpoints if needed for state validation

### Frontend (Major Changes)

1. **`frontend/src/pages/MockDriveOverview.jsx`**:
   - Change `startDrive()` to navigate to briefing instead of round

2. **New File: `frontend/src/pages/MockDriveBriefing.jsx`**:
   - Full assessment briefing screen
   - Show all rounds, durations, instructions
   - Confirmation checkbox
   - "Start Assessment" button

3. **New File: `frontend/src/pages/MockDriveOrchestrator.jsx`**:
   - Master component managing entire drive lifecycle
   - Tracks current state (briefing, round active, transition)
   - Controls navigation between rounds
   - Prevents unauthorized navigation

4. **New File: `frontend/src/pages/MockDriveInterRound.jsx`**:
   - Inter-round transition screen
   - Shows next round info
   - "Start Next Round" button
   - NO results display

5. **New File: `frontend/src/pages/MockDriveCompletion.jsx`**:
   - Final completion screen
   - Confirmation message
   - Link to dashboard
   - NO detailed results (unless policy permits)

6. **Modify: `frontend/src/pages/AptitudeTest.jsx`**:
   - Check if `mode="mock_drive"` in context
   - On completion: return to orchestrator instead of `/result`
   - Suppress result display for mock drive

7. **Modify: `frontend/src/pages/CodingRound.jsx`**:
   - Same as AptitudeTest modifications

8. **Modify: `frontend/src/pages/HumanLikeInterview.jsx`**:
   - Same as AptitudeTest modifications

9. **`frontend/src/App.jsx`**:
   - Add new routes for mock drive pages
   - Protect routes with session validation

---

## I. Implementation Strategy

### Phase 1: Backend Foundation (1-2 hours)
1. Add briefing endpoint
2. Modify start response to include `status: "briefing"`
3. Add round-start endpoint with validation
4. Ensure advance endpoint supports transitions

### Phase 2: Frontend Orchestrator (2-3 hours)
1. Create `MockDriveOrchestrator` component
2. Create `MockDriveBriefing` component
3. Create `MockDriveInterRound` component
4. Create `MockDriveCompletion` component
5. Add routes to App.jsx

### Phase 3: Assessment Component Integration (1-2 hours)
1. Add mode detection to AptitudeTest
2. Add mode detection to CodingRound
3. Add mode detection to HumanLikeInterview
4. Ensure completion callbacks return to orchestrator

### Phase 4: Result Suppression (1 hour)
1. Verify backend doesn't expose intermediate results
2. Prevent navigation to result pages during mock drive
3. Ensure authorized TPO access still works

### Phase 5: Testing (2-3 hours)
1. Single-round drive test
2. Multi-round drive test
3. Browser refresh test
4. Duplicate submission test
5. Practice mode regression test

**Total Estimated Time**: 7-11 hours

---

## J. Risk Assessment

### Low Risk
- Schema already supports requirements
- No destructive migrations needed
- Practice mode isolated via separate routes

### Medium Risk
- Assessment components need careful modification
- State management complexity
- Navigation control

### Mitigation
- Use feature flags if needed
- Comprehensive testing before production
- Keep practice mode completely separate

---

## K. Questions Requiring Clarification

1. **Proctoring**: Should we enforce proctoring checks at briefing or per-round?
2. **Timers**: Global drive timer or per-round timers only?
3. **Resume Behavior**: If student refreshes mid-round, resume at briefing or round?
4. **Retakes**: Are retakes allowed? If so, separate implementation?

For now, will implement:
- Per-round timers (existing behavior)
- Resume at current round state (existing behavior)
- No retakes (single attempt per drive)
- Proctoring per existing configuration

---

## L. Approval to Proceed

✅ **Investigation Complete**

**No critical blockers identified**. Ready to proceed with implementation.

**Next Step**: Begin Phase 1 - Backend Foundation

