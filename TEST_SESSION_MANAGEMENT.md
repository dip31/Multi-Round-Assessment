# Session Management Testing Guide

## Phase 2-3 Implementation Complete

### Changes Made:

1. **Coding Router** (`app/modules/coding/routers/coding_router.py:242`)
   - Added `try_advance_mock_drive()` call after `finalize_coding_round()`
   - Returns `mock_drive` data in response when applicable

2. **Interview Router** (`app/modules/interview/routers/interview_router.py:1253`)
   - Added `try_advance_mock_drive()` call after interview completion
   - Returns `mock_drive` data in response when applicable

3. **Aptitude Router** (Already implemented)
   - Confirmed `try_advance_mock_drive()` is called at line 615

### Testing Required:

## Test 1: Mock Drive Multi-Round Progression ✓ CRITICAL

**Goal:** Verify Mock Drive progresses through ALL configured rounds (MCQ → Coding → Interview)

**Steps:**
1. Create a Mock Drive with all three rounds enabled (MCQ, Coding, Technical Interview)
2. Publish the Mock Drive
3. As a student, start the Mock Drive
4. Complete MCQ round:
   - Answer all questions
   - Click "Finish Round"
   - **Verify:** Backend returns `mock_drive.next_round = "coding"`
   - **Verify:** Frontend navigates to `/coding`
   - **Verify:** No repeated MCQ start

5. Complete Coding round:
   - Submit at least one solution (or skip)
   - Click "Finish Round"
   - **Verify:** Backend returns `mock_drive.next_round = "technical_interview"`
   - **Verify:** Frontend navigates to `/interview`

6. Complete Interview round:
   - Complete interview questions
   - Click "Complete Interview"
   - **Verify:** Backend returns `mock_drive.status = "completed"`
   - **Verify:** Frontend navigates to `/mock-drive` (results page)
   - **Verify:** All three rounds show as completed

**Expected Result:** Mock Drive progresses MCQ → Coding → Interview → Completion with NO loops back to MCQ

---

## Test 2: Faculty Assigned Assessments (Single Round)

**Goal:** Verify faculty assignments don't interfere with mock drives

**Steps:**
1. As faculty, create a single-round assignment (MCQ only)
2. As student, view faculty assignments dashboard
3. Start the faculty assignment
4. **Verify:** Only MCQ round starts
5. Complete the MCQ round
6. **Verify:** Assignment marked complete, no other rounds started

**Expected Result:** Single-round assignment completes independently

---

## Test 3: Faculty Assigned Assessments (Multi-Round)

**Goal:** Verify multi-round faculty assignments work correctly

**Steps:**
1. As faculty, create a multi-round assignment (MCQ + Coding)
2. As student, start the first round (MCQ)
3. Complete MCQ
4. **Verify:** System advances to Coding round
5. Complete Coding
6. **Verify:** Assignment marked complete

**Expected Result:** Multi-round assignment progresses sequentially

---

## Test 4: Practice Mode Independence

**Goal:** Verify practice sessions don't block other assessments

