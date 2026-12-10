with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The old code uses placeholder approach with \x00LT\x00 and \x00GT\x00
old_code = (
    b'def _sanitize_for_prompt(text: str) -> str:\n'
    b'    """\n'
    b'    Sanitize candidate answer text for safe inclusion in LLM prompts.\n\n'
    b'    Escapes characters that could be used to manipulate prompt structure,\n'
    b'    particularly curly braces which are used for string formatting in prompts.\n'
    b'    Also wraps the content to prevent injection of fake XML-like tags.\n\n'
    b'    Args:\n'
    b'        text: Raw candidate answer text\n\n'
    b'    Returns:\n'
    b'        Sanitized text safe for prompt interpolation\n'
    b'    """\n'
    b'    if not text:\n'
    b'        return ""\n\n'
    b'    # Escape curly braces to prevent format string injection\n'
    b'    # Double them so they appear as literal braces in the formatted prompt\n'
    b'    sanitized = text.replace("{", "{{").replace("}", "}}")\n\n'
    b'    # Prevent injection of our delimiter tags by HTML-encoding angle brackets\n'
    b'    # This prevents prompt injection via <CANDIDATE_ANSWER> tag injection\n'
    b'    # Use a placeholder approach to avoid str.replace() optimization issue\n'
    b'    # where replacement starting with search string causes no-op\n'
    b'    sanitized = sanitized.replace("<", "\\x00LT\\x00").replace(">", "\\x00GT\\x00")\n'
    b'    sanitized = sanitized.replace("\\x00LT\\x00", "<").replace("\\x00GT\\x00", ">")\n\n'
    b'    # Limit length to prevent prompt overflow (safety net)\n'
    b'    max_len = 8000\n'
    b'    if len(sanitized) > max_len:\n'
    b'        sanitized = sanitized[:max_len] + "... [truncated]"\n\n'
    b'    return sanitized'
)

new_code = b'''def _sanitize_for_prompt(text: str) -> str:\n
    """\n'
    b'    Sanitize candidate answer text for safe inclusion in LLM prompts.\n\n'
    b'    Escapes characters that could be used to manipulate prompt structure,\n'
    b'    particularly curly braces which are used for string formatting in prompts.\n'
    b'    Also wraps the content to prevent injection of fake XML-like tags.\n\n'
    b'    Args:\n'
    b'        text: Raw candidate answer text\n\n'
    b'    Returns:\n'
    b'        Sanitized text safe for prompt interpolation\n'
    b'    """\n'
    b'    if not text:\n'
    b'        return ""\n\n'
    b'    # Escape curly braces to prevent format string injection\n'
    b'    # Double them so they appear as literal braces in the formatted prompt\n'
    b'    sanitized = text.replace("{", "{{").replace("}", "}}")\n\n'
    b'    # Prevent injection of our delimiter tags by HTML-encoding angle brackets\n'
    b'    # This prevents prompt injection via <CANDIDATE_ANSWER> tag injection\n'
    b'    # Use re.sub to avoid str.replace() optimization issue where replacement\n'
    b'    # starting with search string causes no-op\n'
    b'    import re\n'
    b'    sanitized = re.sub(r"<", "<", sanitized)\n'
    b'    sanitized = re.sub(r">", ">", sanitized)\n\n'
    b'    # Limit length to prevent prompt overflow (safety net)\n'
    b'    max_len = 8000\n'
    b'    if len(sanitized) > max_len:\n'
    b'        sanitized = sanitized[:max_len] + "... [truncated]"\n\n'
    b'    return sanitized'

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Find the function and replace it
import re
pattern = rb'def _sanitize_for_prompt\\(text: str\\) -> str:.*?return sanitized'
replacement = b'''def _sanitize_for_prompt(text: str) -> str:
    """
    Sanitize candidate answer text for safe inclusion in LLM prompts.

    Escapes characters that could be used to manipulate prompt structure,
    particularly curly braces which are used for string formatting in prompts.
    Also wraps the content to prevent injection of fake XML-like tags.

    Args:
        text: Raw candidate answer text

    Returns:
        Sanitized text safe for prompt interpolation
    """
    if not text:
        return ""

    # Escape curly braces to prevent format string injection
    # Double them so they appear as literal braces in the formatted prompt
    sanitized = text.replace("{", "{{").replace("}", "}}")

    # Prevent injection of our delimiter tags by HTML-encoding angle brackets
    # This prevents prompt injection via <CANDIDATE_ANSWER> tag injection
    # Use re.sub to avoid str.replace() optimization issue where replacement
    # starting with search string causes no-op
    import re
    sanitized = re.sub(r"<", "<", sanitized)
    sanitized = re.sub(r">", ">", sanitized)

    # Limit length to prevent prompt overflow (safety net)
    max_len = 8000
    if len(sanitized) > max_len:
        sanitized = sanitized[:max_len] + "... [truncated]"

    return sanitized'''

import re
with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

pattern = re.compile(rb'def _sanitize_for_prompt\(text: str\) -> str:.*?return sanitized', re.DOTALL)
new_func = b'''def _sanitize_for_prompt(text: str) -> str:
    """
    Sanitize candidate answer text for safe inclusion in LLM prompts.

    Escapes characters that could be used to manipulate prompt structure,
    particularly curly braces which are used for string formatting in prompts.
    Also wraps the content to prevent injection of fake XML-like tags.

    Args:
        text: Raw candidate answer text

    Returns:
        Sanitized text safe for prompt interpolation
    """
    if not text:
        return ""

    # Escape curly braces to prevent format string injection
    # Double them so they appear as literal braces in the formatted prompt
    sanitized = text.replace("{", "{{").replace("}", "}}")

    # Prevent injection of our delimiter tags by HTML-encoding angle brackets
    # This prevents prompt injection via <CANDIDATE_ANSWER> tag injection
    # Use re.sub to avoid str.replace() optimization issue where replacement
    # starting with search string causes no-op
    import re
    sanitized = re.sub(r"<", "<", sanitized)
    sanitized = re.sub(r">", ">", sanitized)

    # Limit length to prevent prompt overflow (safety net)
    max_len = 8000
    if len(sanitized) > max_len:
        sanitized = sanitized[:max_len] + "... [truncated]"

    return sanitized'''

content = re.sub(rb'def _sanitize_for_prompt\(text: str\) -> str:.*?return sanitized', 
                 b'def _sanitize_for_prompt(text: str) -> str:\n    """\n    Sanitize candidate answer text for safe inclusion in LLM prompts.\n\n    Escapes characters that could be used to manipulate prompt structure,\n    particularly curly braces which are used for string formatting in prompts.\n    Also wraps the content to prevent injection of fake XML-like tags.\n\n    Args:\n        text: Raw candidate answer text\n\n    Returns:\n        Sanitized text safe for prompt interpolation\n    """\n    if not text:\n        return ""\n\n    # Escape curly braces to prevent format string injection\n    # Double them so they appear as literal braces in the formatted prompt\n    sanitized = text.replace("{", "{{").replace("}", "}}")\n\n    # Prevent injection of our delimiter tags by HTML-encoding angle brackets\n    # This prevents prompt injection via <CANDIDATE_ANSWER> tag injection\n    # Use re.sub to avoid str.replace() optimization issue where replacement\n    # starting with search string causes no-op\n    import re\n    sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)\n\n    # Limit length to prevent prompt overflow (safety net)\n    max_len = 8000\n    if len(sanitized) > max_len:\n        sanitized = sanitized[:max_len] + "... [truncated]"\n\n    return sanitized', 
                 content, flags=re.DOTALL)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')