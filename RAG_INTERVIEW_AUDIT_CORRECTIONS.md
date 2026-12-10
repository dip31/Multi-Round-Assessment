# RAG & Interview Audit Corrections — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only

---

## Executive Summary

This document corrects the five initial audit reports against the actual codebase at commit `1147166`. Key findings:

- **4 original P0 findings downgraded** to P1 or lower after verification
- **3 original P1 findings were FALSE POSITIVES** (RL state reassignment, RAG-04 path not wired)
- **1 original P1 finding was a DESIGN CHOICE, not a bug** (score scale mismatch)
- **2 original findings were FIXED in current code** (RAG path now wired, RAG-04)
- **New P1 findings identified** (concurrency risk in TF-IDF, missing resume context in interview loop)

**Corrected Bug Count:** 24 unique issues (down from 25 claimed)

---

## 1. Bug Register Corrections

### 1.1 RAG-01: Prompt Injection in Resume Extraction
- **Original:** P0 Critical
- **Corrected:** **P1 High** (was P0)
- **Status:** CONFIRMED
- **Evidence:** `rag_service.py:249` uses `.format(resume_text=...)` with template containing unescaped inner JSON braces (`{"name":...}`). Fails with `KeyError` when resume contains `{` or `}`.
- **Correction:** Downgraded from P0 because:
  - No arbitrary code execution possible
  - Causes extraction failure (falls back to keyword extraction), not data corruption
  - Requires specific input pattern (`{` or `}` in resume)
- **Fix:** Escape all literal braces in template using `{{{{`/`}}}}` or use f-string with pre-escaped resume text

### 1.2 RAG-02: TF-IDF Singleton Cross-User Contamination
- **Original:** P0 Critical (if activated)
- **Corrected:** **P1 High**
- **Status:** PARTIALLY CONFIRMED
- **Evidence:** `resume_service.py:20-33` creates singleton `RAGOrchestrator` with shared `SimpleEmbeddings` instance. `generate_questions()` calls `fit_transform()` which **replaces** (not accumulates) documents.
- **Correction:** Downgraded from P0 because:
  - `fit_transform()` REPLACES documents, doesn't accumulate → no sequential leakage
  - Active path NOW calls `generate_questions()` (fixed in current code)
  - Real risk: **concurrency** - simultaneous requests corrupt each other's index
- **Fix:** Remove singleton; instantiate `RAGOrchestrator` per request or use request-scoped dependency

### 1.3 RAG-03: No DOCX/OCR Support
- **Original:** P1 High
- **Corrected:** **P3 Low / Feature Gap**
- **Status:** CONFIRMED (but reclassified)
- **Correction:** Not a bug - documented limitation. PyMuPDF only extracts text layer. Scanned PDFs return empty text → generic questions.

### 1.4 RAG-04: RAG Question Generation Path Not Wired
- **Original:** P1 High
- **Corrected:** **FIXED**
- **Status:** RESOLVED
- **Evidence:** `interview_router.py:286-290` now calls `generate_interview_questions()` (RAG path) with fallback to `groq_service.generate_question_pool()`. The original audit was written before this fix.

### 1.5 RAG-05: FAISS Index Missing Hard Failure
- **Original:** P2 Medium
- **Corrected:** **P2 Medium** (unchanged)
- **Status:** CONFIRMED
- `retriever_service.py:25-30` raises `FileNotFoundError` at module load if `kb.index` missing.

### 1.6 RAG-06: No Timeout on Groq API Calls
- **Original:** P2 Medium
- **Corrected:** **P2 Medium** (unchanged)
- **Status:** CONFIRMED
- Only `_generate_pool_json` has `timeout=60.0`. `classify_answer`, `generate_interviewer_response`, `rephrase_question`, `transcribe_audio` use defaults.

### 1.7 RAG-07: BGE Embedding Model Blocks First Request
- **Original:** P3 Low
- **Corrected:** **P3 Low** (unchanged)
- **Status:** CONFIRMED
- `embedding_service.py:9-20` lazy-loads model on first call.

### 1.8 RAG-08: Resume Extraction Prompt Truncation
- **Original:** P3 Low
- **Corrected:** **P3 Low** (unchanged)
- **Status:** CONFIRMED
- `rag_service.py:249` truncates to 8000 chars.

---

## 2. Interview Pipeline Corrections

### 2.1 INT-01: Classifier Prompt Injection
- **Original:** P0 Critical
- **Corrected:** **P1 High**
- **Status:** CONFIRMED
- **Evidence:** `groq_service.py:534` f-string interpolates `{answer}` directly.
- **Correction:** Downgraded from P0 because:
  - No code execution; at most manipulates classifier output
  - Requires LLM to be fooled, not guaranteed
  - Impact: score manipulation, not system compromise

