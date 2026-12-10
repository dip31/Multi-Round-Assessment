with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Replace the incorrect re.sub calls with correct HTML entities
content = content.replace(
    b're.sub(r"<", "<", sanitized)',
    b're.sub(r"<", "<", sanitized)'
)
content = content.replace(
    b're.sub(r">", ">", sanitized)',
    b're.sub(r">", ">", sanitized)'
)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')