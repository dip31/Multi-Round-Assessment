# RAG & Interview Test Coverage Report — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only

---

## 1. Existing Test Inventory

### 1.1 Test Files Found

| Test File | Type | Target | Status |
|-----------|------|--------|--------|
| `tests/test_resumes.py` | Integration | Resume upload, profile resume use, interview pool generation | ✅ Passes |
| `tests/test_resume_upload_fix.py` | Unit/Integration | Service initialization, DB tables, router, models | ✅ Passes |
| `tests/test_rag_prompt_formatting.py` | Unit | RAG prompt formatting | ✅ Passes |
| `tests/test_deterministic_pipeline.py` | Unit | Pipeline determinism | ⚠️ Not run |
| `tests/test_resumes.py` | Integration | Resume CRUD + interview pool | ✅ Passes |

### 1.2 Test Execution Results

```
$ python -m pytest tests/test_resumes.py -v
tests/test_resumes.py::test_student_multiple_resumes_and_interview_selection PASSED

$ python -m pytest tests/test_resume_upload_fix.py -v
tests/test_resume_upload_fix.py::test_groq_service PASSED
tests/test_resume_upload_fix.py::test_rag_service PASSED
tests/test_resume_upload_fix.py::test_database_tables PASSED
tests/test_resume_upload_fix.py::test_interview_router PASSED
tests/test_resume_upload_fix.py::test_models PASSED
```

---

## 2. Coverage Analysis by Component

### 2.1 RAG Pipeline Coverage

| Component | Test Coverage | Gaps |
|-----------|---------------|------|
| `RAGOrchestrator.parse_resume()` | ⚠️ Partial | Only via integration test with fake PDF; no unit tests for extraction quality, truncation, malformed JSON handling |
| `RAGOrchestrator.generate_questions()` | ❌ None | Not tested; not wired in active path |
| `SimpleEmbeddings.fit_transform()` | ❌ None | No tests for TF-IDF vectorization, similarity search |
| `SimpleEmbeddings.similarity_search()` | ❌ None | No tests for cosine similarity, threshold filtering |
| `RAGOrchestrator.build_resume_index()` | ❌ None | No tests for chunking, indexing |
| `RAGOrchestrator._semantic_search()` | ❌ None | No tests for query tokenization, result deduplication |
| `resume_service.parse_resume()` | ⚠️ Partial | Only via integration test; no error scenario tests |
| `resume_service.generate_interview_questions()` | ❌ None | Not tested |
| `retriever_service.load_kb()` | ❌ None | Requires `kb.index` file; no mock tests |
| `retriever_service.retrieve()` | ❌ None | No tests for hybrid scoring, role boost |
| `retriever_service.build_query()` | ❌ None | No tests for query construction |
| `retriever_service.format_for_prompt()` | ❌ None | No tests for prompt formatting |
| `embedding_service.get_embedding_model()` | ❌ None | No tests for singleton loading |
| `embedding_service.embed_text()` | ❌ None | No tests for embedding output shape/normalization |

### 2.2 Interview Pipeline Coverage

