# RAG-Interview Integration Audit — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only — no code modifications

---

## 1. Combined Architecture Overview

### 1.1 End-to-End Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         RESUME PROCESSING (RAG Pipeline)                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Student Dashboard                                                           │
│       │                                                                      │
│       ▼                                                                      │
│  POST /profile/resumes (upload)                                              │
│       │                                                                      │
│       ▼                                                                      │
│  PyMuPDF Text Extraction ──────────────────────────────────┐                │
│       │                                                    │                │
│       ▼                                                    │                │
│  Groq LLM Structured Extraction                            │                │
│  {skills, projects, experience, education, summary}        │                │
│       │                                                    │                │
│       ▼                                                    │                │
│  UserResume Persistence ──────────────────────────────────┘                │
│  (parsed_skills, parsed_projects, resume_text)                              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    QUESTION POOL GENERATION (Integration Point)             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  POST /interview/resume/upload OR /use-profile-resume                       │
│       │                                                                      │
│       ▼                                                                      │
│  parse_resume() → extracted_data {skills, projects, ...}                   │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ CURRENT ACTIVE PATH: GroqService.generate_question_pool()           │    │
│  │  • Skills + Projects + Interview Type                               │    │
│  │  • Role Detection                                                   │    │
│  │  • KB Retrieval (FAISS) for Technical                               │    │
│  │  • Groq LLM → Question Pool                                         │    │
│  │  • Fallback: Static question banks                                  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│       │                                                                      │
│       ▼                                                                      │
│  ApprovedQuestionPool Persistence                                           │
│  {question_pool, extracted_skills, extracted_projects,                       │
│   generation_cache_key, detected_role, interview_type}                      │
│                                                                              │
│  ⚠ NOT USED: RAGOrchestrator.generate_questions()                          │
│  (TF-IDF resume search → personalized questions)                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         INTERVIEW EXECUTION (Interview Pipeline)            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  POST /interview/session/start                                              │
│       │                                                                      │
│       ▼                                                                      │
│  InterviewSession created from ApprovedQuestionPool                         │
│  Retell Web Call created (if voice mode)                                    │
│  Dynamic variables sent to Retell:                                          │
│  {name, mins, objective, questions[], detected_role, edi5_session_id}       │
│       │                                                                      │
│       ▼                                                                      │
│  GET /interview/session/{id}/next (initial load only)                       │
│       │                                                                      │
│       ▼                                                                      │
│  QuestionPlanner.select_question()                                          │
│  • Filters pool by: unasked ∩ phase ∩ difficulty (RL-selected)             │
│  • Falls back: unasked ∩ phase → unasked → pool[0]                         │
│       │                                                                      │
│       ▼                                                                      │
│  GroqService.rephrase_question() (Redis cached)                             │
│       │                                                                      │
│       ▼                                                                      │
│  Browser: HumanLikeInterview displays question, triggers TTS                │
│       │                                                                      │
│       ▼                                                                      │
│  Candidate records answer → POST /interview/stt → Groq Whisper              │
│       │                                                                      │
│       ▼                                                                      │
│  POST /interview/session/{id}/respond                                        │
│       │                                                                      │
│       ▼                                                                      │
│  InterviewOrchestrator.handle_response()                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ 1. Silence handling (retry once, then force NEXT)                   │    │
│  │ 2. AnswerUnderstanding.understand() → GroqService.classify_answer() │    │
│  │    Input: question, transcript, interview_type                      │    │
│  │    Output: {quality, intent, content_score, missing_part}           │    │
│  │    ⚠ NO resume context passed!                                      │    │
│  │ 3. Behavioral scoring (fixed snapshot)                              │    │
│  │ 4. Final score = 0.5×content + 0.3×intent + 0.2×behavior           │    │
│  │ 5. FollowupPolicy.decide() → FOLLOWUP / NEXT / COMPLETE / RETRY    │    │
│  │ 6. Pre-fetch next question (QuestionPlanner)                        │    │
│  │ 7. GroqService.generate_interviewer_response()                      │    │
│  │    Input: question, answer, understanding, action, next_question   │    │
│  │    ⚠ NO resume context passed!                                      │    │
│  │ 8. RL update (InterviewRLEngine)                                    │    │
│  │ 9. Persist InterviewTurn + InterviewSession.rl_state               │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│       │                                                                      │
│       ▼                                                                      │
│  Returns: {action, message, next_question?, scores?, is_complete?}         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      POST-INTERVIEW ANALYSIS (Integration Point)            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  complete_interview / Retell webhook (call_ended, call_analyzed)           │
│       │                                                                      │
│       ▼                                                                      │
│  RetellFinalizationService.finalize_interview_transcript()                 │
│  • Retrieves final call from Retell                                         │
│  • Normalizes transcript_object → CanonicalTranscriptEvent[]               │
│  • Reconciles with live messages                                           │
│  • Stores retell_final_call in personalization_metadata                    │
│  • Marks transcript_status = "completed"                                   │
│       │                                                                      │
│       ▼                                                                      │
│  InterviewAnalysisService.analyze_interview() (background)                 │
│  • Loads InterviewConversation messages                                     │
│  • Groups into Q-A pairs using turn_id                                     │
│  • Gets expected_concepts from pool (expected_concepts field)              │
│    ⚠ Most pool questions LACK this field!                                  │
│  • Falls back: LLM generates expected concepts                             │
│  • AnswerAnalyzer.analyze_answer() per question                            │
│  • Persists InterviewQuestionAnalysis                                      │
│  • CompetencyUpdater.update_from_interview()                               │
│  • Updates StudentCompetency + CompetencyEvidence                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Data Contracts Between Pipelines

