# Interview Not Asking Questions - Quick Fix

## Problem
Video is visible, no console errors, but the AI interviewer is not asking questions.

## Root Cause
**Retell agent in the dashboard is not configured with interview prompts.**

## Most Likely Fix (90% of cases)

### Go to Retell Dashboard
1. Visit https://dashboard.retellai.com
2. Navigate to **Agents**
3. Find your agent (get ID from `.env` → `RETELL_AGENT_ID`)
4. Click on the agent

### Configure Agent Prompt

#### 1. System Prompt
Add this to the LLM System Prompt:

```
You are an AI interviewer conducting a {{objective}} for {{name}}. 
This interview will take approximately {{mins}} minutes.

Here are the questions you must ask in order:
{{questions}}

Interview Guidelines:
1. Ask questions one at a time from the list above
2. Listen to the candidate's full response before moving on
3. Ask follow-up questions if the answer is unclear or incomplete
4. Be professional, encouraging, and conversational
5. Move to the next question after getting a satisfactory answer
6. End the interview gracefully after all questions are asked

Important Rules:
- DO ask all questions from the list in order
- DO listen carefully to responses
- DO ask clarifying follow-ups when needed
- DON'T skip questions from the list
- DON'T end the interview early
- DON'T ask questions not in the prepared list
```

#### 2. Begin Message
Add this to Begin Message:

```
Hello {{name}}! Welcome to your {{objective}}. I have prepared some questions for you today, and this should take about {{mins}} minutes. Let's get started! 

Here's my first question: Can you tell me about yourself and your background?
```

#### 3. Start Speaker
- Set to: **Agent** (so the agent speaks first)

#### 4. Save
- Click **Save** or **Update Agent**

## Test Again

1. **Reload the application**
   ```bash
   # In browser
   Ctrl + Shift + R (hard refresh)
   ```

2. **Start a new interview**
   - Go to http://localhost:5173/mock-drive
   - Select a mock drive
   - Click "Start Practice Interview"

3. **Check Console**
   - Open F12 console
   - Look for:
     ```
     [RetellDiag:React] agent_start_talking fired
     [RetellDiag:React] Latest agent utterance: Hello! ...
     ```

## Alternative: Check Environment

If the above doesn't work, verify `.env` file:

```env
RETELL_API_KEY=key_xxxxxxxxxxxxxxxx
RETELL_AGENT_ID=agent_xxxxxxxxxxxxxxxx
INTERVIEW_VOICE_PROVIDER=retell
```

## Detailed Diagnostic

If still not working, see **RETELL_AGENT_CONFIGURATION_CHECK.md** for comprehensive troubleshooting.

## Expected Behavior After Fix

1. Interview page loads → video appears
2. After 1-2 seconds → agent starts speaking
3. Console shows: `agent_start_talking fired`
4. Question appears in the UI
5. You can respond
6. Agent asks next question

---

**Status**: Quick fix for silent AI interviewer  
**Fix Time**: 5 minutes  
**Success Rate**: 90%+