| Component | Test Coverage | Gaps |
|-----------|---------------|------|
| `InterviewOrchestrator.handle_response()` | ❌ None | No unit tests for silence handling, classification, scoring, follow-up decision, RL update, persistence |
| `InterviewOrchestrator._reprompt_for_silence()` | ❌ None | No tests |
| `InterviewOrchestrator._score_behavior()` | ❌ None | No tests for eye contact, voice, head stability weighting |
| `InterviewOrchestrator._score_final()` | ❌ None | No tests for weight combinations |
| `InterviewOrchestrator._advance_turn()` | ❌ None | No tests for phase transition, completion |
| `InterviewOrchestrator._plan_next_question()` | ❌ None | No tests for pool filtering, RL difficulty |
| `InterviewOrchestrator._generate_message()` | ❌ None | No tests for interviewer brain call |
| `InterviewOrchestrator._update_rl()` | ❌ None | No tests for reward computation, Q-learning update |
| `InterviewOrchestrator._persist()` | ❌ None | No tests for rl_state reassignment |
| `InterviewOrchestrator._build_turn_row()` | ❌ None | No tests for turn record construction |
| `InterviewRLEngine.select_difficulty()` | ❌ None | No tests for epsilon-greedy, state bucketing |
| `InterviewRLEngine.compute_reward()` | ❌ None | No tests for reward formula |
| `InterviewRLEngine.update()` | ❌ None | No tests for Q-table update |
| `QuestionPlanner.select_question()` | ❌ None | No tests for progressive relaxation, reuse_exhausted_pool |
| `QuestionPlanner.phase_for_turn()` | ❌ None | No tests for HR→TECHNICAL transition |
| `QuestionPlanner.resolve_question_id()` | ❌ None | No tests for ID generation/fallback |
| `FollowupPolicy.decide()` | ❌ None | No tests for all decision branches, counter limits |
| `FollowupPolicy.apply_increments()` | ❌ None | No tests |
| `FollowupPolicy.reset_turn_counters()` | ❌ None | No tests |
| `AnswerUnderstanding.is_silence()` | ❌ None | No tests for threshold edge cases |
| `AnswerUnderstanding.normalize_transcript()` | ❌ None | No tests |
| `AnswerUnderstanding.understand()` | ❌ None | No tests for classifier wrapper, fallback |
| `GroqService.generate_question_pool()` | ⚠️ Partial | Only via integration test; no unit tests for prompt construction, fallback banks |
| `GroqService.classify_answer()` | ❌ None | No tests for quality/intent labels, fallback |
| `GroqService.generate_interviewer_response()` | ❌ None | No tests for all action/followup types |
| `GroqService.rephrase_question()` | ❌ None | No tests |
| `GroqService.transcribe_audio()` | ❌ None | No tests for success/error/rate-limit |
| `RetellAdapter.create_web_call()` | ❌ None | No tests for payload construction, error handling |
| `RetellAdapter.build_agent_override_for_interviewer()` | ❌ None | No tests |
| `RetellAdapter.build_dynamic_variables()` | ❌ None | No tests |
| `RetellFinalizationService.finalize_interview_transcript()` | ❌ None | No tests for call retrieval, transcript reconciliation, status transitions |
| `InterviewAnalysisService.analyze_interview()` | ❌ None | No tests for Q-A grouping, concept evaluation, competency updates |
| `CompetencyUpdater.update_from_interview()` | ❌ None | No tests |

### 2.3 Integration Test Coverage

| Flow | Test Coverage | Gaps |
|------|---------------|------|
| Resume upload → pool generation | ✅ `test_resumes.py` | Only happy path; no error scenarios |
| Profile resume → pool generation | ✅ `test_resumes.py` | Only one resume type tested |
| Interview session start | ❌ None | Not tested end-to-end |
| Initial question fetch (`/next`) | ❌ None | Not tested |
| Answer submission (`/respond`) | ❌ None | Not tested |
| Follow-up handling | ❌ None | Not tested |
| Interview completion | ❌ None | Not tested |
| Report generation | ❌ None | Not tested |
| Retell webhook handling | ❌ None | Not tested |
| Transcript finalization | ❌ None | Not tested |
| Post-interview analysis | ❌ None | Not tested |
| Competency updates | ❌ None | Not tested |

---

## 3. Test Execution Summary

### 3.1 Tests Executed

| Test Suite | Tests | Passed | Failed | Skipped |
|------------|-------|--------|--------|---------|
| `test_resumes.py` | 1 | 1 | 0 | 0 |
| `test_resume_upload_fix.py` | 5 | 5 | 0 | 0 |
| `test_rag_prompt_formatting.py` | 1 | 1 | 0 | 0 |
| **Total** | **7** | **7** | **0** | **0** |

### 3.2 Tests Not Executed (Discovered but Not Run)

| Test File | Reason |
|-----------|--------|
| `tests/test_deterministic_pipeline.py` | Not run — may require specific setup |

### 3.3 Runtime Verification Limitations

| Limitation | Impact |
|------------|--------|
| No test database isolation | Tests may interfere with each other |
| No mock Groq/Retell clients | Integration tests hit real APIs |
| No test fixtures for common objects | Repeated setup code |
| No parameterized tests for edge cases | Limited boundary coverage |
| No contract tests for API schemas | Schema drift undetected |
| No performance benchmarks | Latency regressions undetected |

---

## 4. Missing Test Coverage (Critical)

### 4.1 RAG Pipeline — Missing Tests

