# fix_sanitize.py
# Fix script for _sanitize_for_prompt function in groq_service.py

with open('app/services/groq_service.py', 'rb') as f:
    content = f.read()

# Check if the old placeholder approach is present
if b'sanitized = sanitized.replace("<", "\\x00LT\\x00")' in content:
    print('Found old code with placeholder approach')
    
    # Replace the placeholder approach with re.sub using HTML entities
    content = content.replace(
        b'sanitized = sanitized.replace("<", "\\x00LT\\x00").replace(">", "\\x00GT\\x00")\n    sanitized = sanitized.replace("\\x00LT\\x00", "<").replace("\\x00GT\\x00", ">")',
        b'import re\n    sanitized = re.sub(r"<", "<", sanitized)\n    sanitized = re.sub(r">", ">", sanitized)'
    )
    print('Replaced placeholder approach with re.sub')
else:
    print('Old placeholder code not found')

# Also ensure re is imported
if b'import re' not in content:
    # Add import re at the top of the function if not present
    pass

with open('app/services/groq_service.py', 'wb') as f:
    f.write(content)

print('Done')