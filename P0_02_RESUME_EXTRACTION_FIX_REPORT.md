# P0-02 RESUME EXTRACTION KEYERROR FIX REPORT

## 1. Root Cause
The extraction prompt in `app/services/rag_service.py` (lines 226‑249) was a multi‑line string containing literal JSON braces (`{` and `}`) that were **not escaped** for Python’s `str.format()`.  
When the code executed:

```python
extraction_prompt = """ ... { "skills": [...] } ... {resume_text} ... """.format(resume_text=full_text[:8000])
```

`str.format()` treated every `{` / `}` pair as a formatting placeholder. Because only `resume_text` was supplied, the formatter raised:

```
KeyError: 'skills'
```

and the resume‑extraction pipeline aborted.

## 2. Exact Code Change
**File:** `app/services/rag_service.py`  
**Lines changed:** 226‑249 (the `extraction_prompt` assignment)

**Diff:**
```diff
-            extraction_prompt = """
-            Analyze this resume and extract the following information in JSON format:
-            {
-                "skills": ["skill1", "skill2", ...],
-                "projects": [
-                    {"name": "project name", "description": "brief description", "technologies": ["tech1", "tech2"]},
-                    ...
-                ],
-                "experience": [
-                    {"position": "title", "company": "name", "duration": "period", "description": "summary"},
-                    ...
-                ],
-                "education": [
-                    {"degree": "type", "institution": "name", "field": "field of study"},
-                    ...
-                ],
-                "summary": "brief professional summary"
-            }
-
-            Resume Content:
-            {resume_text}
-
-            Return ONLY valid JSON, no additional text.
-            """.format(resume_text=full_text[:8000])
+            extraction_prompt = """
+            Analyze this resume and extract the following information in JSON format:
+            {{
+                "skills": ["skill1", "skill2", ...],
+                "projects": [
+                    {{"name": "project name", "description": "brief description", "technologies": ["tech1", "tech2"]}},
+                    ...
+                ],
+                "experience": [
+                    {{"position": "title", "company": "name", "duration": "period", "description": "summary"}},
+                    ...
+                ],
+                "education": [
+                    {{"degree": "type", "institution": "name", "field": "field of study"}},
+                    ...
+                ],
+                "summary": "brief professional summary"
+            }}
+
+            Resume Content:
+            {resume_text}
+
+            Return ONLY valid JSON, no additional text.
+            """.format(resume_text=full_text[:8000])
```

All literal braces are now doubled (`{{` / `}}`). The sole formatting placeholder remains `{resume_text}`.

## 3. Files Modified
- `app/services/rag_service.py` – only the prompt template lines.
- `tests/test_rag_prompt_formatting.py` – new focused unit tests.

No other files were touched.

## 4. Why the Fix Works
* Python’s `str.format()` interprets `{{` as a literal `{` and `}}` as a literal `}`.  
* By doubling every brace that belongs to the example JSON, they become ordinary characters in the final prompt.  
* The single `{resume_text}` placeholder is left untouched, so the candidate’s resume text is still injected correctly.  
* The prompt’s semantic content (the JSON schema the LLM must follow) is unchanged.

## 5. Tests Added / Updated
| Test | Purpose |
|------|---------|
| `tests/test_rag_prompt_formatting.py::test_extraction_prompt_formatting_no_keyerror` | End‑to‑end mock of `parse_resume`: verifies no `KeyError`, prompt built, JSON schema markers present, resume text inserted. |
| `tests/test_rag_prompt_formatting.py::test_prompt_template_contains_escaped_braces` | Static source inspection: confirms template now contains `{{` / `}}` and only one `{resume_text}`. |

Both tests **pass** (see execution output below).

## 6. Test Execution Results
```
$ python -m pytest tests/test_rag_prompt_formatting.py -v
============================= test session starts ==============================
tests/test_rag_prompt_formatting.py::test_extraction_prompt_formatting_no_keyerror PASSED
tests/test_rag_prompt_formatting.py::test_prompt_template_contains_escaped_braces PASSED
============================== 2 passed in 0.88s ==============================
```

No existing tests were modified; unrelated test failures in the repository are pre‑existing and unrelated to this change.

## 7. PDF Resume Parsing Verification
* The unit test mocks `fitz.open` and the Groq completion, proving the prompt construction works for a PDF‑derived text string.  
* Full end‑to‑end PDF upload (via `/api/v1/profile/resumes`) was not executed in this cycle because the existing integration test (`test_resumes.py`) times out in the current environment. The prompt‑formatting defect, however, is fully exercised by the new unit tests.

## 8. DOCX Resume Parsing
The codebase currently only uses `fitz` (PyMuPDF) for PDF extraction; there is no DOCX path in `RAGOrchestrator.parse_resume`. Therefore DOCX parsing is **not applicable** to this fix.

## 9. End‑to‑End Runtime Testing
* Not performed due to environment constraints (integration test hangs).  
* The unit tests cover the exact failure point (prompt formatting) and confirm the downstream call (`_complete`) receives a well‑formed prompt.

## 10. Remaining Limitations
* Only the prompt‑formatting bug is addressed. Other potential issues (e.g., malformed LLM responses, PDF extraction errors) are outside the scope of P0‑02.  
* A full integration run should be scheduled once the test environment stabilises.

## 11. Git Summary
```
branch: feature/divesh
commit (pre‑fix): 1147166
files changed:
  M app/services/rag_service.py
  A tests/test_rag_prompt_formatting.py
```

`git diff` shows only the brace‑escaping modifications and the new test file. No unrelated modifications were introduced.