### 2.1 Resume → Question Pool

| Field | Source | Consumer | Format |
|-------|--------|----------|--------|
| `skills` | `UserResume.parsed_skills` / `parse_resume()` | `GroqService.generate_question_pool()` | `List[str]` |
| `projects` | `UserResume.parsed_projects` / `parse_resume()` | `GroqService.generate_question_pool()` | `List[Dict]` |
| `experience` | `parse_resume()` | NOT USED in pool generation | `List[Dict]` |
| `education` | `parse_resume()` | NOT USED in pool generation | `List[Dict]` |
| `summary` | `parse_resume()` | NOT USED in pool generation | `str` |
| `detected_role` | `role_detection_service` | Pool generation, Retell dynamic vars | `str` |
| `generation_cache_key` | SHA256(resume_fingerprint + type + role) | Cache lookup | `str` |

### 2.2 Question Pool → Interview Session

| Field | Source | Consumer | Format |
|-------|--------|----------|--------|
| `question_pool` | `ApprovedQuestionPool.question_pool` | `QuestionPlanner.select_question()` | `List[Dict]` |
| `extracted_skills` | `ApprovedQuestionPool.extracted_skills` | Report, analysis | `List[str]` |
| `extracted_projects` | `ApprovedQuestionPool.extracted_projects` | Report, analysis | `List[Dict]` |
| `detected_role` | `ApprovedQuestionPool.detected_role` | Retell dynamic variables, report | `str` |
| `interview_type` | `ApprovedQuestionPool.interview_type` | Phase transition, classifier | `str` |

### 2.3 Pool Question Schema

```json
{
  "question": "string",
  "difficulty": "EASY|MEDIUM|HARD",
  "topic": "string",
  "phase": "TECHNICAL|HR|COMMUNICATION",
  "grounded_in": "string (skill/project name)",
  "personalized": true,
  "type": "technical|behavioral|situational",
  "id": "md5_prefix_12",
  "role": "detected_role",
  "expected_concepts": ["concept1", "concept2"]  // ⚠ RARELY PRESENT
}
```

### 2.4 Interview Session → Per-Turn Processing

| Field | Source | Consumer |
|-------|--------|----------|
| `rl_state.current_question_text` | `InterviewSession.rl_state` | `Orchestrator.handle_response()` |
| `rl_state.current_question_difficulty` | `InterviewSession.rl_state` | `Orchestrator.handle_response()` |
| `rl_state.asked_question_ids` | `InterviewSession.rl_state` | `QuestionPlanner` |
| `rl_state.conversation_history` | `InterviewSession.rl_state` | `GroqService.generate_interviewer_response()` |
| `phase` | `InterviewSession.phase` | `QuestionPlanner.phase_for_turn()` |
| `current_turn` | `InterviewSession.current_turn` | `QuestionPlanner`, RL state |
| `personalization_metadata` | `InterviewSession.personalization_metadata` | Report, transcript, Retell |

### 2.5 Per-Turn → Analysis

