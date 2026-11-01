"""
Pydantic schemas for interview round request / response payloads.
"""

from typing import Dict, List, Optional, Any

from pydantic import BaseModel


# ── Resume Upload ──────────────────────────────────────────────────────
class ResumeUploadResponse(BaseModel):
    """Response after uploading resume and generating question pool."""
    status: str
    pool_id: int
    question_count: int
    pending_approval: bool
    detected_role: Optional[str] = None


# ── Question Pool ──────────────────────────────────────────────────────
class QuestionItem(BaseModel):
    """Single interview question."""
    question: str
    difficulty: str  # EASY, MEDIUM, HARD
    topic: str  # General, Experience, Technical, etc.
    phase: str  # HR, TECHNICAL
    id: Optional[str] = None  # Stable question ID
    expected_concepts: Optional[List[str]] = None  # Rubric concepts for evaluation
    grounded_in: Optional[str] = None
    personalized: Optional[bool] = None


class QuestionPoolResponse(BaseModel):
    """Response with question pool details."""
    pool_id: int
    questions: List[QuestionItem]
    approved: bool
    extracted_skills: List[str]
    detected_role: Optional[str] = None


class ApprovePoolRequest(BaseModel):
    """Request to approve or reject a question pool."""
    approved: bool


class ApprovePoolResponse(BaseModel):
    """Response after approval action."""
    status: str  # "approved" or "rejected"


# ── Interviewer Selection ──────────────────────────────────────────────
class InterviewerVoiceInfo(BaseModel):
    """Voice descriptor for an interviewer.

    Exposed so the UI can label the voice; the frontend never sends these
    values back. The server resolves voice settings from the interviewer id on
    every synthesis call, so a tampered payload cannot change what is spoken.
    """
    speaker: str
    language_code: str


class InterviewerProfileResponse(BaseModel):
    """A selectable interviewer, as shown on the setup screen.

    Presentation only. Nothing here affects question selection, scoring or
    interview length.
    """
    id: str
    name: str
    title: str
    tagline: str
    avatar_initials: str
    accent: str
    voice: InterviewerVoiceInfo
    greeting: str
    is_default: bool = False
    is_dynamic: bool = False


class InterviewerListResponse(BaseModel):
    """The interviewer roster plus which id is used when none is chosen."""
    interviewers: List[InterviewerProfileResponse]
    default_interviewer_id: str


# ── Interview Session ──────────────────────────────────────────────────
class StartInterviewResponse(BaseModel):
    """Response after starting interview session."""
    interview_id: int
    phase: str  # HR or TECHNICAL
    total_turns: int
    # Echoes the interviewer actually recorded, which may differ from what was
    # requested if an unknown id was sent and fell back to the default. The
    # frontend should render from this rather than its own local selection.
    interviewer_id: str
    
    # Retell integration fields (populated when voice_provider == "retell")
    retell_call_id: Optional[str] = None
    retell_access_token: Optional[str] = None
    retell_ice_servers: Optional[List[Dict[str, Any]]] = None
    voice_provider: str = "legacy"  # "legacy" or "retell"
    voice_mode: Optional[str] = None  # "retell_hosted" or "edi5_core"


# ── Next Question ──────────────────────────────────────────────────────
class NextQuestionResponse(BaseModel):
    """Response with next interview question."""
    turn_number: int
    question: str  # Rephrased question text
    question_id: str  # Unique ID to prevent duplicates
    difficulty: str  # EASY, MEDIUM, HARD
    phase: str  # HR or TECHNICAL


# ── Submit Response ────────────────────────────────────────────────────
class BehavioralSnapshot(BaseModel):
    """Behavioral metrics from proctoring."""
    eye_contact_pct: Optional[float] = 0.5
    head_stability: Optional[float] = 0.5
    face_detected: Optional[bool] = True
    looking_away_count: Optional[int] = 0
    response_time_sec: Optional[float] = 0.0
    dominant_emotion: Optional[str] = "neutral"


# ── Real-Time Feedback ─────────────────────────────────────────────────
class RealtimeFeedbackRequest(BaseModel):
    """Request for real-time behavioral feedback during interview."""
    session_id: int
    eye_contact_pct: float = 0.5
    head_stability: float = 0.5
    face_detected: bool = True
    looking_away_count: int = 0
    response_time_sec: float = 0.0


class RealtimeFeedbackResponse(BaseModel):
    """Response with real-time coaching tip."""
    tip: str


class SubmitResponseRequest(BaseModel):
    """Request to submit interview response."""
    transcript: str
    response_time_sec: float
    behavioral_snapshot: Optional[BehavioralSnapshot] = None


class NextQuestionInfo(BaseModel):
    """Next question details embedded in /respond response."""
    text: str
    difficulty: str  # EASY, MEDIUM, HARD
    phase: str  # HR, TECHNICAL
    turn_number: int


class ScoresInfo(BaseModel):
    """Per-turn scoring breakdown."""
    content_score: float
    intent_score: float
    behavior_score: float
    final_score: float


class InterviewSummaryInfo(BaseModel):
    """Summary stats returned on COMPLETE."""
    total_turns: int
    avg_final_score: float
    followup_rate: float


