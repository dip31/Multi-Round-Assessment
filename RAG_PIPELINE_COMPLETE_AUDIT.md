# RAG Pipeline Complete Audit — EDI5

**Branch:** `feature/divesh`  
**Commit:** `1147166` (Tpo integrated)  
**Date:** 2026-11-03  
**Audit Mode:** Investigation only — no code modifications

---

## 1. Architecture Overview

### 1.1 RAG Pipeline Components

The RAG pipeline in EDI5 consists of the following interconnected components:

```
Resume Upload (PDF)
    → parse_resume() [app/services/resume_service.py]
        → RAGOrchestrator.parse_resume() [app/services/rag_service.py]
            → PyMuPDF text extraction
            → Groq LLM structured extraction (skills, projects, experience, education, summary)
            → Fallback keyword extraction on failure
        → Returns extracted_data dict
    → GroqService.generate_question_pool() [app/services/groq_service.py]
        → Role detection
        → Knowledge-base retrieval (RetrieverService) for technical pools
        → Prompt construction with skills, projects, role, retrieved context
        → Groq LLM question generation
        → Fallback static question banks
    → ApprovedQuestionPool persistence [app/models/interview.py]
```

### 1.2 Key Services

| Service | File | Purpose |
|---------|------|---------|
| `RAGOrchestrator` | `app/services/rag_service.py` | Resume parsing, TF-IDF embeddings, semantic search, question generation |
| `SimpleEmbeddings` | `app/services/rag_service.py` | TF-IDF vectorizer (no heavy ML deps) |
| `resume_service` | `app/services/resume_service.py` | Thin wrapper around RAGOrchestrator |
| `GroqService` | `app/services/groq_service.py` | Question pool generation, rephrasing, classification, interviewer brain |
| `RetrieverService` | `app/services/retriever_service.py` | FAISS-based knowledge-base retrieval for technical pool generation |
| `EmbeddingService` | `app/services/embedding_service.py` | BGE-base-en-v1.5 embeddings (singleton) |

### 1.3 Data Flow Summary

1. **Resume Upload** → PDF validated → text extracted via PyMuPDF
2. **Structured Extraction** → Groq LLM extracts skills, projects, experience, education, summary
3. **Embedding & Indexing** → TF-IDF index built from extracted data (optional, not used in active pool generation)
4. **Question Pool Generation** → GroqService generates pool using skills + projects + retriever context
5. **Persistence** → Pool stored in `ApprovedQuestionPool` with cache key for reuse

---

## 2. File Inventory

### 2.1 Core RAG Files

| File | Type | Lines | Description |
|------|------|-------|-------------|
| `app/services/rag_service.py` | Service | 588 | Main RAG orchestrator with TF-IDF embeddings |
| `app/services/resume_service.py` | Service | 109 | Thin wrapper for resume parsing & question generation |
| `app/services/retriever_service.py` | Service | 206 | FAISS retrieval for knowledge-base context |
| `app/services/embedding_service.py` | Service | 49 | BGE embedding model singleton |
| `app/services/groq_service.py` | Service | 879 | Question generation, classification, rephrasing, interviewer brain |
| `app/services/role_detection_service.py` | Service | ~50 | Role detection from skills/projects |

### 2.2 Database Models

| Model | File | Table |
|-------|------|-------|
| `UserResume` | `app/models/profile.py` | `user_resumes` |
| `ApprovedQuestionPool` | `app/models/interview.py` | `approved_question_pools` |
| `InterviewSession` | `app/models/interview.py` | `interview_sessions` |

### 2.3 API Routers

| Endpoint | Handler | File |
|----------|---------|------|
| `POST /interview/resume/upload` | `upload_resume` | `app/modules/interview/routers/interview_router.py` |
| `POST /interview/resume/use-profile-resume/{resume_id}` | `use_profile_resume` | `app/modules/interview/routers/interview_router.py` |

### 2.4 Frontend

| File | Purpose |
|------|---------|
| `frontend/src/services/resumeService.js` | Resume upload/profile API calls |
| `frontend/src/services/interviewService.js` | Interview flow API calls including resume upload |

---