| Field | Source | Consumer |
|-------|--------|----------|
| `InterviewTurn.question_text` | `InterviewTurn` | `InterviewAnalysisService` |
| `InterviewTurn.candidate_response` | `InterviewTurn` | `InterviewAnalysisService` |
| `InterviewTurn.turn_id` | `InterviewTurn` | `InterviewConversation` grouping |
| `InterviewTurn.question_id` | `InterviewTurn` | Pool concept lookup |
| `InterviewConversation.messages` | `InterviewMessage` | `InterviewAnalysisService` grouping |
| `ApprovedQuestionPool.question_pool[].expected_concepts` | Pool | `InterviewAnalysisService` (fallback to LLM) |

---

## 3. Integration Points Analysis

### 3.1 Resume Upload → Pool Generation (ACTIVE)

**Status:** ✅ Implemented

**Flow:**
```
parse_resume() → extracted_data → GroqService.generate_question_pool(skills, projects, type)
```

**Data Passed:** Skills, projects, interview_type

**Missing:** Experience, education, summary, full resume text

**Issue:** `RAGOrchestrator.generate_questions()` exists but is **NOT called** by upload route. This method would:
- Build TF-IDF index from resume
- Semantic search for relevant chunks
- Generate questions grounded in actual resume content

### 3.2 Pool Generation → Interview Start (ACTIVE)

**Status:** ✅ Implemented

**Flow:**
```
ApprovedQuestionPool → InterviewSession.start → QuestionPlanner.select_question()
```

**Data Passed:** Full question_pool JSON, detected_role, extracted_skills/projects

**Gap:** Pool questions lack `expected_concepts` — analysis must generate via LLM

### 3.3 Interview Turn → Answer Classification (ACTIVE BUT DEFICIENT)

**Status:** ⚠️ Implemented but missing critical context

**Flow:**
```
InterviewOrchestrator → GroqService.classify_answer(question, answer, interview_type)
```

**Data Passed:** Current question, candidate transcript, interview_type

**MISSING (Critical):**
- Candidate's skills
- Candidate's projects
- Prior conversation (only last 6 exchanges for interviewer brain)
- Competency profile
- Question's `grounded_in` / `expected_concepts`

**Impact:** Classifier evaluates answer in isolation — cannot verify project-specific claims, detect hallucinations, or assess depth relative to resume.

### 3.4 Interview Turn → Follow-up Decision (ACTIVE BUT DEFICIENT)

**Status:** ⚠️ Implemented but missing context

**Flow:**
```
FollowupPolicy.decide(quality, intent, counters) → FOLLOWUP/NEXT
```

**Data Passed:** Classification output, per-question counters

**MISSING:**
- What specific concept was missed (`missing_part` used only for wording)
- Whether follow-up would be grounded in resume
- Topic coverage tracking

**Impact:** Follow-ups are generic ("Could you elaborate?") not targeted ("You mentioned React in your e-commerce project — how did you handle state management?")

### 3.5 Interview Turn → Interviewer Brain (ACTIVE BUT DEFICIENT)

**Status:** ⚠️ Implemented but presentation-only

**Flow:**
```
GroqService.generate_interviewer_response(question, answer, understanding, action, next_question, conversation_history, interviewer_identity, interviewer_style)
```

**Data Passed:** Current exchange, classification, action, next question, last 6 exchanges, interviewer persona

**MISSING:** Resume context, candidate name (in dynamic_variables but not passed here)

**Impact:** Interviewer cannot reference resume naturally ("As you mentioned in your TensorFlow project...")

### 3.6 Interview Turn → Retell Agent (PARTIAL)

**Status:** ⚠️ Partial via dynamic variables

**Flow:**
```
start_interview → RetellAdapter.build_dynamic_variables() → Retell web call
```

**Data Passed to Retell:**
```python
{
    "name": candidate_name,
    "mins": estimated_minutes,
    "objective": "Technical interview for SDE",
    "questions": "1. Question one\n2. Question two\n...",
    "detected_role": "SDE",
    "edi5_session_id": interview_id
}
```

**MISSING:** Full resume text, skills list, project details, experience

**Impact:** Retell agent operates with only question list and role — cannot adapt to candidate's actual background.

### 3.7 Interview Completion → Analysis (ACTIVE BUT DEFICIENT)

**Status:** ⚠️ Implemented but relies on LLM generation for missing concepts

**Flow:**
```
complete_interview → RetellFinalizationService → InterviewAnalysisService.analyze_interview()
```

**Data Available:**
- `InterviewConversation.messages` (structured)
- `ApprovedQuestionPool.question_pool` (with rare `expected_concepts`)
- `InterviewTurn` records (fallback)

