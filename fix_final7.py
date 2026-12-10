with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The current code has these byte sequences:
# b'sanitized = re.sub(r"<", "<", sanitized)' -> 73 61 6e 69 74 69 7a 65 64 20 3d 20 72 65 2e 73 75 62 28 72 22 3c 22 2c 20 22 3c 22 2c 20 73 61 6e 69 74 69 7a 65 64 29
# b'sanitized = re.sub(r">", ">", sanitized)' -> similarly

# We need to replace with:
# b'sanitized = re.sub(r"<", "<", sanitized)'
# b'sanitized = re.sub(r">", ">", sanitized)'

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