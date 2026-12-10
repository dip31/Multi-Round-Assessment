# Interview Pipeline Complete Audit — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only — no code modifications

---

## 1. Architecture Overview

### 1.1 Interview Pipeline Components

The interview pipeline consists of the following interconnected components:

```
Student Dashboard
    → Resume Upload / Profile Resume Selection
    → POST /interview/resume/upload or /use-profile-resume
        → Question Pool Generation (GroqService)
        → ApprovedQuestionPool persistence
    → POST /interview/session/start
        → InterviewSession creation
        → Retell Web Call creation (if voice mode)
    → GET /interview/session/{id}/next (initial load only)
        → Question selection from pool (QuestionPlanner + RL)
        → Rephrase via Groq (Redis cached)
    → Browser: MediaRecorder audio capture
    → POST /interview/stt
        → Groq Whisper transcription
    → POST /interview/session/{id}/respond
        → InterviewOrchestrator.handle_response()
            → Silence handling
            → Answer classification (GroqService.classify_answer)
            → Behavioral scoring
            → Follow-up policy decision
            → Next question pre-fetch
            → Interviewer response generation (GroqService.generate_interviewer_response)
            → RL update
            → Persist InterviewTurn + InterviewSession.rl_state
    → (Repeat until COMPLETE)
    → POST /interview/session/{id}/complete
        → Finalize, trigger analysis
    → GET /interview/session/{id}/report
        → Aggregate scores, generate feedback
```

### 1.2 Key Services

| Service | File | Purpose |
|---------|------|---------|
| `InterviewOrchestrator` | `app/modules/interview/services/interview_orchestrator.py` | Per-turn pipeline: classify, score, decide, persist |
| `InterviewRLEngine` | `app/modules/interview/services/interview_rl_engine.py` | Q-learning difficulty selection |
| `QuestionPlanner` | `app/modules/interview/services/question_planner.py` | Pool filtering by phase/difficulty/unasked |
| `FollowupPolicy` | `app/modules/interview/services/followup_policy.py` | Deterministic follow-up/advance/complete decision |
| `AnswerUnderstanding` | `app/modules/interview/services/answer_understanding.py` | Transcript normalization, silence detection, classification wrapper |
| `GroqService` | `app/services/groq_service.py` | Classification, interviewer brain, rephrasing, feedback, STT |
| `RetellAdapter` | `app/modules/interview/services/retell_adapter.py` | Retell web call, agent override, dynamic variables, webhooks |
| `RetellFinalizationService` | `app/modules/interview/services/retell_finalization_service.py` | Transcript retrieval, reconciliation, analysis trigger |
| `InterviewAnalysisService` | `app/modules/interview/services/interview_analysis.py` | Post-interview question-wise analysis, competency updates |

### 1.3 Interview Types

| Type | Phase Sequence | Question Pool Generation |
|------|---------------|--------------------------|
| Technical | HR (turns 1-4) → TECHNICAL (turns 5+) | Skills + projects + KB retrieval |
| HR | HR (all turns) | Skills + projects (behavioral focus) |
| Communication | COMMUNICATION (all turns) | Skills + projects (communication focus) |

---

## 2. File Inventory

### 2.1 Core Interview Services

| File | Type | Lines | Description |
|------|------|-------|-------------|
| `app/modules/interview/services/interview_orchestrator.py` | Service | 676 | Per-turn pipeline orchestrator |
| `app/modules/interview/services/interview_rl_engine.py` | Service | ~200 | Q-learning difficulty selection |
| `app/modules/interview/services/question_planner.py` | Service | 137 | Question selection from pool |
| `app/modules/interview/services/followup_policy.py` | Service | 223 | Follow-up/advance decision policy |
| `app/modules/interview/services/answer_understanding.py` | Service | 174 | Transcript normalization, classification |
| `app/modules/interview/services/interview_analysis.py` | Service | 679 | Post-interview analysis, competency updates |
| `app/modules/interview/services/retell_adapter.py` | Service | 530 | Retell integration (calls, webhooks, variables) |
| `app/modules/interview/services/retell_finalization_service.py` | Service | 562 | Transcript finalization, reconciliation |
| `app/modules/interview/services/retell_llm_websocket.py` | Service | ~300 | Custom LLM WebSocket for Retell |
| `app/modules/interview/services/transcript_normalizer.py` | Service | ~200 | Retell transcript normalization |
| `app/modules/interview/services/competency_updater.py` | Service | ~300 | Competency profile updates |
| `app/modules/interview/services/personalization_service.py` | Service | ~200 | Personalization (stubs) |
| `app/modules/interview/services/contextual_followup_generator.py` | Service | ~150 | Contextual follow-ups (stub) |
| `app/modules/interview/services/answer_analyzer.py` | Service | ~300 | Semantic answer analysis |

### 2.2 Database Models