## 3. Resume Upload and Ingestion Pipeline

### 3.1 File Upload

**Endpoint:** `POST /api/v1/profile/resumes` (profile) and `POST /api/v1/interview/resume/upload` (interview)

**Validation:**
- File type: PDF only (checked via filename extension `.pdf`)
- Max file size: Not explicitly enforced at upload (STT enforces 25MB later)
- MIME type: Not validated server-side
- Filename sanitization: Not performed
- Duplicate handling: Not implemented (multiple uploads create separate records)

**Storage:**
- `UserResume.file_path`: Stores file path (not the file itself)
- `UserResume.file_name`: Original filename
- `UserResume.file_size`: File size in bytes
- `UserResume.resume_text`: Extracted full text (nullable)
- `UserResume.parsed_skills`: JSONB array
- `UserResume.parsed_projects`: JSONB array

**Security Finding:** No file content validation beyond extension check. Malicious PDFs could exploit PyMuPDF. No virus scanning. File access control relies on `user_id` foreign key only.

### 3.2 Text Extraction

**Implementation:** `RAGOrchestrator.parse_resume()` using PyMuPDF (`fitz`)

```python
doc = fitz.open(stream=file_bytes, filetype="pdf")
full_text = ""
for page_num in range(len(doc)):
    page = doc[page_num]
    full_text += str(page.get_text())
doc.close()
```

**Capabilities & Limitations:**

| Aspect | Status |
|--------|--------|
| PDF text extraction | ✅ Implemented |
| DOCX extraction | ❌ Not implemented |
| Scanned PDFs (OCR) | ❌ Not implemented — PyMuPDF extracts text layer only |
| Image-based resumes | ❌ No OCR support |
| Malformed/corrupted PDFs | ⚠️ Try/except catches, returns empty data |
| Unicode/special chars | ✅ Handled by PyMuPDF |
| Large documents | ✅ Truncated to 8000 chars for LLM prompt |
| Extraction timeouts | ❌ No timeout configured |

**Bug:** Line 249 in `rag_service.py` — prompt uses `.format()` with unescaped JSON braces:
```python
extraction_prompt = """
...
{{
    "skills": ["skill1", "skill2", ...],
    ...
}}
...
{resume_text}
""".format(resume_text=full_text[:8000])
```
If `full_text` contains `{` or `}` characters, `.format()` will raise `KeyError` or corrupt the prompt. This defect remains in the current branch.

### 3.3 Structured Resume Extraction

**LLM Prompt:** Instructs Groq to extract JSON with:
- `skills`: Array of strings
- `projects`: Array of `{name, description, technologies[]}`
- `experience`: Array of `{position, company, duration, description}`
- `education`: Array of `{degree, institution, field}`
- `summary`: String

**JSON Parsing:**
- Strips markdown code fences (```json, ```)
- Falls back to `_fallback_extraction()` on `JSONDecodeError`
- Fallback uses keyword matching against hardcoded skill list (28 skills)

**Validation:** None — extracted dict used as-is. No schema validation (Pydantic/jsonschema).

**Persistence:** `UserResume.parsed_skills` and `parsed_projects` store the LLM output.

**Overwrite Risk:** `upload_resume` creates new `UserResume` record each time. `use_profile_resume` reads from existing `UserResume` but does not re-parse. If resume file is replaced, parsed fields may be stale.

---

## 4. Embedding and Vector Storage

### 4.1 Current Implementation

**Two separate embedding systems exist but are NOT connected:**

| System | Model | Purpose | Used In Active Pool Generation? |
|--------|-------|---------|--------------------------------|
| `SimpleEmbeddings` (TF-IDF) | Custom TF-IDF | Resume semantic search for `RAGOrchestrator.generate_questions()` | ❌ Not called by upload route |
| `EmbeddingService` (BGE) | BAAI/bge-base-en-v1.5 (768-dim) | Knowledge-base retrieval for `GroqService.generate_question_pool()` | ✅ Used for technical pool generation |

### 4.2 TF-IDF Embeddings (`SimpleEmbeddings`)

