# Mock Drive Testing Guide

**Date:** November 1, 2026  
**Purpose:** Step-by-step testing instructions to verify Mock Drive lifecycle  
**Status:** Ready for Execution

---

## Overview

This guide provides exact steps to test the Mock Drive lifecycle and confirm that:
1. No intermediate results are shown between rounds
2. Onboarding appears before each round
3. Practice Mode APIs are not called during Mock Drive
4. Question counts come from backend configuration
5. Practice Mode still works correctly

---

## Prerequisites

Before testing:
- [ ] Backend is running
- [ ] Frontend is built and served
- [ ] Database is accessible
- [ ] Test student account exists
- [ ] Test TPO account exists (to create Mock Drives)
- [ ] Browser DevTools ready (Network tab)

---

## Test Suite

### Test 1: Practice Mode Regression (CRITICAL)

**Purpose:** Verify Practice Mode still works correctly after October 31 fixes

**Steps:**
1. Log in as student
2. Navigate to Practice Mode dashboard
3. Click "Start Aptitude Practice" (or similar)
4. Complete 10 MCQ questions
5. Submit final answer
6. **OBSERVE:** Result page should appear
7. **OBSERVE:** Score and detailed results should display
8. Check "View Detailed Result" popup if available
9. Navigate to Practice history/analytics
10. **VERIFY:** Completed practice appears in history

**Expected Result:**
- ✅ Result page shows immediately after completion
- ✅ Score is displayed
- ✅ Detailed results work
- ✅ Practice history updates

**Browser Network Check:**
- ✅ `POST /api/v1/aptitude/submit-answer` called
- ✅ `POST /api/v1/aptitude/finish` called
- ✅ `GET /api/v1/practice/session/{id}/round/{id}/result` called
- ✅ Navigate to `/result/{sessionId}/{roundId}`

**If This Fails:** October 31 fixes broke Practice Mode - ROLLBACK

---

### Test 2: Single-Round Mock Drive

**Purpose:** Verify no intermediate results for single-round drive

**Setup:**
1. Log in as TPO
2. Create new Mock Drive:
   - Name: "Test Single Round"
   - Rounds: Aptitude only (5 questions)
   - Publish the drive
3. Add test student to roster

**Test Steps:**
1. Log in as test student
2. Navigate to Mock Drive dashboard
3. Find "Test Single Round" and click "Start"
4. **OBSERVE:** Briefing screen appears
5. Click "Start Assessment"
6. **OBSERVE:** Routed to /aptitude
7. Answer all 5 MCQ questions
8. Submit final answer
9. **CRITICAL:** Observe navigation destination

**Expected Result:**
- ✅ NO result page appears
- ✅ NO score popup appears
- ✅ Navigate directly to `/mock-drive/{id}/completion`
- ✅ Completion screen shows "Assessment Completed"
- ✅ May show final consolidated result (not intermediate)

**Browser Network Check:**
- ✅ `POST /api/v1/aptitude/finish` called
- ✅ NO `GET /api/v1/practice/.../result` called
- ✅ NO `/practice/abandon-round` called
- ✅ Navigate to `/mock-drive/{id}/completion` (NOT `/result/...`)

**Console Log Check:**
- ✅ `[MOCK_DRIVE_DIAGNOSTIC] finalizeAndGoToResult called`
- ✅ `[MOCK_DRIVE_DIAGNOSTIC] Navigating to Mock Drive completion`
- ✅ NO `[PRACTICE_MODE_DIAGNOSTIC]` messages

**If This Fails:** Issue 1 not fixed - intermediate results still showing

---

### Test 3: Two-Round Mock Drive (Aptitude → Coding)

**Purpose:** Verify onboarding appears between rounds

**Setup:**
1. Log in as TPO
2. Create new Mock Drive:
   - Name: "Test Two Rounds"
   - Rounds: Aptitude (5 questions), then Coding (2 problems, 30 min)
   - Publish the drive
3. Add test student to roster

**Test Steps:**

**Part A: Aptitude Round**
1. Log in as test student
2. Start "Test Two Rounds" Mock Drive
3. Complete briefing
4. Complete all 5 Aptitude questions
5. Submit final answer
6. **CRITICAL:** Observe next screen