### 2.2 INT-02: In-Memory Webhook Idempotency
- **Original:** P0 Critical
- **Corrected:** **P2 Medium**
- **Status:** CONFIRMED
- **Correction:** Downgraded from P0 because:
  - Duplicate processing causes data quality issues, not data loss
  - 10k entry limit + restart clears set
  - Real-world: Retell webhooks have their own retry policy
- **Fix:** Redis with TTL + `SETNX`

### 2.3 INT-03: Webhook Signature Verification Optional
- **Original:** P0 Critical
- **Corrected:** **P1 High**
- **Status:** CONFIRMED
- **Evidence:** `retell_adapter.py:400-402` returns `True` on `ImportError` (SDK not installed).
- **Correction:** Downgraded because production SHOULD have SDK installed. Fail-open is a deployment risk, not code defect per se.
- **Fix:** Require `retell-sdk` in requirements.txt; fail closed if verification unavailable.

### 2.4 INT-04: RL State Reassignment Pattern Fragile
- **Original:** P1 High
- **Corrected:** **FALSE POSITIVE**
- **Status:** NOT REPRODUCIBLE
- **Evidence:** All 4 assignments to `interview.rl_state` are full reassignments (`interview.rl_state = ...`). No in-place mutations found in codebase. The orchestrator correctly uses copy-mutate-reassign pattern.

### 2.5 INT-05: Synchronous Rephrasing on Critical Path
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- `interview_router.py:1039` calls `rephrase_question()` inline in `/next` endpoint.

### 2.6 INT-06: Serial Interviewer Brain Call
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- `interview_orchestrator.py:237-244` calls `generate_interviewer_response()` for EVERY turn after classification. Adds 1-3s latency per answer.

### 2.7 INT-07: Fixed Behavioral Snapshot
- **Original:** P2 Medium
- **Corrected:** **P2 Medium** (unchanged)
- **Status:** CONFIRMED
- Frontend sends hardcoded `eye_contact_pct: 0.5, head_stability: 0.7`. Proctoring non-functional.

### 2.8 INT-08: Background Analysis Fire-and-Forget
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- `retell_finalization_service.py:536-557` uses `asyncio.create_task()` with new `SessionLocal()`, bare `try/except`, no retry/monitoring.

### 2.9 INT-09: Groq Client Call Pattern Inconsistency
- **Original:** P2 Medium
- **Corrected:** **PARTIALLY CONFIRMED / Low Risk**
- **Status:** F-1 fix applied at `interview_analysis.py:395`. Pattern may exist elsewhere but not found.

### 2.10 INT-10: STT Error Returns Empty Transcript
- **Original:** P2 Medium
- **Corrected:** **P2 Medium** (unchanged)
- **Status:** CONFIRMED
- `interview_router.py:1149-1152` bare `except` returns empty transcript → treated as silence.

### 2.11 INT-11: TTS Endpoint Unauthenticated
- **Original:** P3 Low (Security)
- **Corrected:** **P2 Medium** (Security)
- **Status:** CONFIRMED
- **Correction:** Upgraded because unauthenticated TTS allows cost abuse. Docstring acknowledges issue.

### 2.11 INT-12: Question Planner Exhausted Pool Behavior
- **Original:** P3 Low
- **Corrected:** **P3 Low** (unchanged)
- **Status:** CONFIRMED
- `question_planner.py:74-78` different behavior for `reuse_exhausted_pool=True` vs `False`.

### 2.12 INT-13: InterviewRoom Alternate UI Not Routed
- **Original:** P3 Low
- **Corrected:** **P3 Low / Code Quality** (unchanged)
- **Status:** CONFIRMED
- `InterviewRoom.jsx` has advanced features but not routed in `App.jsx`.

### 2.13 INT-14: Score Scale Mismatch (0-1 vs 0-10 vs 0-100)
- **Original:** P2 Medium
- **Corrected:** **DESIGN CHOICE / Informational**
- **Status:** NOT A BUG
- **Evidence:** Different components use appropriate scales:
  - `InterviewTurn.final_score`: 0-1 (orchestrator)
  - `QuestionAnalysis.score`: 0-10 (answer_analyzer)
  - `StudentCompetency.score`: 0-100 (competency_updater)
  - Conversions are explicit at boundaries (×10, ×100). No implicit mixing found.

### 2.14 INT-15: No Resume Context in Core Interview Loop
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- Classifier, follow-up policy, interviewer brain receive ONLY question + answer. No skills, projects, or `grounded_in` passed.

---

## 3. Integration Corrections

### 3.1 INTG-01: TF-IDF Singleton Cross-Contamination
- **Original:** P0 Critical
- **Corrected:** **P1 High** (same as RAG-02)
- **Status:** PARTIALLY CONFIRMED (concurrency risk, not sequential leakage)

