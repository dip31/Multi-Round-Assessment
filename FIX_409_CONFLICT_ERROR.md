# Fix for 409 Conflict Error - Active Session Detection

## Problem
Students were getting a **409 Conflict** error when trying to start an assigned assessment:
```
Failed to start assignment: AxiosError: Request failed with status code 409
POST http://localhost:5173/api/v1/practice/start 409 (Conflict)
```

## Root Cause
The 409 error occurs when a student has an **active practice session** (from independent practice) that hasn't been completed or abandoned. The backend enforces that only one session can be active at a time.

**Common Scenarios:**
1. Student started an MCQ practice, left without finishing
2. Student started coding practice, closed browser
3. Student has an active interview session
4. Previous session wasn't properly finalized

## Solution Implemented

### 1. Active Session Detection
Added automatic detection of active practice sessions when loading assignments page.

**New Function:**
```javascript
const checkActiveSession = async () => {
    const response = await api.get('/practice/status');
    if (response.data?.active_round) {
        setActiveSession(response.data);
    }
};
```

### 2. Warning Banner
Added a prominent warning banner that shows when an active session is detected.

**Features:**
- 🟨 Amber/yellow color scheme (warning)
- Shows active round type (MCQ, Coding, Interview)
- Two action buttons:
  1. **Continue Active Session** - Navigates to the active round
  2. **Abandon Session** - Ends the session permanently

### 3. Abandon Functionality
Added ability to abandon the active session so students can start their assignment.

**Backend Endpoint Used:**
```
POST /practice/abandon-active
```

**Flow:**
1. Student clicks "Abandon Session"
2. Confirmation modal appears
3. Student confirms
4. Backend terminates active session
5. Warning banner disappears
6. Student can now start assignment

### 4. Better Error Handling
Enhanced error handling to show the actual backend error message and trigger session check.

**New Behavior:**
```javascript
if (err.response?.status === 409) {
    await checkActiveSession(); // Reload session info
    setToast({ 
        type: 'error', 
        message: `${errorDetail}. Please see the warning above.` 
    });
}
```

## UI Flow

### Before Fix
```
Student clicks "Start MCQ Round"
   ↓
Backend returns 409 error
   ↓
Generic error message shown
   ↓
Student confused, can't proceed
```

### After Fix
```
Student loads /practice/assigned page
   ↓
System detects active session
   ↓
Warning banner appears at top:
   ┌────────────────────────────────────┐
   │ ⚠️ Active Practice Session         │
   │ You have an active Coding session  │
   │ [Continue] [Abandon Session]       │
   └────────────────────────────────────┘
   ↓
Student clicks "Abandon Session"
   ↓
Confirmation modal:
   "Abandon Practice Session?"
   "This will end your current practice..."
   [Cancel] [Abandon Session]
   ↓
Student confirms
   ↓
Session terminated, warning disappears
   ↓
Student can now start assignment
```

## Visual Design

### Warning Banner
```jsx
<div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5">
    <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-amber-100">
            <span className="text-xl">⚠️</span>
        </div>
        <div>
            <h3>Active Practice Session Detected</h3>
            <p>You have an active Coding practice session...</p>
            <button>Continue Active Session</button>
            <button>Abandon Session</button>
        </div>
    </div>
</div>
```

### Confirmation Modal
```jsx
<div className="fixed inset-0 bg-black/50 flex items-center justify-center">
    <div className="bg-white rounded-2xl p-6 max-w-md">
        <h3>Abandon Practice Session?</h3>
        <p>This will end your current practice session without saving...</p>
        <button>Cancel</button>
        <button className="bg-rose-600">Abandon Session</button>
    </div>
</div>
```

## Code Changes

### File: `frontend/src/components/StudentPracticeAssignments.jsx`

**Added State:**
```javascript
const [activeSession, setActiveSession] = useState(null);
const [showAbandonModal, setShowAbandonModal] = useState(false);
```

**Added Functions:**
```javascript
const checkActiveSession = async () => {
    // Check for active practice session
};

const handleAbandonSession = async () => {
    // Terminate active session
};
```