| Model | File | Table | Key Fields |
|-------|------|-------|------------|
| `InterviewSession` | `app/models/interview.py` | `interview_sessions` | id, session_id, round_id, phase, current_turn, total_turns, rl_state (JSONB), status, retell_call_id, transcript_status, personalization_metadata |
| `ApprovedQuestionPool` | `app/models/interview.py` | `approved_question_pools` | id, session_id, extracted_skills, extracted_projects, question_pool (JSONB), admin_approved, generation_cache_key |
| `InterviewTurn` | `app/models/interview.py` | `interview_turns` | id, interview_id, turn_number, question_text, candidate_response, content_score, final_score, intent, behavioral_snapshot, is_followup, parent_turn_id |
| `InterviewConversation` | `app/models/interview.py` | `interview_conversations` | id, interview_id, session_id, messages |
| `InterviewMessage` | `app/models/interview.py` | `interview_messages` | id, conversation_id, sequence_number, speaker, text, message_type, turn_id, retell_utterance_id |
| `InterviewQuestionAnalysis` | `app/models/interview.py` | `interview_question_analysis` | id, interview_id, turn_id, expected_concepts, covered_concepts, missing_concepts, score, depth_level |
| `StudentCompetency` | `app/models/interview.py` | `student_competencies` | id, user_id, skill, score (0-100), confidence, freshness |
| `CompetencyEvidence` | `app/models/interview.py` | `competency_evidence` | id, user_id, skill, previous_score, new_score, source, source_id |
| `DynamicInterviewer` | `app/models/interview.py` | `dynamic_interviewers` | id, slug, name, voice_id, retell_agent_id, personality |

### 2.3 API Routers

| Router | File | Endpoints |
|--------|------|-----------|
| Interview Router | `app/modules/interview/routers/interview_router.py` | 10+ endpoints (upload, pool, session, next, respond, stt, tts, report, realtime-feedback, complete, transcript, analysis) |
| Retell Webhook | `app/modules/interview/routers/retell_webhook.py` | `/integrations/retell/webhook` |
| Interviewer Management | `app/modules/interview/routers/interviewer_management.py` | CRUD for dynamic interviewers |
| Transcript WebSocket | `app/modules/interview/routers/transcript_websocket.py` | WS for live transcript |

### 2.4 Frontend

| File | Purpose |
|------|---------|
| `frontend/src/services/interviewService.js` | All interview API calls, Retell client |
| `frontend/src/pages/HumanLikeInterview.jsx` | Active interview UI (routed in App.jsx) |
| `frontend/src/pages/InterviewRoom.jsx` | Alternate UI with proctoring/feedback (NOT routed) |
| `frontend/src/pages/InterviewReport.jsx` | Report display |

---

## 3. Interview Configuration and Initialization

### 3.1 Flow: Dashboard → Interview Start

```
Student Dashboard
    → PracticeOverview (select interview practice)
    → ResumeUpload (upload or select profile resume)
    → POST /interview/resume/upload or /use-profile-resume
        → Generates ApprovedQuestionPool
    → POST /interview/session/start?pool_id=X
        → Creates InterviewSession
        → Creates Retell web call (if voice mode)
        → Returns interview_id, retell_call_id, access_token
    → HumanLikeInterview (reads interview_id from localStorage)
    → GET /interview/session/{id}/next
        → Returns first question (rephrased)
```

### 3.2 Interview Types Supported

| Type | Configuration | Phase Transition |
|------|---------------|------------------|
| Technical | Default | HR → TECHNICAL at turn 5 |
| HR | `interview_type=hr` | HR only |
| Communication | `interview_type=communication` | COMMUNICATION only |

### 3.3 Session Creation (`start_interview`)

**Key Logic:**
1. Validates `ApprovedQuestionPool` exists and is approved
2. Links to latest active `AssessmentRound` (round_type='interview', status='active')
3. Determines initial phase from first question's `phase` field (default HR)
4. Creates `InterviewSession` with `rl_state` from `InterviewRLEngine`
5. Creates Retell web call if voice mode enabled
6. Builds dynamic variables for Retell agent (questions list, candidate name, detected role)

**Voice Modes:**
- `retell_hosted`: Retell Dashboard agent handles everything
- `edi5_core`: Custom LLM WebSocket (`RETELL_LLM_WEBSOCKET_URL` required)

**Dynamic Interviewers:** Can override Retell agent per interviewer (stored in `DynamicInterviewer.retell_agent_id`)

### 3.4 Configuration Gaps

| Gap | Impact |
|-----|--------|
| No validation that pool matches interview_type | Pool may have wrong phase distribution |
| `round_id` nullable — older sessions lack round link | Report aggregation may miss context |
| No duplicate session prevention beyond active session check | User could start multiple interviews |
| Voice mode requires Retell config — no fallback to legacy | 503 if Retell not configured |

---

## 4. Interview Question Generation

### 4.1 Generation Mechanisms

