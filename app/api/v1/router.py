from fastapi import APIRouter

from app.modules.aptitude.routers.aptitude_router import router as aptitude_router
from app.modules.aptitude.routers.admin_question_router import router as admin_question_router
from app.modules.auth.routers.auth_router import router as auth_router
from app.modules.coding.routers.coding_router import router as coding_router
from app.modules.proctoring.routers.proctoring_router import router as proctoring_router
from app.modules.session.routers.session_router import router as session_router
from app.modules.advanced_proctoring.routers.advanced_proctoring_router import router as advanced_proctoring_router
from app.modules.interview.routers.interview_router import router as interview_router
from app.modules.interview.routers.transcript_websocket import router as transcript_websocket_router
from app.modules.report.routers.report_router import router as report_router
from app.modules.report.routers.candidate_report_router import router as candidate_report_router
from app.api.v1.profile import router as profile_router
from app.api.v1.portfolio import router as portfolio_router
from app.api.v1.mock_drive import router as mock_drive_router, student_router as mock_drive_student_router
from app.api.v1.company_data import router as company_data_router
from app.modules.practice.routers.practice_router import router as practice_router
from app.api.v1.faculty_practice_assessments import router as faculty_practice_assessments_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(profile_router)
api_router.include_router(portfolio_router)
api_router.include_router(mock_drive_router)
api_router.include_router(mock_drive_student_router)
api_router.include_router(company_data_router)
api_router.include_router(session_router)
api_router.include_router(practice_router)
api_router.include_router(faculty_practice_assessments_router)
api_router.include_router(aptitude_router)
api_router.include_router(admin_question_router)
api_router.include_router(coding_router)
api_router.include_router(proctoring_router)
api_router.include_router(advanced_proctoring_router)
api_router.include_router(interview_router)
api_router.include_router(transcript_websocket_router)
api_router.include_router(report_router)
api_router.include_router(candidate_report_router)
