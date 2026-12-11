# Retell Agent Configuration Diagnostic Guide

## Problem
The interview connects successfully (video visible, no console errors), but the AI interviewer is not asking questions.

## Root Cause Analysis

### Likely Causes (in order of probability):

1. **Retell Agent Not Configured with Questions** ⭐ MOST LIKELY
   - The Retell agent in the dashboard doesn't have the interview prompt template
   - The agent doesn't know it should ask questions
   - The dynamic variables {{questions}} are not being used

2. **Agent is in "listen-only" mode**
   - Agent is waiting for user to speak first
   - `start_speaker` not set to "agent"

3. **begin_message not configured**
   - Agent has no initial greeting/question

4. **LLM model issues**
   - Agent's LLM is not configured
   - LLM provider API key missing

## Diagnostic Steps

### Step 1: Check Browser Console

Open your browser console (F12) and look for these logs:

**Expected logs**:
```
[RetellDiag] Starting initialization...
[RetellDiag] Retell client initialized successfully
[RetellDiag] Retell call started successfully
[RetellDiag:React] Registering retellClient event subscriptions
[RetellDiag:React] agent_start_talking fired    ← SHOULD SEE THIS if agent speaks
[RetellDiag:React] onTranscript callback fired  ← SHOULD SEE THIS when agent speaks
[RetellDiag:React] Latest agent utterance: ...  ← SHOULD SEE agent's question here
```

**If you DON'T see**:
- `agent_start_talking` → Agent is not speaking at all
- `onTranscript` with agent messages → Agent is not saying anything
- Any transcript data → WebSocket not receiving data

### Step 2: Check Retell Dashboard Configuration

1. Go to https://dashboard.retellai.com
2. Navigate to **Agents** section
3. Find your agent (ID from `.env`: `RETELL_AGENT_ID`)

#### Check Agent Settings:

**A. General Settings**
- ✅ **Response Engine**: Should be "Retell LLM" (for retell_hosted mode)
- ✅ **LLM Model**: Should be selected (e.g., gpt-4o-mini, gpt-4, etc.)
- ✅ **Voice**: Should be selected (e.g., eleven_turbo_v2_5)

**B. LLM Configuration**
- ✅ **System Prompt**: Should contain interview instructions
- ✅ **Begin Message**: Should have initial greeting
- ✅ **Start Speaker**: Should be "Agent" (agent speaks first)

**C. Dynamic Variables**
Check if these variables are defined and used in the prompt:
- `{{name}}` - Candidate's name
- `{{mins}}` - Estimated interview duration
- `{{objective}}` - Interview objective  
- `{{questions}}` - List of questions to ask

### Step 3: Check System Prompt Template

Your Retell agent's system prompt should look something like this:

```
You are an AI interviewer conducting a {{objective}} for {{name}}. 
This interview will take approximately {{mins}} minutes.

Here are the questions you must ask in order:
{{questions}}

Interview Guidelines:
1. Ask questions one at a time from the list above
2. Listen to the candidate's full response
3. Ask follow-up questions if the answer is unclear
4. Be professional and encouraging
5. Move to the next question after getting a complete answer
6. End the interview after all questions are asked

Important Rules:
- DO ask all questions from the list
- DO listen carefully to responses
- DO ask clarifying follow-ups when needed
- DON'T skip questions
- DON'T end the interview early
- DON'T ask questions not in the list
```

**If this is missing**, the agent doesn't know to ask questions!

### Step 4: Check Begin Message

The begin message should greet the candidate and ask the first question:

```
Hello {{name}}, I'm your interviewer for today's {{objective}}. 
I have some questions prepared for you. Let's begin with the first one.

[First question from {{questions}}]
```

**OR** at minimum:
```
Hello! Welcome to your interview. Let's get started. 
Tell me about yourself and your background.
```

### Step 5: Check Environment Variables

Verify your `.env` file has:

```env
RETELL_API_KEY=key_xxxxxxxxxxxxx
RETELL_AGENT_ID=agent_xxxxxxxxxxxxx
INTERVIEW_VOICE_PROVIDER=retell
```

Run this command to check:
```bash
cd c:\Users\kumar\edi_5_nipun
cat .env | findstr RETELL
```

### Step 6: Test Agent Directly in Retell Dashboard

1. Go to your agent in Retell Dashboard
2. Click "Test Agent" or "Call Agent"
3. See if it asks questions when you test it there
4. If it doesn't work in the dashboard, it won't work in your app

## Common Fixes

### Fix 1: Configure Agent Prompt (MOST COMMON FIX)

1. Go to Retell Dashboard → Your Agent → LLM tab
2. Add System Prompt (see template above)
3. Add Begin Message
4. Set Start Speaker to "Agent"
5. Save changes
6. Test again

### Fix 2: Update Begin Message to Include First Question

