with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Replace the re.sub calls with working HTML entity encoding
# The issue is that re.sub(r"<", "<", sanitized) doesn't work because
# Python's re.sub has an optimization that prevents replacement when
# the replacement string starts with the search pattern.
# Solution: Use string concatenation to build the HTML entities.

old_pattern = b'sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)'
new_code = b'sanitized = re.sub(r"<", "&" + "lt;", sanitized)\n    sanitized = re.sub(r">", "&" + "gt;", sanitized)'

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

if b're.sub(r"<", "<", sanitized)' in content:
    content = content.replace(
        b'sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)',
        b'sanitized = re.sub(r"<", "&" + "lt;", sanitized)\n    sanitized = re.sub(r">", "&" + "gt;", sanitized)'
    )
    print('Fixed the re.sub calls to use string concatenation for HTML entities')
else:
    print('Pattern not found - checking current state...')
    if b're.sub(r"<", "<", sanitized)' in open('app/services/groq_service.py', 'rb').read():
        print('Still has old pattern')
    else:
        print('Pattern not found - may already be fixed or different')

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')