- **Index:** In-memory only (`self.embeddings`), not persisted
- **Chunks:** 512 chars, 50 overlap, max 1000 chunks
- **Tokenizer:** Regex `\b\w+\b`, lowercase, stopword removal
- **Similarity:** Cosine similarity
- **Threshold:** 0.05 minimum similarity
- **Persistence:** None — rebuilt per interview session

**Critical Gap:** `RAGOrchestrator.build_index_from_resume_data()` is never called by the active upload route. The `generate_questions()` method builds the index internally but this method is NOT the path used for initial pool creation.

### 4.3 BGE Embeddings + FAISS (`RetrieverService`)

- **Index:** `app/data/kb.index` (FAISS)
- **Metadata:** `app/data/kb_metadata.json`
- **Query Building:** Contextual query from skills + projects + role
- **Hybrid Score:** `0.7 × embedding + 0.3 × keyword + role_boost(0.2)`
- **Retrieval:** k=8 over-fetch, return top 5
- **Used By:** `GroqService.generate_question_pool()` for technical interview type only

**Security Finding:** Knowledge base is shared across all users. No candidate isolation in retrieval — relies on role boost for relevance. One candidate's resume data is NOT in the KB, so cross-user leakage is not possible via this path, but the KB itself is global.

---

## 5. Retrieval Pipeline

### 5.1 Retrieval Consumers

| Consumer | Retrieval Type | Context Used |
|----------|---------------|--------------|
| `GroqService.generate_question_pool()` | Knowledge-base (FAISS) | Skills, projects, detected role |
| `RAGOrchestrator.generate_questions()` | Resume TF-IDF (in-memory) | Resume chunks, skills, projects |
| `RAGOrchestrator.query_resume()` | Resume TF-IDF | Natural language query |

### 5.2 Active Path: Technical Pool Generation

```python
# In groq_service.py generate_question_pool()
retrieved_docs = retrieve(
    skills=skills,
    projects=projects,
    detected_role=detected_role,
    k=8,
    final_k=5
)
context = format_for_prompt(retrieved_docs)
# Injected into Groq prompt as "RETRIEVED KNOWLEDGE BASE"
```

**Query Construction:** `build_query()` creates rich contextual query:
```
Candidate Skills: Python, React, FastAPI...
Projects: E-commerce API - Built a REST API...
Target Role: Software Development Engineer
Interview knowledge needed for technical assessment of SDE candidate.
```

**Candidate Isolation:** Retrieval uses only the current candidate's skills/projects/role. No user ID in query. KB is global but query is candidate-specific.

### 5.3 Inactive Path: Resume RAG Question Generation

`RAGOrchestrator.generate_questions()`:
1. Builds TF-IDF index from resume data if not fitted
2. Generates search queries from resume data
3. Retrieves relevant chunks
4. Builds context from chunks
5. Calls Groq to generate questions

**This path is NOT called by the active upload route** — confirmed by documentation line 170 and code inspection.

---

## 6. RAG Integration with Interview

### 6.1 Current Integration Points

| Integration Point | Status | Details |
|-------------------|--------|---------|
| Resume → Pool Generation | ✅ Implemented | Skills/projects extracted, passed to `GroqService.generate_question_pool()` |
| Resume → Per-Answer Classification | ❌ Not Implemented | Classifier receives only question + answer + interview type |
| Resume → Follow-up Generation | ❌ Not Implemented | `ContextualFollowupGenerator` is stub |
| Resume → Interviewer Brain | ❌ Not Implemented | Interviewer wording receives conversation history only |
| Resume → Retell Agent | ⚠️ Partial | Dynamic variables include `detected_role` and `questions` list, not full resume |
| Resume → Report | ⚠️ Partial | Report shows turn reviews with scores, not resume grounding |

### 6.2 Data Flow to Interview

```
Upload Resume
    → parse_resume() → extracted_data {skills, projects, experience, education, summary}
    → GroqService.generate_question_pool(skills, projects, type)
    → ApprovedQuestionPool {question_pool, extracted_skills, extracted_projects}
    → InterviewSession.start → loads pool
    → /next selects question from pool
    → /respond classifies answer (NO resume context)
    → InterviewTurn persisted
```

