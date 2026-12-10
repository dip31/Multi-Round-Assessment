# Troubleshooting 404 Error on /practice/abandon-active

## Issue
Getting 404 error when calling `POST /api/v1/practice/abandon-active`

## Diagnosis

### 1. Check Backend Server Status
```bash
# Is the backend server running?
# Check if you see startup logs

# Expected to see:
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### 2. Check Route Registration
The endpoint exists in code:
- File: `app/modules/practice/routers/practice_router.py`
- Line: ~615
- Route: `@router.post("/abandon-active")`
- Router prefix: `/practice`
- Full path: `/api/v1/practice/abandon-active`

### 3. Verify Router is Included
Check `app/api/v1/router.py`:
```python
from app.modules.practice.routers.practice_router import router as practice_router
# ...
api_router.include_router(practice_router)  # Should be line 30
```

## Solutions

### Solution 1: Restart Backend Server (Recommended)
The routes might not be loaded if the server started before the code was added.

```bash
# Stop the backend
Ctrl+C

# Start it again
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Solution 2: Check API Proxy Configuration
If using Vite dev server, check `vite.config.js`:

```javascript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
      },
    },
  },
});
```

### Solution 3: Test Direct API Call
Test if the endpoint works directly:

```bash
# Get your auth token from browser localStorage
# Then test:
curl -X POST http://localhost:8000/api/v1/practice/abandon-active \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

Expected responses:
- 200: Success (session abandoned)
- 404: No active session found
- 401: Not authenticated
- 404 with route not found: Server needs restart

### Solution 4: Alternative Approach
If the endpoint continues to fail, we can use an alternative approach:

**Option A: Complete the Round**
Navigate to the active round and complete it normally:
1. Click "Continue Active Session"
2. Finish or submit the round
3. Return to assignments

**Option B: Use abandon-round endpoint**
If we know the round_id, we can use the other abandon endpoint:
```javascript
await api.post('/practice/abandon-round', {
    round_id: activeSession.active_round.id,
    round_type: activeSession.active_round.round_type
});
```

## Quick Fix: Update Component

If backend restart doesn't work, here's a fallback implementation:

```javascript
const handleAbandonSession = async () => {
    try {
        // Try abandon-active first
        try {
            await api.post('/practice/abandon-active');
        } catch (err) {
            if (err.response?.status === 404 && activeSession?.active_round) {
                // Fallback: use abandon-round with known ID
                await api.post('/practice/abandon-round', {
                    round_id: activeSession.active_round.id,
                    round_type: activeSession.active_round.round_type
                });
            } else {
                throw err;
            }
        }
        
        setActiveSession(null);
        setShowAbandonModal(false);
        setToast({ type: 'success', message: 'Session abandoned successfully' });
    } catch (err) {
        setToast({ type: 'error', message: 'Failed to abandon session' });
    }
};
```

## Verification Steps

1. **Check server logs** - Look for route registration on startup
2. **Test the endpoint** - Use curl or Postman
3. **Check browser network tab** - Verify the actual URL being called
4. **Restart both servers** - Backend and frontend

## Common Causes

1. **Server not restarted** after adding new routes
2. **Router not imported** or not included in main router
3. **Typo in route path** (should be `/abandon-active` not `/abandon_active`)
4. **Vite proxy misconfiguration** in development
5. **Port conflict** - backend not running on expected port

## Expected Behavior

When working correctly:
```
POST /api/v1/practice/abandon-active
Authorization: Bearer <token>

Response 200:
{
    "round_id": 123,
    "round_status": "completed",
    "session_status": "in_progress",
    "session_completed": false,
    "next_round": null,
    "message": "Round abandoned"
}
```

## Temporary Workaround

Until the endpoint is fixed, students can:
1. Click "Continue Active Session" in the warning
2. Navigate to their active practice round
3. Complete it normally
4. Return to assignments and start their assigned round

This avoids the need for the abandon endpoint entirely.
