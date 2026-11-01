"""Create a test student user with known credentials."""
from app.database.db import get_db
from app.models.user import User
from app.models.profile import StudentProfile
from app.config.security import hash_password

def create_test_student():
    db = next(get_db())
    try:
        # Check if test user exists
        test_user = db.query(User).filter(User.email == "testmock@example.com").first()
        
        if test_user:
            print(f"User testmock@example.com already exists (ID: {test_user.id})")
            # Update password
            test_user.password_hash = hash_password("Test@123")
            db.commit()
            print("✓ Updated password to: Test@123")
        else:
            # Create new user
            test_user = User(
                name="Test Student",
                email="testmock@example.com",
                password_hash=hash_password("Test@123"),
                role="student",
                is_active=True
            )
            db.add(test_user)
            db.flush()
            print(f"✓ Created user: testmock@example.com (ID: {test_user.id})")
        
        # Check/create profile
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == test_user.id).first()
        
        if not profile:
            profile = StudentProfile(
                user_id=test_user.id,
                full_name="Test Student",
                department="Computer Science",
                cgpa=8.5,
                graduation_year=2026,
                backlogs_count=0,
                institution="Test Engineering College",
                target_role="Software Engineer"
            )
            db.add(profile)
            db.commit()
            print("✓ Created profile")
        else:
            print(f"✓ Profile exists - CGPA: {profile.cgpa}, Dept: {profile.department}")
        
        print("\n" + "="*60)
        print("Test Credentials:")
        print("="*60)
        print("Email: testmock@example.com")
        print("Password: Test@123")
        print("="*60)
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_test_student()