**Critical Gap:** The candidate's full resume context is NOT available during answer classification or follow-up decisions. Only the pre-generated question pool carries resume-derived information.

---

## 7. RAG Failure and Recovery Handling

### 7.1 Failure Points and Handling

| Failure Point | Handling | Recovery |
|---------------|----------|----------|
| PyMuPDF extraction fails | Try/except → empty data | None — returns empty skills/projects |
| Groq API timeout/failure | Try/except → fallback questions | Static fallback banks per interview type |
| JSON parsing fails | Strip markdown → fallback extraction | Keyword-based skill extraction |
| FAISS index missing | FileNotFoundError raised | Requires manual `build_kb_index.py` run |
| Embedding model load fails | Not handled (singleton init) | App startup failure |
| Database commit fails | SQLAlchemy exception → 500 | None |

### 7.2 Retry Logic

- **Groq calls:** No explicit retry/backoff in `GroqService` (except `_generate_pool_json` has 2 attempts)
- **Failed processing:** Not retryable — no job queue
- **Duplicate processing:** Cache key prevents re-generation for same resume fingerprint + interview type
- **Partial records:** `ApprovedQuestionPool` created only after successful generation

### 7.3 Frontend Error Handling

- Upload endpoint returns `pool_generated` or `pool_reused` status
- On failure: Returns empty skills/projects with empty pool → frontend shows generic questions
- No user-facing error for extraction failures

---

## 8. RAG Performance and Security

### 8.1 Performance

| Aspect | Assessment |
|--------|------------|
| Large file processing | Sync in request — blocks until complete |
| Synchronous vs async | All RAG operations synchronous in HTTP request |
| Database queries | N+1 risk: `use_profile_resume` loads resume, then generates pool |
| Repeated AI calls | Pool generation: 1 Groq call. Per answer: 2 Groq calls (classify + interviewer wording) |
| Unnecessary embedding | TF-IDF rebuilt per `generate_questions()` call; BGE embeddings cached per process |
| Memory consumption | FAISS index loaded once; TF-IDF in-memory per session |
| Vector indexing | FAISS index pre-built; query embedding per retrieval |

### 8.2 Security

| Concern | Status |
|---------|--------|
| Prompt injection | Resume text directly interpolated into prompt via `.format()` — **VULNERABLE** |
| File access control | `UserResume.user_id` FK enforced in queries |
| Cross-user data leakage | KB retrieval is candidate-specific; no resume data in KB |
| Sensitive PII in logs | Resume text logged in extraction prompt (truncated) — **RISK** |
| API key exposure | Groq/Retell keys in settings, not in code |

### 8.3 Prompt Injection Vulnerability

**Location:** `rag_service.py:249`
```python
extraction_prompt = """
...
{resume_text}
""".format(resume_text=full_text[:8000])
```

If `full_text` contains `{malicious}` or `}{"skills":["injected"]}`, the `.format()` will either fail or inject content into the prompt structure. **Confirmed defect.**

---

## 9. API Inventory

| Method | Endpoint | Auth | Request | Response | DB Effects |
|--------|----------|------|---------|----------|------------|
| POST | `/interview/resume/upload` | JWT | Multipart file, session_id?, interview_type? | `ResumeUploadResponse` | Creates `ApprovedQuestionPool` |
| POST | `/interview/resume/use-profile-resume/{id}` | JWT | Path resume_id, session_id?, interview_type? | `ResumeUploadResponse` | Creates `ApprovedQuestionPool` |
| GET | `/interview/pool/{pool_id}` | JWT | Path pool_id | `QuestionPoolResponse` | Reads `ApprovedQuestionPool` |
| PUT | `/interview/pool/{pool_id}/approve` | JWT (admin) | Path pool_id, `ApprovePoolRequest` | `ApprovePoolResponse` | Updates `ApprovedQuestionPool` |

---

## 10. Database Relationships