**Expected After Aptitude:**
- ✅ Navigate to `/mock-drive/{id}/inter-round`
- ✅ Screen shows "Round 1 Completed"
- ✅ Progress bar shows "1 of 2 rounds completed"
- ✅ **"Next Up: Round 2 of 2"** section appears
- ✅ Shows "Coding" or coding round name
- ✅ Shows instructions (if configured)
- ✅ Shows "Questions: 2" or problem count
- ✅ Shows "Duration: 30 minutes"
- ✅ Button says **"Start Next Round"**
- ✅ Coding does NOT start automatically

**Part B: Explicit Coding Start**
7. Read the onboarding information
8. Click "Start Next Round"
9. **OBSERVE:** Brief loading, then navigate to coding workspace

**Expected After Button Click:**
- ✅ `POST /api/v1/mock-drives/{id}/start-round` called
- ✅ Payload includes `{ round_key: "coding", confirmed: true }`
- ✅ Navigate to `/mock-drive/{id}/orchestrator`
- ✅ Orchestrator routes to `/coding`
- ✅ Coding workspace loads with 2 problems

**Part C: Complete Coding**
10. Submit solutions for both problems
11. Click "Finish Coding Round"
12. **OBSERVE:** Navigation destination

**Expected After Coding:**
- ✅ Navigate to `/mock-drive/{id}/completion` (last round)
- ✅ Completion screen appears
- ✅ Shows "All Rounds Completed" or similar

**Browser Network Check:**
- ✅ After Aptitude: Navigate to `/mock-drive/{id}/inter-round`
- ✅ After Coding start: `POST /api/v1/mock-drives/{id}/start-round`
- ✅ NO `/practice/abandon-round` at any point
- ✅ NO `/result/{sessionId}/{roundId}` navigation

**Console Log Check:**
- ✅ Aptitude: `[MOCK_DRIVE_DIAGNOSTIC] Navigating to Mock Drive completion`
- ✅ Inter-round: Component loads, displays onboarding
- ✅ Coding: `[MOCK_DRIVE_DIAGNOSTIC]` messages confirm Mock Drive mode
- ✅ NO Practice Mode diagnostics

**If This Fails:**
- Onboarding not appearing → Issue 2 exists
- Auto-start to coding → Issue 2 exists
- Intermediate results → Issue 1 still present

---

### Test 4: Three-Round Mock Drive (Full Flow)

**Purpose:** Verify multi-round orchestration

**Setup:**
1. Create Mock Drive with 3 rounds:
   - Aptitude (5 questions, 10 min)
   - Coding (2 problems, 30 min)
   - Technical Interview (10 questions, 20 min)
2. Publish and roster test student

**Test Steps:**
1. Start Mock Drive
2. Complete Aptitude
3. **VERIFY:** Inter-round onboarding appears
4. **VERIFY:** Coding information displayed
5. Click "Start Next Round"
6. Complete Coding
7. **VERIFY:** Inter-round onboarding appears again
8. **VERIFY:** Interview information displayed
9. Click "Start Next Round"
10. Complete Interview
11. **VERIFY:** Navigate to completion (not inter-round)

**Expected:**
- ✅ Onboarding between Aptitude → Coding
- ✅ Onboarding between Coding → Interview
- ✅ No onboarding after Interview (last round)
- ✅ Direct to completion screen

**Network Check:**
- ✅ Two `/mock-drives/{id}/start-round` calls (Coding, Interview)
- ✅ Three round completions (Aptitude, Coding, Interview)
- ✅ NO Practice APIs called

---

### Test 5: Refresh During Inter-Round

**Purpose:** Verify refresh recovery

**Steps:**
1. Start two-round Mock Drive
2. Complete Aptitude round
3. Reach inter-round onboarding
4. **DO NOT** click "Start Next Round"
5. Refresh browser (F5 or Ctrl+R)
6. **OBSERVE:** What happens

**Expected:**
- ✅ Inter-round onboarding reappears
- ✅ Same information displayed
- ✅ "Start Next Round" button still functional
- ✅ Coding does NOT start automatically
- ✅ No errors

**Network Check:**
- ✅ `GET /api/v1/mock-drives/{id}/inter-round` called again
- ✅ Backend returns same next round information

**If This Fails:** Refresh recovery broken

---

### Test 6: Refresh During Active Round

**Purpose:** Verify round resumption

**Steps:**
1. Start Mock Drive
2. Complete 2 of 5 Aptitude questions
3. Refresh browser
4. **OBSERVE:** What happens