class SubmitResponseResponse(BaseModel):
    """
    Single response from POST /respond.

    Contains all data the frontend needs — no extra API calls required.
    """
    action: str  # "FOLLOWUP" | "NEXT" | "COMPLETE" | "RETRY"
    message: str  # What interviewer says (spoken via TTS)
    is_complete: bool

    followup_type: Optional[str] = None  # SHORT|PARTIAL|IRRELEVANT|NEGATIVE|null
    next_question: Optional[NextQuestionInfo] = None  # Present only when action == NEXT
    scores: Optional[ScoresInfo] = None  # Null when action == RETRY
    interview_summary: Optional[InterviewSummaryInfo] = None  # Present only when action == COMPLETE


# ── STT (Speech-to-Text) ───────────────────────────────────────────────
class STTResponse(BaseModel):
    """Response from speech-to-text endpoint."""
    transcript: str


# ── TTS (Text-to-Speech) ───────────────────────────────────────────────
class TTSRequest(BaseModel):
    """Request for text-to-speech (passed as query param)."""
    text: str


# ── Interview Report ──────────────────────────────────────────────────
class FollowupItem(BaseModel):
    """A single follow-up turn under a parent main turn."""
    followup_number: int
    question_text: str
    candidate_response: Optional[str] = None
    content_score: Optional[float] = None
    intent: Optional[str] = None
    response_time_sec: Optional[float] = None


class TurnReviewItem(BaseModel):
    """Per-turn review for interview report (main turns only)."""
    turn_number: int
    question_text: str
    difficulty: Optional[str] = None
    candidate_response: Optional[str] = None
    content_score: Optional[float] = None
    intent: Optional[str] = None
    behavior_score: Optional[float] = None
    final_score: Optional[float] = None
    response_time_sec: Optional[float] = None
    rl_reward: Optional[float] = None
    followups: List[FollowupItem] = []


class InterviewReportResponse(BaseModel):
    """Complete interview assessment report."""
    overall_score: Optional[float] = None  # 0.0-1.0; unset when not scored by EDI5
    content_score: Optional[float] = None  # 0.0-1.0 (avg from main turns)
    behavior_score: Optional[float] = None  # 0.0-1.0 (avg from behavioral)
    final_score: Optional[float] = None  # 0.0-1.0 (avg final_score from main turns)
    intent_score: Optional[float] = None  # 0.0-1.0 (avg intent-based score)
    completion_ratio: Optional[float] = None  # attempted / total
    completion_reason: Optional[str] = None  # ALL_QUESTIONS_COMPLETED | USER_SUBMITTED | TIME_EXPIRED
    feedback_summary: str
    turn_reviews: List[TurnReviewItem]
    total_turns: int
    followup_rate: float  # percentage
    followup_interpretation: str  # human-readable interpretation
    is_edi5_scored: bool = True
    voice_mode: Optional[str] = None
    retell_transcript: Optional[str] = None
    retell_analysis: Optional[Dict[str, Any]] = None
    # Question-wise detailed analysis for post-interview review
    question_wise_analysis: Optional[Dict[str, Any]] = None


# ── Question-Wise Analysis ───────────────────────────────────────────────
class QuestionConceptAnalysis(BaseModel):
    """Per-concept analysis result."""
    concept: str
    status: str  # demonstrated, missing, incorrect, partial
    evidence: Optional[str] = None


class QuestionAnalysisResult(BaseModel):
    """Detailed analysis for a single question."""
    question_id: Optional[str] = None
    question_number: int
    question_text: str
    question_type: str  # QUESTION, FOLLOW_UP
    candidate_answer: Optional[str] = None
    expected_concepts: List[str] = []
    concept_analysis: List[QuestionConceptAnalysis] = []
    covered_concepts: List[str] = []
    missing_concepts: List[str] = []
    incorrect_concepts: List[str] = []
    partial_concepts: List[str] = []
    strengths: List[str] = []
    gaps: List[str] = []
    score: float  # 0-10
    max_score: float = 10.0
    depth_level: str = "Basic"  # Surface, Basic, Good, Strong, Expert
    confidence: float = 0.8  # 0-1, separate from score
    interview_type: Optional[str] = None
    expected_answer: Optional[str] = None


class CompetencyChange(BaseModel):
    """Competency profile change from interview."""
    skill: str
    previous_score: float
    new_score: float
    previous_confidence: float
    new_confidence: float
    source: str  # interview, aptitude, coding
    demonstrated_concepts: List[str]
    missing_concepts: List[str]
    reasoning: Optional[str] = None


class InterviewAnalysisResponse(BaseModel):
    """Complete structured interview analysis response."""
    interview_id: int
    overall_score: float
    confidence: float
    strong_areas: List[str]
    improvement_areas: List[str]
    recurring_gaps: List[str]
    pattern_summary: str
    questions: List[QuestionAnalysisResult]
    competency_changes: List[CompetencyChange] = []
    analysis_status: str = "completed"  # pending, processing, completed, failed
    analyzed_at: Optional[str] = None


class AnalysisStatusResponse(BaseModel):
    """Async analysis job status."""
    interview_id: int
    status: str  # pending, processing, completed, failed
    progress: Optional[int] = None  # 0-100
    message: Optional[str] = None
    result: Optional[InterviewAnalysisResponse] = None
