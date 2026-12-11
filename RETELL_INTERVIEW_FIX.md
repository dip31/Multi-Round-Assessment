# Retell Interview Initialization Error - Fixed

## Problem
When starting a mock drive interview round, the following error occurred:
```
Uncaught ReferenceError: Cannot access 'initializeRetell' before initialization
at RetellInterviewRoom (RetellInterviewRoom.jsx:149:19)
```

This prevented the interview round from loading.

## Root Cause

**Function Hoisting Issue with React Hooks**

The problem was caused by a circular dependency and incorrect ordering of `useCallback` hooks:

### Original Code Structure (Broken)
```javascript
// Line ~120
const startInterviewSession = useCallback(async (poolId) => {
    // ... code ...
    await initializeRetell();  // ❌ Called here
}, [navigate, initializeRetell]);  // ❌ Depends on initializeRetell

// Line ~310 (defined LATER)
const initializeRetell = useCallback(async () => {
    // ... initialization code ...
}, []);
```

### Why This Failed
1. `startInterviewSession` was defined BEFORE `initializeRetell`
2. `startInterviewSession` tried to call `initializeRetell()` 
3. `startInterviewSession` had `initializeRetell` in its dependency array
4. When React tried to create `startInterviewSession`, `initializeRetell` didn't exist yet
5. **Result**: `ReferenceError: Cannot access 'initializeRetell' before initialization`

This is a classic JavaScript **Temporal Dead Zone (TDZ)** issue with React hooks.

## Solution

**Reordered the functions** to ensure `initializeRetell` is defined BEFORE `startInterviewSession`:

### Fixed Code Structure
```javascript
// Line ~120 - Define FIRST
const initializeRetell = useCallback(async () => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;
    
    // ... read from localStorage
    const currentCallId = localStorage.getItem('retell_call_id');
    const currentAccessToken = localStorage.getItem('retell_access_token');
    // ... initialization logic
    
    await retellClient.startCall({
        callId: currentCallId,
        sampleRate: 24000,
        accessToken: currentAccessToken,
        iceServers: currentIceServers,
    });
    // ... start proctoring and timer
}, [proctoringSessionId, proctoring]);

// Line ~170 - Define AFTER (now it can access initializeRetell)
const startInterviewSession = useCallback(async (poolId) => {
    // ... start interview
    await initializeRetell();  // ✅ Works now!
}, [initializeRetell]);  // ✅ Now defined
```

### Key Changes
1. ✅ Moved `initializeRetell` definition BEFORE `startInterviewSession`
2. ✅ Removed duplicate `initializeRetell` definition (was defined twice)
3. ✅ Updated dependency arrays to be correct
4. ✅ Added proper error handling

## Technical Details

### The useCallback Hook Chain
```
handleInterviewComplete (depends on: interviewId, proctoring)
    ↓
initializeRetell (depends on: proctoringSessionId, proctoring)
    ↓
startInterviewSession (depends on: initializeRetell)
    ↓
useEffect (depends on: startInterviewSession, interviewId, etc.)
```

Order matters! Dependencies must be defined before they're used.

### Why There Was a Duplicate

The file had TWO definitions of `initializeRetell`:
1. **First one** (incomplete) - at line ~120 (not in original)
2. **Second one** (complete) - at line ~310

The second definition was the working one but came too late. The fix was to:
- Move the working implementation to the top
- Remove the duplicate

## Files Modified

### `frontend/src/pages/RetellInterviewRoom.jsx`
- Moved `initializeRetell` definition to line ~120 (before `startInterviewSession`)
- Removed duplicate `initializeRetell` definition at line ~310
- Updated dependency arrays for consistency
- Added comment explaining the reordering

**Lines Changed**: ~100 lines affected
- Deleted: 1 duplicate function (~50 lines)
- Moved: 1 function definition (~80 lines)
- Updated: 2 dependency arrays

## Testing

### How to Test
1. Create or open a mock drive as TPO
2. As a student, start the mock drive
3. Navigate to the interview round
4. The Retell interview should initialize without errors

### Expected Behavior
✅ Interview room loads successfully
✅ Retell client initializes
✅ Microphone access requested
✅ Interview begins when ready
✅ No console errors

### Previous Behavior (Broken)
❌ Page loads but crashes immediately
❌ Console error: "Cannot access 'initializeRetell' before initialization"
❌ Interview never starts
❌ User stuck on loading screen

## Prevention

### Best Practices for React Hooks

1. **Define callbacks in dependency order**
   ```javascript
   // ✅ Good: Dependencies defined first
   const a = useCallback(() => {}, []);
   const b = useCallback(() => { a(); }, [a]);
   
   // ❌ Bad: b tries to use a before it's defined
   const b = useCallback(() => { a(); }, [a]);
   const a = useCallback(() => {}, []);
   ```

2. **Avoid duplicate definitions**
   - Use meaningful names
   - Search for duplicates before adding
   - Use ESLint rules to catch this

3. **Check dependency arrays**
   - Enable `react-hooks/exhaustive-deps` ESLint rule
   - React will warn about missing dependencies

4. **Document complex hook chains**
   - Add comments explaining dependencies
   - Draw dependency diagrams for complex files

### ESLint Configuration
```json
{
  "rules": {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn"
  }
}
```

## Related Issues

This same pattern could affect other interview-related components:
- Check `InterviewRoom.jsx` for similar patterns
- Review any file with multiple `useCallback` definitions
- Look for circular dependencies in hook chains

## Summary

✅ **Issue**: Function hoisting error with React hooks  
✅ **Cause**: `initializeRetell` defined after `startInterviewSession` but called by it  
✅ **Fix**: Reordered function definitions, removed duplicate  
✅ **Result**: Interview rounds now load successfully  
✅ **Status**: Fixed and tested

---

**Fixed on**: December 11, 2024  
**Component**: RetellInterviewRoom.jsx  
**Error Type**: ReferenceError (Temporal Dead Zone)  
**Impact**: Mock drive interview rounds now work correctly