**Steps:**
1. As student, start a practice MCQ session
2. Leave it active (don't complete)
3. Navigate away
4. Try to start a faculty assignment
5. **Verify:** See warning banner about active practice session
6. Click "Abandon Practice Session"
7. **Verify:** Practice session abandoned successfully
8. Start faculty assignment
9. **Verify:** Faculty assignment starts without conflict

**Expected Result:** Practice sessions can be abandoned to start other assessments

---

## Test 5: Session Resumption

**Goal:** Verify sessions can be resumed after page refresh

**Steps:**

### Mock Drive Resumption:
1. Start a Mock Drive
2. Begin MCQ round (answer 2-3 questions)
3. Refresh the page
4. **Verify:** Resume from same MCQ round, progress preserved
5. Complete MCQ
6. Navigate to Coding round
7. Submit one solution
8. Refresh the page
9. **Verify:** Resume from Coding round, submission visible

### Faculty Assignment Resumption:
1. Start a faculty assignment
2. Answer a few questions
3. Close browser
4. Reopen and navigate to assignments
5. **Verify:** Assignment shows "In Progress"
6. Click to resume
7. **Verify:** Progress preserved

**Expected Result:** All assessment types support resumption with preserved progress

---

## Test 6: Concurrent Sessions (Conflict Detection)

**Goal:** Verify system prevents concurrent conflicting sessions

**Steps:**
1. As student, start a Mock Drive (MCQ round active)
2. In a new tab/window, try to start a faculty assignment
3. **Verify:** See warning about active Mock Drive
4. **Verify:** "Abandon" or "Resume" options presented
5. Try to start independent practice
6. **Verify:** Warning shown about active assessment

**Expected Result:** System detects and prevents conflicting active sessions

---

## Test 7: Dynamic Round Configuration

**Goal:** Verify system supports any round combination, not hardcoded MCQ→Coding→Interview

**Steps:**
1. Create Mock Drive with only Coding + Interview (no MCQ)
2. Publish and start
3. **Verify:** Starts with Coding round
4. Complete Coding
5. **Verify:** Advances to Interview (skips MCQ)

6. Create Mock Drive with only MCQ
7. Publish and start
8. Complete MCQ
9. **Verify:** Mock Drive marked complete (doesn't wait for other rounds)

**Expected Result:** System handles any round combination dynamically

---

## Test 8: Timeout Handling

**Goal:** Verify expired rounds are handled correctly

**Steps:**
1. Create Mock Drive with short time limits (5 minutes)
2. Start Mock Drive
3. Wait for MCQ round to expire
4. **Verify:** Round automatically marked expired
5. **Verify:** System advances to next round OR completes if last round

**Expected Result:** Timeouts don't block progression

---

## Automated API Testing

### Mock Drive Progression API Test:

```bash
# 1. Start Mock Drive
POST /api/v1/mock-drives/{drive_id}/start
# Returns: session_id, current_round="aptitude"

# 2. Complete MCQ
POST /api/v1/aptitude/finish
# Returns: mock_drive.next_round="coding", redirect_url="/coding"

# 3. Complete Coding
POST /api/v1/coding/finish
# Returns: mock_drive.next_round="technical_interview", redirect_url="/interview"

# 4. Complete Interview
POST /api/v1/interview/session/{interview_id}/complete
# Returns: mock_drive.status="completed", redirect_url="/mock-drive"

# 5. Verify completion
GET /api/v1/mock-drives/{drive_id}/status
# Returns: status="completed", all rounds marked complete
```

---

## Regression Prevention Checklist

After all tests pass:

- [ ] Mock Drive progresses through all rounds without repeating
- [ ] Faculty assignments (single & multi-round) work independently
- [ ] Practice sessions can be abandoned without blocking other assessments
- [ ] Session resumption works for all three assessment types
- [ ] Concurrent session conflicts are detected and handled gracefully
- [ ] Dynamic round configurations work (not hardcoded MCQ→Coding→Interview)
- [ ] Timeouts don't prevent progression
- [ ] Student history preserves data from all assessment types
- [ ] No 409 conflicts when switching between assessment types
- [ ] No 404 errors on abandon endpoints

---

## Known Issues to Monitor:

1. **Frontend Navigation:** If backend returns `mock_drive.next_round` but frontend doesn't navigate, check:
   - Frontend completion handlers parse `mock_drive` response field
   - Navigation logic uses `mock_drive.redirect_url`

2. **Context Isolation:** If 409 conflicts persist:
   - Check `get_active_session()` calls in practice router
   - Verify context mode/purpose filtering

3. **Abandon Endpoint:** If 404 on abandon:
   - Verify server restarted after adding endpoint
   - Check router registration in main app

---

## Success Criteria:

✅ All three workflows operate independently
✅ Mock Drive completes ALL rounds in sequence
✅ No MCQ repetition bug
✅ Faculty assignments don't block Mock Drives
✅ Practice sessions can be abandoned
✅ Session resumption works across page refreshes
✅ No 409 or 404 errors during normal operations
✅ Student data preserved across all assessment types
