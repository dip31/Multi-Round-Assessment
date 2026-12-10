with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# The current code has:
# sanitized = re.sub(r"<", "<", sanitized)
# sanitized = re.sub(r">", ">", sanitized)
# 
# It should be:
# sanitized = re.sub(r"<", "<", sanitized)
# sanitized = re.sub(r">", ">", sanitized)
#
# The issue is that the replacement strings need to be < and > (HTML entities)
# not < and > (the same characters)

old1 = b'sanitized = re.sub(r"<", "<", sanitized)'
new1 = b'sanitized = re.sub(r"<", "<", sanitized)'

old2 = b'sanitized = re.sub(r">", ">", sanitized)'
new2 = b'sanitized = re.sub(r">", ">", sanitized)'

content = content.replace(old1, new1)
content = content.replace(old2, new2)

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')