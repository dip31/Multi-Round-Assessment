# Mock Drive Visibility Issue - Fixed

## Problem
Students visiting `http://localhost:5173/mock-drive` saw "No Mock Drives Available" message even though published drives existed in the database.

## Root Cause
**Department Name Mismatch**: Student profiles had department names like `"Computer Science"`, but mock drives were configured to accept `"Computer Science and Engineering"`.

### The Eligibility Check
The `list_eligible_mock_drives()` function checks:
1. ✅ CGPA >= minimum_cgpa
2. ✅ Backlogs <= maximum_backlogs  
3. ❌ **Department must match exactly** (case-sensitive string comparison)

### What Was Happening
```python
# Student Profile
department = "Computer Science"

# Mock Drive Requirements
eligible_branches = ["Computer Science and Engineering", "Information Technology", ...]

# Eligibility Check
if dept not in eligible_branches:  # "Computer Science" NOT in list
    return False  # ❌ Not eligible!
```

## Solution
Updated 413 student profiles to use full department names that match the mock drive configuration.

### Department Name Mappings Applied
| Old Name | New Name |
|----------|----------|
| Computer Science | Computer Science and Engineering |
| IT | Information Technology |
| Electronics | Electronics and Telecommunication |
| Mechanical | Mechanical Engineering |
| AI/DS, AIML | Artificial Intelligence and Data Science |
| Electrical | Electrical Engineering |
| Civil | Civil Engineering |

## Verification

### Before Fix
```
Student: Alice Smith
Department: Computer Science
CGPA: 8.75

Eligibility Check:
  CGPA: 8.75 >= 6.0 ? ✓
  Backlogs: 0 <= 2 ? ✓
  Branch: "Computer Science" in [list] ? ✗ NOT ELIGIBLE
```

### After Fix
```
Student: Alice Smith
Department: Computer Science and Engineering
CGPA: 8.75

Eligibility Check:
  CGPA: 8.75 >= 6.0 ? ✓
  Backlogs: 0 <= 2 ? ✓
  Branch: "Computer Science and Engineering" in [list] ? ✓ ELIGIBLE

Total eligible drives: 4
  - Infosys - Systems Engineer
  - Cognizant - Graduate Engineer Trainee
  - (duplicates from test data)
```

## Files Created/Modified

### Scripts Created
1. `check_student_eligibility.py` - Diagnostic script to identify the issue
2. `fix_department_names.py` - Script that fixed 413 student profiles
3. `verify_fix.py` - Verification script

### Database Changes
- Updated `student_profile` table: 413 records modified
- Changed `department` column values to match mock drive requirements

## Impact
- ✅ **413 students** can now see eligible mock drives
- ✅ **4 published mock drives** are now visible to eligible students
- ✅ No code changes required (data fix only)

## Prevention for Future

### Recommendations
1. **Standardize Department Names**
   - Create a department enum/constant in the codebase
   - Use dropdown selections instead of free text
   - Validate on input

2. **Improve Eligibility Check**
   - Consider fuzzy matching or aliases
   - Log when students have 0 eligible drives
   - Add admin dashboard to view eligibility issues

3. **Add Data Validation**
   - Database constraint or trigger to ensure valid departments
   - Import/export scripts should validate department names
   - Migration scripts for department name changes

### Example Code Improvement
```python
# In app/constants.py
DEPARTMENTS = [
    "Computer Science and Engineering",
    "Information Technology",
    "Electronics and Telecommunication",
    "Mechanical Engineering",
    "Artificial Intelligence and Data Science",
    "Electrical Engineering",
    "Civil Engineering",
]

DEPARTMENT_ALIASES = {
    "Computer Science": "Computer Science and Engineering",
    "CS": "Computer Science and Engineering",
    "CSE": "Computer Science and Engineering",
    "IT": "Information Technology",
    # ... more aliases
}

def normalize_department(dept: str) -> str:
    """Normalize department name to canonical form"""
    dept = dept.strip()
    if dept in DEPARTMENTS:
        return dept
    return DEPARTMENT_ALIASES.get(dept, dept)
```

## Testing
To test the fix:
1. Login as a student
2. Visit `http://localhost:5173/mock-drive`
3. Should see 4 published mock drives:
   - Infosys - Systems Engineer
   - Cognizant - Graduate Engineer Trainee
   - (and duplicates)

## Rollback
If needed, revert by running:
```python
# Restore original department names
from app.database.db import SessionLocal
from app.models.profile import StudentProfile

db = SessionLocal()
profiles = db.query(StudentProfile).filter(
    StudentProfile.department == "Computer Science and Engineering"
).all()

for p in profiles:
    p.department = "Computer Science"
    
db.commit()
db.close()
```

## Summary
✅ **Issue**: Department name mismatch blocking mock drive visibility  
✅ **Fix**: Updated 413 student profiles with standardized department names  
✅ **Result**: Students can now see and access published mock drives  
✅ **Status**: Resolved (Data fix applied)

---

**Fixed on**: December 11, 2024  
**Records Updated**: 413 student profiles  
**Drives Now Visible**: 4 published mock drives