**Gap:** Pool questions rarely have `expected_concepts` field → LLM generates them on-demand during analysis, not grounded in original pool generation.

**Impact:** Analysis concepts may not match what pool generator intended; competency updates based on generated (not original) expectations.

---

## 4. Candidate Isolation Verification

### 4.1 Resume Data Isolation

| Layer | Isolation Mechanism | Verified |
|-------|---------------------|----------|
| File upload | `UserResume.user_id` FK + query filter | ✅ |
| Text extraction | Per-request, no shared state | ✅ |
| Structured extraction | Per-request Groq call | ✅ |
| Pool generation | Per-candidate `ApprovedQuestionPool` linked to `session_id` → `user_id` | ✅ |
| TF-IDF index | **Singleton `SimpleEmbeddings`** — **SHARED across users!** | ❌ **FAIL** |
| BGE/FAISS retrieval | Global KB, candidate-specific query | ✅ (query-scoped) |
| Interview session | `InterviewSession.session_id` → `AssessmentSession.user_id` | ✅ |
| Turn persistence | `InterviewTurn.interview_id` → session → user | ✅ |
| Webhook processing | `retell_call_id` → `InterviewSession` → user | ✅ |

### 4.2 Critical Finding: TF-IDF Singleton Cross-Contamination

**Location:** `rag_service.py` lines 20-21, 167-198
```python
# Module-level singleton
_rag_orchestrator = None

def get_rag_orchestrator() -> "RAGOrchestrator":
    global _rag_orchestrator
    if _rag_orchestrator is None:
        _rag_orchestrator = RAGOrchestrator(...)
    return _rag_orchestrator
```

**`RAGOrchestrator` contains `SimpleEmbeddings` instance** with:
- `self.embeddings.document_vectors` — TF-IDF vectors for ALL chunks from ALL resumes processed
- `self.embeddings.documents` — Text chunks from ALL resumes
- `self.embeddings.vocabulary`, `self.embeddings.idf` — Global vocabulary

**Impact:** When User A uploads resume, their chunks are added to the singleton's index. When User B calls `generate_questions()` (if ever used), semantic search runs against **combined index** containing User A's resume data.

**Current Mitigation:** The active upload route does NOT call `RAGOrchestrator.generate_questions()` — it uses `GroqService.generate_question_pool()` which has no TF-IDF component.

**Risk:** If `generate_interview_questions()` is ever wired up, **candidate data leakage will occur**.

---

## 5. Context Persistence Audit

### 5.1 What Persists Where

| Context | Persisted In | Retention | Auditability |
|---------|--------------|-----------|--------------|
| Resume full text | `UserResume.resume_text` | Permanent | ✅ |
| Parsed skills/projects | `UserResume.parsed_skills/projects` | Permanent | ✅ |
| Pool questions | `ApprovedQuestionPool.question_pool` | Permanent | ✅ |
| Pool grounding metadata | `question_pool[].grounded_in` | Permanent | ✅ |
| Expected concepts | `question_pool[].expected_concepts` | Permanent | ❌ Rarely present |
| Per-turn question/answer | `InterviewTurn` | Permanent | ✅ |
| Per-turn classification | `InterviewTurn.answer_classification` | Permanent | ✅ |
| Per-turn RL state | `InterviewSession.rl_state` | Permanent | ✅ |
| Conversation transcript | `InterviewMessage` | Permanent | ✅ |
| Retell final transcript | `personalization_metadata.retell_final_call` | Permanent | ✅ |
| Question-wise analysis | `InterviewQuestionAnalysis` | Permanent | ✅ |
| Competency updates | `StudentCompetency`, `CompetencyEvidence` | Permanent | ✅ |

### 5.2 Traceability Gaps

| Gap | Impact |
|-----|--------|
| Pool question → Resume chunk mapping | Cannot verify question grounding |
| Classifier decision → Resume evidence | Cannot audit evaluation fairness |
| Follow-up reason → Resume concept | Cannot verify follow-up relevance |
| Competency change → Interview turn | Partial (via `evidence_id`) |
| Retell transcript → Interview turns | Partial (via `turn_id` on messages) |

---

## 6. Integration Failure Propagation

### 6.1 Failure Scenarios

