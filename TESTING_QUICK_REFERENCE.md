# Mock Drive Isolation Fixes - Testing Quick Reference

**Purpose:** Quick guide for QA testing the Mock Drive and Practice Mode isolation fixes

## What Changed?

1. **AptitudeTest.jsx** - Fixed cleanup + dynamic question count
2. **CodingRoundV2.jsx** - Fixed cleanup
3. **HumanLikeInterview.jsx** - Added diagnostics only

## How to Test

### Open Browser Console
Press `F12` and go to Console tab. Look for these log prefixes:
- `[MOCK_DRIVE_DIAGNOSTIC]` - Mock Drive events
- `[PRACTICE_MODE_DIAGNOSTIC]` - Practice Mode events

### Quick Test Scenarios

#### Scenario 1: Mock Drive MCQ (5 Questions)
1. Start a Mock Drive with MCQ round configured for 5 questions
2. **Check:** Progress shows "Question 1 of 5" (not "of 10")
3. **Check:** Console shows `[MOCK_DRIVE_DIAGNOSTIC]` logs
4. Complete all 5 questions
5. **Check:** Should NOT see `/result/` URL
6. **Check:** Should navigate to `/drive/{id}/inter-round`
7. Open Network tab (F12) and check:
   - ❌ Should NOT see `POST /practice/rounds/.../abandon`

#### Scenario 2: Practice Mode MCQ (10 Questions)
1. Start standalone Practice Mode MCQ
2. **Check:** Progress shows "Question 1 of 10"
3. **Check:** Console shows `[PRACTICE_MODE_DIAGNOSTIC]` logs
4. Navigate away (click Dashboard or close tab)
5. **Check:** Console should show "Calling abandonPracticeRound"
6. Open Network tab:
   - ✅ Should see `POST /practice/rounds/.../abandon`

#### Scenario 3: Mock Drive Multi-Round
1. Start Mock Drive: MCQ → Coding → Interview
2. Complete MCQ round
3. **Check:** Navigate to inter-round (NOT result page)
4. Complete Coding round
5. **Check:** Navigate to inter-round (NOT result page)
6. Complete Interview
7. **Check:** Navigate to Mock Drive completion page

## What to Look For

### ✅ CORRECT Behavior
- Mock Drive shows configured question count (not hardcoded 10)
- Mock Drive navigates to `/drive/{id}/inter-round` after each round
- Practice Mode navigates to `/result/{sessionId}/{roundId}`
- Console logs show correct mode detection
- Network tab shows NO `abandon` calls during Mock Drive cleanup

### ❌ INCORRECT Behavior (Report as Bug)
- Mock Drive shows "of 10" when backend configured 5
- Mock Drive navigates to `/result/` pages
- Practice Mode doesn't call `abandonPracticeRound`
- Console shows wrong mode detection
- Network tab shows `abandon` calls during Mock Drive

## Console Log Examples

### Mock Drive Cleanup (GOOD)
```
[MOCK_DRIVE_DIAGNOSTIC] AptitudeTest cleanup effect executing {
  assessment_mode: 'mock_drive',
  will_call_abandonPracticeRound: false
}
[MOCK_DRIVE_DIAGNOSTIC] Skipping abandonPracticeRound (Mock Drive mode)
```

### Practice Mode Cleanup (GOOD)
```
[PRACTICE_MODE_DIAGNOSTIC] AptitudeTest cleanup effect executing {
  assessment_mode: 'practice',
  will_call_abandonPracticeRound: true
}
[PRACTICE_MODE_DIAGNOSTIC] Calling abandonPracticeRound for aptitude round: 789
```

### Wrong Mode Detection (BAD - Report This!)
```
[PRACTICE_MODE_DIAGNOSTIC] Calling abandonPracticeRound...
```
^ If you see this during Mock Drive, that's a bug!

## Network Tab Verification

### Filter: `abandon`
- **Mock Drive:** Should show 0 results
- **Practice Mode:** Should show 1+ results (one per round)

### Filter: `inter-round`
- **Mock Drive:** Should show navigation requests
- **Practice Mode:** Should show 0 results

## Quick Smoke Test (5 minutes)

1. ✅ Start Mock Drive (5 question MCQ)
2. ✅ Complete round - verify question count correct
3. ✅ Verify navigation to inter-round
4. ✅ Start Practice Mode (10 question MCQ)
5. ✅ Complete round - verify question count correct
6. ✅ Verify navigation to result page
7. ✅ Check console logs for correct mode
8. ✅ Check network tab - no abandon during Mock Drive

**All pass?** ✅ Fixes working correctly!  
**Any fail?** ❌ Report issue with console logs + network tab screenshot

---

**Questions?** Check `MOCK_DRIVE_ISOLATION_FIXES_SUMMARY.md` for full details.