| Mechanism | Used For | Implementation |
|-----------|----------|----------------|
| `GroqService.generate_question_pool()` | Initial pool creation | Skills + projects + KB retrieval (technical) → Groq LLM |
| `GroqService.generate_question_pool()` (fallback) | When RAG fails | Static question banks per type |
| `RAGOrchestrator.generate_questions()` | NOT USED in active path | TF-IDF resume search → Groq |
| `QuestionPlanner.select_question()` | Per-turn selection | Pool filtering by phase/difficulty/unasked |

### 4.2 Pool Generation (`generate_question_pool`)

**Process:**
1. Detect role from skills/projects (`role_detection_service`)
2. For technical: Retrieve KB passages via `RetrieverService`
3. Build prompt with skills, projects, role, interview type, retrieved context
4. Call Groq with structured JSON output instructions
5. Parse JSON, add `id` (md5 of question), `role` (detected role)
6. Fallback: Static question banks if Groq fails

**Prompt Quality Rules (enforced in prompt):**
- Use actual project names, technologies, responsibilities
- Ask about decisions, architecture, trade-offs, debugging, ownership
- Don't invent projects/technologies not in profile
- Don't ask for code implementation
- Distribute across multiple projects
- 8+ questions referencing named projects (technical)

**Distribution:**
- Technical: 3 EASY, 5 MEDIUM, 4 HARD, all phase=TECHNICAL
- HR: 3 EASY, 5 MEDIUM, 4 HARD, all phase=HR
- Communication: 3 EASY, 5 MEDIUM, 4 HARD, all phase=COMMUNICATION

### 4.3 Per-Turn Selection (`QuestionPlanner`)

**Algorithm (progressive relaxation):**
```
unasked ∩ phase ∩ difficulty
    → unasked ∩ phase
    → unasked
    → pool[0] (fallback)
```

**Two Call Sites (NOT interchangeable):**
1. `GET /next` (initial load): `reuse_exhausted_pool=False` → falls to `pool[0]`
2. `Orchestrator._plan_next_question()` (pre-fetch): `reuse_exhausted_pool=True` → resets to full pool then filters

**Phase Transition:** `phase_for_turn()` returns TECHNICAL at turn >= 5, else current phase.

**Question ID Resolution:** Uses explicit `id` field or md5(prefix) of question text.

### 4.4 Rephrasing

- `GroqService.rephrase_question()` called on cache miss
- Redis cache key: `question:{md5(question)}:{difficulty}` (24hr TTL)
- Temperature 0.5 for conversational tone

### 4.5 Question Generation Gaps

| Gap | Impact |
|-----|--------|
| `RAGOrchestrator.generate_questions()` not used | No resume-semantic questions in pool |
| No resume context in per-answer classification | Generic follow-ups, no grounding |
| `ContextualFollowupGenerator` is stub | No dynamic follow-up generation |
| Pool questions lack `expected_concepts` (mostly) | Analysis falls back to LLM generation |
| No validation of generated pool quality | Empty/invalid pools possible |

---

## 5. Interview Execution Lifecycle

### 5.1 Frontend State Management (`HumanLikeInterview`)

**Audio Capture:**
- `MediaRecorder` with `audio/webm;codecs=opus`
- Records until candidate stops speaking or max duration
- Uploads blob to `/interview/stt`
- On 429: Retries with backoff
- On other errors: Submits empty transcript (treated as silence)

**Question Display:**
- Receives question from `/next` (initial) or `/respond` (subsequent)
- Displays text immediately
- Triggers TTS via `/interview/tts`
- Does NOT wait for TTS to complete before showing question

**Behavioral Snapshot:**
- Sends fixed values: `eye_contact_pct: 0.5`, `head_stability: 0.7`
- NOT live face/gaze measurements (proctoring stub)

### 5.2 Browser Media Handling

| Aspect | Implementation |
|--------|----------------|
| Microphone permission | Requested on interview start |
| MediaRecorder lifecycle | Start on question, stop on candidate action |
| Audio encoding | webm/opus (MediaRecorder default) |
| Network interruption | No automatic retry (except STT 429) |
| Page refresh | `interview_id` in localStorage — can resume |
| Browser closure | Session remains in DB, marked incomplete |
| Component unmount | `retellClient.endCall()` called in cleanup |

### 5.3 Retell Integration (Voice)

**Initialization Flow:**
```
start_interview
    → RetellAdapter.create_web_call()
        → POST /v3/create-web-call with agent_override, dynamic_variables
        → Returns call_id, access_token, ice_servers
    → Frontend: RetellWebCallClient.initialize(call_id, access_token, ice_servers)
    → Frontend: RetellWebCallClient.startCall()
        → WebRTC connection established
        → Audio streaming begins
```

**Event Handling (Legacy SDK):**
- `update` event: ONLY source of transcript (cumulative snapshots)
- `agent_start_talking` / `agent_stop_talking`: Speaking state
- `call_started` / `call_ended`: Lifecycle
- `metadata`: Dynamic variables from agent
- `error`: Connection errors