| Failure Point | Propagates To | Mitigation |
|---------------|---------------|------------|
| PyMuPDF extraction fails | Empty skills/projects → generic pool | Fallback questions |
| Groq pool generation fails | Static fallback pool | Fallback questions |
| KB retrieval fails | Pool without KB context | `context = "No additional context"` |
| Retell web call fails | 502, interview deleted | User retries |
| STT fails | Empty transcript → silence | Retry once, then score as silence |
| Classifier fails | Conservative fallback (SHORT, NEUTRAL, 0.3) | Interview continues |
| Interviewer brain fails | Canned fallback responses | Interview continues |
| DB commit fails | Rollback, 500 | Request retry |
| Webhook processing fails | Rollback, logged, 204 returned | Retell retries |
| Transcript finalization fails | `transcript_status = failed` | Manual retry endpoint |
| Background analysis fails | Logged, no retry | Lost analysis |

### 6.2 Cascading Failure Risks

| Scenario | Cascade | Severity |
|----------|---------|----------|
| Resume parsing fails silently | Generic pool → irrelevant questions → poor interview → low scores → incorrect competency | **High** |
| Pool lacks `expected_concepts` | Analysis generates concepts → competency updates based on generated expectations | **Medium** |
| Classifier without resume context | All answers evaluated generically → follow-ups not targeted → missed evidence | **High** |
| TF-IDF singleton contamination | User B's questions reference User A's projects | **Critical** (if activated) |
| Webhook idempotency failure | Duplicate transcript messages → inflated turn counts → wrong scores | **Medium** |
| Retell call_ended + call_analyzed both trigger finalization | Double analysis → duplicate competency updates | **Medium** |

---

## 7. Data Contract Inconsistencies

### 7.1 Score Scale Mismatch

| Component | Scale | Conversion |
|-----------|-------|------------|
| `InterviewTurn.final_score` | 0.0–1.0 | — |
| `InterviewQuestionAnalysis.score` | 0–10 | `final_score × 10` |
| `StudentCompetency.score` | 0–100 | `analysis_score × 10` |
| `AssessmentRound.score` | 0–100 (avg of turns) | `avg(final_score) × 100` |
| Frontend report | 0–100 | Various |

**Issue:** No single source of truth for score normalization. Conversion happens implicitly in multiple places.

### 7.2 Question ID Inconsistency

| Location | ID Format |
|----------|-----------|
| `ApprovedQuestionPool.question_pool[].id` | md5(question)[:12] |
| `InterviewTurn.question_id` | Same as pool (set at selection) |
| `InterviewMessage.turn_id` | `InterviewTurn.id` (PK) |
| `InterviewQuestionAnalysis.question_id` | Pool question ID |
| `InterviewQuestionAnalysis.turn_id` | `InterviewTurn.id` |
| `QuestionPlanner.resolve_question_id()` | md5(question)[:8] if no explicit ID |

**Issue:** `resolve_question_id` uses 8-char prefix, pool uses 12-char. Comparison may fail for questions without explicit ID.

### 7.3 Phase/Type Naming

| Component | Values |
|-----------|--------|
| `ApprovedQuestionPool.interview_type` | "technical" \| "hr" \| "communication" |
| `InterviewSession.phase` | "HR" \| "TECHNICAL" \| "COMMUNICATION" \| "COMPLETE" |
| Pool question `phase` | "TECHNICAL" \| "HR" \| "COMMUNICATION" |
| Classifier `interview_type` | "technical" \| "hr" \| "communication" |

**Issue:** Case inconsistency (lowercase vs uppercase) requires normalization at every boundary.

---

## 8. Missing Integration Points

| Missing Integration | Required For | Effort |
|---------------------|--------------|--------|
| Resume context → Classifier | Grounded evaluation, hallucination detection | Medium |
| Resume context → Follow-up policy | Targeted follow-ups | Medium |
| Resume context → Interviewer brain | Natural conversation referencing resume | Low |
| Pool `expected_concepts` → Analysis | Grounded analysis, consistent competency updates | Medium |
| Competency profile → Question planner | Adaptive topic selection | High |
| Competency profile → Classifier | Personalized evaluation thresholds | High |
| Retell agent ← Full resume context | Personalized Retell conversation | Medium |
| Interview turn → Real-time competency update | Live adaptation | High |
| Structured transcript → Per-turn analysis | Immediate feedback | Medium |

---

## 9. Security: Cross-User Data Leakage Paths

### 9.1 Verified Safe