Instead of just a greeting, make the begin message actually ask the first question:

```
Hello! I'm conducting your technical interview today. 
Let's start with this question: Tell me about your experience with Python programming.
```

### Fix 3: Ensure Agent Variables Match

Check that the variables in your prompt template match what the backend sends:

**Backend sends** (from `retell_adapter.py`):
```python
{
    "name": candidate_name,
    "mins": str(estimated_mins),
    "objective": objective,
    "questions": question_list,
    "candidate_name": candidate_name,
    "interview_type": interview_type,
    "interviewer_name": profile.name,
    "interviewer_title": profile.title,
    "edi5_session_id": str(edi5_session_id),
}
```

**Dashboard prompt should use**: `{{name}}`, `{{mins}}`, `{{objective}}`, `{{questions}}`

### Fix 4: Check API Key Permissions

Ensure your Retell API key has permissions to:
- Create web calls
- Access the agent
- Make calls with the agent

## Testing Procedure

After making changes:

1. **Clear browser cache** (Ctrl+Shift+Delete)
2. **Restart backend server**
   ```bash
   cd c:\Users\kumar\edi_5_nipun
   # Stop the server (Ctrl+C)
   python -m uvicorn main:app --reload
   ```
3. **Restart frontend**
   ```bash
   cd frontend
   npm run dev
   ```
4. **Start a fresh interview**
   - Navigate to http://localhost:5173/mock-drive
   - Select a mock drive
   - Start interview
   - **Check console logs** for agent messages

## Debug Checklist

- [ ] Retell agent exists in dashboard
- [ ] Agent has system prompt configured
- [ ] System prompt uses `{{questions}}` variable
- [ ] Begin message is set
- [ ] Start speaker is "Agent"
- [ ] LLM model is selected
- [ ] Voice model is selected
- [ ] API key is valid
- [ ] Environment variables are correct
- [ ] Backend can create web calls (check backend logs)
- [ ] Frontend receives WebSocket connection
- [ ] `agent_start_talking` event fires
- [ ] `onTranscript` event fires with agent role
- [ ] Agent messages appear in transcript

## Still Not Working?

### Check Backend Logs

```bash
cd c:\Users\kumar\edi_5_nipun
# Look for Retell-related logs when starting interview
```

Look for:
```
Created Retell web call: call_xxxxx
Dynamic variables: {...}
Agent override: {...}
```

### Check Network Tab

1. Open DevTools → Network
2. Filter by "WS" (WebSocket)
3. Click on the WebSocket connection
4. Check Messages tab
5. Look for `update` events with `transcript` data

**Expected**: You should see messages from both "agent" and "user" roles

**If only "user" messages**: Agent is not speaking

### Manual Test with Retell API

Test if your API key and agent work:

```python
import httpx
import os

RETELL_API_KEY = "key_xxxxx"  # Your key
RETELL_AGENT_ID = "agent_xxxxx"  # Your agent

headers = {
    "Authorization": f"Bearer {RETELL_API_KEY}",
    "Content-Type": "application/json",
}

# Test: Get agent info
response = httpx.get(
    f"https://api.retellai.com/v2/agent/{RETELL_AGENT_ID}",
    headers=headers
)
print("Agent info:", response.json())

# Test: Create web call
response = httpx.post(
    "https://api.retellai.com/v3/create-web-call",
    headers=headers,
    json={
        "agent_id": RETELL_AGENT_ID,
        "dynamic_variables": {
            "name": "Test User",
            "mins": "10",
            "objective": "technical interview",
            "questions": "1. Tell me about yourself\n2. What's your experience?",
        }
    }
)
print("Web call:", response.json())
```

## Expected Behavior

**When working correctly**:

1. Interview page loads
2. Video appears
3. After 1-2 seconds, agent starts speaking
4. You see `agent_start_talking` in console
5. Agent's question appears in the UI
6. You can respond
7. Agent asks next question

## Alternative: Use Voice Mode Selection

If Retell hosted mode is problematic, try using `edi5_core` mode instead:

1. Update interview start to use edi5_core:
   ```javascript
   await startInterview(poolId, null, 'edi5_core');
   ```

2. This requires `RETELL_LLM_WEBSOCKET_URL` in `.env`

3. EDI5 controls the conversation flow instead of Retell

---

## Quick Fix Summary

**Most likely fix**: Configure the Retell agent prompt in the dashboard to include:
1. System prompt with interview instructions
2. Use of `{{questions}}` variable
3. Begin message that asks the first question
4. Start speaker set to "Agent"

**Test immediately after**: Reload the page and start a new interview. Check console for `agent_start_talking` and transcript messages.

---

**Status**: Diagnostic guide for silent Retell agent issue  
**Priority**: High - Blocks interview functionality  
**Next Step**: Check Retell Dashboard agent configuration