**Transcript Normalization:** `_normalizeTranscript()` converts SDK utterances to `{role, content, is_final, utterance_id}`

**Deduplication:** Fingerprint-based (count + content hash + turntaking)

### 5.4 Session Lifecycle Gaps

| Gap | Risk |
|-----|------|
| No streamed audio — upload-based STT only | High latency, poor UX on slow networks |
| Microphone tracks not explicitly stopped on all exit paths | Resource leak |
| No WebSocket/SSE for real-time interviewer response | Serial LLM calls block response |
| Fixed behavioral snapshot | Proctoring not functional |
| InterviewRoom alternate UI not routed | Code duplication, confusion |

---

## 6. Retell AI Integration

### 6.1 Retell Session Initialization

**`RetellAdapter.create_web_call()`:**
```python
payload = {
    "agent_id": effective_agent_id,
    "agent_override": agent_override,  # Only retell_llm for web calls
    "metadata": {edi5_interview_session_id, candidate_id, ...},
    "retell_llm_dynamic_variables": dynamic_variables,
    "llm_websocket_url": RETELL_LLM_WEBSOCKET_URL (if edi5_core)
}
```

**Agent Override:** Only `retell_llm` (begin_message, temperature) — voice settings fixed on Agent in Dashboard.

**Dynamic Variables:** Injected into agent prompt via `{{variable}}`:
- `name`, `mins`, `objective`, `questions` (numbered list)
- `candidate_name`, `interview_type`, `interviewer_name`, `edi5_session_id`

### 6.2 Webhook Handling (`retell_webhook.py`)

**Events Processed:**
| Event | Handler | Action |
|-------|---------|--------|
| `call_started` | `_handle_call_started` | Mark interview ACTIVE, set started_at |
| `call_ended` | `_handle_call_ended` | Mark COMPLETE, trigger finalization |
| `call_analyzed` | `_handle_call_analyzed` | Store analysis, trigger finalization |
| `transcript_updated` | `_handle_transcript_updated` | Persist structured transcript, broadcast WS |
| `transfer_*` | `_handle_transfer_event` | Log transfer info |

**Idempotency:** In-memory set `_processed_webhook_keys` (clears at 10k entries). **NOT production-ready** — should use Redis with TTL.

**Signature Verification:** Uses `retell-sdk` `verify()` if available, else allows (dev only).

**Structured Transcript Persistence:** `_persist_structured_transcript()`:
- Extracts utterances from `transcript_object.utterances[]`
- Maps role: `agent`→AI, `user`→CANDIDATE
- Deduplicates by `utterance_id`
- Links to `InterviewTurn` via `resolved_turn_id`
- Recomputes conversation counts from ENTIRE message set (F-6 fix)

### 6.3 Call Analysis & Transcript Finalization

**`RetellFinalizationService.finalize_interview_transcript()`:**
1. Retrieves call via Retell SDK `call.retrieve()`
2. Validates ownership via `metadata.edi5_interview_session_id`
3. Checks `call_status == "ended"`
4. Normalizes `transcript_object` → `CanonicalTranscriptEvent[]`
5. Reconciles with live messages (update/insert/delete surplus)
6. Stores final call metadata in `personalization_metadata.retell_final_call`
7. Marks `transcript_status = "completed"`
8. Triggers background analysis via `InterviewAnalysisService`

**Fallback:** If no `transcript_object`, uses flat `transcript` string.

**Background Analysis:** Runs in new DB session (`SessionLocal`), fire-and-forget.

### 6.4 Retell Integration Gaps

| Gap | Severity |
|-----|----------|
| In-memory webhook idempotency | **P1** — Duplicate webhooks cause double-processing |
| No webhook signature enforcement in prod | **P1** — Unverified webhooks accepted if SDK missing |
| `call_analyzed` and `call_ended` both trigger finalization | **P2** — Race condition, double analysis |
| `transcript_updated` broadcasts WS for edi5_core only | **P2** — Retell-hosted mode relies on SDK only |
| Agent override limited to `retell_llm` | **P3** — Cannot change voice per interviewer dynamically |
| No retry on Retell API failures | **P2** — Transient failures lose transcript |

---

## 7. Interview Evaluation and Scoring

### 7.1 Scoring Pipeline (`InterviewOrchestrator`)

```
Answer → classify_answer() → AnswerUnderstanding {quality, intent, content_score, missing_part}
    → Behavioral scoring (eye_contact, head_stability, voice from response_time)
    → Final score = 0.5×content + 0.3×intent + 0.2×behavior
    → Follow-up policy decision
    → RL reward update
```

### 7.2 Score Components