- Resume upload/download: `user_id` enforced in queries
- Interview session access: `session_id` → `AssessmentSession.user_id` verified
- Pool access: `ApprovedQuestionPool.session_id` → user verified
- Turn access: `InterviewTurn.interview_id` → session → user verified
- Webhook: `retell_call_id` → `InterviewSession` → user verified
- Report access: Ownership verified via `AssessmentSession.user_id`

### 9.2 Vulnerable (If Activated)

| Path | Condition | Severity |
|------|-----------|----------|
| TF-IDF semantic search | `RAGOrchestrator.generate_questions()` called | **Critical** |
| Retell webhook without signature | `retell-sdk` not installed | **High** |
| `/tts` endpoint | No authentication | **Medium** |

### 9.3 Prompt Injection Vectors

| Location | User Input | Mitigation |
|----------|------------|------------|
| `rag_service.py:249` | Resume text in `.format()` | **None** — **VULNERABLE** |
| `groq_service.py:534` | Answer text in f-string | **None** — **VULNERABLE** |
| `groq_service.py:114` | Skills/projects in f-string | Low (server-controlled) |
| `interview_analysis.py:377` | Question text in f-string | Low (server-controlled) |

---

## 10. Recovery Mechanisms

### 10.1 Existing Recovery

| Mechanism | Trigger | Scope |
|-----------|---------|-------|
| Pool cache reuse | Same resume fingerprint + type | Avoids re-generation |
| `complete_interview` idempotency | Already COMPLETED | Returns existing data |
| Transcript finalization idempotency | `transcript_status == completed` | Returns existing |
| Analysis idempotency | Existing `InterviewQuestionAnalysis` | Reads persisted |
| Webhook dedup | In-memory set | Per-process only |
| Retell retry | Retell webhook retry policy | External |

### 10.2 Missing Recovery

| Gap | Needed |
|-----|--------|
| Failed background analysis retry | Job queue with retry policy |
| Webhook dead letter queue | Persistent storage + alerting |
| Interview session timeout enforcement | Scheduled job to mark stale sessions |
| Candidate resume re-parse | Manual or scheduled re-processing |
| Pool regeneration on extraction improvement | Versioned pool generation |
| Competency rollback on analysis correction | Compensation transaction |

---

## 11. Summary

### 11.1 Integration Status

| Integration Point | Status | Evidence |
|-------------------|--------|----------|
| Resume → Pool Generation | ✅ Active | `upload_resume` calls `generate_question_pool` |
| Resume → Per-Answer Classification | ❌ Missing | Classifier receives no resume context |
| Resume → Follow-up Generation | ❌ Missing | `ContextualFollowupGenerator` is stub |
| Resume → Interviewer Brain | ❌ Missing | Brain receives no resume context |
| Resume → Retell Agent | ⚠️ Partial | Only questions list + role passed |
| Pool → Analysis (expected_concepts) | ⚠️ Deficient | Field rarely present, LLM fallback |
| Competency ↔ Interview | ⚠️ One-way | Interview → Competency (background), not reverse |
| RAG Question Generation | ❌ Not Wired | `generate_questions()` exists but unused |

### 11.2 Critical Defects

1. **TF-IDF Singleton Cross-Contamination** — If `generate_questions()` activated, User A's resume data leaks into User B's search
2. **Prompt Injection in Extraction & Classification** — Unescaped user content in LLM prompts
3. **No Resume Context in Core Interview Loop** — Classification, follow-ups, interviewer brain all operate blind
4. **In-Memory Webhook Idempotency** — Not persistent, clears at 10k entries
5. **Background Analysis Fire-and-Forget** — No monitoring, crash = lost analysis

### 11.3 Recommended Integration Phases

| Phase | Scope | Key Changes |
|-------|-------|-------------|
| 1. Safety | Fix injection, webhook auth, TF-IDF isolation | `rag_service.py`, `groq_service.py`, `retell_webhook.py` |
| 2. Grounding | Add resume context to classifier, follow-up policy, interviewer brain | `answer_understanding.py`, `followup_policy.py`, `groq_service.py` |
| 3. Pool Enhancement | Add `expected_concepts` to pool generation, wire RAG question gen | `groq_service.py`, `interview_router.py`, `rag_service.py` |
| 4. Retell Enrichment | Pass full resume context to Retell agent | `retell_adapter.py` |
| 5. Competency Loop | Interview → Competency → Question planner → Interview | `competency_updater.py`, `question_planner.py` |
| 5. Reliability | Job queue, persistent dedup, monitoring | New infrastructure |

---