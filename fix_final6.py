with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The current code has these bytes:
# b'sanitized = re.sub(r"<", "<", sanitized)'  -- wrong, replaces < with <
# b'sanitized = re.sub(r">", ">", sanitized)'  -- wrong, replaces > with >

# Should be:
# b'sanitized = re.sub(r"<", "<", sanitized)'  -- HTML entity for <
# b'sanitized = re.sub(r">", ">", sanitized)'  -- HTML entity for >

old1 = b'sanitized = re.sub(r"<", "<", sanitized)'
new1 = b'sanitized = re.sub(r"<", "<", sanitized)'

old2 = b'sanitized = re.sub(r">", ">", sanitized)'
new2 = b'sanitized = re.sub(r">", ">", sanitized)'

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

content = content.replace(old1, new1)
content = content.replace(old2, new2)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')