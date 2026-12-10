with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Check if the old code is present
old_marker = b'sanitized = sanitized.replace("<", "\\x00LT\\x00")'
if old_marker in content:
    print('Found old code with placeholder approach')
else:
    print('Old code with placeholder not found')

# Check if new code is already present
if b're.sub(r"<", "<", sanitized)' in content:
    print('New code already present')
else:
    print('New code not found')

# The old code pattern
old_code = b'''def _sanitize_for_prompt(text: str) -> str:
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

new_code = b'''def _sanitize_for_prompt(text: str) -> str:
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

if b'sanitized = sanitized.replace("<", "\\x00LT\\x00")' in content:
    print('Found old code with placeholder approach')
    content = content.replace(
        b'sanitized = sanitized.replace("<", "\\x00LT\\x00").replace(">", "\\x00GT\\x00")\n    sanitized = sanitized.replace("\\x00LT\\x00", "<").replace("\\x00GT\\x00", ">")',
        b'import re\n    sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)'
    )
    print('Replaced placeholder approach with re.sub')
else:
    print('Old placeholder code not found')

if b're.sub(r"<", "<", sanitized)' in content:
    print('New code already present')
else:
    print('New code not found')

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')