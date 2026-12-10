with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Replace the incorrect re.sub calls with correct HTML entities
# The file contains:
# sanitized = re.sub(r"<", "<", sanitized)
# sanitized = re.sub(r">", ">", sanitized)
# Should be:
# sanitized = re.sub(r"<", "<", sanitized)
# sanitized = re.sub(r">", ">", sanitized)

content = content.replace(
    b'sanitized = re.sub(r"<", "<", sanitized)',
    b'sanitized = re.sub(r"<", "<", sanitized)'
)
content = content.replace(
    b'sanitized = re.sub(r">", ">", sanitized)',
    b'sanitized = re.sub(r">", ">", sanitized)'
)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')