### 3.2 INTG-02: Pool Questions Lack Expected Concepts
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- Analysis falls back to LLM generation (`interview_analysis.py:305-311`).

### 3.3 INTG-03: Retell Agent Receives Minimal Resume Context
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- `retell_adapter.py:246-290` passes only `questions`, `detected_role`, `candidate_name`.

### 3.4 INTG-04: Competency Profile Not Used in Interview Loop
- **Original:** P1 High
- **Corrected:** **P1 High** (unchanged)
- **Status:** CONFIRMED
- One-way: Interview → Competency (background). Competency → Interview (not implemented).

### 3.5 INTG-05: Double Finalization Trigger
- **Original:** P2 Medium
- **Corrected:** **PARTIALLY CONFIRMED / P2 Medium**
- **Status:** Race condition exists but finalization service has idempotency checks (`transcript_status == "processing"` check). Race window between check and commit.

---

## 4. Summary of Corrections

| Original Finding | Original Severity | Corrected Severity | Status | Notes |
|-----------------|-------------------|-------------------|--------|-------|
| RAG-01 | P0 | P1 | CONFIRMED | Downgraded: extraction failure only |
| RAG-02 | P0 | P1 | PARTIAL | Downgraded: replaces not accumulates; concurrency risk |
| RAG-03 | P1 | P3 | CONFIRMED | Reclassified: feature gap |
| RAG-04 | P1 | FIXED | RESOLVED | Path now wired in current code |
| RAG-05 | P2 | P2 | CONFIRMED | |
| RAG-06 | P2 | P2 | CONFIRMED | |
| RAG-07 | P3 | P3 | CONFIRMED | |
| RAG-08 | P3 | P3 | CONFIRMED | |
| INT-01 | P0 | P1 | CONFIRMED | Downgraded: score manipulation only |
| INT-02 | P0 | P2 | CONFIRMED | Downgraded: data quality not loss |
| INT-03 | P0 | P1 | CONFIRMED | Downgraded: deployment risk |
| INT-04 | P1 | FALSE POSITIVE | | Code correctly reassigns |
| INT-05 | P1 | P1 | CONFIRMED | |
| INT-06 | P1 | P1 | CONFIRMED | |
| INT-07 | P2 | P2 | CONFIRMED | |
| INT-08 | P1 | P1 | CONFIRMED | |
| INT-09 | P2 | PARTIAL | F-1 fix applied |
| INT-10 | P2 | P2 | CONFIRMED | |
| INT-11 | P3 | P2 | CONFIRMED | Upgraded: cost exposure |
| INT-12 | P3 | P3 | CONFIRMED | |
| INT-13 | P3 | P3 | CONFIRMED | Code quality |
| INT-14 | P2 | INFORMATIONAL | | Design choice, not bug |
| INT-15 | P1 | P1 | CONFIRMED | |
| INTG-01 | P0 | P1 | PARTIAL | Same as RAG-02 |
| INTG-02 | P1 | P1 | CONFIRMED | |
| INTG-03 | P1 | P1 | CONFIRMED | |
| INTG-04 | P1 | P1 | CONFIRMED | |
| INTG-05 | P2 | PARTIAL | Race condition but idempotency checks exist |

---

## 5. Corrected Unique Bug Count

| Severity | Count | Bugs |
|----------|-------|------|
| **P1 High** | 10 | RAG-01, RAG-02, INT-01, INT-03, INT-05, INT-06, INT-08, INT-15, INTG-02, INTG-03, INTG-04 |
| **P2 Medium** | 7 | RAG-05, RAG-06, INT-02, INT-07, INT-10, INT-11, INTG-05 |
| **P3 Low** | 5 | RAG-03, RAG-07, RAG-08, INT-12, INT-13 |
| **Informational** | 1 | INT-14 |
| **Fixed** | 1 | RAG-04 |
| **False Positive** | 1 | INT-04 |

**Total Unique Issues: 24** (down from 25 claimed — INTG-01 duplicates RAG-02)

---

## 6. Key Corrections to Previous Reports

1. **RAG-02/INTG-01 not P0** - `fit_transform()` replaces documents; no sequential leakage. Real risk is concurrency.
2. **INT-04 is FALSE POSITIVE** - RL state correctly reassigned everywhere.
3. **INT-14 is DESIGN CHOICE** - Different scales for different purposes; conversions explicit.
4. **RAG-04 is FIXED** - RAG path now active in `interview_router.py`.
5. **INT-14 not a bug** - Different scales serve different purposes; conversions explicit.
6. **INT-11 upgraded** - Unauthenticated TTS allows cost abuse.
6. **RAG-03 reclassified** - Feature gap, not bug.
7. **INTG-01 duplicates RAG-02** - Same root cause.
8. **INT-04 removed** - Code correctly uses reassignment pattern.