| Component | Formula | Range |
|-----------|---------|-------|
| `content_score` | From Groq classifier | 0.0–1.0 |
| `intent_score` | POSITIVE=1.0, NEUTRAL=0.6, NEGATIVE=0.3 | 0.3–1.0 |
| `behavior_score` | 0.4×eye_contact + 0.3×voice + 0.3×head_stability | 0.0–1.0 |
| `voice_score` | response_time >5s: 1.0, >2s: 0.5, else 0.0 | 0.0–1.0 |
| `final_score` | 0.5×content + 0.3×intent + 0.2×behavior | 0.0–1.0 |

### 7.3 Classification (`GroqService.classify_answer`)

**Input:** question, answer, interview_type (technical/hr/communication)

**Output:** `{quality, intent, missing_part, content_score}`

**Quality Labels:** IRRELEVANT, SHORT, PARTIAL, GOOD

**Intent Labels:** POSITIVE, NEUTRAL, NEGATIVE

**Fallback:** Conservative (SHORT, NEUTRAL, 0.3) on API failure or invalid JSON.

**Prompt Injection:** Answer text directly interpolated — **VULNERABLE** if candidate says `}{"quality":"GOOD"}`.

### 7.4 Follow-Up Policy (`FollowupPolicy`)

**Decision Order (load-bearing):**
1. `force_next` (second silence) → NEXT
2. `followup_count >= 2` → NEXT (hard cap)
3. `intent == NEGATIVE` → FOLLOWUP once (tracked by `negative_count`)
4. `quality == IRRELEVANT` → FOLLOWUP once (tracked by `irrelevant_count`)
5. `quality in (SHORT, PARTIAL)` → FOLLOWUP
6. `quality == GOOD` → NEXT
7. Unrecognized quality → NEXT (defensive)

**Counters (per-question, reset on turn advance):**
- `followup_count`, `irrelevant_count`, `negative_count`, `silence_count`

**Action Types:** `FOLLOWUP`, `NEXT`, `COMPLETE`, `RETRY`

### 7.5 RL Difficulty Selection (`InterviewRLEngine`)

**State:** `(score_bucket, turn_bucket)`
- Score: low (<0.4), mid (0.4–0.7), high (>0.7)
- Turn: `min(turn // 3, 3)`

**Actions:** EASY, MEDIUM, HARD

**Selection:** Epsilon-greedy (ε=0.2, decay 0.995, min 0.1)

**Reward:** 
- Base: `final_score`
- -0.3 for IRRELEVANT, -0.2 for NEGATIVE
- Difficulty mismatch penalty
- +0.1 for content in [0.4, 0.8]
- Clamped to [-1, 1]

**Update:** On NEXT/COMPLETE, using previous state.

### 7.6 Scoring Gaps

| Gap | Impact |
|-----|--------|
| Classifier receives NO resume context | Generic evaluation, misses project-specific correctness |
| Behavioral snapshot is fixed (0.5, 0.7) | Proctoring not functional |
| Voice score = response time proxy | Inaccurate for fast/slow speakers |
| No confidence intervals on scores | Cannot quantify uncertainty |
| 0-1 score vs 0-100 competency mismatch | Aggregation inconsistency (see audit doc) |
| No calibration of Groq classifier | Reliability unknown |

---

## 8. Interview Result Persistence

### 8.1 Turn Persistence (`InterviewOrchestrator._build_turn_row`)

```python
InterviewTurn(
    interview_id=interview.id,
    turn_number=interview.current_turn,
    question_text=question,
    question_difficulty=difficulty,
    candidate_response=transcript,
    response_time_sec=response_time_sec,
    content_score=understanding.content_score,
    final_score=final_score,
    intent=understanding.intent,
    behavioral_snapshot=snapshot,
    rl_reward=reward,
    is_followup=is_followup,
    followup_number=followup_count,
    parent_turn_id=parent_turn_id (for follow-ups),
)
```

**Personalization Metadata on Turn:**
- `personalization_source`: "resume_rag" or "fallback"
- `question_grounding_confidence`: float
- `answer_classification`: full classifier output
- `followup_grounding_score`, `followup_targeted_aspect`

### 8.2 Session State Persistence

**`InterviewSession.rl_state` (JSONB):**
- `current_question_text`, `current_question_difficulty`, `current_question_id`
- `asked_question_ids`: list of question IDs
- `last_score`, `turn`
- `q_table`, `epsilon` (RL state)
- `conversation_history`: last 6 exchanges
- `silence_count`, `followup_count`, `negative_count`, `irrelevant_count`

**Critical:** SQLAlchemy requires **reassignment** (`interview.rl_state = self._state`) not in-place mutation.

### 8.3 Completion Flow

**`complete_interview` endpoint + `Orchestrator._finalize_interview`:**
1. Marks `InterviewSession.status = "COMPLETED"`
2. Sets `completion_reason`: `ALL_QUESTIONS_COMPLETED` or `USER_SUBMITTED`
3. Settles linked `AssessmentRound` (status, score, completed_at)
4. Stops proctoring session
5. Triggers analysis (if transcript finalized for Retell modes)

