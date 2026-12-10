# RAG & Interview Active Execution Path Map — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only

---

## 1. Resume Processing Pipeline (RAG)

### 1.1 Active Path: Profile Resume Upload → Question Pool

```
POST /api/v1/profile/resumes (multipart)
    │
    ▼
frontend/src/services/resumeService.js → uploadResume()
    │
    ▼
POST /api/v1/profile/resumes → Profile Router
    │
    ▼
UserResume record created (file stored, parsed_skills/projects extracted via RAG)
    │
    ▼
POST /api/v1/interview/resume/use-profile-resume/{resume_id}
    │
    ▼
interview_router.py:use_profile_resume()
    │
    ├── Resume parsed from UserResume.parsed_skills / parsed_projects
    ├── generate_interview_questions()  ← ACTIVE RAG PATH (fixed)
    │   ├── resume_service.generate_interview_questions()
    │   │   ├── rag_service.get_rag_orchestrator() → singleton RAGOrchestrator
    │   │   ├── RAGOrchestrator.generate_questions()
    │   │   │   ├── build_index_from_resume_data() → TF-IDF index (SimpleEmbeddings)
    │   │   │   ├── _generate_search_queries() from resume data
    │   │   │   ├── _semantic_search() → relevant chunks
    │   │   │   ├── Build context from chunks
    │   │   │   ├── Groq LLM call → structured questions
    │   │   │   └── Validate & return questions
    │   │   └── Convert to pool format
    │   └── Fallback: groq_service.generate_question_pool() if RAG fails
    │
    ▼
ApprovedQuestionPool persisted
    ├── question_pool (JSONB)
    ├── extracted_skills, extracted_projects
    ├── generation_cache_key (SHA256 of fingerprint + type + role)
    └── detected_role
```

### 1.2 Active Path: Direct Resume Upload → Question Pool

```
POST /api/v1/interview/resume/upload (multipart)
    │
    ▼
frontend/src/services/interviewService.js → uploadResume()
    │
    ▼
interview_router.py:upload_resume()
    │
    ├── parse_resume(file_bytes)
    │   ├── rag_service.get_rag_orchestrator()
    │   │   └── RAGOrchestrator.parse_resume()
    │   │       ├── PyMuPDF text extraction (fitz)
    │   │       ├── Groq LLM structured extraction
    │   │       └── Fallback: keyword extraction
    │   └── Returns: {skills, projects, experience, education, summary, full_content}
    │
    ├── generate_interview_questions(extracted)  ← ACTIVE RAG PATH
    │   └── Same as above
    │
    └── ApprovedQuestionPool persisted
```

### 1.3 RAG Extraction Details

**`RAGOrchestrator.parse_resume()`** (`rag_service.py:212-281`):
```
1. PyMuPDF extracts full text from PDF
2. Truncates to 8000 chars
3. Builds extraction_prompt with .format(resume_text=...)
   ⚠ BUG: .format() fails if resume contains { or } (RAG-01)
4. Groq LLM call → structured JSON
5. Falls back to keyword extraction on JSON decode error
```

**`RAGOrchestrator.generate_questions()`** (`rag_service.py:416-491`):
```
1. If embeddings not fitted: build_index_from_resume_data()
   - Combines skills, projects, experience, education, summary
   - Chunks: 512 chars, 50 overlap, max 1000 chunks
   - SimpleEmbeddings.fit_transform() → REPLACES index (not accumulates)
2. _generate_search_queries() from resume data
3. _semantic_search() per query → top 3 chunks
4. Deduplicate chunks, build context
5. Groq LLM call with context → questions
6. Validate & return structured questions
```

### 1.4 Fallback Question Generation

**`GroqService.generate_question_pool()`** (`groq_service.py:60-333`):
```
1. Detect role from skills/projects
2. If technical: RetrieverService.retrieve() → KB passages (FAISS)
3. Build prompt with skills, projects, role, retrieved context
4. Groq LLM → question pool
5. Fallback: Static question banks per interview type
```

---

## 2. Interview Execution Pipeline

### 2.1 Active Path: Interview Start → First Question

```
POST /api/v1/interview/session/start?pool_id=X
    │
    ▼
interview_router.py:start_interview()
    │
    ├── Validate ApprovedQuestionPool (admin_approved=true)
    ├── Link to AssessmentRound (latest active interview round)
    ├── Determine initial phase from pool[0].phase (default HR)
    ├── Create InterviewSession
    │   ├── rl_state from InterviewRLEngine.to_dict()
    │   ├── phase, current_turn=0, total_turns=10
    │   └── interviewer_id resolved
    │
    ├── If voice mode: RetellAdapter.create_web_call()
    │   ├── Agent override (retell_llm with begin_message)
    │   ├── Dynamic variables: {name, mins, objective, questions[], detected_role}
    │   └── Returns call_id, access_token, ice_servers
    │
    └── Returns: interview_id, retell_call_id, access_token, phase
```

### 2.2 Active Path: First Question Load