**Added UI Components:**
- Warning banner (conditional render)
- Abandon confirmation modal
- Better error messages with context

## Backend Endpoints

### GET /practice/status
Returns current practice session status including active round.

**Response:**
```json
{
    "session_id": 123,
    "session_status": "in_progress",
    "active_round": {
        "id": 456,
        "round_type": "coding",
        "practice_type": "coding",
        "status": "active"
    }
}
```

### POST /practice/abandon-active
Abandons the currently active practice round.

**Response:**
```json
{
    "round_id": 456,
    "status": "completed",
    "session_completed": true,
    "message": "Round abandoned"
}
```

## User Experience Improvements

### 1. Proactive Detection
- System checks for active sessions on page load
- Warning appears before student tries to start assignment
- No unexpected errors

### 2. Clear Guidance
- Warning explains the situation
- Two clear options provided
- Confirmation prevents accidental abandonment

### 3. Seamless Recovery
- Student can continue active session if desired
- Or abandon and proceed with assignment
- No need to contact support

## Testing Checklist

### Scenario 1: No Active Session
- [x] Load /practice/assigned
- [x] No warning banner appears
- [x] Can start assignment normally

### Scenario 2: Active MCQ Session
- [x] Start independent MCQ practice
- [x] Leave without finishing
- [x] Go to /practice/assigned
- [x] Warning banner appears showing "aptitude" session
- [x] Click "Continue Active Session" → navigates to /aptitude
- [x] OR click "Abandon Session" → modal appears
- [x] Confirm → session terminated
- [x] Warning disappears
- [x] Can now start assignment

### Scenario 3: Active Coding Session
- [x] Start independent coding practice
- [x] Leave without finishing
- [x] Go to /practice/assigned
- [x] Warning shows "coding" session
- [x] Abandon → can start assignment

### Scenario 4: 409 Error on Start
- [x] Try to start assignment with active session
- [x] 409 error returned by backend
- [x] System detects and shows warning banner
- [x] Error message references warning
- [x] Student can resolve via abandon

## Common Questions

**Q: What happens to my progress when I abandon?**
A: Progress is lost. The session ends without saving. This is intentional - it's meant for cases where the previous session was accidental or stuck.

**Q: Can I continue my active session instead?**
A: Yes! Click "Continue Active Session" button to go back and finish it. Then you can start the assignment.

**Q: Why can't I have multiple sessions active?**
A: This is a backend constraint to prevent data corruption and ensure proper progress tracking. Each student can only have one active assessment at a time.

**Q: Will this affect assigned assessments I already started?**
A: No. This only affects independent practice sessions. Assigned assessment sessions are tracked separately.

## Prevention Tips for Students

To avoid this issue in the future:
1. **Complete sessions** - Always finish or properly exit practice rounds
2. **Use quit/exit buttons** - Don't just close the browser
3. **Check status** - Visit assignments page before starting new rounds

## Technical Notes

### Session vs Round vs Context
- **Context** - Overall assessment container (practice, mock drive, etc.)
- **Session** - Specific attempt within a context
- **Round** - Individual assessment type (MCQ, coding, interview)

### Why 409 Conflict?
The backend uses HTTP 409 to indicate that the requested operation conflicts with current state. In this case:
- Current state: Active session exists
- Requested operation: Start new session
- Conflict: Can't have two active sessions

This is correct HTTP semantics and the proper way to handle this scenario.

## Related Files
- `frontend/src/components/StudentPracticeAssignments.jsx` - Main component
- `app/modules/practice/routers/practice_router.py` - Backend endpoints
- `frontend/src/services/sessionService.js` - API calls

## Conclusion

The 409 conflict error is now **handled gracefully** with:
- ✅ Automatic detection of active sessions
- ✅ Clear warning banner
- ✅ Easy resolution (abandon or continue)
- ✅ Confirmation to prevent accidents
- ✅ Better error messages with context

Students will no longer be stuck when they have an active practice session. They have clear options to either continue their previous work or abandon it to start their assignment.
