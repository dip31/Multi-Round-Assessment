# Faculty Assigned Assessment - Complete Flow Testing Guide

## Overview
This document outlines the complete flow for faculty-assigned practice assessments, from creation to student completion, with sequential round enforcement.

## Architecture Summary

### Backend Flow
```
1. Faculty creates assessment with multiple rounds
2. Backend creates: Assessment → Rounds → Assignments (per student)
3. Student starts round → Backend creates: Session → Round → RoundAttempt link
4. Student completes round → Backend evaluates and closes session
5. Next round becomes available (sequential enforcement)
```

### Sequential Enforcement
- Rounds have a `sequence` field (1, 2, 3, etc.)
- Student can only start Round N if Round N-1 is completed
- Backend validates this in `validate_assigned_round_start()`
- Frontend shows "locked" state for future rounds

## Complete Test Scenarios

### Scenario 1: MCQ → Coding → Interview (Sequential)

#### Setup (Faculty Side)
1. **Create Assessment**
   ```
   POST /faculty/practice-assessments
   {
     "title": "Complete Placement Prep",
     "description": "Full placement preparation sequence",
     "rounds": [
       { "round_type": "aptitude", "practice_type": "mcq" },
       { "round_type": "coding", "practice_type": "coding" },
       { "round_type": "interview", "practice_type": "technical" }
     ],
     "student_ids": [101, 102, 103]
   }
   ```

2. **Verify Creation**
   - Check faculty dashboard shows 3 rounds
   - Check 3 students assigned
   - Status should be "published"

#### Student Flow - Round 1 (MCQ)

1. **Initial State**
   - Navigate to `/practice/assigned`
   - See assignment card with:
     - Title: "Complete Placement Prep"
     - Progress: 0/3 rounds
     - Round 1: MCQ (Ready) - highlighted as "Next"
     - Round 2: Coding (Locked) - grayed out with 🔒
     - Round 3: Interview (Locked) - grayed out with 🔒

2. **Start MCQ Round**
   - Click "Start MCQ Round" button
   - Backend: `POST /practice/start` with assignment context
   - Backend creates:
     - AssessmentContext (purpose: "faculty_assignment:1")
     - AssessmentSession
     - AssessmentRound (type: aptitude, practice_type: mcq)
     - FacultyPracticeRoundAttempt (links all together)
   - Frontend navigates to `/aptitude` with state:
     ```javascript
     {
       practice_config: { practice_type: 'mcq' },
       assignment_id: 1,
       assessment_round_id: 1,
       is_assigned: true
     }
     ```

3. **Complete MCQ Questions**
   - Answer 10 MCQ questions
   - Each submission: `POST /aptitude/submit`
   - Backend records attempts in `aptitude_attempts` table
   - Auto-evaluation happens immediately

4. **Finish MCQ Round**
   - Click "Submit Test" or time expires
   - Backend: `POST /aptitude/finish`
   - Backend:
     - Marks AssessmentRound as "completed"
     - Calculates score
     - Calls `finalize_faculty_assigned_attempt()`
     - Closes AssessmentSession
     - Closes AssessmentContext
   - Student sees results page

5. **Return to Assignments**
   - Navigate back to `/practice/assigned`
   - See updated state:
     - Progress: 1/3 rounds
     - Round 1: MCQ (Evaluated) ✓ - shows score
     - Round 2: Coding (Ready) - now highlighted as "Next"
     - Round 3: Interview (Locked) - still locked

#### Student Flow - Round 2 (Coding)

1. **Start Coding Round**
   - Click "Start Coding Round" button
   - Backend creates new session/round with assignment link
   - Frontend navigates to `/coding` with state:
     ```javascript
     {
       assignment_id: 1,
       assessment_round_id: 2,
       is_assigned: true
     }
     ```

2. **Solve Coding Problems**
   - 2 coding problems assigned
   - Write code, run test cases
   - Each submission: `POST /coding/submit`
   - Backend compiles with Judge0 and evaluates

3. **Finish Coding Round**
   - Complete both problems (or time expires)
   - Backend marks round as completed
   - Finalizes session and context
   - Score calculated from best submissions

4. **Return to Assignments**
   - Progress: 2/3 rounds
   - Round 1: MCQ (Evaluated) ✓
   - Round 2: Coding (Evaluated) ✓ - shows score
   - Round 3: Interview (Ready) - now highlighted as "Next"

