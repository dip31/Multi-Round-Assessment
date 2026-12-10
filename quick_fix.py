# fix_sanitize.py
with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Check if the fix is already applied
if b're.sub(r"<", "&" + "lt;", sanitized)' in content:
    print('Already fixed')
else:
    print('Applying fix...')
    # Fix the re.sub calls to use string concatenation for HTML entities
    content = content.replace(
        b'sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)',
        b'sanitized = re.sub(r"<", "&" + "lt;", sanitized)\n    sanitized = re.sub(r">", "&" + "gt;", sanitized)'
    )
    with open('app/services/groq_service.py', 'wb') as f:
        f.write(content)
    print('Fixed!')