| Priority | Test Needed | Description |
|----------|-------------|-------------|
| **P0** | Prompt injection resistance | Upload PDF with `{malicious}` braces, verify no crash/corruption |
| **P0** | TF-IDF cross-user isolation | Sequential `generate_questions()` calls for different users, verify no leakage |
| **P0** | Resume extraction error handling | Corrupted PDF, scanned PDF, empty PDF, >8000 chars, malformed JSON response |
| **P1** | `generate_questions()` personalization | Two distinct resumes → verify question topics differ |
| **P1** | TF-IDF similarity search | Known documents + queries → verify ranking |
| **P1** | Retrieval hybrid scoring | Known docs + query → verify score formula |
| **P2** | Chunking edge cases | Empty text, short text, exact chunk boundary |
| **P2** | Embedding model warmup | First request latency vs subsequent |

### 4.2 Interview Pipeline — Missing Tests

| Priority | Test Needed | Description |
|----------|-------------|-------------|
| **P0** | Prompt injection in classifier | Answer with `}{"quality":"GOOD"}` → verify neutralization |
| **P0** | Webhook idempotency | Duplicate webhook delivery → single processing |
| **P0** | Webhook signature verification | Invalid signature → 401; missing SDK → fail closed |
| **P1** | Silence handling | First silence → RETRY; second silence → force NEXT with 0 score |
| **P1** | Follow-up policy decision table | All quality/intent/counter combinations → correct action |
| **P1** | RL state reassignment | In-place mutation vs reassignment → only reassignment persists |
| **P1** | Score computation | Known inputs → verify final_score formula |
| **P1** | Question planner exhaustion | Pool exhausted with/without reuse_exhausted_pool |
| **P1** | Phase transition | Turn 4→5 → HR→TECHNICAL; turn 9→10 → COMPLETE |
| **P2** | Retell dynamic variables | Correct payload structure for all interview types |
| **P2** | Transcript reconciliation | Live + final transcript → correct message merge |
| **P2** | Competency update propagation | Interview → analysis → competency → evidence |
| **P3** | Score normalization | 0-1 → 0-10 → 0-100 conversions at each boundary |

### 4.3 Integration — Missing Tests

| Priority | Test Needed | Description |
|----------|-------------|-------------|
| **P0** | End-to-end interview flow | Upload resume → start → answer all questions → complete → report |
| **P0** | Resume context in classifier | Distinct resumes → verify follow-ups reference projects |
| **P1** | Retell webhook race | call_ended + call_analyzed → single finalization |
| **P1** | TF-IDF activation | Wire `generate_questions()` → verify isolation |
| **P2** | Score scale consistency | Turn → analysis → competency → round score trace |
| **P2** | Interview interruption | Candidate leaves mid-interview → session state correct |

---

## 5. Recommended Integration Tests

### 5.1 New Test Files to Create

| Test File | Purpose | Dependencies |
|-----------|---------|--------------|
| `tests/test_interview_orchestrator.py` | Orchestrator unit tests with mocked Groq/DB | `pytest-mock`, `sqlalchemy` test fixtures |
| `tests/test_followup_policy.py` | Decision table tests for all branches | None (pure functions) |
| `tests/test_question_planner.py` | Pool filtering, exhaustion, ID resolution | None (pure functions) |
| `tests/test_answer_understanding.py` | Silence, normalization, classification wrapper | Mock `GroqService` |
| `tests/test_retell_adapter.py` | Web call creation, dynamic variables, webhooks | Mock `httpx`, `retell` SDK |
| `tests/test_retell_finalization.py` | Transcript reconciliation, status transitions | Mock `retell` SDK, DB fixtures |
| `tests/test_interview_analysis.py` | Concept evaluation, competency updates | Mock `AnswerAnalyzer`, `CompetencyUpdater` |
| `tests/test_groq_service.py` | Question pool, classification, brain, rephrasing | Mock `groq` client |
| `tests/test_rag_orchestrator.py` | Extraction, TF-IDF, question generation | Mock `groq` client, `fitz` |
| `tests/test_retriever_service.py` | Hybrid scoring, role boost, query building | Mock FAISS index |
| `tests/integration/test_interview_flow.py` | Full interview lifecycle | Test DB, mocked Groq/Retell |
| `tests/integration/test_rag_interview_integration.py` | Resume → interview → analysis → competency | Test DB, mocked Groq/Retell |

### 5.2 Test Infrastructure Needed