#### Student Flow - Round 3 (Interview)

1. **Start Interview Round**
   - Click "Start Interview Round" button
   - Frontend navigates to `/resume-upload`
   - Student selects resume
   - Then navigates to `/interview` or `/retell-interview`

2. **Complete Interview**
   - AI asks questions based on resume
   - Student responds via voice
   - Transcription and evaluation happen in real-time

3. **Finish Interview**
   - Interview ends after configured turns
   - Backend evaluates responses
   - Finalizes round, session, context

4. **Final State**
   - Progress: 3/3 rounds
   - All rounds show (Evaluated) ✓ with scores
   - Assignment status: "Completed"
   - Green banner: "✓ All rounds completed!"

### Scenario 2: Multiple MCQ Rounds

#### Setup
```json
{
  "title": "MCQ Marathon",
  "rounds": [
    { "round_type": "aptitude", "practice_type": "mcq" },
    { "round_type": "aptitude", "practice_type": "technical" },
    { "round_type": "aptitude", "practice_type": "combined" }
  ]
}
```

#### Flow
- Round 1: General MCQ → Complete → Score shown
- Round 2: Technical MCQ → Unlocked → Complete → Score shown
- Round 3: Combined MCQ → Unlocked → Complete → Score shown
- Each round uses same `/aptitude` page but different practice_type

### Scenario 3: Availability Windows

#### Setup
```json
{
  "title": "Weekend Practice",
  "availability_start": "2024-12-14T00:00:00",
  "availability_end": "2024-12-15T23:59:59",
  "rounds": [...]
}
```

#### Behavior
- Before start: Banner shows "Available from Dec 14"
- During window: Normal behavior
- After end: Banner shows "No longer available"
- Start button disabled outside window

### Scenario 4: Sequential Enforcement

#### Attempt to Skip Round
1. Student completes Round 1
2. Student tries to access Round 3 directly (via URL manipulation)
3. Backend: `validate_assigned_round_start()` checks:
   - Is Round 2 completed?
   - No → Reject with 409 error
   - Yes → Allow
4. Frontend shows error toast

## Backend Endpoints Used

### Student Endpoints
```
GET  /student/practice-assignments
     → List all assignments

GET  /student/practice-assignments/{id}
     → Get single assignment details

POST /practice/start
     Body: {
       round_type: "aptitude",
       practice_type: "mcq",
       assignment_id: 1,
       assessment_round_id: 1
     }
     → Start assigned round

POST /aptitude/submit
     → Submit MCQ answer

POST /aptitude/finish
     → Complete aptitude round

POST /coding/submit
     → Submit coding solution

POST /interview/...
     → Various interview endpoints
```

### Faculty Endpoints
```
POST /faculty/practice-assessments
     → Create assignment

GET  /faculty/practice-assessments/{id}
     → View assignment with student progress
```

## Database Flow

### Tables Involved

1. **faculty_practice_assessments**
   - Stores assessment metadata
   - Fields: id, faculty_id, title, description, status

2. **faculty_practice_assessment_rounds**
   - Defines rounds in assessment
   - Fields: id, assessment_id, round_type, sequence, configuration

3. **faculty_practice_assignments**
   - Links students to assessments
   - Fields: id, assessment_id, student_id, assigned_at

4. **faculty_practice_round_attempts**
   - Links student attempts to assignment rounds
   - Fields: id, assignment_id, assessment_round_id, session_id, round_id

5. **assessment_contexts**
   - Practice session context
   - Special purpose: "faculty_assignment:{id}"

6. **assessment_sessions**
   - Individual attempt sessions
   - Links to context

7. **assessment_rounds**
   - Individual rounds within sessions
   - Links to session

### Data Flow Example

```
Faculty creates assessment (ID: 1)
  └─ 3 Rounds created: [R1, R2, R3]
  └─ Assignment to Student (ID: 101) created

Student starts R1:
  └─ Context created (purpose: "faculty_assignment:1")
  └─ Session created (links to context)
  └─ Round created (type: aptitude, practice_type: mcq)
  └─ RoundAttempt link created:
       assignment_id: 1
       assessment_round_id: R1
       session_id: S1
       round_id: RND1

Student completes R1:
  └─ AssessmentRound status → "completed"
  └─ Score calculated
  └─ finalize_faculty_assigned_attempt() called
  └─ Session closed
  └─ Context closed

Student returns to assignments page:
  └─ Backend serializes progress:
       - R1 status: "evaluated"
       - R2 status: "not_started"
       - next_round: R2 (now eligible)
```

