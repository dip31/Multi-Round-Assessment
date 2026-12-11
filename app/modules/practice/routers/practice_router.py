"""
Practice Assessment Router — EDI5 M2-B + M2-E

Orchestrates a complete Practice assessment end-to-end with context awareness.

M2-E Changes:
- Practice now creates/uses AssessmentContext
- Mode identified by context, not route
- Independent round progression (no forced aptitude → coding → interview)
- Policy-driven timing and rules

Design rules:
- Reuses AssessmentSession / AssessmentRound from M2-A.
- Reuses existing Aptitude, Coding, and Interview module logic.
- Backend controls round ordering and session completion.
- Idempotent: repeated calls return existing active state.
- Ownership enforced on every mutation.
- Backend-authoritative expiration via persisted expires_at.
- Practice supports multiple completed attempts (no overwrite).
- Practice supports independent round selection.
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.database.db import get_db
from app.models.assessment import AssessmentRound, AssessmentSession
from app.models.user import User
from app.models.faculty_practice_assessment import FacultyPracticeRoundAttempt
from app.schemas.assessment import RoundResponse, SessionResponse
from app.services.session_service import (
    advance_to_next_round,
    complete_round,
    complete_session,
    create_round,
    create_session,
    get_active_round,
    get_active_session,
    get_active_session_for_context,
    get_owned_round,
    get_owned_session,
    get_user_active_round,
    start_round,
)
from app.services.proctoring_service import stop_proctoring_session
from app.services.assessment_context_service import (
    create_context,
    get_or_create_practice_context,
    get_default_practice_policy,
    complete_context,
    is_context_available,
    can_create_attempt,
)
from app.services.faculty_practice_assignment_service import validate_assigned_round_start
from app.modules.practice.services.practice_result_service import (
    get_round_result_summary,
    get_round_detailed_review,
)

router = APIRouter(prefix="/practice", tags=["Practice Assessment"])

# Legacy round ordering for backward compatibility with existing tests.
# M2-E: Practice no longer requires this sequence; rounds are independent.
ROUND_ORDER: List[str] = ["aptitude", "coding", "interview"]


def _next_round_type(current_type: str) -> Optional[str]:
    """Return the round type that follows current_type, or None if last."""
    try:
        idx = ROUND_ORDER.index(current_type)
    except ValueError:
        return None
    next_idx = idx + 1
    return ROUND_ORDER[next_idx] if next_idx < len(ROUND_ORDER) else None


# ── Response schemas ──────────────────────────────────────────────────

class PracticeStatusResponse(BaseModel):
    session_id: int
    session_status: str
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    total_score: float
    active_round: Optional[RoundResponse] = None
    rounds: List[RoundResponse] = []
    is_reconnect: bool = False

    model_config = {"from_attributes": True}


class PracticeStartRequest(BaseModel):
    round_type: str
    practice_type: Optional[str] = None  # mcq | technical | combined | coding | interview
    assignment_id: Optional[int] = Field(default=None, ge=1)
    assessment_round_id: Optional[int] = Field(default=None, ge=1)


class PracticeStartResponse(BaseModel):
    session_id: int
    session_status: str
    active_round: RoundResponse
    is_new: bool
    message: str

    model_config = {"from_attributes": True}


class AdvanceRoundRequest(BaseModel):
    """Client signals current round is done; backend decides what comes next."""
    current_round_id: int


class AdvanceRoundResponse(BaseModel):
    previous_round_id: int
    previous_round_status: str
    next_round: Optional[RoundResponse] = None
    session_status: str
    session_completed: bool
    message: str

    model_config = {"from_attributes": True}


class CompleteRoundRequest(BaseModel):
    round_id: int
    round_type: str  # aptitude | coding | interview


class CompleteRoundResponse(BaseModel):
    round_id: int
    round_status: str
    session_status: str
    session_completed: bool
    next_round: Optional[RoundResponse] = None
    message: str

    model_config = {"from_attributes": True}


class AbandonRoundRequest(BaseModel):
    round_id: int
    round_type: str


# ── Helpers ───────────────────────────────────────────────────────────

def _require_session_not_expired(session: AssessmentSession) -> None:
    """Raise 410 if session is expired or terminated."""
    if session.status in {"expired", "terminated"}:
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail=f"Assessment session has {session.status}. Start a new practice attempt.",
        )


def _require_round_active(assessment_round: AssessmentRound) -> None:
    """Raise 410 if a round is no longer active."""
    if assessment_round.status == "expired":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="This assessment round has expired. Contact support or start a new attempt.",
        )
    if assessment_round.status in {"terminated", "completed"}:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Round is already {assessment_round.status}.",
        )


def _get_active_round_response(
    db: Session, session: AssessmentSession
) -> Optional[RoundResponse]:
    active = get_active_round(db, session.id)
    if active is None:
        return None
    return RoundResponse.model_validate(active)


# ── Endpoints ─────────────────────────────────────────────────────────

@router.post(
    "/start",
    response_model=PracticeStartResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start or resume a Practice assessment",
)
def start_practice(
    payload: PracticeStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PracticeStartResponse:
    """Idempotent practice start with context awareness.

    M2-E: Creates an AssessmentContext for practice mode.

    - If the user has no active session: creates context + session, activates selected round.
    - If the user already has an active session: returns existing state (resume) if matching round type.
    - Returns HTTP 409 if a different round type is already active.
    - Returns HTTP 200 on resume, HTTP 201 on new session.
    """
    if payload.round_type not in {"aptitude", "coding", "interview"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid round type. Must be aptitude, coding, or interview.",
        )

    if bool(payload.assignment_id) != bool(payload.assessment_round_id):
        raise HTTPException(status_code=400, detail="Both assignment_id and assessment_round_id are required for an assigned round.")
    
    assigned = None
    if payload.assignment_id is not None:
        assigned = validate_assigned_round_start(
            db, current_user, payload.assignment_id, payload.assessment_round_id
        )
        _, _, assigned_definition, _ = assigned
        configured_type = (assigned_definition.configuration or {}).get("practice_type")
        if assigned_definition.round_type != payload.round_type or configured_type != payload.practice_type:
            raise HTTPException(status_code=400, detail="Requested engine type does not match the assigned round configuration.")

    # Context-aware session retrieval: 
    # - For faculty assignments, check for sessions belonging to this specific assignment
    # - For independent practice, check for general practice sessions
    # - Don't block faculty assignments with unrelated practice sessions
    if payload.assignment_id is not None:
        # Faculty assignment: look for session with this specific assignment context
        assignment_purpose = f"faculty_assignment:{payload.assignment_id}"
        existing_session = get_active_session_for_context(
            db, current_user.id, mode="practice", purpose=assignment_purpose
        )
    else:
        # Independent practice: look for general practice sessions only
        existing_session = get_active_session_for_context(
            db, current_user.id, mode="practice", purpose="practice"
        )

    if existing_session is not None:
        # Resume or switch: return existing active session and round.
        _require_session_not_expired(existing_session)

        # Determine if this session belongs to a practice context.
        context_obj = None
        if existing_session.context_id:
            from app.services.assessment_context_service import get_context
            context_obj = get_context(db, existing_session.context_id)
        is_practice = (context_obj is None) or (context_obj.mode == "practice")
        progression_mode = (
            "independent"
            if is_practice
            else (context_obj.policy.progression_mode if context_obj and context_obj.policy else "sequential")
        )

        active_round = get_active_round(db, existing_session.id)
        if assigned is not None:
            assigned_attempt = assigned[3]
            if assigned_attempt is None or assigned_attempt.session_id != existing_session.id:
                raise HTTPException(status_code=409, detail="Finish the active assessment attempt before starting this assignment round.")
            if active_round is None or active_round.id != assigned_attempt.round_id:
                raise HTTPException(status_code=409, detail="The assigned round is no longer active.")
        if active_round is None:
            # No active round — start the requested one.
            active_round = start_round(db, existing_session.id, payload.round_type, payload.practice_type)
            message = f"Started {active_round.round_type} round."
        elif active_round.round_type == payload.round_type and active_round.practice_type == payload.practice_type:
            # Same round already active — resume it.
            message = f"Resuming active {active_round.round_type} round."
        elif is_practice:
            # Independent practice allows switching at any time. Release the
            # previous round so a stale browser session cannot block practice.
            complete_round(db, active_round.id, current_user.id)
            _finalize_session_score(db, existing_session.id)
            active_round = start_round(db, existing_session.id, payload.round_type, payload.practice_type)
            message = f"Switched to {active_round.round_type} round."
        elif progression_mode == "independent":
            # Non-practice contexts may explicitly permit round switching.
            complete_round(db, active_round.id, current_user.id)
            active_round = start_round(db, existing_session.id, payload.round_type, payload.practice_type)
            message = f"Switched to {active_round.round_type} round."
        else:
            # Sequential/non-practice mode: block mid-round switching.
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An active {active_round.round_type} round is already in progress. Please complete it before starting a {payload.round_type} round.",
            )

        return PracticeStartResponse(
            session_id=existing_session.id,
            session_status=existing_session.status,
            active_round=RoundResponse.model_validate(active_round),
            is_new=False,
            message=message,
        )

    # New session: create context + session + activate first round.
    # M2-E: Create practice context
    if assigned is None:
        context = get_or_create_practice_context(db, current_user.id)
    else:
        assignment, assessment, assigned_definition, existing_attempt = assigned
        if existing_attempt is not None:
            raise HTTPException(status_code=409, detail="The assigned round has already been attempted.")
        context = create_context(
            db,
            mode="practice",
            purpose=f"faculty_assignment:{assignment.id}",
            policy_id=get_default_practice_policy(db).id,
            student_id=current_user.id,
            created_by_id=assessment.faculty_id,
            availability_start=assessment.availability_start,
            availability_end=assessment.availability_end,
        )

    # Check availability (practice has no restrictions, but enforce for future modes)
    if not is_context_available(context):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Practice assessment is not currently available.",
        )

    # Check attempt limits (practice is unlimited, but enforce for future modes)
    if not can_create_attempt(db, context):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Maximum attempts reached for this assessment.",
        )

    # Create session with context
    new_session = create_session(db, user_id=current_user.id, context_id=context.id)

    if assigned is not None and new_session.context_id != context.id:
        existing_context = db.query(AssessmentContext).filter_by(id=new_session.context_id).first()
        expected_purpose = f"faculty_assignment:{assigned[0].id}"
        complete_context(db, context.id)
        if existing_context is None or existing_context.purpose != expected_purpose:
            raise HTTPException(
                status_code=409,
                detail="Finish the active assessment attempt before starting this assignment round.",
            )

    progression_mode = context.policy.progression_mode if context.policy else "sequential"
    if assigned is not None:
        round_type_to_start = assigned_definition.round_type
        practice_type_to_use = (assigned_definition.configuration or {}).get("practice_type")
    elif progression_mode == "independent":
        round_type_to_start = payload.round_type
        practice_type_to_use = payload.practice_type
    else:
        round_type_to_start = ROUND_ORDER[0]
        practice_type_to_use = None

    first_round = start_round(db, new_session.id, round_type_to_start, practice_type_to_use)

    if assigned is not None:
        assignment, _, assigned_definition, _ = assigned
        try:
            db.add(FacultyPracticeRoundAttempt(
                assignment_id=assignment.id,
                assessment_round_id=assigned_definition.id,
                session_id=new_session.id,
                round_id=first_round.id,
            ))
            db.commit()
        except Exception:
            db.rollback()
            existing_attempt = db.query(FacultyPracticeRoundAttempt).filter_by(
                assignment_id=assignment.id,
                assessment_round_id=assigned_definition.id,
            ).first()
            existing_session = db.query(AssessmentSession).filter_by(
                id=existing_attempt.session_id if existing_attempt else None,
                user_id=current_user.id,
            ).first()
            existing_round = db.query(AssessmentRound).filter_by(
                id=existing_attempt.round_id if existing_attempt else None,
                session_id=existing_session.id if existing_session else None,
                status="active",
            ).first()
            if existing_attempt and existing_session and existing_round:
                return PracticeStartResponse(
                    session_id=existing_session.id,
                    session_status=existing_session.status,
                    active_round=RoundResponse.model_validate(existing_round),
                    is_new=False,
                    message=f"Resuming active {existing_round.round_type} round.",
                )
            raise HTTPException(status_code=409, detail="This assignment round could not be linked to the practice attempt.")

    return PracticeStartResponse(
        session_id=new_session.id,
        session_status=new_session.status,
        active_round=RoundResponse.model_validate(first_round),
        is_new=True,
        message=f"Practice assessment started. {first_round.round_type.capitalize()} round is active.",
    )


@router.get(
    "/status",
    response_model=PracticeStatusResponse,
    summary="Get current practice session status",
)
def get_practice_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PracticeStatusResponse:
    """Return current session state, all rounds, and active round.

    Works for both in-progress and just-completed sessions.
    If no active session exists, returns latest session (for dashboards).
    """
    session = get_active_session(db, current_user.id)
    is_reconnect = False

    if session is None:
        # Return latest session for dashboard continuity.
        session = (
            db.query(AssessmentSession)
            .filter(AssessmentSession.user_id == current_user.id)
            .order_by(AssessmentSession.id.desc())
            .first()
        )
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No practice assessment session found. Start one via POST /practice/start",
            )
        is_reconnect = True

    active_round = get_active_round(db, session.id) if session.status == "in_progress" else None

    return PracticeStatusResponse(
        session_id=session.id,
        session_status=session.status,
        started_at=session.started_at,
        expires_at=session.expires_at,
        completed_at=session.completed_at,
        total_score=session.total_score,
        active_round=RoundResponse.model_validate(active_round) if active_round else None,
        rounds=[RoundResponse.model_validate(r) for r in session.rounds],
        is_reconnect=is_reconnect,
    )


@router.post(
    "/complete-round",
    response_model=CompleteRoundResponse,
    summary="Complete the current round and advance to next",
)
def complete_practice_round(
    payload: CompleteRoundRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompleteRoundResponse:
    """Complete the specified round and activate the next one.

    Backend controls progression:
    - aptitude → coding
    - coding → interview
    - interview → session completed

    Idempotent: completing an already-completed round returns the current state.
    Authorization: verifies the round belongs to the authenticated user.
    Expiration: expired rounds cannot be completed.
    """
    # Ownership check.
    assessment_round = get_owned_round(db, payload.round_id, current_user.id)
    if assessment_round is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Round not found or does not belong to you.",
        )

    # Expiration guard.
    if assessment_round.status == "expired":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Cannot complete an expired round.",
        )

    # Idempotent: already completed.
    if assessment_round.status == "completed":
        session = get_owned_session(db, assessment_round.session_id, current_user.id)
        next_type = _next_round_type(assessment_round.round_type)
        next_round = None
        if next_type and session and session.status == "in_progress":
            active = get_active_round(db, session.id)
            if active and active.round_type == next_type:
                next_round = RoundResponse.model_validate(active)
        return CompleteRoundResponse(
            round_id=assessment_round.id,
            round_status="completed",
            session_status=session.status if session else "unknown",
            session_completed=(session.status == "completed") if session else False,
            next_round=next_round,
            message="Round was already completed.",
        )

    # Validate round_type matches.
    if assessment_round.round_type != payload.round_type:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"round_type mismatch: expected {assessment_round.round_type}, got {payload.round_type}",
        )

    # Session must be in_progress.
    session = get_owned_session(db, assessment_round.session_id, current_user.id)
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    _require_session_not_expired(session)

    # Complete the round.
    completed = complete_round(db, assessment_round.id, current_user.id)
    if completed is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to complete round.")

    # Stop proctoring for this round
    stop_proctoring_session(db, session.id)

    context_obj = None
    if session.context_id:
        from app.services.assessment_context_service import get_context
        context_obj = get_context(db, session.context_id)

    # Practice mode is always independent; fall back to policy only for non-practice modes.
    is_practice = (context_obj is None) or (context_obj.mode == "practice")
    progression_mode = (
        "independent"
        if is_practice
        else (context_obj.policy.progression_mode if context_obj and context_obj.policy else "sequential")
    )

    if is_practice:
        # Keep the practice session open so students can choose another round
        # type or repeat the same type without forced sequencing.
        message = f"{payload.round_type.capitalize()} round completed. Ready for next practice."
        if completed.practice_type:
            practice_label = {
                'mcq': 'MCQ',
                'technical': 'Technical MCQ',
                'combined': 'Combined MCQ',
                'coding': 'Coding',
                'interview': 'Interview'
            }.get(completed.practice_type, payload.round_type.capitalize())
            message = f"{practice_label} round completed. Ready for next practice."

        _finalize_session_score(db, session.id)
        session_completed = False
        next_round_obj = None
    elif progression_mode == "independent":
        message = f"{payload.round_type.capitalize()} round completed. Ready for next round."
        session_completed = False
        next_round_obj = None
    else:
        next_type = _next_round_type(payload.round_type)
        next_round_obj = None
        session_completed = False

        if next_type is not None:
            # Activate the next round.
            next_round_obj = start_round(db, session.id, next_type)
            message = f"{payload.round_type.capitalize()} round completed. {next_type.capitalize()} round activated."
        else:
            # Interview was the last round — complete the session.
            _finalize_session_score(db, session.id)
            completed_sess = complete_session(db, session.id, current_user.id)
            session_completed = True
            message = "Interview round completed. Practice assessment complete. Well done!"
            if completed_sess:
                db.refresh(completed_sess)
                session = completed_sess

    db.refresh(session)

    return CompleteRoundResponse(
        round_id=completed.id,
        round_status=completed.status,
        session_status=session.status,
        session_completed=session_completed,
        next_round=RoundResponse.model_validate(next_round_obj) if next_round_obj else None,
        message=message,
    )


@router.post(
    "/abandon-round",
    response_model=CompleteRoundResponse,
    summary="Stop an active independent practice round",
)
def abandon_practice_round(
    payload: AbandonRoundRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompleteRoundResponse:
    """Release an active practice round when the student leaves the test.

    The practice session remains open so another round type can be started
    immediately, while the abandoned round is retained in history.
    """
    assessment_round = get_owned_round(db, payload.round_id, current_user.id)
    if assessment_round is None:
        raise HTTPException(status_code=404, detail="Round not found or does not belong to you.")
    if assessment_round.round_type != payload.round_type:
        raise HTTPException(
            status_code=400,
            detail=f"round_type mismatch: expected {assessment_round.round_type}, got {payload.round_type}",
        )

    session = get_owned_session(db, assessment_round.session_id, current_user.id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    if assessment_round.status == "active":
        complete_round(db, assessment_round.id, current_user.id)
        stop_proctoring_session(db, session.id)
        _finalize_session_score(db, session.id)
        db.refresh(session)

    return CompleteRoundResponse(
        round_id=assessment_round.id,
        round_status=assessment_round.status,
        session_status=session.status,
        session_completed=False,
        next_round=None,
        message="Practice round stopped. You can start another practice round.",
    )


@router.post(
    "/abandon-active",
    response_model=CompleteRoundResponse,
    summary="Stop the authenticated student's active practice round",
)
def abandon_active_practice_round(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompleteRoundResponse:
    """Release the active round without requiring the client to know its ID."""
    session = get_active_session(db, current_user.id)
    if session is None:
        raise HTTPException(status_code=404, detail="No active practice session found.")
    active_round = get_active_round(db, session.id)
    if active_round is None:
        raise HTTPException(status_code=404, detail="No active practice round found.")
    if active_round.practice_type is None:
        raise HTTPException(status_code=409, detail="The active session is not an independent practice round.")

    complete_round(db, active_round.id, current_user.id)
    stop_proctoring_session(db, session.id)
    _finalize_session_score(db, session.id)
    db.refresh(session)
    return CompleteRoundResponse(
        round_id=active_round.id,
        round_status="completed",
        session_status=session.status,
        session_completed=False,
        next_round=None,
        message="Practice round stopped. You can start another practice round.",
    )


@router.post(
    "/advance",
    response_model=AdvanceRoundResponse,
    summary="Advance from current round to next (alternative to complete-round)",
)
def advance_practice_round(
    payload: AdvanceRoundRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AdvanceRoundResponse:
    """Complete current round and activate next using advance_to_next_round.

    Thin wrapper over the M2-A advance_to_next_round service.
    Authorization: verifies round ownership.
    """
    assessment_round = get_owned_round(db, payload.current_round_id, current_user.id)
    if assessment_round is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Round not found or does not belong to you.",
        )

    if assessment_round.status == "expired":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Cannot advance from an expired round.",
        )

    session = get_owned_session(db, assessment_round.session_id, current_user.id)
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    _require_session_not_expired(session)

    next_type = _next_round_type(assessment_round.round_type)

    context_obj = None
    if session.context_id:
        from app.services.assessment_context_service import get_context
        context_obj = get_context(db, session.context_id)

    is_practice = (context_obj is None) or (context_obj.mode == "practice")
    progression_mode = (
        "independent"
        if is_practice
        else (context_obj.policy.progression_mode if context_obj and context_obj.policy else "sequential")
    )

    if progression_mode == "independent":
        if assessment_round.status != "completed":
            complete_round(db, assessment_round.id, current_user.id)
            stop_proctoring_session(db, session.id)
        # Independent practice: round completed, session remains active
        db.refresh(session)
        return AdvanceRoundResponse(
            previous_round_id=assessment_round.id,
            previous_round_status="completed",
            next_round=None,
            session_status=session.status,
            session_completed=False,
            message="Independent practice: round completed, ready for next practice.",
        )

    if next_type is None:
        # No next round: complete session.
        if assessment_round.status != "completed":
            complete_round(db, assessment_round.id, current_user.id)
            stop_proctoring_session(db, session.id)
        _finalize_session_score(db, session.id)
        complete_session(db, session.id, current_user.id)
        db.refresh(session)
        return AdvanceRoundResponse(
            previous_round_id=assessment_round.id,
            previous_round_status="completed",
            next_round=None,
            session_status=session.status,
            session_completed=True,
            message="Final round completed. Practice assessment complete.",
        )

    next_round = advance_to_next_round(db, session.id, next_type)
    db.refresh(assessment_round)
    db.refresh(session)

    return AdvanceRoundResponse(
        previous_round_id=assessment_round.id,
        previous_round_status=assessment_round.status,
        next_round=RoundResponse.model_validate(next_round),
        session_status=session.status,
        session_completed=False,
        message=f"Advanced to {next_type} round.",
    )


@router.get(
    "/history",
    summary="List all practice attempts for the authenticated user",
)
def get_practice_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list:
    """Return all practice attempts (sessions) for this user, ordered newest first.

    Multiple completed attempts are preserved separately.
    """
    sessions = (
        db.query(AssessmentSession)
        .filter(AssessmentSession.user_id == current_user.id)
        .order_by(AssessmentSession.id.desc())
        .all()
    )
    result = []
    for sess in sessions:
        rounds_summary = [
            {
                "id": r.id,
                "round_type": r.round_type,
                "status": r.status,
                "score": r.score,
                "started_at": r.started_at,
                "completed_at": r.completed_at,
            }
            for r in sess.rounds
        ]
        result.append({
            "session_id": sess.id,
            "status": sess.status,
            "total_score": sess.total_score,
            "started_at": sess.started_at,
            "completed_at": sess.completed_at,
            "rounds": rounds_summary,
        })
    return result


@router.get(
    "/session/{session_id}/round/{round_id}/result",
    summary="Get result summary for a completed practice round",
)
def get_practice_round_result(
    session_id: int,
    round_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Return historical result summary for a completed round."""
    # Enforce ownership
    session = get_owned_session(db, session_id, current_user.id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or not owned by user.")

    result = get_round_result_summary(db, session_id, round_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Round result not found or round not yet completed.",
        )
    return result


@router.get(
    "/session/{session_id}/round/{round_id}/review",
    summary="Get detailed question-by-question review for a completed practice round",
)
def get_practice_round_review(
    session_id: int,
    round_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Return detailed review for a completed round."""
    # Enforce ownership
    session = get_owned_session(db, session_id, current_user.id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or not owned by user.")

    review = get_round_detailed_review(db, session_id, round_id)
    if review is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Round review not found or round not yet completed.",
        )
    return review


# ── Internal helpers ──────────────────────────────────────────────────

def _finalize_session_score(db: Session, session_id: int) -> None:
    """Compute session total_score as mean of completed round scores."""
    from sqlalchemy import func
    avg = (
        db.query(func.avg(AssessmentRound.score))
        .filter(
            AssessmentRound.session_id == session_id,
            AssessmentRound.status == "completed",
        )
        .scalar()
    )
    sess = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
    if sess is not None:
        sess.total_score = float(avg or 0.0)
        db.commit()
