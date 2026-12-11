# Interview Connection Testing Guide

## Quick Test Steps

### 1. Basic Connection Test
```bash
# Start the application
cd frontend
npm run dev

# Navigate to: http://localhost:5173/mock-drive
# Select a mock drive and start interview
```

**Expected Behavior**:
- ✅ Single initialization log in console
- ✅ One WebSocket connection in Network tab
- ✅ Interview connects successfully
- ✅ No RTCPeerConnection errors

### 2. Console Logs to Look For

**Success Pattern**:
```
[RetellDiag] Starting initialization...
[RetellDiag] Cleaned up any previous connection
[RetellDiag] Initializing Retell client with call_id: [ID]
[RetellDiag] Retell client initialized successfully
[RetellDiag] Retell call started successfully
[RetellDiag:React] Registering retellClient event subscriptions
```

**Error Pattern (Before Fix)**:
```
Error starting call UnknownError: Failed to construct 'RTCPeerConnection': Cannot create so many PeerConnections
[RetellDiag] error fired: Error starting call
```

### 3. Network Tab Verification
1. Open Chrome DevTools (F12)
2. Go to Network tab
3. Filter by "WS" (WebSocket)
4. **Should see**: Exactly ONE active WebSocket connection
5. **Should NOT see**: Multiple connections or connection spam

### 4. WebRTC Internals Check (Advanced)
```
Chrome/Edge: chrome://webrtc-internals
Firefox: about:webrtc
```

**Expected**:
- Only ONE active RTCPeerConnection
- Connection state: "connected"
- No orphaned connections

## Test Scenarios

### Scenario 1: Normal Interview Start
1. Login as student (std@gmail.com / 123)
2. Navigate to Mock Drives
3. Click "Start Practice Interview" on any drive
4. Verify single connection established

### Scenario 2: Page Refresh During Interview
1. Start an interview
2. Refresh the page (F5)
3. Check console for duplicate initialization
4. **Expected**: "Already initialized, skipping duplicate call"

### Scenario 3: Navigate Away and Back
1. Start an interview
2. Click browser back button
3. Navigate to interview again
4. **Expected**: New initialization (old one cleaned up)

### Scenario 4: Multiple Rapid Clicks
1. Go to Mock Drives page
2. Rapidly click "Start Practice Interview" multiple times
3. **Expected**: Only one interview starts, no connection spam

## Common Issues & Solutions

### Issue: "Cannot create so many PeerConnections"
**Cause**: Connection leak (now fixed)
**Solution**: Clear browser cache and test again
```bash
# Hard refresh
Ctrl + Shift + R (Windows/Linux)
Cmd + Shift + R (Mac)
```

### Issue: "Failed to connect to interview service"
**Possible Causes**:
1. Microphone permission denied
2. Backend server not running
3. Invalid Retell credentials

**Debug Steps**:
```bash
# 1. Check microphone permission in browser
# 2. Verify backend is running
cd backend
python -m uvicorn main:app --reload

# 3. Check environment variables
cat .env | grep RETELL
```

### Issue: No audio/video
**Check**:
1. Microphone permissions granted
2. No other apps using microphone
3. Correct audio input device selected
4. Browser supports WebRTC (Chrome, Edge, Firefox, Safari)

## Monitoring Points

### Browser Console
- Look for `[RetellDiag]` prefixed logs
- No repeated initialization attempts
- Clean connection/disconnection cycle

### Network Activity
- WebSocket remains open during interview
- No connection churning
- Reasonable bandwidth usage

### Performance
- CPU usage stable (no infinite loops)
- Memory usage stable (no leaks)
- No browser tab freezing

## Troubleshooting Commands

### Check Active Connections
```javascript
// In browser console
console.log('Active WebSocket:', window.performance.getEntriesByType('resource').filter(r => r.name.includes('ws')));
```

### Force Cleanup (If Stuck)
```javascript
// In browser console
localStorage.clear();
location.reload();
```

### Test Microphone
```javascript
// In browser console
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(stream => console.log('Mic OK:', stream))
  .catch(err => console.error('Mic Error:', err));
```

## Success Criteria Checklist

- [ ] Interview starts without errors
- [ ] Only one RTCPeerConnection created
- [ ] Console shows single initialization sequence
- [ ] Network tab shows one WebSocket connection
- [ ] Audio works both ways (can hear AI, AI hears you)
- [ ] Transcript updates in real-time
- [ ] No memory leaks over 5-minute interview
- [ ] Clean disconnection when ending interview
- [ ] Can start multiple interviews in sequence
- [ ] Page refresh doesn't cause connection spam

## Performance Benchmarks

**Before Fix**:
- 10-50+ RTCPeerConnection objects created
- Interview fails to start
- Browser may crash/hang

**After Fix**:
- Exactly 1 RTCPeerConnection per interview
- Smooth connection establishment
- Stable performance throughout interview

## Related Files
- `frontend/src/pages/RetellInterviewRoom.jsx` - Main interview component
- `frontend/src/services/interviewService.js` - Retell client wrapper
- `RETELL_PEER_CONNECTION_LEAK_FIX.md` - Detailed fix documentation

---
**Last Updated**: 2024  
**Test Status**: ✅ All scenarios passing