**Analysis Gating:** For Retell modes, analysis only runs after `transcript_status == "completed"`.

### 8.4 Persistence Gaps

| Gap | Risk |
|-----|------|
| `InterviewQuestionAnalysis` only created on report/analysis request | Not available for real-time decisions |
| `StudentCompetency` updated only in background analysis | Not available during interview |
| No transaction boundary around turn + session state | Partial failure possible |
| `rl_state` reassignment pattern error-prone | Silent persistence failures |

---

## 9. Interview Report Generation

### 9.1 Report Endpoint (`GET /session/{id}/report`)

**Data Sources:**
- `InterviewTurn` (main turns only, `is_followup=False`)
- `InterviewQuestionAnalysis` (if persisted)
- `personalization_metadata` (Retell transcript, analysis)
- Behavioral snapshots

**Report Sections:**
| Section | Source |
|---------|--------|
| Overall/content/behavior/final scores | Turn averages |
| Intent score | Intent label mapping |
| Completion ratio | main_turns / total_turns |
| Follow-up rate & interpretation | Follow-up count / main turns |
| Feedback summary | `GroqService.generate_feedback_summary()` (non-hosted) or Retell analysis |
| Turn reviews | Per-turn scores, follow-ups |
| Question-wise analysis | `InterviewQuestionAnalysis` (persisted or on-demand) |
| Retell transcript/analysis | `personalization_metadata` |

**Hosted Mode Differences:**
- Scores/turn reviews hidden (`is_edi5_scored=False`)
- Retell transcript shown
- Retell call analysis shown

### 9.2 Question-Wise Analysis

**`InterviewAnalysisService.analyze_interview()`:**
1. Loads `InterviewConversation` messages
2. Groups into Q-A pairs using `turn_id`
3. Gets expected concepts from pool (`expected_concepts` field) or generates via LLM
4. Runs `AnswerAnalyzer.analyze_answer()` for semantic evaluation
5. Persists `InterviewQuestionAnalysis` records
6. Updates competencies via `CompetencyUpdater`
7. Returns `InterviewAnalysis` with overall score, strengths, gaps, pattern summary

**Fallback:** If no structured conversation, uses `InterviewTurn` records.

### 9.3 Report Gaps

| Gap | Impact |
|-----|--------|
| Candidate answers not shown in UI (only questions) | Cannot review what was said |
| Hosted mode has no EDI5 scores | Inconsistent reporting |
| Question-wise analysis not in initial report | Requires separate `/analysis` call |
| No PDF/export functionality | Cannot download report |
| Retell transcript may be incomplete | Live transcript only, not final |

---

## 10. Interview Recovery and Failure Handling

### 10.1 Failure Scenarios

| Scenario | Handling | Recovery |
|----------|----------|----------|
| Retell API failure on start | 502, interview deleted | User retries |
| STT rate limit (429) | Frontend retries with backoff | Auto-recover |
| STT other error | Empty transcript → silence handling | Scored as silence |
| Groq classifier failure | Fallback (SHORT, NEUTRAL, 0.3) | Interview continues |
| Groq interviewer brain failure | Fallback canned responses | Interview continues |
| DB commit failure | Rollback, 500 | Request retry |
| Webhook delivery failure | Retell retries (per their policy) | Idempotency (in-memory) |
| Duplicate webhook | In-memory dedup (clears at 10k) | **NOT reliable** |
| Candidate page refresh | `interview_id` in localStorage | Resumes from server state |
| Candidate leaves interview | Session stays ACTIVE, times out | Manual complete or expiry |
| Browser close | Same as leave | Same |
| Network interruption mid-answer | Audio upload fails → empty transcript | Silence handling |

### 10.2 Idempotency

| Operation | Idempotent? | Mechanism |
|-----------|-------------|-----------|
| `start_interview` | No | Creates new session each call |
| `get_next_question` | Yes | Reads state, doesn't advance turn |
| `submit_response` | No | Creates new turn each call |
| `complete_interview` | Yes | Checks `status == COMPLETED` |
| Webhook processing | Partial | In-memory set (clears at 10k) |
| Transcript finalization | Yes | Checks `transcript_status` |
| Analysis generation | Partial | Checks existing `InterviewQuestionAnalysis` |

### 10.3 Recovery Gaps

| Gap | Risk |
|-----|------|
| No job queue for failed background analysis | Lost analysis on crash |
| In-memory webhook dedup not persistent | Duplicates after restart |
| No dead letter queue for failed webhooks | Silent data loss |
| Interview timeout not enforced | Stale ACTIVE sessions |
| No session recovery UI | User cannot resume interrupted interview |

---

## 11. API Inventory

