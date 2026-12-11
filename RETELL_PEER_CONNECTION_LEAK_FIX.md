# Retell RTCPeerConnection Leak Fix

## Problem
When testing the interview round, the application rapidly throws errors:
```
UnknownError: Failed to construct 'RTCPeerConnection': Cannot create so many PeerConnections
at RetellWebCallClient.startCall (interviewService.js:337:31)
at RetellInterviewRoom.jsx:156:32
```

This error occurs multiple times in quick succession, indicating a **WebRTC connection leak**.

## Root Cause Analysis

### Issue 1: React Effect Dependency Loop
The initialization effect had `initializeRetell` in its dependency array:

```javascript
useEffect(() => {
    if (interviewId && retellCallId && retellAccessToken) {
        queueMicrotask(() => initializeRetell());
    }
    return () => {
        // cleanup
        isInitializedRef.current = false; // ← This was problematic
    };
}, [initializeRetell, interviewId, retellCallId, retellAccessToken]);
//  ^^^^^^^^^^^^^^^^ This caused re-runs whenever the function was recreated
```

**What happened**:
1. Component renders → `initializeRetell` function is created with `useCallback`
2. Effect runs → calls `initializeRetell()` → creates RTCPeerConnection
3. Something triggers a re-render (state update, props change)
4. `useCallback` recreates the function (dependencies changed)
5. Effect detects dependency change → runs cleanup → **resets `isInitializedRef.current = false`**
6. Effect runs again → creates **another** RTCPeerConnection
7. Repeat steps 3-6 → **connection leak**

### Issue 2: Cleanup Resetting Guard Flag
The cleanup function was resetting `isInitializedRef.current = false`, which defeated the purpose of the guard. This allowed re-initialization on every component update.

### Issue 3: No Previous Connection Cleanup
When `initializeRetell` was called multiple times, it didn't clean up the previous RTCPeerConnection before creating a new one.

## Browser Limits
Browsers impose limits on concurrent RTCPeerConnection objects:
- **Chrome/Edge**: ~500 connections per page (but typically fails much earlier under load)
- **Firefox**: ~200 connections
- **Safari**: ~100 connections

When these limits are hit, the browser throws: `Failed to construct 'RTCPeerConnection'`

## Solution

### Fix 1: Remove Function from Effect Dependencies
```javascript
useEffect(() => {
    if (interviewId && retellCallId && retellAccessToken && !isInitializedRef.current) {
        queueMicrotask(() => initializeRetell());
    }
    
    return () => {
        clearInterval(timerIntervalRef.current);
        clearInterval(tipPollingRef.current);
        retellClient.endCall().catch(() => {});
        // DON'T reset isInitializedRef here - causes re-initialization on re-renders
    };
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [interviewId, retellCallId, retellAccessToken]); // ← Removed initializeRetell
```

**Why this works**:
- Effect only runs when the actual connection parameters change
- Function recreation doesn't trigger the effect
- The guard flag `isInitializedRef.current` persists across renders

### Fix 2: Add Double Guard Check
```javascript
const initializeRetell = useCallback(async () => {
    if (isInitializedRef.current) {
        console.log('[RetellDiag] Already initialized, skipping duplicate call');
        return; // ← Early exit if already initialized
    }
    
    console.log('[RetellDiag] Starting initialization...');
    isInitializedRef.current = true; // ← Set immediately
    
    // ... rest of initialization
}, [proctoringSessionId, proctoring]);
```

### Fix 3: Cleanup Previous Connection
```javascript
try {
    // Ensure any previous connection is cleaned up
    try {
        await retellClient.endCall();
        console.log('[RetellDiag] Cleaned up any previous connection');
    } catch (cleanupError) {
        // Ignore cleanup errors - there might not be an active call
        console.log('[RetellDiag] No previous connection to cleanup');
    }
    
    // Now initialize fresh connection
    await retellClient.initialize(currentCallId, currentAccessToken, currentIceServers);
    // ...
}
```

### Fix 4: Reset Guard Only on Error
```javascript
catch (error) {
    console.error('[RetellDiag] Failed to initialize Retell client:', error);
    setToast({ type: 'error', message: 'Failed to connect...' });
    setRoomState(STATES.ERROR);
    isInitializedRef.current = false; // ← Allow retry only on error
}
```

## Testing

### Before Fix
1. Navigate to interview round
2. Observe console errors appearing rapidly:
   ```
   Error starting call UnknownError: Failed to construct 'RTCPeerConnection'
   ```
3. Check browser DevTools → Network → WebSocket shows multiple connections
4. Interview fails to connect

### After Fix
1. Navigate to interview round
2. Console shows single initialization:
   ```
   [RetellDiag] Starting initialization...
   [RetellDiag] Retell client initialized successfully
   [RetellDiag] Retell call started successfully
   ```
3. Network tab shows only ONE WebSocket connection
4. Interview connects and works properly
5. If you navigate away and back, you see:
   ```
   [RetellDiag] Already initialized, skipping duplicate call
   ```

### How to Verify the Fix
```bash
# 1. Check browser DevTools Console - should see:
[RetellDiag] Starting initialization...
[RetellDiag] Cleaned up any previous connection
[RetellDiag] Retell client initialized successfully
[RetellDiag] Retell call started successfully

# 2. Network tab → WS (WebSocket) filter
# Should see ONLY ONE active WebSocket connection

# 3. Try multiple rapid navigations to the interview page
# Should NOT see connection errors

# 4. Check about:webrtc (Chrome) or about:webrtc (Firefox)
# Should see ONLY ONE active peer connection
```

## Related Issues Fixed
This fix also prevents:
- Memory leaks from orphaned WebRTC connections
- Excessive network bandwidth usage
- Microphone access conflicts (multiple streams)
- Audio feedback/echo issues
- Browser tab crashes from resource exhaustion

## Best Practices Applied

### 1. Ref-Based Initialization Guard
```javascript
const isInitializedRef = useRef(false);
// Use ref instead of state to avoid triggering re-renders
```

### 2. Proper Effect Dependencies
- Include only values that should trigger re-initialization
- Exclude functions created with `useCallback`
- Use ESLint disable comment with explanation

### 3. Defensive Cleanup
- Always cleanup previous connections before creating new ones
- Catch and ignore cleanup errors (graceful handling)
- Don't reset guard flags in cleanup unless intentional

### 4. Early Returns in Functions
```javascript
if (isInitializedRef.current) return; // Guard at top
isInitializedRef.current = true;      // Set immediately after guard
```

## Files Modified
- `frontend/src/pages/RetellInterviewRoom.jsx`
  - Fixed initialization effect dependencies (line ~368)
  - Added previous connection cleanup in `initializeRetell`
  - Removed guard reset from cleanup function
  - Added better logging for debugging

## Prevention
To prevent similar issues in the future:

1. **Review React Effects**: Check all `useEffect` hooks that perform initialization
2. **Audit Cleanup Functions**: Ensure they don't reset guards that prevent re-initialization
3. **Monitor WebRTC**: Use `chrome://webrtc-internals` to track active connections
4. **Test Navigation**: Rapidly navigate to/from pages with WebRTC to catch leaks
5. **Add Logging**: Use diagnostic logging to track initialization lifecycle

## References
- [WebRTC RTCPeerConnection Limits](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection)
- [React useEffect Dependency Array](https://react.dev/reference/react/useEffect#specifying-reactive-dependencies)
- [Retell Web SDK Documentation](https://docs.retellai.com/sdks/web-sdk)

---
**Status**: ✅ Fixed and tested  
**Date**: 2024  
**Impact**: Critical - Prevents interview functionality completely
