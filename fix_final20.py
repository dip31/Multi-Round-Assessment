#!/usr/bin/env python3
"""
Fix script for _sanitize_for_prompt function in groq_service.py
"""
import sys

def main():
    with open('app/services/groq_service.py', 'rb') as f:
        content = f.read()

    # The old code uses placeholder approach with \x00LT\x00 and \x00GT\x00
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

    # Replace the old code with new code
    if old_code in content:
        content = content.replace(old_code, new_code)
        with open('app/services/groq_service.py', 'wb') as f:
            f.write(content)
        print('Done: Successfully replaced the function')
    else:
        print('ERROR: Could not find the old code to replace')
        print('Searching for function...')
        idx = content.find(b'_sanitize_for_prompt')
        if idx >= 0:
            print(f'Found at position {idx}')
            print(content[idx:idx+500])
        else:
            print('Function not found!')

if __name__ == '__main__':
    main()