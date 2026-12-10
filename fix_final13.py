import re

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The current function uses placeholder approach
# We need to replace it with proper HTML entity encoding

old_function = b'''def _sanitize_for_prompt(text: str) -> str:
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
    # Use a placeholder approach to avoid str.replace() optimization issue
    # where replacement starting with search string causes no-op
    sanitized = sanitized.replace("<", "\x00LT\x00").replace(">", "\x00GT\x00")
    sanitized = sanitized.replace("\x00LT\x00", "<").replace("\x00GT\x00", ">")

    # Limit length to prevent prompt overflow (safety net)
    max_len = 8000
    if len(sanitized) > max_len:
        sanitized = sanitized[:max_len] + "... [truncated]"

    return sanitized'''

new_function = b'''def _sanitize_for_prompt(text: str) -> str:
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

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

content = content.replace(
    b'''def _sanitize_for_prompt(text: str) -> str:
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
    # Use a placeholder approach to avoid str.replace() optimization issue
    # where replacement starting with search string causes no-op
    sanitized = sanitized.replace("<", "\x00LT\x00").replace(">", "\x00GT\x00")
    sanitized = sanitized.replace("\x00LT\x00", "<").replace("\x00GT\x00", ">")

    # Limit length to prevent prompt overflow (safety net)
    max_len = 8000
    if len(sanitized) > max_len:
        sanitized = sanitized[:max_len] + "... [truncated]"

    return sanitized''',
    b'''def _sanitize_for_prompt(text: str) -> str:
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

    return sanitized''')

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

content = content.replace(old_code, new_code)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')