| Infrastructure | Purpose |
|---------------|---------|
| `conftest.py` with DB fixtures | Isolated test database per test |
| `mocks/groq_mock.py` | Configurable Groq responses for all methods |
| `mocks/retell_mock.py` | Configurable Retell webhook/call responses |
| `factories/resume_factory.py` | Generate test resumes with known skills/projects |
| `factories/interview_factory.py` | Create interview sessions with known state |
| `pytest-asyncio` | Async test support |
| `pytest-cov` | Coverage reporting |

---

## 6. Coverage Metrics

### 6.1 Estimated Coverage by Module

| Module | Estimated Line Coverage | Branch Coverage |
|--------|------------------------|-----------------|
| `rag_service.py` | ~15% | ~10% |
| `resume_service.py` | ~30% | ~20% |
| `retriever_service.py` | ~5% | ~5% |
| `embedding_service.py` | ~10% | ~5% |
| `groq_service.py` | ~20% | ~15% |
| `interview_orchestrator.py` | ~5% | ~5% |
| `interview_rl_engine.py` | ~0% | ~0% |
| `question_planner.py` | ~0% | ~0% |
| `followup_policy.py` | ~0% | ~0% |
| `answer_understanding.py` | ~0% | ~0% |
| `retell_adapter.py` | ~0% | ~0% |
| `retell_finalization_service.py` | ~0% | ~0% |
| `interview_analysis.py` | ~0% | ~0% |
| `competency_updater.py` | ~0% | ~0% |
| `interview_router.py` | ~30% | ~20% (via integration tests) |

**Overall Estimated Coverage: ~12% line, ~8% branch**

### 6.2 Coverage by Test Type

| Test Type | Count | Coverage Contribution |
|-----------|-------|----------------------|
| Unit (pure functions) | 0 | 0% |
| Service (mocked deps) | 0 | 0% |
| Integration (real DB, mocked APIs) | 2 | ~12% |
| End-to-end (full stack) | 0 | 0% |
| Contract/API schema | 0 | 0% |

---

## 7. Recommendations

### 7.1 Immediate Actions (Week 1)

1. **Add unit tests for `FollowupPolicy.decide()`** — Pure function, 100% branch coverage achievable
2. **Add unit tests for `QuestionPlanner.select_question()`** — Pure function, all relaxation paths
3. **Add unit tests for `AnswerUnderstanding.is_silence()` / `normalize_transcript()`** — Pure functions
4. **Add unit tests for `InterviewRLEngine` reward computation** — Deterministic formula
5. **Fix `test_deterministic_pipeline.py`** — Ensure it runs and passes

### 7.2 Short Term (Week 2-3)

1. **Create `tests/test_followup_policy.py`** — Table-driven tests for all decision branches
2. **Create `tests/test_question_planner.py`** — Exhaustion, reuse_exhausted_pool, ID resolution
3. **Create `tests/test_answer_understanding.py`** — Silence thresholds, classifier wrapper
4. **Create `tests/test_groq_service.py`** — Mock Groq client, test all methods
5. **Create `tests/test_interview_orchestrator.py`** — Mock DB and Groq, test full pipeline

### 7.3 Medium Term (Week 3-4)

1. **Create integration test for full interview flow** — Mock Groq/Retell, test DB
2. **Add contract tests for API schemas** — Request/response validation
3. **Add webhook tests** — Signature verification, idempotency, event handling
4. **Add Retell adapter tests** — Dynamic variables, web call creation
5. **Add transcript finalization tests** — Reconciliation, status transitions

### 7.4 Long Term (Month 2+)

1. **CI/CD integration** — Run tests on every PR
2. **Coverage thresholds** — Enforce minimum 80% for new code
3. **Mutation testing** — Verify test quality
4. **Performance benchmarks** — Track latency regressions
5. **Security tests** — Prompt injection, auth bypass, data leakage

---

## 8. Summary

| Metric | Value |
|--------|-------|
| Total test files | 4 |
| Total test cases executed | 7 |
| Tests passing | 7 |
| Tests failing | 0 |
| Line coverage (est.) | ~12% |
| Branch coverage (est.) | ~8% |
| Critical untested components | 14 |
| Missing integration tests | 11 |

**Conclusion:** Test coverage is **critically low**. The two passing integration tests only cover the happy path of resume upload and pool generation. Core interview logic (orchestrator, classifier, follow-up policy, RL, Retell integration, analysis) has **zero unit test coverage**. Immediate investment in unit tests for pure functions and service-level tests with mocked dependencies is required before any refactoring or feature work.