## Frontend Navigation Flow

```
Dashboard
  └─ "Faculty Assigned Assessments" section
      └─ Shows inline preview of assignments
      
Sidebar → Practice (expand)
  └─ "Assigned Assessments"
      └─ /practice/assigned (dedicated page)
          └─ Click "Start MCQ Round"
              └─ /aptitude (with assignment context)
                  └─ Complete questions
                      └─ Results page
                          └─ Back to /practice/assigned
                              └─ Next round unlocked

Practice Overview
  └─ Purple banner at top
      └─ "Faculty Assigned Assessments"
          └─ Click → /practice/assigned
```

## Error Handling

### Common Errors

1. **409 - Round Already Attempted**
   ```
   Student tries to start Round 1 again
   → Backend rejects
   → Frontend shows: "This round has already been attempted"
   ```

2. **409 - Previous Round Not Complete**
   ```
   Student tries to start Round 3 without completing Round 2
   → Backend rejects
   → Frontend shows: "Complete the earlier required round first"
   ```

3. **403 - Not Available Yet**
   ```
   Assessment has availability_start in future
   → Backend rejects
   → Frontend shows: "This assessment is not available yet"
   ```

4. **403 - No Longer Available**
   ```
   Assessment has availability_end in past
   → Backend rejects
   → Frontend shows: "This assessment is no longer available"
   ```

## Visual States

### Round States
- **not_started** - Gray, locked icon if not next
- **in_progress** - Blue, animated pulse
- **attempt_completed** - Emerald, waiting for evaluation
- **evaluation_pending** - Amber, under review
- **evaluated** - Emerald, score displayed
- **failed** - Red, error icon

### Assignment States
- **not_started** - No rounds completed
- **in_progress** - Some rounds completed
- **evaluation_pending** - All rounds done, some under review
- **completed** - All rounds evaluated

## Testing Checklist

### Backend Tests
- [ ] Create assessment with multiple rounds
- [ ] Assign to multiple students
- [ ] Student starts Round 1 successfully
- [ ] RoundAttempt link created correctly
- [ ] Round completion finalizes session
- [ ] Round 2 becomes available after Round 1
- [ ] Cannot start Round 2 before Round 1
- [ ] Cannot start Round 1 twice
- [ ] Availability windows enforced
- [ ] Score calculation correct for all round types

### Frontend Tests
- [ ] Assignments load on dashboard
- [ ] Sidebar shows "Assigned Assessments"
- [ ] Dedicated page loads with all assignments
- [ ] Next round highlighted correctly
- [ ] Locked rounds show lock icon
- [ ] Start button opens correct page (MCQ/Coding/Interview)
- [ ] State passed correctly to assessment pages
- [ ] Progress updates after round completion
- [ ] All rounds completed shows success message
- [ ] Sequential numbering displays correctly
- [ ] Mobile responsive layout works

### Integration Tests
- [ ] Complete MCQ → Coding → Interview sequence
- [ ] Complete 3x MCQ rounds (different types)
- [ ] Test availability window boundaries
- [ ] Test with expired assessment
- [ ] Test with 10 students (load testing)
- [ ] Test concurrent round attempts (should fail)
- [ ] Test session recovery after browser crash

## Success Metrics

1. **Student can see assignments** ✓
2. **Student can start correct round type** ✓
3. **Sequential enforcement works** ✓
4. **Scores recorded correctly** ✓
5. **Progress updates in real-time** ✓
6. **Multiple rounds in sequence work** ✓
7. **All round types supported** ✓
8. **Faculty can monitor progress** ✓

## Conclusion

The complete flow is now implemented with:
- ✅ Backend creates proper links between assignments and attempts
- ✅ Frontend passes assignment context to assessment pages
- ✅ Sequential enforcement at both frontend and backend
- ✅ Clear visual feedback for which round is next
- ✅ Proper navigation to MCQ/Coding/Interview pages based on round type
- ✅ Score tracking and progress updates
- ✅ Multiple entry points for discoverability

Students now have a complete guided experience through multi-round faculty assignments with proper sequential flow and clear visual feedback at every step.
