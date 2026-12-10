with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The current code has:
# b'sanitized = re.sub(r"<", "<", sanitized)'
# This should be replaced with:
# b'sanitized = re.sub(r"<", "<", sanitized)'

# The byte sequences:
old1 = b'sanitized = re.sub(r"<", "<", sanitized)'
new1 = b'sanitized = re.sub(r"<", "<", sanitized)'

old2 = b'sanitized = re.sub(r">", ">", sanitized)'
new2 = b'sanitized = re.sub(r">", ">", sanitized)'

# The difference is in the replacement string:
# Old: "<" (bytes: 3c)  -> should be "<" (bytes: 26 6c 74 3b)
# Old: ">" (bytes: 3e)    -> should be ">" (bytes: 26 67 74 3b)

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