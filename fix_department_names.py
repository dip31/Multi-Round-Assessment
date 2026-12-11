"""Fix department name mismatches for student eligibility"""
from app.database.db import SessionLocal
from app.models.profile import StudentProfile

# Department name mapping (old -> correct)
DEPARTMENT_FIXES = {
    "Computer Science": "Computer Science and Engineering",
    "IT": "Information Technology",
    "Electronics": "Electronics and Telecommunication",
    "Mechanical": "Mechanical Engineering",
    "AI/DS": "Artificial Intelligence and Data Science",
    "AIML": "Artificial Intelligence and Data Science",
    "Electrical": "Electrical Engineering",
    "Civil": "Civil Engineering",
}

db = SessionLocal()

# Get all student profiles
profiles = db.query(StudentProfile).all()
print(f"Total profiles to check: {len(profiles)}\n")

updated_count = 0
for profile in profiles:
    if not profile.department:
        continue
    
    dept = profile.department.strip()
    
    # Check if department needs updating
    if dept in DEPARTMENT_FIXES:
        old_dept = dept
        new_dept = DEPARTMENT_FIXES[dept]
        profile.department = new_dept
        updated_count += 1
        print(f"User ID {profile.user_id}: '{old_dept}' -> '{new_dept}'")

if updated_count > 0:
    db.commit()
    print(f"\n✓ Updated {updated_count} student profiles")
else:
    print("✓ No profiles needed updating")

db.close()
