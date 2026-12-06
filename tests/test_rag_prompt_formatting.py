"""
Unit test for RAG resume extraction prompt formatting (P0-02 fix).
Verifies that the extraction prompt can be formatted without KeyError
and that the literal JSON braces are preserved.
"""

import pytest
from unittest.mock import patch, MagicMock

from app.services.rag_service import RAGOrchestrator


def test_extraction_prompt_formatting_no_keyerror():
    """Ensure the prompt template formats correctly with resume_text placeholder."""
    orchestrator = RAGOrchestrator(groq_api_key="dummy_key")

    # Mock fitz.open to avoid needing a real PDF
    with patch("app.services.rag_service.fitz.open") as mock_fitz_open:
        mock_doc = MagicMock()
        mock_doc.__len__.return_value = 1
        mock_page = MagicMock()
        mock_page.get_text.return_value = "Sample resume text with {braces} and \"quotes\"."
        mock_doc.__getitem__.return_value = mock_page
        mock_doc.__enter__.return_value = mock_doc
        mock_doc.__exit__.return_value = None
        mock_fitz_open.return_value = mock_doc

        # Mock the Groq completion to avoid external call
        with patch.object(orchestrator, "_complete", return_value='{"skills": ["Python"]}') as mock_complete:
            result = orchestrator.parse_resume(b"%PDF-1.4 fake pdf")

            # Should not raise KeyError; should return parsed structure
            assert "skills" in result
            assert isinstance(result["skills"], list)
            # Ensure prompt was built and passed to _complete
            mock_complete.assert_called_once()
            prompt_sent = mock_complete.call_args[0][0]
            # Verify literal JSON braces appear in prompt
            assert '"skills":' in prompt_sent
            assert '"projects":' in prompt_sent
            assert '"experience":' in prompt_sent
            assert '"education":' in prompt_sent
            assert '"summary":' in prompt_sent
            # Verify resume text inserted
            assert "Sample resume text" in prompt_sent


def test_prompt_template_contains_escaped_braces():
    """Directly check the template string used in parse_resume has escaped braces."""
    import inspect
    source = inspect.getsource(RAGOrchestrator.parse_resume)
    # The template should contain doubled braces for literals
    assert "{{" in source and "}}" in source
    # The placeholder should be single braces
    assert "{resume_text}" in source