```
GET /api/v1/interview/session/{interview_id}/next
    │
    ▼
interview_router.py:get_next_question()
    │
    ├── Load InterviewSession
    ├── Load ApprovedQuestionPool
    ├── Restore InterviewRLEngine from rl_state
    ├── Build state: {last_score, turn}
    ├── Select difficulty via RL engine
    ├── QuestionPlanner.select_question()
    │   ├── Filter: unasked ∩ phase ∩ difficulty
    │   ├── Fallback: unasked ∩ phase → unasked → pool[0]
    │   └── reuse_exhausted_pool=False (initial load)
    │
    ├── Check for duplicate (should not happen)
    ├── Update rl_state: current_question_*, asked_question_ids
    ├── Rephrase via Groq (Redis cached)
    │   ⚠ BUG: Synchronous on critical path (INT-05)
    │   Cache key: question:{md5}:{difficulty} (24hr TTL)
    │
    └── Returns: turn_number, question, question_id, difficulty, phase
```

### 2.3 Active Path: Answer Submission

```
POST /api/v1/interview/session/{interview_id}/respond
    │
    ▼
interview_router.py:submit_response()
    │
    ▼
InterviewOrchestrator.handle_response()
    │
    ├── STEP 0: Load state (copy rl_state, restore RL engine)
    ├── STEP 1: Silence handling
    │   ├── is_silence(transcript) → len < 5 chars
    │   ├── First silence: silence_count=1 → RETRY (no score)
    │   └── Second silence: force_next → score 0, NEXT
    │
    ├── STEP 2: AnswerUnderstanding.understand()
    │   └── GroqService.classify_answer(question, transcript, interview_type)
    │       ⚠ BUG: Answer directly interpolated in f-string (INT-01)
    │       Returns: {quality, intent, content_score, missing_part}
    │
    ├── STEP 3: Behavioral scoring
    │   ⚠ BUG: Fixed snapshot 0.5/0.7 (INT-07)
    │   voice_score from response_time_sec (>5s=1.0, >2s=0.5, else=0)
    │
    ├── STEP 4: Final score = 0.5×content + 0.3×intent + 0.2×behavior
    │
    ├── STEP 5: FollowupPolicy.decide()
    │   Order: force_next → followup_cap(2) → NEGATIVE → IRRELEVANT → SHORT/PARTIAL → GOOD
    │   Counters: followup_count, irrelevant_count, negative_count, silence_count
    │
    ├── STEP 6: Pre-fetch next question (QuestionPlanner, reuse_exhausted_pool=True)
    │
    ├── STEP 7: GroqService.generate_interviewer_response()  ⚠ BUG: Serial call (INT-06)
    │   Input: question, answer, understanding, action, next_question, conversation_history
    │
    ├── STEP 8: RL update (InterviewRLEngine.compute_reward + update)
    │
    ├── STEP 9: Persist
    │   ├── InterviewTurn created
    │   ├── rl_state reassigned (copy-mutate-reassign pattern)
    │   └── db.commit()
    │
    ├── STEP 10: Assemble response
    │   ├── action, message, next_question, scores
    │   └── If COMPLETE: trigger analysis (if transcript finalized)
    │
    └── Returns: SubmitResponseResponse
```

### 2.4 Retell Webhook Processing

```
POST /integrations/retell/webhook
    │
    ▼
retell_webhook.py:handle_retell_webhook()
    │
    ├── Verify signature (retell-sdk verify) ⚠ FAIL-OPEN if SDK missing (INT-03)
    ├── Parse event
    ├── Idempotency check (in-memory set, clears at 10k) ⚠ NOT PERSISTENT (INT-02)
    ├── Find InterviewSession by retell_call_id
    ├── Dispatch by event_type:
    │   ├── call_started → status=ACTIVE
    │   ├── call_ended → phase=COMPLETE, trigger finalization
    │   ├── call_analyzed → store analysis, trigger finalization
    │   ├── transcript_updated → persist structured transcript, broadcast WS
    │   └── transfer_* → log transfer info
    │
    ⚠ BUG: Both call_ended and call_analyzed trigger finalization (INTG-05)
    ⚠ BUG: In-memory idempotency not persistent (INT-02)
    ⚠ BUG: Signature verification fail-open (INT-03)
    │
    └── Returns 204
```

### 2.5 Transcript Finalization

```
RetellFinalizationService.finalize_interview_transcript()
    │
    ├── Idempotency: if transcript_status=="completed" → return
    ├── Skip if status=="processing"
    ├── Set status="processing", commit
    ├── Retrieve call from Retell (async to_thread)
    ├── Validate ownership (metadata.edi5_interview_session_id)
    ├── Check call_status=="ended"
    ├── Normalize transcript_object → CanonicalTranscriptEvent[]
    ├── Reconcile with live messages (update/insert/delete surplus)
    ├── Store retell_final_call in personalization_metadata
    ├── Set status="completed", commit
    ├── Trigger background analysis (asyncio.create_task)
    │   ⚠ BUG: Fire-and-forget, no retry/monitoring (INT-08)
    │
    └── Returns FinalizationResult
```

### 2.6 Post-Interview Analysis