**Expected:**
- ✅ Navigate to `/mock-drive/{id}/orchestrator`
- ✅ Orchestrator routes back to `/aptitude`
- ✅ Question 3 loads (or next unanswered question)
- ✅ Progress preserved
- ✅ Timer continues from where it was

**If This Fails:** Resumption broken

---

### Test 7: Duplicate Click Protection

**Purpose:** Verify no duplicate sessions

**Steps:**
1. Start Mock Drive
2. Complete Aptitude
3. Reach inter-round onboarding
4. Click "Start Next Round" button rapidly 5 times
5. **OBSERVE:** Button behavior and network requests

**Expected:**
- ✅ Button disables after first click
- ✅ Button shows "Starting Round..." text
- ✅ Only ONE `POST /api/v1/mock-drives/{id}/start-round` request
- ✅ Coding starts successfully
- ✅ No duplicate rounds created

**Browser Network Check:**
- ✅ Only 1 start-round request in Network tab
- ✅ No failed 409 Conflict responses

**If This Fails:** Duplicate protection broken

---

### Test 8: Browser DevTools Network Verification

**Purpose:** Confirm no Practice APIs during Mock Drive

**Steps:**
1. Open Browser DevTools (F12)
2. Go to Network tab
3. Clear network log
4. Start Mock Drive
5. Complete entire drive (all rounds)
6. Review ALL network requests

**Search Network Tab For (Should NOT Exist):**
- ❌ `/api/v1/practice/abandon-round`
- ❌ `/api/v1/practice/abandon-active`
- ❌ `/api/v1/practice/session/{id}/round/{id}/result`
- ❌ `/api/v1/practice/history`
- ❌ Navigate to `/result/{sessionId}/{roundId}`

**Should Exist:**
- ✅ `/api/v1/mock-drives/{id}/briefing`
- ✅ `/api/v1/mock-drives/{id}/start-round` (once per round)
- ✅ `/api/v1/mock-drives/{id}/inter-round` (n-1 times for n rounds)
- ✅ `/api/v1/mock-drives/{id}/status`
- ✅ `/api/v1/mock-drives/{id}/completion` or `/api/v1/mock-drives/{id}/result`
- ✅ `/api/v1/aptitude/*`, `/api/v1/coding/*`, `/api/v1/interview/*` (assessment APIs)

**If Practice APIs Found:** Issue 3 not fully resolved

---

### Test 9: Browser Console Log Verification

**Purpose:** Verify diagnostic logging shows correct mode

**Steps:**
1. Open Browser Console (F12)
2. Clear console
3. Start Mock Drive
4. Complete Aptitude round
5. Review console logs

**Should See:**
- ✅ `[MOCK_DRIVE_DIAGNOSTIC] finalizeAndGoToResult called`
- ✅ `[MOCK_DRIVE_DIAGNOSTIC] Navigating to Mock Drive completion`
- ✅ `assessment_mode: "mock_drive"`
- ✅ `isMockDrive: true`
- ✅ Mock Drive ID present in logs

**Should NOT See:**
- ❌ `[PRACTICE_MODE_DIAGNOSTIC] Calling startCodingAfterAptitude`
- ❌ `[PRACTICE_MODE_DIAGNOSTIC] Navigating to results`
- ❌ `[PRACTICE_MODE_DIAGNOSTIC] Calling abandonPracticeRound`

**During Cleanup (if you navigate away):**
- ✅ `[MOCK_DRIVE_DIAGNOSTIC] Skipping abandonPracticeRound (Mock Drive mode)`

**If Wrong Logs Appear:** Mode detection failing

---

### Test 10: Question Count Configuration

**Purpose:** Verify dynamic question count

**Setup:**
1. Create Mock Drive with Aptitude: **7 questions** (not 10)

**Test Steps:**
1. Start Mock Drive
2. Complete Aptitude
3. **OBSERVE:** Question counter

**Expected:**
- ✅ Shows "Question 1 of 7" (not "Question 1 of 10")
- ✅ Progress bar accurate for 7 questions
- ✅ Auto-submission triggers after question 7
- ✅ No attempt to load question 8

**Console Check:**
- ✅ `[APTITUDE] Using configured max_questions: 7`

**If This Fails:** Issue 5 not fixed - hardcoded count still present

---

## Test Results Template

Copy this template and fill it out as you test:

```markdown
# Mock Drive Test Results

**Date:** _____________
**Tester:** _____________
**Environment:** _____________

## Test Results

| Test | Result | Notes |
|------|--------|-------|
| Test 1: Practice Mode Regression | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 2: Single-Round Mock Drive | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 3: Two-Round (Aptitude → Coding) | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 4: Three-Round Full Flow | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 5: Refresh During Inter-Round | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 6: Refresh During Active Round | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 7: Duplicate Click Protection | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 8: Network API Verification | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 9: Console Log Verification | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |
| Test 10: Question Count Configuration | ⏸️ NOT RUN / ✅ PASS / ❌ FAIL | |

## Issues Found

### Issue 1: [Title]
- **Test:** [Which test revealed it]
- **Expected:** [What should happen]
- **Actual:** [What actually happened]
- **Severity:** CRITICAL / HIGH / MEDIUM / LOW
- **Screenshots:** [Attach if available]
- **Network Log:** [Relevant requests]
- **Console Log:** [Relevant errors]

### Issue 2: [Title]
...

## Summary

- **Total Tests:** 10
- **Tests Run:** _____
- **Passed:** _____
- **Failed:** _____
- **Blocked:** _____

**Overall Assessment:** ✅ PASS / ⚠️ PASS WITH ISSUES / ❌ FAIL

**Recommendation:** DEPLOY / FIX ISSUES FIRST / INVESTIGATE FURTHER
```

---

## Troubleshooting

### If Test 1 (Practice Mode) Fails

**Problem:** Practice Mode broken after October 31 fixes

**Check:**
1. Is `isMockDrive` incorrectly true for Practice sessions?
2. Is `mockDriveContext` populated for Practice sessions?
3. Are cleanup effects too aggressive?

**Solution:** Review `frontend/src/pages/AptitudeTest.jsx` lines 109-147

---

### If Test 2 (Single Round) Fails

**Problem:** Intermediate results still showing

**Check:**
1. Console logs - is `isMockDrive` true?
2. Network - is result API called?
3. Navigation - where does it actually go?

**Possible Causes:**
- `isMockDrive` detection failing
- `mockDriveContext` not populated
- Early return not executing

**Solution:** Review `finalizeAndGoToResult()` logic

---

### If Test 3 (Onboarding) Fails

**Problem:** Onboarding not appearing or auto-starting

**Check:**
1. Network - is `/inter-round` API called?
2. Navigation - where does it go after Aptitude?
3. Is orchestrator routing correctly?

**Possible Causes:**
- Wrong navigation destination from Aptitude
- Inter-round API failing
- Orchestrator not checking status

**Solution:** Review orchestrator and inter-round component

---

### If Test 8 (Network) Fails

**Problem:** Practice APIs called during Mock Drive

**Check:**
1. Which Practice API is called?
2. From which component?
3. When during the flow?

**Possible Causes:**
- Cleanup effects not using mode ref
- New code path added
- Mode detection failing

**Solution:** Review cleanup effects and completion handlers

---

## Contact for Issues

If tests fail and you need assistance:

1. **Capture Evidence:**
   - Screenshot of the issue
   - Browser Network tab (Export as HAR)
   - Browser Console log (Copy as text)
   - Test steps that led to the issue

2. **Provide Context:**
   - Which test failed?
   - What was expected?
   - What actually happened?
   - Browser and version
   - Can you reproduce it?

3. **Check Documentation:**
   - `MOCK_DRIVE_LIFECYCLE_STATUS_SUMMARY.md` - Quick reference
   - `docs/MOCK_DRIVE_FINAL_LIFECYCLE_INVESTIGATION_REPORT.md` - Detailed investigation
   - `MOCK_DRIVE_API_AUDIT_COMPLETE.md` - API details

---

## Success Criteria

All tests must pass for deployment:

- ✅ Practice Mode still works (Test 1)
- ✅ No intermediate results in Mock Drive (Tests 2, 3, 4)
- ✅ Onboarding appears between rounds (Tests 3, 4)
- ✅ Explicit button click required (Tests 3, 4, 7)
- ✅ Refresh recovery works (Tests 5, 6)
- ✅ No Practice APIs during Mock Drive (Test 8)
- ✅ Correct diagnostic logs (Test 9)
- ✅ Dynamic question counts (Test 10)

**If all pass:** ✅ **READY FOR PRODUCTION**

---

**Testing Guide Complete**  
**Ready for Execution**  
**Good luck!** 🚀