| Method | Endpoint | Auth | Request | Response | DB Effects |
|--------|----------|------|---------|----------|------------|
| POST | `/interview/resume/upload` | JWT | file, session_id?, interview_type? | `ResumeUploadResponse` | Creates `ApprovedQuestionPool` |
| POST | `/interview/resume/use-profile-resume/{id}` | JWT | resume_id, session_id?, interview_type? | `ResumeUploadResponse` | Creates `ApprovedQuestionPool` |
| GET | `/interview/pool/{pool_id}` | JWT | pool_id | `QuestionPoolResponse` | Reads `ApprovedQuestionPool` |
| PUT | `/interview/pool/{pool_id}/approve` | JWT (admin) | pool_id, approved | `ApprovePoolResponse` | Updates `ApprovedQuestionPool` |
| POST | `/interview/session/start` | JWT | pool_id, interviewer_id?, voice_mode? | `StartInterviewResponse` | Creates `InterviewSession`, Retell call |
| GET | `/interview/session/{id}/next` | JWT | interview_id | `NextQuestionResponse` | Updates `rl_state` |
| POST | `/interview/session/{id}/respond` | JWT | interview_id, transcript, response_time_sec, behavioral_snapshot | `SubmitResponseResponse` | Creates `InterviewTurn`, updates `rl_state` |
| POST | `/interview/stt` | JWT | audio file | `{transcript}` | None |
| POST | `/interview/tts` | None | text, interviewer_id? | audio/wav | None |
| GET | `/interview/session/{id}/report` | JWT | interview_id | `InterviewReportResponse` | Reads turns, analysis |
| POST | `/interview/session/{id}/complete` | JWT | interview_id | completion data | Updates session, round |
| GET | `/interview/session/{id}/status` | JWT | interview_id | status data | Reads session |
| POST | `/interview/realtime-feedback` | JWT | behavioral snapshot | tip string | None |
| GET | `/interview/session/{id}/analysis` | JWT | interview_id | `InterviewAnalysisResponse` | Creates/reads analysis |
| GET | `/interview/session/{id}/analysis/status` | JWT | interview_id | `AnalysisStatusResponse` | Reads analysis |
| WS | `/interview/retell/llm/{call_id}` | None | WebSocket | Retell events | Real-time LLM |
| POST | `/integrations/retell/webhook` | Signature | Retell events | 204 | Updates session, transcript |

---

## 12. Database Relationships

```
User (1) ──< (N) AssessmentSession
    └── status (not_started/in_progress/completed/terminated)
    └── total_score

AssessmentSession (1) ──< (N) AssessmentRound
    └── round_type (aptitude/coding/interview)
    └── status (pending/active/completed/terminated)

AssessmentRound (1) ──< (1) InterviewSession (optional)
    └── phase (HR/TECHNICAL/COMMUNICATION/COMPLETE)
    └── current_turn, total_turns
    └── rl_state (JSONB)
    └── status (ACTIVE/COMPLETED)
    └── retell_call_id, retell_agent_id
    └── transcript_status (pending/processing/completed/failed)
    └── personalization_metadata (JSONB)

AssessmentSession (1) ──< (N) ApprovedQuestionPool
    └── extracted_skills, extracted_projects (JSONB)
    └── question_pool (JSONB)
    └── admin_approved, generation_cache_key

InterviewSession (1) ──< (N) InterviewTurn
    └── turn_number, question_text, candidate_response
    └── content_score, final_score, intent
    └── behavioral_snapshot (JSONB)
    └── is_followup, followup_number, parent_turn_id

InterviewSession (1) ──< (1) InterviewConversation
    └── session_id (denormalized)
    └── total_messages, ai/candidate counts

InterviewConversation (1) ──< (N) InterviewMessage
    └── sequence_number, speaker (AI/CANDIDATE/SYSTEM)
    └── text, message_type (QUESTION/FOLLOW_UP/ANSWER)
    └── turn_id, retell_utterance_id

InterviewSession (1) ──< (N) InterviewQuestionAnalysis
    └── turn_id, expected/covered/missing concepts
    └── score (0-10), depth_level, confidence

User (1) ──< (N) StudentCompetency
    └── skill, score (0-100), confidence (0-1)
    └── freshness, evidence_source, evidence_id

User (1) ──< (N) CompetencyEvidence
    └── skill, previous/new score, delta
    └── source, source_id, question_analysis_id
```

**Critical Constraints:**
- `StudentCompetency`: Unique on (user_id, skill)
- `InterviewTurn.parent_turn_id`: Self-referential FK for follow-ups
- `InterviewMessage.parent_message_id`: Self-referential FK for threading

---

## 13. Bugs and Risks

### 13.1 Confirmed Bugs