```
User (1) ──< (N) UserResume
    └── parsed_skills (JSONB)
    └── parsed_projects (JSONB)
    └── resume_text (Text)

AssessmentSession (1) ──< (N) ApprovedQuestionPool
    └── extracted_skills (JSONB)
    └── extracted_projects (JSONB)
    └── question_pool (JSONB)
    └── generation_cache_key (SHA256 of resume fingerprint + type + role)
    └── interview_type (technical|hr|communication)

AssessmentSession (1) ──< (N) AssessmentRound (round_type='interview')
AssessmentRound (1) ──< (1) InterviewSession
InterviewSession (1) ──< (N) InterviewTurn
```

**Indexes:**
- `UserResume.user_id` (FK + index)
- `ApprovedQuestionPool.session_id` (FK + index)
- `ApprovedQuestionPool.generation_cache_key` (index)
- `InterviewSession.session_id` (FK + index)
- `InterviewTurn.interview_id` (FK + index)

---

## 11. Bugs and Risks

### 11.1 Confirmed Bugs

| ID | Severity | Component | Description |
|----|----------|-----------|-------------|
| RAG-01 | **P0** | `rag_service.py:249` | Prompt injection via unescaped `.format()` with JSON braces |
| RAG-02 | **P1** | `rag_service.py` | TF-IDF index not built for active pool generation — `RAGOrchestrator.generate_questions()` unused |
| RAG-03 | **P1** | `rag_service.py` | No DOCX/OCR support — scanned PDFs return empty |
| RAG-04 | **P2** | `resume_service.py` | Singleton `RAGOrchestrator` shares TF-IDF state across users (in-memory) |
| RAG-05 | **P2** | `retriever_service.py` | FAISS index load fails hard at startup if `kb.index` missing |
| RAG-06 | **P3** | `groq_service.py` | No timeout on Groq API calls (except pool generation) |
| RAG-07 | **P3** | `embedding_service.py` | BGE model loads on first use — blocks first request |

### 11.2 Architectural Risks

| Risk | Impact | Likelihood |
|------|--------|------------|
| Resume context not available during interview | Generic follow-ups, no grounding | High |
| Singleton TF-IDF cross-contamination | User A's resume affects User B's search | Medium |
| No retry on transient Groq failures | Interview stalls on rate limits | Medium |
| KB retrieval not personalized | Questions may not match candidate's actual projects | High |

---

## 12. Test Coverage

### 12.1 Existing Tests

| Test File | Coverage |
|-----------|----------|
| `tests/test_resumes.py` | Resume upload, profile resume use, listing, deletion |
| `tests/test_resume_upload_fix.py` | Service initialization, DB tables, router, models |
| `tests/test_rag_prompt_formatting.py` | Prompt formatting tests |

### 12.2 Missing Tests

- PDF extraction with various PDF types (scanned, corrupted, unicode)
- Prompt injection attempt handling
- TF-IDF cross-user isolation
- Fallback question generation quality
- Retrieval relevance with various skill/project combinations
- Cache key collision handling
- Large file handling

---

## 13. Summary

### 13.1 What Works

- PDF text extraction via PyMuPDF
- Structured skill/project extraction via Groq LLM
- Question pool generation with role detection
- Knowledge-base retrieval for technical pools
- Cache-based pool reuse
- Fallback question banks

### 13.2 What's Missing/Partial

- **RAG question generation path not used** — `RAGOrchestrator.generate_questions()` exists but upload route uses `GroqService.generate_question_pool()` instead
- **No per-answer resume context** — classifier and follow-up policy lack resume grounding
- **No DOCX/OCR support** — scanned PDFs fail silently
- **Prompt injection vulnerability** — unescaped `.format()` in extraction prompt
- **TF-IDF singleton shares state** — cross-user contamination risk
- **No embedding persistence** — TF-IDF rebuilt per session
- **Limited test coverage** — no integration tests for extraction quality

### 13.3 Recommendations Priority

1. **Fix prompt injection** (RAG-01) — escape JSON braces in prompt
2. **Wire RAG question generation** — use `generate_interview_questions` for personalized questions
3. **Add DOCX support** — python-docx extraction
4. **Add OCR support** — Tesseract for scanned PDFs
5. **Remove TF-IDF singleton** — instantiate per request or use request-scoped
6. **Add retrieval to classifier** — pass resume context to `classify_answer`
7. **Add integration tests** — extraction accuracy, retrieval relevance