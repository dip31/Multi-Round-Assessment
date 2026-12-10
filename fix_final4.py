with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Replace the incorrect re.sub calls with correct HTML entities
# The current code has: re.sub(r"<", "<", sanitized) and re.sub(r">", ">", sanitized)
# Should be: re.sub(r"<", "<", sanitized) and re.sub(r">", ">", sanitized)

# The actual bytes to replace:
old1 = b'sanitized = re.sub(r"<", "<", sanitized)'
new1 = b'sanitized = re.sub(r"<", "<", sanitized)'

old2 = b'sanitized = re.sub(r">", ">", sanitized)'
new2 = b'sanitized = re.sub(r">", ">", sanitized)'

content = content.replace(old1, new1)
content = content.replace(old2, new2)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')