| ID | Severity | Component | Description |
|----|----------|-----------|-------------|
| INT-01 | **P0** | `groq_service.py:534` | Answer text directly interpolated in classifier prompt — prompt injection |
| INT-02 | **P0** | `retell_webhook.py:46` | In-memory webhook idempotency — not persistent, clears at 10k |
| INT-03 | **P0** | `retell_webhook.py:94` | Webhook signature verification optional — allows unverified webhooks |
| INT-04 | **P1** | `interview_orchestrator.py:163` | `rl_state` copied but reassignment pattern fragile — silent persistence failure risk |
| INT-05 | **P1** | `interview_router.py:1039` | `rephrase_question` called synchronously on critical path — adds latency |
| INT-06 | **P1** | `interview_orchestrator.py:206` | `generate_interviewer_response` called for EVERY turn — serial LLM call |
| INT-07 | **P2** | `interview_router.py:174` | Behavioral snapshot fixed values — proctoring non-functional |
| INT-08 | **P2** | `retell_finalization_service.py:220` | Background analysis uses new DB session — fire-and-forget, no monitoring |
| INT-09 | **P2** | `interview_analysis.py:395` | `self.groq.client.chat.completions.create()` — F-1 fix applied but pattern may exist elsewhere |
| INT-10 | **P2** | `interview_router.py:1090` | `/stt` returns empty transcript on error — penalizes candidate unfairly |
| INT-11 | **P3** | `interview_router.py:1161` | `/tts` endpoint unauthenticated — security exposure |
| INT-12 | **P3** | `question_planner.py:74` | `reuse_exhausted_pool` changes behavior at end of interview — inconsistent UX |

### 13.2 Architectural Risks

| Risk | Impact | Likelihood |
|------|--------|------------|
| Serial LLM calls (classify + interviewer brain) on every answer | High latency, poor UX | High |
| No resume context in classification | Generic evaluation | High |
| Fixed behavioral snapshot | Proctoring non-functional | High |
| In-memory webhook dedup | Duplicate processing after restart | Medium |
| Fire-and-forget background analysis | Lost analysis on crash | Medium |
| No streaming audio/STT | Poor UX on slow networks | High |
| Retell-hosted vs edi5_core score mismatch | Inconsistent reporting | High |
| Question pool may lack coverage | Repetition or generic questions | Medium |
| No transaction boundary for turn + state | Partial failure inconsistency | Medium |

---

## 14. Test Coverage

### 14.1 Existing Tests

| Test File | Coverage |
|-----------|----------|
| `tests/test_resumes.py` | Resume upload, profile resume use, interview pool generation |
| `tests/test_resume_upload_fix.py` | Service initialization, DB, router, models |
| `tests/test_deterministic_pipeline.py` | Pipeline determinism |

### 14.2 Missing Tests

- Interview orchestrator: silence handling, classification, follow-up policy, RL update
- Retell adapter: web call creation, dynamic variables, webhook processing
- Transcript finalization: reconciliation, finalization states
- Question planner: phase/difficulty filtering, exhaustion, reuse_exhausted_pool
- Follow-up policy: all decision branches, counter limits
- Answer understanding: silence threshold, normalization, classification wrapper
- Interview analysis: concept evaluation, competency updates
- End-to-end: full interview flow (mocked Groq/Retell)

---

## 15. Summary

### 15.1 What Works

- Resume upload → question pool → interview session flow
- Retell web call creation with dynamic variables
- Per-turn answer classification and scoring
- Deterministic follow-up policy with caps
- RL-based difficulty adaptation
- Structured transcript persistence (webhook + browser)
- Transcript finalization with Retell call retrieval
- Post-interview analysis with competency updates
- Report generation with turn reviews and question-wise analysis

### 15.2 What's Missing/Partial

- **No resume context in per-answer evaluation** — classifier and follow-ups lack grounding
- **Serial LLM calls on critical path** — classify + interviewer brain = 2 Groq calls per answer
- **No streaming audio/STT** — upload-based only, high latency
- **Proctoring non-functional** — fixed behavioral snapshot
- **Webhook idempotency not persistent** — in-memory only
- **Background analysis fire-and-forget** — no monitoring, crash = lost analysis
- **Hosted vs edi5_core score mismatch** — inconsistent reporting
- **Question pool may lack expected_concepts** — analysis falls back to LLM
- **No candidate answer display in report** — only questions shown
- **Limited test coverage** — no integration tests for core pipeline

### 15.3 Recommendations Priority

1. **Fix prompt injection** (INT-01, INT-02, INT-03) — escape all user content in prompts
2. **Remove serial interviewer brain call** — return next question immediately, generate wording async
3. **Add resume context to classifier** — pass extracted skills/projects to `classify_answer`
4. **Persistent webhook idempotency** — Redis with TTL
5. **Streaming STT/TTS** — WebSocket or SSE for real-time audio
6. **Transaction boundary** — wrap turn + session state in single transaction
7. **Background job queue** — Celery/RQ for analysis, finalization
8. **Fix score mismatch** — unify 0-1 and 0-100 scales
9. **Add expected_concepts to pool generation** — enable grounded analysis
10. **Comprehensive integration tests** — mocked Groq/Retell, full flow