```
InterviewAnalysisService.analyze_interview()
    │
    ├── Load InterviewConversation messages
    ├── Group into Q-A pairs using turn_id
    ├── Get expected_concepts from pool (rarely present) → LLM fallback
    ├── For each Q-A: AnswerAnalyzer.analyze_answer()
    ├── Persist InterviewQuestionAnalysis (idempotent by interview_id + turn_id)
    ├── CompetencyUpdater.update_from_interview()
    │   ├── Aggregate demonstrated/missing concepts per skill
    │   ├── Calculate new score (0-100) and confidence
    │   ├── Update StudentCompetency + CompetencyEvidence
    │   └── Threshold check prevents tiny updates
    │
    └── Returns InterviewAnalysis (overall_score, strong_areas, gaps, competency_changes)
```

---

## 3. Database Relationships (Active)

```
User (1) ──< (N) UserResume
    └── parsed_skills (JSONB), parsed_projects (JSONB), resume_text (Text)

User (1) ──< (N) AssessmentSession
    └── status, total_score

AssessmentSession (1) ──< (N) AssessmentRound
    └── round_type='interview', status, score

AssessmentRound (1) ──< (1) InterviewSession (optional)
    └── phase, current_turn, rl_state (JSONB), retell_call_id, transcript_status

AssessmentSession (1) ──< (N) ApprovedQuestionPool
    └── question_pool (JSONB), extracted_skills/projects, generation_cache_key

InterviewSession (1) ──< (N) InterviewTurn
    └── question_text, candidate_response, scores, is_followup, parent_turn_id

InterviewSession (1) ──< (1) InterviewConversation
    └── total_messages, ai/candidate counts

InterviewConversation (1) ──< (N) InterviewMessage
    └── sequence_number, speaker, text, turn_id, retell_utterance_id

InterviewSession (1) ──< (N) InterviewQuestionAnalysis
    └── turn_id, expected/covered/missing concepts, score (0-10)

User (1) ──< (N) StudentCompetency
    └── skill, score (0-100), confidence, freshness

User (1) ──< (N) CompetencyEvidence
    └── skill, previous/new score, source, source_id
```

---

## 4. External Dependencies

| Service | Purpose | Integration |
|---------|---------|-------------|
| **Groq API** | LLM (question gen, classification, rephrasing, interviewer brain, feedback, STT) | `groq_service.py` - direct client calls |
| **Retell AI** | Voice transport (STT, TTS, turn detection, WebRTC) | `retell_adapter.py`, webhooks, custom LLM WS |
| **Sarvam AI** | TTS (Bulbul v3) | `sarvam_service.py` |
| **PyMuPDF (fitz)** | PDF text extraction | `rag_service.py` |
| **FAISS + BGE** | KB retrieval for technical pools | `retriever_service.py`, `embedding_service.py` |
| **Redis** | Optional cache (rephrase, TTS) | `_get_redis_client()` in router |

---

## 5. Security Boundaries

| Boundary | Mechanism | Status |
|----------|-----------|--------|
| Resume access | `UserResume.user_id` FK + query filter | ✅ |
| Interview session | `InterviewSession.session_id` → `AssessmentSession.user_id` | ✅ |
| Pool access | `ApprovedQuestionPool.session_id` → user verified | ✅ |
| Turn access | `InterviewTurn.interview_id` → session → user | ✅ |
| Webhook | `retell_call_id` → `InterviewSession` → user | ✅ |
| Report | Ownership via `AssessmentSession.user_id` | ✅ |
| TTS endpoint | **NO AUTH** (INT-11) | ❌ |
| Webhook signature | `retell-sdk verify()` — fail-open if SDK missing (INT-03) | ⚠️ |
| Prompt injection | None in extraction (RAG-01) or classification (INT-01) | ❌ |

---

## 6. Known Active Gaps

| Gap | Impact | Location |
|-----|--------|----------|
| No resume context in classifier/follow-up/brain | Generic evaluation, missed hallucinations | `answer_understanding.py`, `followup_policy.py`, `groq_service.py` |
| Serial LLM calls (classify + brain) per answer | 1-3s added latency per turn | `interview_orchestrator.py:237` |
| Fixed behavioral snapshot | Proctoring non-functional | `HumanLikeInterview.jsx`, `interview_router.py:174` |
| In-memory webhook idempotency | Duplicates after restart | `retell_webhook.py:46` |
| Webhook fail-open | Forged webhooks accepted if SDK missing | `retell_adapter.py:401` |
| Prompt injection in extraction/classifier | Potential score manipulation | `rag_service.py:249`, `groq_service.py:534` |
| TF-IDF singleton concurrency | Index corruption under load | `resume_service.py:20` |
| Background analysis fire-and-forget | Lost analysis on crash | `retell_finalization_service.py:536` |
| Double finalization trigger | Wasted compute, potential different results | `retell_webhook.py:196,226` |
| TTS unauthenticated | Cost abuse vector | `interview_router.py:1161` |
| Synchronous rephrasing on /next | Added latency | `interview_router.py:1039` |