# AI Placement Platform - Technical Specification Document

## For Research Paper: "AI-Driven Multi-Round Assessment Platform with Adaptive Learning and Real-Time Proctoring"

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Detailed Component Architecture](#3-detailed-component-architecture)
4. [Data Flow Diagrams](#4-data-flow-diagrams)
5. [Frontend-Backend Integration](#5-frontend-backend-integration)
6. [Authentication & Authorization Flow](#6-authentication--authorization-flow)
7. [Assessment Session Lifecycle](#7-assessment-session-lifecycle)
8. [Aptitude Round - RL-Driven Adaptive Testing](#8-aptitude-round---rl-driven-adaptive-testing)
9. [Coding Round - Judge0 Integration](#9-coding-round---judge0-integration)
10. [Interview Round - AI Voice Pipeline](#10-interview-round---ai-voice-pipeline)
11. [Proctoring System Architecture](#11-proctoring-system-architecture)
12. [Database Schema & Relationships](#12-database-schema--relationships)
13. [API Contract Specifications](#13-api-contract-specifications)
14. [Real-Time Communication Protocols](#14-real-time-communication-protocols)
15. [AI/ML Pipeline Details](#15-aiml-pipeline-details)
16. [Deployment Architecture](#16-deployment-architecture)
17. [Security Considerations](#17-security-considerations)
18. [Performance Optimization](#18-performance-optimization)

---

## 1. System Overview

### 1.1 Purpose
The AI Placement Platform is a comprehensive assessment system designed to evaluate candidates through three distinct rounds: **Aptitude** (adaptive MCQ), **Coding** (real-time code execution), and **Interview** (AI-driven voice conversation), with integrated **proctoring** for integrity verification.

### 1.2 Key Innovations
- **Reinforcement Learning (Q-Learning)** for dynamic difficulty adaptation in aptitude rounds
- **RAG (Retrieval-Augmented Generation)** pipeline for personalized interview question generation
- **Multi-modal Proctoring**: Basic (browser events) + Advanced (YOLOv8n phone detection, gaze tracking)
- **Dual Voice Pipeline**: Legacy (Groq + Sarvam) and Retell AI managed infrastructure
- **Context-Aware Assessment**: Company-specific mock drives with historical data integration

### 1.3 System Boundaries
```
┌─────────────────────────────────────────────────────────────────┐
│                    AI PLACEMENT PLATFORM                        │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  FRONTEND   │◄─┤   BACKEND   │──┤  EXTERNAL   │              │
│  │  (React/    │  │  (FastAPI)  │  │  SERVICES   │              │
│  │   Next.js)  │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│        │                │                   │                    │
│        │    ┌──────────┴──────────┐        │                    │
│        │    │   DATABASE LAYER    │        │                    │
│        │    │  (PostgreSQL +      │        │                    │
│        │    │   Redis + FAISS)    │        │                    │
│        │    └─────────────────────┘        │                    │
└────────┼────────────────────────────────────┼────────────────────┘
         │                                    │
    HTTPS/WSS                            HTTPS/WS
         │                                    │
    ┌────▼────┐                         ┌─────▼─────┐
    │ Browser │                         │ Judge0 CE │
    │  Client │                         │  (Code    │
    └─────────┘                         │ Execution)│
                                        └───────────┘
```

---

## 2. High-Level Architecture

### 2.1 Architectural Pattern
**Modular Monolith** with **Domain-Driven Design (DDD)** principles:
- Each assessment round is a separate module (`app/modules/`)
- Shared kernel: `app/database/`, `app/config/`, `app/middleware/`
- Cross-cutting concerns: Auth, Proctoring, Reporting

### 2.2 Technology Stack Details

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Web Framework** | FastAPI | 0.109+ | Async REST API + WebSocket |
| **ORM** | SQLAlchemy | 2.0+ | Async database operations |
| **Migrations** | Alembic | 1.13+ | Schema versioning |
| **Database** | PostgreSQL | 14+ | Primary persistence |
| **Cache/Queue** | Redis | 7+ | Session state, RL Q-table, pub/sub |
| **Vector Store** | FAISS | 1.7+ | RAG embedding index |
| **Auth** | python-jose + bcrypt | 3.3+ / 4.0+ | JWT + password hashing |
| **LLM** | Groq (Llama-3) | API | Interview question generation |
| **STT/TTS** | Sarvam AI | API | Speech-to-text, text-to-speech |
| **Voice (Alt)** | Retell AI | API | Managed real-time voice |
| **Code Exec** | Judge0 CE | 1.13+ | Sandboxed code evaluation |
| **Object Detection** | YOLOv8n (ultralytics) | 8.2+ | Phone detection |
| **Embeddings** | sentence-transformers | 2.2+ | all-MiniLM-L6-v2 (384-dim) |
| **PDF Parsing** | PyMuPDF (fitz) | 1.23+ | Resume text extraction |

### 2.3 Module Dependency Graph

```
app/main.py
    │
    ├── app/api/v1/router.py (aggregates all module routers)
    │       │
    │       ├── app/modules/auth/          ──┐
    │       ├── app/modules/session/       │  │ Shared dependencies:
    │       ├── app/modules/aptitude/      │  │  - app.database.db
    │       ├── app/modules/coding/        │  │  - app.config.settings
    │       ├── app/modules/interview/     │  │  - app.middleware.*
    │       ├── app/modules/proctoring/    │  │  - app.services.*
    │       ├── app/modules/advanced_proctoring/
    │       ├── app/modules/practice/
    │       ├── app/modules/report/
    │       └── app/api/v1/profile, portfolio, mock_drive, company_data, faculty_practice_assessments
    │
    ├── app/services/ (23 services - cross-module business logic)
    │       ├── embedding_service.py      ── FAISS + sentence-transformers
    │       ├── retriever_service.py      ── RAG knowledge base
    │       ├── interview_orchestrator.py ── Interview flow control
    │       ├── phone_detection_service.py ── YOLOv8n inference
    │       ├── resume_service.py         ── PDF parsing + skill extraction
    │       ├── groq_service.py           ── LLM completion wrapper
    │       ├── sarvam_service.py         ── STT/TTS wrapper
    │       ├── retell_adapter.py         ── Retell AI WebSocket bridge
    │       └── ... (competency, assessment, proctoring, etc.)
    │
    ├── app/models/ (SQLAlchemy ORM models)
    ├── app/schemas/ (Pydantic request/response models)
    └── app/middleware/ (CORS, rate-limit, request-logging)
```

---

## 3. Detailed Component Architecture

### 3.1 FastAPI Application Factory (`app/main.py`)

```python
# Lifespan Manager - Startup/Shutdown hooks
@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Warm embedding model (sentence-transformers)
    get_embedding_model()  # Loads all-MiniLM-L6-v2 into memory
    
    # 2. Warm FAISS index (RAG knowledge base)
    load_kb()  # Loads pre-built FAISS index from disk
    
    # 3. Warm YOLOv8n model (phone detection)
    get_yolo_model()  # Loads ultralytics YOLOv8n
    
    yield
    
    # Cleanup on shutdown
```

**Middleware Stack** (order matters - last added = first executed):
```python
add_rate_limit_middleware(app, max_requests=100, window_seconds=60)  # 1. Rate limiting
add_request_logging_middleware(app)                                    # 2. Request logging
add_cors_middleware(app)                                               # 3. CORS
```

### 3.2 Configuration Management (`app/config/settings.py`)

Pydantic `BaseSettings` with environment variable binding:
- **Case-sensitive** env vars
- **Validation** via Pydantic types
- **Defaults** for development
- **Required fields**: `SECRET_KEY`, `GROQ_API_KEY`, `SARVAM_API_KEY`

### 3.3 Database Layer (`app/database/`)

```python
# app/database/db.py
engine = create_async_engine(settings.DATABASE_URL, pool_pre_ping=True)
async_session_factory = async_sessionmaker(engine, expire_on_commit=False)

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        yield session
```

**Connection Pooling**: Default SQLAlchemy pool (5+10 overflow)

---

## 4. Data Flow Diagrams

### 4.1 Complete Assessment Flow

```
┌──────────┐     ┌─────────────┐     ┌──────────────┐     ┌────────────┐
│  STUDENT │────►│  AUTHENTICATE│───►│  CREATE      │────►│  START     │
│  LOGIN   │     │  (JWT)       │     │  SESSION     │     │  APTITUDE  │
└──────────┘     └─────────────┘     └──────────────┘     └─────┬──────┘
                                                                  │
                                              ┌───────────────────┘
                                              ▼
┌──────────┐     ┌─────────────┐     ┌──────────────┐     ┌────────────┐
│  RESULTS │◄────│  COMPLETE   │◄────│  CODING      │◄────│  START     │
│  REPORT  │     │  SESSION    │     │  ROUND       │     │  CODING    │
└──────────┘     └─────────────┘     └──────────────┘     └─────┬──────┘
                                                                  │
                                              ┌───────────────────┘
                                              ▼
┌──────────┐     ┌─────────────┐     ┌──────────────┐     ┌────────────┐
│  FINAL   │◄────│  INTERVIEW  │◄────│  START       │◄────│  COMPLETE  │
│  REPORT  │     │  ANALYSIS   │     │  INTERVIEW   │     │  CODING    │
└──────────┘     └─────────────┘     └──────────────┘     └────────────┘
```

### 4.2 Aptitude Round - RL Adaptive Flow

```
┌─────────────┐
│ GET QUESTION│
└──────┬──────┘
       ▼
┌─────────────┐     ┌──────────────────┐
│ RL STATE    │────►│ Q-TABLE LOOKUP   │
│ BUILDER     │     │ (Redis + PG)     │
└──────┬──────┘     └────────┬─────────┘
       │                     │
       ▼                     ▼
┌─────────────┐     ┌──────────────────┐
│ SELECT      │     │ EPSILON-GREEDY   │
│ DIFFICULTY  │     │ POLICY           │
└──────┬──────┘     └────────┬─────────┘
       │                     │
       ▼                     ▼
┌─────────────────────────────────────┐
│ FETCH QUESTION FROM DB              │
│ (difficulty + topic + not seen)     │
└─────────────────┬───────────────────┘
                  ▼
┌─────────────┐     ┌──────────────────┐
│ RETURN      │     │ LOG RL STEP      │
│ QUESTION    │     │ (state, action,  │
└─────────────┘     │  reward placeholder)
                    └──────────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
    ┌─────────────────┐         ┌─────────────────┐
    │ STUDENT ANSWERS │         │ TIMEOUT/EXPIRE  │
    └────────┬────────┘         └────────┬────────┘
             │                           │
             ▼                           ▼
    ┌─────────────────┐         ┌─────────────────┐
    │ CALCULATE       │         │ AUTO-SUBMIT     │
    │ REWARD          │         │ (reward = 0)    │
    │ (correct=+1,    │         └────────┬────────┘
    │  wrong=-0.5,    │                  │
    │  time bonus)    │                  ▼
    └────────┬────────┘         ┌─────────────────┐
             │                  │ UPDATE Q-TABLE  │
             ▼                  │ (Q-learning     │
    ┌─────────────────┐         │  update rule)   │
    │ LOG ATTEMPT     │         └────────┬────────┘
    │ UPDATE RL STATE │                  │
    └────────┬────────┘                  ▼
             │                  ┌─────────────────┐
             └─────────────────►│ CHECK ROUND     │
                                │ COMPLETION      │
                                └────────┬────────┘
                                         │
                              ┌──────────┴──────────┐
                              ▼                     ▼
                       ┌─────────────┐       ┌─────────────┐
                       │ NEXT QUESTION│       │ END ROUND   │
                       │ (loop)       │       │ CALCULATE   │
                       └─────────────┘       │ FINAL SCORE │
                                             └─────────────┘
```

### 4.3 Interview Round - Voice Pipeline (Legacy Mode)

```
┌──────────────┐     ┌─────────────────┐     ┌──────────────────┐
│  FRONTEND    │────►│  WEBSOCKET      │────►│  INTERVIEW       │
│  (Browser)   │     │  /interview/ws  │     │  ORCHESTRATOR    │
└──────────────┘     └─────────────────┘     └────────┬─────────┘
                                                      │
                        ┌─────────────────────────────┼─────────────────────────────┐
                        ▼                             ▼                             ▼
               ┌─────────────────┐           ┌─────────────────┐           ┌─────────────────┐
               │  PERSONALIZATION│           │  QUESTION       │           │  ANSWER         │
               │  SERVICE        │           │  PLANNER        │           │  ANALYZER       │
               │                 │           │                 │           │                 │
               │ • Resume embed  │           │ • Competency    │           │ • Semantic      │
               │ • JD embed      │           │   mapping       │           │   similarity    │
               │ • Company data  │           │ • Difficulty    │           │ • Competency    │
               │ • History       │           │   progression   │           │   scoring       │
               └────────┬────────┘           └────────┬────────┘           └────────┬────────┘
                        │                             │                             │
                        ▼                             ▼                             ▼
               ┌─────────────────────────────────────────────────────────────────────────────┐
               │                              GROQ LLM (Llama-3-70B)                         │
               │  • Generates personalized questions                                         │
               │  • Generates contextual follow-ups                                          │
               │  • Analyzes answer quality                                                  │
               └─────────────────────────────────────────────────────────────────────────────┘
                        │
                        ▼
               ┌─────────────────┐
               │  SARVAM TTS     │
               │  (Text-to-Speech)│
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐     ┌─────────────────┐
               │  WEBSOCKET      │────►│  FRONTEND       │
               │  AUDIO STREAM   │     │  PLAYBACK       │
               └─────────────────┘     └─────────────────┘

FRONTEND MICROPHONE ──► SARVAM STT ──► ANSWER ANALYZER ──► (loop)
```

### 4.4 Interview Round - Retell AI Mode

```
┌──────────────┐     ┌─────────────────┐     ┌──────────────────┐
│  FRONTEND    │────►│  RETELL SDK     │────►│  RETELL CLOUD    │
│  (Browser)   │     │  (WebRTC)       │     │  (Managed Voice) │
└──────────────┘     └─────────────────┘     └────────┬─────────┘
                                                      │
                        ┌─────────────────────────────┘
                        ▼
               ┌─────────────────┐
               │  RETELL WEBHOOK │
               │  /integrations/ │
               │  retell/webhook │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐     ┌──────────────────┐
               │  RETELL ADAPTER │────►│  INTERVIEW       │
               │  (Normalizes    │     │  ORCHESTRATOR    │
               │   events)       │     │                  │
               └────────┬────────┘     └────────┬─────────┘
                        │                       │
                        ▼                       ▼
               ┌─────────────────┐     ┌─────────────────┐
               │  LLM WEBSOCKET  │     │  PERSONALIZATION│
               │  /retell/llm/   │     │  SERVICE        │
               │  {call_id}      │     │                 │
               └─────────────────┘     └─────────────────┘
```

### 4.5 Proctoring Event Flow

```
┌──────────────┐     ┌─────────────────┐     ┌──────────────────┐
│  FRONTEND    │────►│  PROCTORING     │────►│  EVENT STORAGE   │
│  (Browser)   │     │  EVENT API      │     │  (PostgreSQL)    │
│              │     │  POST /event    │     │                  │
│ • tab_change │     └────────┬────────┘     └────────┬─────────┘
│ • fullscreen │              │                       │
│ • face_lost  │              ▼                       ▼
│ • phone_det  │     ┌─────────────────┐     ┌──────────────────┐
│ • gaze_away  │     │  VIOLATION      │     │  REAL-TIME       │
│ • audio_anom │     │  ENGINE         │     │  WEBSOCKET       │
└──────────────┘     │                 │     │  (Advanced       │
                     │ • Threshold     │     │   Proctoring)    │
                     │   checking      │     │                  │
                     │ • Severity      │     │ • YOLO inference │
                     │   classification│     │ • Frame analysis │
                     │ • Auto-terminate│     │ • Alert broadcast│
                     └────────┬────────┘     └──────────────────┘
                              │
                              ▼
                     ┌─────────────────┐
                     │  NOTIFICATION   │
                     │  SERVICE        │
                     │                 │
                     │ • Email admin   │
                     │ • Webhook       │
                     │ • Dashboard     │
                     └─────────────────┘
```

---

## 5. Frontend-Backend Integration

### 5.1 Communication Protocols

| Channel | Protocol | Endpoint Pattern | Use Case |
|---------|----------|------------------|----------|
| **REST API** | HTTPS/JSON | `/api/v1/{module}/...` | CRUD, session management, results |
| **WebSocket** | WSS/JSON | `/api/v1/{module}/ws/{id}` | Real-time: coding, interview, proctoring |
| **WebRTC** | UDP/SRTP | Retell SDK | Voice interview (Retell mode) |
| **Server-Sent Events** | HTTPS/EventStream | `/api/v1/events` | Notifications (optional) |

### 5.2 Authentication Integration

**Frontend Responsibilities:**
```javascript
// 1. Login - Store tokens
const response = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const { access_token, refresh_token } = await response.json();
localStorage.setItem('access_token', access_token);
localStorage.setItem('refresh_token', refresh_token);

// 2. Authenticated requests
const api = axios.create({
  baseURL: '/api/v1',
  headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
});

// 3. Token refresh interceptor
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      const refresh = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('refresh_token')}` }
      });
      const { access_token } = await refresh.json();
      localStorage.setItem('access_token', access_token);
      error.config.headers.Authorization = `Bearer ${access_token}`;
      return api.request(error.config);
    }
    return Promise.reject(error);
  }
);
```

### 5.3 WebSocket Connection Management

```javascript
// Generic WebSocket wrapper with reconnection
class AssessmentWebSocket {
  constructor(endpoint, token, handlers) {
    this.url = `${WS_BASE}${endpoint}?token=${token}`;
    this.handlers = handlers;
    this.reconnectAttempts = 0;
    this.maxReconnects = 5;
    this.connect();
  }
  
  connect() {
    this.ws = new WebSocket(this.url);
    this.ws.onopen = () => { this.reconnectAttempts = 0; };
    this.ws.onmessage = (e) => this.handlers.onMessage(JSON.parse(e.data));
    this.ws.onclose = () => this.attemptReconnect();
    this.ws.onerror = (e) => this.handlers.onError(e);
  }
  
  send(type, payload) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload, timestamp: Date.now() }));
    }
  }
  
  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnects) {
      setTimeout(() => this.connect(), 1000 * Math.pow(2, this.reconnectAttempts++));
    }
  }
}

// Usage for Interview
const interviewWs = new AssessmentWebSocket(
  `/interview/ws/${sessionId}`,
  accessToken,
  {
    onMessage: (msg) => handleInterviewMessage(msg),
    onError: (err) => console.error(err)
  }
);

// Send audio chunk
interviewWs.send('audio_chunk', { audio_base64, sequence_num });
```

### 5.4 Real-Time Event Types

#### Interview WebSocket Messages
```typescript
// Client -> Server
interface ClientMessage {
  type: 'audio_chunk' | 'start_interview' | 'submit_answer' | 'ping';
  payload: {
    audio_base64?: string;
    sequence_num?: number;
    answer_text?: string;
    question_id?: number;
  };
  timestamp: number;
}

// Server -> Client
interface ServerMessage {
  type: 'question' | 'audio_response' | 'followup' | 'analysis' | 'complete' | 'error';
  payload: {
    question_id?: number;
    question_text?: string;
    audio_base64?: string;
    followup_text?: string;
    competency_scores?: Record<string, number>;
    final_report?: InterviewReport;
  };
  timestamp: number;
}
```

#### Coding WebSocket Messages
```typescript
// Client -> Server
interface CodingClientMessage {
  type: 'code_submit' | 'get_status' | 'ping';
  payload: {
    code: string;
    language: 'python' | 'javascript' | 'java' | 'cpp';
    problem_id: number;
  };
}

// Server -> Client
interface CodingServerMessage {
  type: 'execution_started' | 'test_case_result' | 'execution_complete' | 'error';
  payload: {
    test_case_id?: number;
    passed?: boolean;
    output?: string;
    expected?: string;
    execution_time?: number;
    memory_used?: number;
    final_score?: number;
  };
}
```

#### Advanced Proctoring WebSocket
```typescript
// Client -> Server (browser sends frames)
interface ProctoringClientMessage {
  type: 'frame' | 'audio_features' | 'ping';
  payload: {
    image_base64: string;  // JPEG frame from webcam
    timestamp: number;
    audio_rms?: number;    // Audio level
    audio_spectral_centroid?: number;
  };
}

// Server -> Client
interface ProctoringServerMessage {
  type: 'violation' | 'warning' | 'status' | 'terminate';
  payload: {
    violation_type?: 'phone_detected' | 'gaze_away' | 'no_face' | 'multiple_faces' | 'audio_anomaly';
    severity: 'low' | 'medium' | 'high' | 'critical';
    confidence: number;
    bounding_box?: { x: number; y: number; w: number; h: number };
    message: string;
  };
}
```

---

## 6. Authentication & Authorization Flow

### 6.1 JWT Token Structure

**Access Token (120 min default):**
```json
{
  "sub": "user_id",
  "email": "student@university.edu",
  "role": "student",
  "iat": 1700000000,
  "exp": 1700007200,
  "type": "access"
}
```

**Refresh Token (30 days, stored in DB):**
```json
{
  "sub": "user_id",
  "token_hash": "sha256_hash",
  "iat": 1700000000,
  "exp": 1702592000,
  "type": "refresh"
}
```

### 6.2 Role-Based Access Control (RBAC)

| Role | Permissions |
|------|-------------|
| **student** | Own assessments, practice, mock drives, profile |
| **faculty** | Create questions, view assigned students, practice assessments |
| **tpo** | Create mock drives, view all student reports, manage contexts |
| **admin** | Full access: user management, question approval, system config |

### 6.3 Permission Dependencies (FastAPI)

```python
# app/core/auth.py
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    token = credentials.credentials
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    user = await db.get(User, payload["sub"])
    if not user or not user.is_active:
        raise HTTPException(401, "Invalid token")
    return user

def require_roles(*allowed_roles: str):
    async def checker(user: User = Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise HTTPException(403, "Insufficient permissions")
        return user
    return checker

# Usage in routers
@router.post("/admin/questions")
async def create_question(
    user: User = Depends(require_roles("admin", "faculty"))
):
    ...
```

---

## 7. Assessment Session Lifecycle

### 7.1 Session State Machine

```
┌─────────────┐
│ NOT_STARTED │
└──────┬──────┘
       │ POST /session/start
       ▼
┌─────────────┐     ┌─────────────┐
│ IN_PROGRESS │────►│  COMPLETED  │
└──────┬──────┘     └─────────────┘
       │
       │ Timeout / Manual terminate
       ▼
┌─────────────┐     ┌─────────────┐
│  EXPIRED    │     │ TERMINATED  │
└─────────────┘     └─────────────┘
```

### 7.2 Session Creation Flow

```python
# POST /api/v1/session/start
async def start_session(
    context_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Validate context exists and is available
    context = await db.get(AssessmentContext, context_id)
    if not context or context.status != "available":
        raise HTTPException(400, "Invalid context")
    
    # 2. Check for existing active session (unique constraint)
    existing = await db.execute(
        select(AssessmentSession)
        .where(AssessmentSession.user_id == user.id)
        .where(AssessmentSession.status == "in_progress")
    )
    if existing.scalar_one_or_none():
        raise HTTPException(409, "Active session exists")
    
    # 3. Create session with expiry
    expires_at = datetime.utcnow() + timedelta(minutes=context.policy.session_duration_minutes)
    session = AssessmentSession(
        user_id=user.id,
        context_id=context_id,
        status="in_progress",
        expires_at=expires_at
    )
    db.add(session)
    await db.flush()
    
    # 4. Create rounds based on context configuration
    rounds = []
    for round_config in context.round_configs:
        round = AssessmentRound(
            session_id=session.id,
            round_type=round_config.round_type,
            max_questions=round_config.max_questions,
            status="pending"
        )
        rounds.append(round)
    db.add_all(rounds)
    
    # 5. Update context status
    context.status = "in_progress"
    context.student_id = user.id
    
    await db.commit()
    return SessionResponse.model_validate(session)
```

### 7.3 Round Progression Logic

```python
# Auto-progression based on policy
progression_config = context.policy.progression_config  # JSONB

# Example progression_config:
{
  "mode": "sequential",  # or "parallel", "adaptive"
  "order": ["aptitude", "coding", "interview"],
  "min_score_to_advance": {
    "aptitude": 40,  # percentage
    "coding": 50
  },
  "allow_skip": false
}
```

---

## 8. Aptitude Round - RL-Driven Adaptive Testing

### 8.1 Q-Learning Implementation

**State Representation** (`app/modules/aptitude/rl_engine/state_builder.py`):
```python
@dataclass
class RLState:
    # Performance metrics
    accuracy_rate: float          # 0.0 - 1.0
    avg_response_time: float      # seconds
    streak_correct: int           # consecutive correct
    streak_wrong: int             # consecutive wrong
    
    # Difficulty history
    current_difficulty: str       # "easy" | "medium" | "hard"
    prev_difficulty: str
    
    # Round progress
    questions_answered: int
    questions_remaining: int
    
    # Topic performance
    topic_accuracy: Dict[str, float]  # topic_id -> accuracy
    
    def to_tuple(self) -> tuple:
        """Discretize for Q-table lookup"""
        return (
            self._bucket_accuracy(self.accuracy_rate),
            self._bucket_time(self.avg_response_time),
            self._bucket_streak(self.streak_correct),
            self._bucket_streak(self.streak_wrong),
            self.current_difficulty,
            self._bucket_progress(self.questions_answered, self.questions_remaining)
        )
```

**Action Space**: `["easy", "medium", "hard"]` - next question difficulty

**Reward Function** (`app/modules/aptitude/rl_engine/reward_calculator.py`):
```python
def calculate_reward(
    is_correct: bool,
    response_time: float,
    difficulty: str,
    time_limit: float = 60.0
) -> float:
    base_reward = 1.0 if is_correct else -0.5
    
    # Time bonus/penalty
    time_ratio = response_time / time_limit
    if is_correct:
        time_bonus = max(0, 0.5 * (1 - time_ratio))  # Up to +0.5 for fast correct
    else:
        time_bonus = -0.2 * time_ratio  # Penalty for slow wrong
    
    # Difficulty multiplier
    difficulty_multiplier = {"easy": 0.8, "medium": 1.0, "hard": 1.3}[difficulty]
    
    return (base_reward + time_bonus) * difficulty_multiplier
```

**Q-Learning Update** (`app/modules/aptitude/rl_engine/q_learning.py`):
```python
async def update_q_value(
    state: tuple,
    action: str,
    reward: float,
    next_state: tuple,
    alpha: float = 0.1,      # Learning rate
    gamma: float = 0.95      # Discount factor
):
    # Q(s,a) = Q(s,a) + α * [r + γ * max Q(s',a') - Q(s,a)]
    current_q = await get_q_value(state, action)
    max_next_q = await get_max_q_value(next_state)
    
    new_q = current_q + alpha * (reward + gamma * max_next_q - current_q)
    await set_q_value(state, action, new_q)
    
    # Persist to Redis (fast) and PostgreSQL (durable)
    await redis.hset(f"qtable:{session_id}", f"{state}:{action}", new_q)
    await db.execute(
        insert(RLSession).values(
            round_id=round_id,
            step_number=step,
            state=state,
            action=action,
            reward=reward,
            q_value=new_q
        )
    )
```

### 8.2 Question Selection Algorithm

```python
async def select_next_question(
    round_id: int,
    db: AsyncSession,
    redis: Redis
) -> AptitudeQuestion:
    # 1. Get RL state
    rl_state = await build_rl_state(round_id, db)
    
    # 2. Epsilon-greedy policy
    epsilon = calculate_epsilon(rl_state.questions_answered)  # Decays from 0.3 to 0.05
    if random.random() < epsilon:
        action = random.choice(["easy", "medium", "hard"])
    else:
        action = await get_best_action(rl_state.to_tuple(), redis)
    
    # 3. Fetch question with constraints
    question = await db.execute(
        select(AptitudeQuestion)
        .where(AptitudeQuestion.difficulty == action)
        .where(AptitudeQuestion.is_active == True)
        .where(~AptitudeQuestion.id.in_(
            select(AptitudeAttempt.question_id)
            .where(AptitudeAttempt.round_id == round_id)
        ))
        .order_by(func.random())
        .limit(1)
    )
    return question.scalar_one_or_none()
```

### 8.3 RL Session Persistence

**Redis (Hot) + PostgreSQL (Cold)**:
```python
# Redis key structure
qtable:{round_id} -> Hash { "state_tuple:action": q_value }
rl_state:{round_id} -> JSON { current_state, step_count, epsilon }

# PostgreSQL tables
rl_sessions: (round_id, step, state, action, reward, q_value, created_at)
aptitude_attempts: (round_id, question_id, attempt_num, is_correct, response_time, difficulty, reward)
```

---

## 9. Coding Round - Judge0 Integration

### 9.1 Judge0 Client (`app/modules/coding/services/coding_service.py`)

```python
class Judge0Client:
    def __init__(self):
        self.base_url = settings.JUDGE0_URL
        self.headers = {
            "Content-Type": "application/json",
            "X-Auth-Token": settings.JUDGE0_API_KEY
        } if settings.JUDGE0_AUTH_MODE == "self-hosted" else {}
    
    async def create_submission(
        self,
        source_code: str,
        language_id: int,
        stdin: str = "",
        expected_output: str = "",
        cpu_time_limit: float = 2.0,
        memory_limit: int = 128000
    ) -> str:
        """Submit code, return token"""
        async with httpx.AsyncClient(timeout=settings.JUDGE0_HTTP_TIMEOUT) as client:
            response = await client.post(
                f"{self.base_url}/submissions",
                json={
                    "source_code": source_code,
                    "language_id": language_id,
                    "stdin": stdin,
                    "expected_output": expected_output,
                    "cpu_time_limit": cpu_time_limit,
                    "memory_limit": memory_limit
                },
                headers=self.headers
            )
            return response.json()["token"]
    
    async def get_submission_result(self, token: str) -> Judge0Result:
        """Poll for result"""
        async with httpx.AsyncClient(timeout=settings.JUDGE0_HTTP_TIMEOUT) as client:
            while True:
                response = await client.get(
                    f"{self.base_url}/submissions/{token}",
                    headers=self.headers,
                    params={"fields": "stdout,stderr,status,time,memory,compile_output"}
                )
                result = response.json()
                if result["status"]["id"] > 2:  # 1=In Queue, 2=Processing
                    return Judge0Result(**result)
                await asyncio.sleep(0.5)
```

### 9.2 Language Mapping

```python
# settings.JUDGE0_LANGUAGE_MAP (JSON string from env)
{
  "python": 71,      # Python 3.8.1
  "javascript": 63,  # Node.js 12.14.0
  "java": 62,        # OpenJDK 13.0.1
  "cpp": 54          # GCC 9.2.0
}
```

### 9.3 Test Case Evaluation Flow

```
┌─────────────────┐
│ SUBMIT CODE     │
└────────┬────────┘
         ▼
┌─────────────────┐     ┌─────────────────┐
│ PARSE PROBLEM   │     │ FOR EACH TEST   │
│ TEST CASES      │────►│ CASE            │
└─────────────────┘     └────────┬────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
           ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
           │ JUDGE0 SUB  │ │ JUDGE0 SUB  │ │ JUDGE0 SUB  │
           │ (stdin=tc1) │ │ (stdin=tc2) │ │ (stdin=tcN) │
           └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
                  │               │               │
                  ▼               ▼               ▼
           ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
           │ POLL RESULT │ │ POLL RESULT │ │ POLL RESULT │
           └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
                  │               │               │
                  └───────────────┼───────────────┘
                                  ▼
                    ┌─────────────────────────┐
                    │ AGGREGATE RESULTS       │
                    │ • Passed count          │
                    │ • Total time            │
                    │ • Max memory            │
                    │ • Score = passed/total  │
                    └───────────┬─────────────┘
                                ▼
                    ┌─────────────────────────┐
                    │ WEBSOCKET BROADCAST     │
                    │ Real-time updates to    │
                    │ frontend                │
                    └─────────────────────────┘
```

### 9.4 WebSocket Real-Time Updates

```python
# app/modules/coding/routers/coding_router.py
@router.websocket("/ws/{round_id}")
async def coding_websocket(
    websocket: WebSocket,
    round_id: int,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db)
):
    await websocket.accept()
    user = await verify_ws_token(token, db)
    
    # Verify round ownership
    round = await db.get(AssessmentRound, round_id)
    if round.session.user_id != user.id:
        await websocket.close(code=4003)
        return
    
    try:
        while True:
            data = await websocket.receive_json()
            if data["type"] == "code_submit":
                # Execute in background, stream results
                asyncio.create_task(
                    execute_and_stream(websocket, round_id, data["payload"])
                )
            elif data["type"] == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        pass

async def execute_and_stream(ws: WebSocket, round_id: int, payload: dict):
    await ws.send_json({"type": "execution_started", "payload": {}})
    
    for i, test_case in enumerate(payload["test_cases"]):
        result = await judge0_client.run_test(payload["code"], test_case)
        await ws.send_json({
            "type": "test_case_result",
            "payload": {
                "test_case_index": i,
                "passed": result.passed,
                "output": result.stdout,
                "expected": test_case["expected_output"],
                "execution_time": result.time,
                "memory": result.memory
            }
        })
    
    # Final score
    score = calculate_score(results)
    await ws.send_json({
        "type": "execution_complete",
        "payload": {"final_score": score, "details": results}
    })
```

---

## 10. Interview Round - AI Voice Pipeline

### 10.1 Architecture Overview

Two distinct voice processing modes:

| Component | Legacy Mode | Retell AI Mode |
|-----------|-------------|----------------|
| **STT** | Sarvam AI | Retell (built-in) |
| **LLM** | Groq (Llama-3-70B) | Retell + Custom LLM WS |
| **TTS** | Sarvam AI | Retell (built-in) |
| **Transport** | WebSocket (custom) | WebRTC (Retell SDK) |
| **Latency** | ~800-1200ms | ~300-500ms |
| **Cost** | Pay-per-token | Pay-per-minute |

### 10.2 Legacy Mode - Detailed Flow

#### 10.2.1 WebSocket Endpoint (`app/modules/interview/routers/transcript_websocket.py`)

```python
@router.websocket("/ws/{session_id}")
async def interview_websocket(
    websocket: WebSocket,
    session_id: int,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db)
):
    await websocket.accept()
    user = await verify_ws_token(token, db)
    
    # Initialize orchestrator
    orchestrator = InterviewOrchestrator(session_id, user.id, db)
    await orchestrator.initialize()
    
    try:
        while True:
            message = await websocket.receive_json()
            await handle_ws_message(websocket, orchestrator, message)
    except WebSocketDisconnect:
        await orchestrator.cleanup()
```

#### 10.2.2 Message Handler

```python
async def handle_ws_message(ws: WebSocket, orchestrator: InterviewOrchestrator, msg: dict):
    msg_type = msg.get("type")
    payload = msg.get("payload", {})
    
    if msg_type == "start_interview":
        await orchestrator.start_interview(ws)
    
    elif msg_type == "audio_chunk":
        # 1. Accumulate audio chunks
        # 2. Send to Sarvam STT when silence detected or max duration
        transcript = await sarvam_service.speech_to_text(payload["audio_base64"])
        
        # 3. Process through answer analyzer
        analysis = await answer_analyzer.analyze(
            question_id=orchestrator.current_question_id,
            transcript=transcript,
            context=orchestrator.get_context()
        )
        
        # 4. Generate follow-up if needed
        if analysis.needs_followup:
            followup = await followup_generator.generate(
                question=orchestrator.current_question,
                answer=transcript,
                analysis=analysis,
                context=orchestrator.get_context()
            )
            await orchestrator.ask_followup(followup, ws)
        else:
            await orchestrator.move_to_next_question(ws)
    
    elif msg_type == "submit_answer":  # Text fallback
        analysis = await answer_analyzer.analyze(...)
        # ... same flow
```

#### 10.2.3 Interview Orchestrator (`app/modules/interview/services/interview_orchestrator.py`)

```python
class InterviewOrchestrator:
    def __init__(self, session_id: int, user_id: int, db: AsyncSession):
        self.session_id = session_id
        self.user_id = user_id
        self.db = db
        self.current_question_id = None
        self.question_history = []
        self.competency_scores = defaultdict(float)
        self.context = None
    
    async def initialize(self):
        # Load session, context, resume, JD
        self.session = await self.db.get(InterviewSession, self.session_id)
        self.context = await self._build_context()
        
        # Initialize RL engine for interview difficulty
        self.rl_engine = InterviewRLEngine(self.session_id, self.db)
    
    async def start_interview(self, ws: WebSocket):
        # Generate first question
        question = await self.question_planner.get_next_question(
            context=self.context,
            history=[],
            competencies=self.competency_scores
        )
        await self._send_question(ws, question)
    
    async def _send_question(self, ws: WebSocket, question: InterviewQuestion):
        self.current_question_id = question.id
        self.question_history.append(question.id)
        
        # Generate TTS audio
        audio_base64 = await sarvam_service.text_to_speech(question.text)
        
        await ws.send_json({
            "type": "question",
            "payload": {
                "question_id": question.id,
                "question_text": question.text,
                "audio_base64": audio_base64,
                "competency_tags": question.competency_tags,
                "difficulty": question.difficulty
            }
        })
```

### 10.3 Personalization Service (`app/modules/interview/services/personalization_service.py`)

```python
class PersonalizationService:
    def __init__(self, db: AsyncSession, retriever: RetrieverService):
        self.db = db
        self.retriever = retriever
    
    async def build_candidate_context(self, user_id: int, context_id: int) -> CandidateContext:
        # 1. Get resume embeddings
        resume = await self._get_latest_resume(user_id)
        resume_embedding = await self.embedding_service.get_embedding(resume.parsed_text)
        
        # 2. Get JD embedding
        context = await self.db.get(AssessmentContext, context_id)
        jd_embedding = await self.embedding_service.get_embedding(context.jd_text)
        
        # 3. Retrieve relevant knowledge from RAG
        rag_results = await self.retriever.query(
            query_text=f"{resume.parsed_text} {context.jd_text}",
            top_k=10
        )
        
        # 4. Get company historical data
        company_data = await self._get_company_data(context.company_name)
        
        return CandidateContext(
            user_id=user_id,
            resume_text=resume.parsed_text,
            resume_embedding=resume_embedding,
            jd_text=context.jd_text,
            jd_embedding=jd_embedding,
            target_role=context.target_role,
            company_name=context.company_name,
            rag_context=rag_results,
            company_historical=company_data,
            skills=resume.parsed_skills,
            projects=resume.parsed_projects
        )
```

### 10.4 Question Planner (`app/modules/interview/services/question_planner.py`)

```python
class QuestionPlanner:
    async def get_next_question(
        self,
        context: CandidateContext,
        history: List[int],
        competencies: Dict[str, float]
    ) -> InterviewQuestion:
        # 1. Determine competency to assess next
        target_competency = self._select_competency(competencies, context.target_role)
        
        # 2. Determine difficulty via RL
        difficulty = await self.rl_engine.get_next_difficulty()
        
        # 3. Generate question via Groq LLM
        prompt = self._build_generation_prompt(
            competency=target_competency,
            difficulty=difficulty,
            context=context,
            history=history
        )
        
        response = await groq_service.complete(prompt, temperature=0.7)
        question_data = parse_llm_response(response)
        
        # 4. Store and return
        question = InterviewQuestion(
            session_id=self.session_id,
            question_text=question_data["question"],
            competency_tags=question_data["competencies"],
            difficulty=difficulty,
            question_type=question_data["type"],  # "behavioral", "technical", "situational"
            generated_prompt=prompt,
            llm_response=response
        )
        self.db.add(question)
        await self.db.flush()
        
        return question
    
    def _build_generation_prompt(self, **kwargs) -> str:
        return f"""
        You are an expert technical interviewer for {kwargs['context'].company_name}.
        Role: {kwargs['context'].target_role}
        
        Candidate Background:
        - Skills: {', '.join(kwargs['context'].skills)}
        - Key Projects: {kwargs['context'].projects}
        - Resume Summary: {kwargs['context'].resume_text[:500]}...
        
        Job Description: {kwargs['context'].jd_text[:1000]}...
        
        Company Context: {kwargs['context'].company_historical}
        
        Relevant Knowledge: {kwargs['context'].rag_context}
        
        Previously Asked: {kwargs['history']}
        
        Generate a {kwargs['difficulty']} {kwargs['competency']} question.
        Focus on: {kwargs['competency']}
        
        Return JSON: {{"question": "...", "competencies": [...], "type": "...", "expected_duration": 120}}
        """
```

### 10.5 Answer Analyzer (`app/modules/interview/services/answer_analyzer.py`)

```python
class AnswerAnalyzer:
    async def analyze(
        self,
        question: InterviewQuestion,
        transcript: str,
        context: CandidateContext
    ) -> AnswerAnalysis:
        # 1. Semantic similarity with expected concepts
        expected_concepts = await self._extract_expected_concepts(question, context)
        similarity = await self._semantic_similarity(transcript, expected_concepts)
        
        # 2. Competency scoring via LLM
        prompt = f"""
        Evaluate this interview answer:
        Question: {question.question_text}
        Competency: {question.competency_tags}
        Answer: {transcript}
        Expected concepts: {expected_concepts}
        
        Score each competency 0-100. Identify strengths/weaknesses.
        Return JSON: {{"competency_scores": {{"skill": 85}}, "strengths": [...], "weaknesses": [...], "followup_needed": true, "followup_focus": "..."}}
        """
        
        llm_analysis = await groq_service.complete(prompt, temperature=0.3)
        analysis = parse_llm_response(llm_analysis)
        
        # 3. Update competency scores with exponential moving average
        for comp, score in analysis["competency_scores"].items():
            self.competency_scores[comp] = 0.7 * self.competency_scores.get(comp, 50) + 0.3 * score
        
        return AnswerAnalysis(
            competency_scores=analysis["competency_scores"],
            semantic_similarity=similarity,
            strengths=analysis["strengths"],
            weaknesses=analysis["weaknesses"],
            needs_followup=analysis["followup_needed"],
            followup_focus=analysis["followup_focus"]
        )
```

### 10.6 Retell AI Integration (`app/modules/interview/services/retell_adapter.py`)

```python
class RetellAdapter:
    def __init__(self):
        self.api_key = settings.RETELL_API_KEY
        self.agent_id = settings.RETELL_AGENT_ID
    
    async def create_web_call(self, session_id: int, user_id: int) -> str:
        """Create Retell web call, returns call_id and access token"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.retellai.com/v2/create-web-call",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "agent_id": self.agent_id,
                    "metadata": {
                        "session_id": session_id,
                        "user_id": user_id
                    }
                }
            )
            return response.json()["call_id"]
    
    async def handle_webhook(self, payload: dict) -> InterviewEvent:
        """Normalize Retell webhook to internal event format"""
        event_type = payload.get("event")
        
        if event_type == "call_started":
            return InterviewEvent(type="started", call_id=payload["call_id"])
        elif event_type == "call_ended":
            return InterviewEvent(type="ended", call_id=payload["call_id"], transcript=payload["transcript"])
        elif event_type == "transcript":
            return InterviewEvent(
                type="transcript",
                call_id=payload["call_id"],
                role=payload["role"],  # "user" or "agent"
                content=payload["content"],
                timestamp=payload["timestamp"]
            )
        # ... handle other events
```

### 10.7 LLM WebSocket for Retell (`app/modules/interview/services/retell_llm_websocket.py`)

```python
# Called by Retell Cloud via WebSocket
@router.websocket("/retell/llm/{call_id}")
async def retell_llm_websocket(websocket: WebSocket, call_id: str):
    await websocket.accept()
    
    # Retell sends: {"interaction_type": "response_required", "transcript": [...], "response_id": 1}
    # We respond: {"response_id": 1, "content": "...", "content_complete": true, "end_call": false}
    
    session_id = await get_session_id_from_call_id(call_id)
    orchestrator = InterviewOrchestrator(session_id, user_id, db)
    await orchestrator.initialize()
    
    try:
        while True:
            msg = await websocket.receive_json()
            
            if msg["interaction_type"] == "response_required":
                # Generate response using our pipeline
                transcript = msg["transcript"]
                last_user_msg = next((m for m in reversed(transcript) if m["role"] == "user"), None)
                
                if last_user_msg:
                    analysis = await orchestrator.analyze_answer(last_user_msg["content"])
                    response_text = await orchestrator.generate_response(analysis)
                else:
                    response_text = await orchestrator.get_greeting()
                
                await websocket.send_json({
                    "response_id": msg["response_id"],
                    "content": response_text,
                    "content_complete": True,
                    "end_call": False
                })
            
            elif msg["interaction_type"] == "call_ended":
                await orchestrator.finalize()
                break
    except WebSocketDisconnect:
        pass
```

---

## 11. Proctoring System Architecture

### 11.1 Basic Proctoring (Browser Events)

**Frontend Event Capture:**
```javascript
// ProctoringManager.js
class ProctoringManager {
  constructor(ws) {
    this.ws = ws;
    this.violations = [];
    this.setupListeners();
  }
  
  setupListeners() {
    // Tab visibility
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.reportEvent('tab_change', { hidden: true, timestamp: Date.now() });
      }
    });
    
    // Fullscreen
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        this.reportEvent('fullscreen_exit', { timestamp: Date.now() });
      }
    });
    
    // Face detection (using face-api.js)
    this.startFaceDetection();
    
    // Audio monitoring
    this.startAudioMonitoring();
  }
  
  reportEvent(type, data) {
    const event = {
      type,
      payload: data,
      timestamp: Date.now(),
      session_id: this.sessionId
    };
    this.ws.send(JSON.stringify(event));
    this.violations.push(event);
  }
}
```

**Backend Event Processing (`app/modules/proctoring/routers/proctoring_router.py`):**

```python
@router.post("/event")
async def log_proctoring_event(
    event: ProctoringEventCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Store event
    db_event = ProctoringEvent(
        session_id=event.session_id,
        event_type=event.type,
        event_data=event.payload,
        severity=classify_severity(event.type)
    )
    db.add(db_event)
    
    # 2. Check violation thresholds
    violation = await check_violation_thresholds(event.session_id, event.type, db)
    if violation:
        db.add(violation)
        
        # 3. Auto-terminate if critical
        if violation.severity == "critical":
            await terminate_session(event.session_id, "proctoring_violation", db)
    
    await db.commit()
    return {"status": "logged", "violation_id": violation.id if violation else None}
```

### 11.2 Advanced Proctoring (YOLOv8n + Computer Vision)

#### 11.2.1 Phone Detection Service (`app/services/phone_detection_service.py`)

```python
class PhoneDetectionService:
    def __init__(self):
        self.model = None
        self.confidence_threshold = 0.5
        self.class_names = {67: "cell phone"}  # COCO class 67
    
    def load_model(self):
        if self.model is None:
            self.model = YOLO("yolov8n.pt")  # Downloads on first run
            # Warmup
            self.model(np.zeros((640, 640, 3), dtype=np.uint8), verbose=False)
    
    def detect(self, frame: np.ndarray) -> List[Detection]:
        self.load_model()
        results = self.model(frame, verbose=False, conf=self.confidence_threshold)[0]
        
        detections = []
        for box in results.boxes:
            class_id = int(box.cls[0])
            if class_id in self.class_names:
                detections.append(Detection(
                    class_name=self.class_names[class_id],
                    confidence=float(box.conf[0]),
                    bbox=box.xyxy[0].tolist(),  # [x1, y1, x2, y2]
                    class_id=class_id
                ))
        return detections
```

#### 11.2.2 Gaze Tracking

```python
class GazeTracker:
    def __init__(self):
        self.face_mesh = mp.solutions.face_mesh.FaceMesh(
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        # Key landmarks for gaze
        self.LEFT_EYE = [362, 385, 387, 263, 373, 380]
        self.RIGHT_EYE = [33, 160, 158, 133, 153, 144]
        self.IRIS_LEFT = [474, 475, 476, 477]
        self.IRIS_RIGHT = [469, 470, 471, 472]
    
    def estimate_gaze(self, frame: np.ndarray) -> GazeResult:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb)
        
        if not results.multi_face_landmarks:
            return GazeResult(face_detected=False)
        
        landmarks = results.multi_face_landmarks[0].landmark
        h, w = frame.shape[:2]
        
        # Calculate iris center
        left_iris = np.mean([(landmarks[i].x * w, landmarks[i].y * h) for i in self.IRIS_LEFT], axis=0)
        right_iris = np.mean([(landmarks[i].x * w, landmarks[i].y * h) for i in self.IRIS_RIGHT], axis=0)
        
        # Calculate eye centers
        left_eye_center = np.mean([(landmarks[i].x * w, landmarks[i].y * h) for i in self.LEFT_EYE], axis=0)
        right_eye_center = np.mean([(landmarks[i].x * w, landmarks[i].y * h) for i in self.RIGHT_EYE], axis=0)
        
        # Gaze vector (iris relative to eye center)
        gaze_vector = (left_iris - left_eye_center + right_iris - right_eye_center) / 2
        
        # Normalize and classify
        angle = np.arctan2(gaze_vector[1], gaze_vector[0])
        return GazeResult(
            face_detected=True,
            gaze_angle=angle,
            is_looking_at_screen=abs(angle) < 0.5,  # ~30 degrees
            confidence=1.0
        )
```

#### 11.2.3 WebSocket Frame Processing (`app/modules/advanced_proctoring/routers/advanced_proctoring_router.py`)

```python
@router.websocket("/ws")
async def advanced_proctoring_ws(
    websocket: WebSocket,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db)
):
    await websocket.accept()
    user = await verify_ws_token(token, db)
    
    phone_detector = PhoneDetectionService()
    gaze_tracker = GazeTracker()
    audio_analyzer = AudioAnomalyDetector()
    
    frame_buffer = []
    last_violation_time = defaultdict(float)
    
    try:
        while True:
            msg = await websocket.receive_json()
            
            if msg["type"] == "frame":
                # Decode base64 frame
                frame_data = base64.b64decode(msg["payload"]["image_base64"])
                frame = cv2.imdecode(np.frombuffer(frame_data, np.uint8), cv2.IMREAD_COLOR)
                
                # Run detections in parallel
                phone_detections = phone_detector.detect(frame)
                gaze_result = gaze_tracker.estimate_gaze(frame)
                
                # Check for violations
                violations = []
                
                if phone_detections:
                    violations.append(ProctoringViolation(
                        type="phone_detected",
                        severity="high",
                        confidence=max(d.confidence for d in phone_detections),
                        details={"detections": [d.model_dump() for d in phone_detections]}
                    ))
                
                if not gaze_result.face_detected:
                    violations.append(ProctoringViolation(
                        type="no_face",
                        severity="medium",
                        confidence=0.9,
                        details={}
                    ))
                elif not gaze_result.is_looking_at_screen:
                    violations.append(ProctoringViolation(
                        type="gaze_away",
                        severity="low",
                        confidence=0.7,
                        details={"angle": gaze_result.gaze_angle}
                    ))
                
                # Audio analysis
                if "audio_rms" in msg["payload"]:
                    audio_violation = audio_analyzer.analyze(
                        msg["payload"]["audio_rms"],
                        msg["payload"].get("audio_spectral_centroid", 0)
                    )
                    if audio_violation:
                        violations.append(audio_violation)
                
                # Send violations to frontend
                for v in violations:
                    # Debounce: only send if > 5 seconds since last same violation
                    if time.time() - last_violation_time[v.type] > 5:
                        await websocket.send_json({
                            "type": "violation",
                            "payload": v.model_dump()
                        })
                        last_violation_time[v.type] = time.time()
                        
                        # Persist to database
                        await persist_violation(user.id, v, db)
                
                # Send status update
                await websocket.send_json({
                    "type": "status",
                    "payload": {
                        "phone_detected": len(phone_detections) > 0,
                        "face_detected": gaze_result.face_detected,
                        "looking_at_screen": gaze_result.is_looking_at_screen,
                        "timestamp": time.time()
                    }
                })
    
    except WebSocketDisconnect:
        pass
```

### 11.3 Violation Thresholds & Escalation

```python
VIOLATION_THRESHOLDS = {
    "tab_change": {"warning": 3, "terminate": 5, "window_seconds": 300},
    "fullscreen_exit": {"warning": 2, "terminate": 3, "window_seconds": 300},
    "phone_detected": {"warning": 1, "terminate": 2, "window_seconds": 60},
    "no_face": {"warning": 3, "terminate": 5, "window_seconds": 120},
    "gaze_away": {"warning": 10, "terminate": 20, "window_seconds": 300},
    "audio_anomaly": {"warning": 5, "terminate": 10, "window_seconds": 300},
    "multiple_faces": {"warning": 1, "terminate": 2, "window_seconds": 60}
}

async def check_violation_thresholds(session_id: int, event_type: str, db: AsyncSession):
    config = VIOLATION_THRESHOLDS.get(event_type)
    if not config:
        return None
    
    # Count recent violations
    cutoff = datetime.utcnow() - timedelta(seconds=config["window_seconds"])
    count = await db.scalar(
        select(func.count(ProctoringViolation.id))
        .where(ProctoringViolation.session_id == session_id)
        .where(ProctoringViolation.violation_type == event_type)
        .where(ProctoringViolation.created_at > cutoff)
    )
    
    if count >= config["terminate"]:
        return ProctoringViolation(
            session_id=session_id,
            violation_type=event_type,
            severity="critical",
            auto_terminate=True
        )
    elif count >= config["warning"]:
        return ProctoringViolation(
            session_id=session_id,
            violation_type=event_type,
            severity="high",
            auto_terminate=False
        )
    return None
```

---

## 12. Database Schema & Relationships

### 12.1 Core Entity Relationship Diagram

```
┌─────────────┐       ┌──────────────────┐       ┌─────────────────┐
│    users    │◄─────►│ student_profiles │       │ faculty_profiles│
└──────┬──────┘       └──────────────────┘       └─────────────────┘
       │
       │ 1:N
       ▼
┌─────────────────┐       ┌──────────────────┐       ┌─────────────────┐
│assessment_contexts│◄────►│assessment_sessions│◄────►│assessment_rounds│
└────────┬────────┘       └────────┬─────────┘       └────────┬────────┘
         │                         │                        │
         │                         │ 1:N                    │ 1:N
         │                         ▼                        ▼
         │                ┌─────────────────┐       ┌─────────────────┐
         │                │  aptitude_      │       │   coding_       │
         │                │  attempts       │       │   problems      │
         │                └─────────────────┘       └─────────────────┘
         │
         ▼
┌─────────────────┐       ┌──────────────────┐       ┌─────────────────┐
│ interview_      │       │ proctoring_      │       │  rl_sessions    │
│ sessions        │       │ events           │       │                 │
└─────────────────┘       └──────────────────┘       └─────────────────┘
```

### 12.2 Key Tables with Columns

#### users
```sql
id              SERIAL PK
name            VARCHAR(100)
email           VARCHAR(150) UNIQUE
password_hash   TEXT
role            VARCHAR(20) CHECK IN ('student','faculty','tpo','admin')
is_active       BOOLEAN DEFAULT TRUE
is_verified     BOOLEAN DEFAULT FALSE
created_at      TIMESTAMP DEFAULT NOW()
```

#### student_profiles
```sql
id                      SERIAL PK
user_id                 INTEGER UNIQUE FK -> users(id)
roll_number             VARCHAR(50)
department              VARCHAR(100)
cgpa                    FLOAT
graduation_year         INTEGER
backlogs_count          INTEGER
institution             VARCHAR(200)
target_role             VARCHAR(100)
skills_json             JSONB NOT NULL DEFAULT '[]'
phone_number            VARCHAR(20)
portfolio_data          JSONB DEFAULT '{}'
created_at              TIMESTAMP
updated_at              TIMESTAMP
```

#### assessment_contexts
```sql
id                      SERIAL PK
mode                    VARCHAR(50)           -- 'placement', 'practice', 'mock_drive'
purpose                 VARCHAR(100)
created_by_id           INTEGER FK -> users(id)
student_id              INTEGER FK -> users(id)
company_name            VARCHAR(200)
target_role             VARCHAR(100)
jd_text                 TEXT
availability_start      TIMESTAMP
availability_end        TIMESTAMP
policy_id               INTEGER FK -> assessment_policies(id)
status                  VARCHAR(20)           -- 'available', 'in_progress', 'completed'
created_at              TIMESTAMP
completed_at            TIMESTAMP
```

#### assessment_sessions
```sql
id                      SERIAL PK
user_id                 INTEGER FK -> users(id)
context_id              INTEGER FK -> assessment_contexts(id)
status                  VARCHAR(20) CHECK IN ('not_started','in_progress','completed','terminated','expired')
started_at              TIMESTAMP DEFAULT NOW()
expires_at              TIMESTAMP
completed_at            TIMESTAMP
total_score             FLOAT DEFAULT 0
```

#### assessment_rounds
```sql
id                      SERIAL PK
session_id              INTEGER FK -> assessment_sessions(id) ON DELETE CASCADE
round_type              VARCHAR(20) CHECK IN ('aptitude','coding','interview')
status                  VARCHAR(20) CHECK IN ('pending','active','completed','terminated','expired')
score                   FLOAT DEFAULT 0
max_questions           INTEGER DEFAULT 20
started_at              TIMESTAMP DEFAULT NOW()
expires_at              TIMESTAMP
completed_at            TIMESTAMP
```

#### aptitude_questions
```sql
id                      SERIAL PK
question_text           TEXT
option_a                TEXT
option_b                TEXT
option_c                TEXT
option_d                TEXT
correct_option          CHAR(1) CHECK IN ('A','B','C','D')
difficulty              VARCHAR(10) CHECK IN ('easy','medium','hard')
topic_id                INTEGER FK -> aptitude_topics(id)
version                 INTEGER DEFAULT 1
is_active               BOOLEAN DEFAULT TRUE
created_by              INTEGER FK -> users(id)
created_at              TIMESTAMP
```

#### rl_sessions (Q-Learning persistence)
```sql
id                      SERIAL PK
round_id                INTEGER FK -> assessment_rounds(id)
step_number             INTEGER
prev_difficulty         VARCHAR(10)
action_taken            VARCHAR(10)
reward                  FLOAT
new_difficulty          VARCHAR(10)
q_value                 FLOAT
state_representation    JSONB
created_at              TIMESTAMP DEFAULT NOW()
```

#### interview_sessions
```sql
id                      SERIAL PK
round_id                INTEGER FK -> assessment_rounds(id)
student_id              INTEGER FK -> users(id)
interviewer_id          INTEGER FK -> users(id) NULL
status                  VARCHAR(20)
voice_provider          VARCHAR(20)         -- 'legacy' or 'retell'
retell_call_id          VARCHAR(100) NULL
started_at              TIMESTAMP
completed_at            TIMESTAMP
total_duration_seconds  INTEGER
overall_score           FLOAT
competency_scores       JSONB
```

#### proctoring_events
```sql
id                      SERIAL PK
session_id              INTEGER FK -> assessment_sessions(id)
event_type              VARCHAR(50)
event_data              JSONB
severity                VARCHAR(20)         -- 'info', 'warning', 'high', 'critical'
created_at              TIMESTAMP DEFAULT NOW()
```

#### proctoring_violations
```sql
id                      SERIAL PK
session_id              INTEGER FK -> assessment_sessions(id)
violation_type          VARCHAR(50)
severity                VARCHAR(20)
confidence              FLOAT
details                 JSONB
auto_terminate          BOOLEAN DEFAULT FALSE
created_at              TIMESTAMP DEFAULT NOW()
```

#### mock_drives
```sql
id                      SERIAL PK
company_name            VARCHAR(200)
drive_date              DATE
description             TEXT
jd_text                 TEXT
eligibility_criteria    JSONB
round_config            JSONB             -- Round types, durations, policies
is_active               BOOLEAN DEFAULT TRUE
created_by              INTEGER FK -> users(id)
created_at              TIMESTAMP
```

### 12.3 Indexes for Performance

```sql
-- Critical indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_assessment_sessions_user_status ON assessment_sessions(user_id, status);
CREATE INDEX idx_assessment_rounds_session ON assessment_rounds(session_id);
CREATE INDEX idx_aptitude_attempts_round ON aptitude_attempts(round_id);
CREATE INDEX idx_rl_sessions_round ON rl_sessions(round_id);
CREATE INDEX idx_interview_sessions_round ON interview_sessions(round_id);
CREATE INDEX idx_proctoring_events_session ON proctoring_events(session_id);
CREATE INDEX idx_proctoring_violations_session ON proctoring_violations(session_id);

-- Partial index for active sessions
CREATE UNIQUE INDEX one_active_session_per_user 
ON assessment_sessions(user_id) 
WHERE status='in_progress';
```

---

## 13. API Contract Specifications

### 13.1 OpenAPI Schema (Key Endpoints)

#### Authentication
```yaml
/api/v1/auth/register:
  post:
    summary: Register new user
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required: [email, password, name, role]
            properties:
              email: {type: string, format: email}
              password: {type: string, minLength: 8}
              name: {type: string}
              role: {type: string, enum: [student, faculty]}
    responses:
      '201':
        description: User created
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserResponse'

/api/v1/auth/login:
  post:
    summary: Login
    requestBody:
      required: true
      content:
        application/x-www-form-urlencoded:
          schema:
            type: object
            required: [username, password]
            properties:
              username: {type: string}
              password: {type: string}
    responses:
      '200':
        description: Tokens
        content:
          application/json:
            schema:
              type: object
              properties:
                access_token: {type: string}
                refresh_token: {type: string}
                token_type: {type: string, enum: [bearer]}
```

#### Assessment Session
```yaml
/api/v1/session/start:
  post:
    summary: Start assessment session
    security: [{BearerAuth: []}]
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required: [context_id]
            properties:
              context_id: {type: integer}
    responses:
      '200':
        description: Session created
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SessionResponse'

/api/v1/session/{session_id}:
  get:
    summary: Get session status
    security: [{BearerAuth: []}]
    parameters:
      - name: session_id
        in: path
        required: true
        schema: {type: integer}
    responses:
      '200':
        description: Session details
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SessionDetailResponse'
```

#### Aptitude Round
```yaml
/api/v1/aptitude/start:
  post:
    summary: Start aptitude round
    security: [{BearerAuth: []}]
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required: [session_id]
            properties:
              session_id: {type: integer}
    responses:
      '200':
        description: Round started
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AptitudeRoundResponse'

/api/v1/aptitude/question:
  get:
    summary: Get next adaptive question
    security: [{BearerAuth: []}]
    parameters:
      - name: round_id
        in: query
        required: true
        schema: {type: integer}
    responses:
      '200':
        description: Question
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AptitudeQuestionResponse'

/api/v1/aptitude/submit:
  post:
    summary: Submit aptitude answer
    security: [{BearerAuth: []}]
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required: [round_id, question_id, selected_option]
            properties:
              round_id: {type: integer}
              question_id: {type: integer}
              selected_option: {type: string, enum: [A, B, C, D]}
              response_time: {type: number}
    responses:
      '200':
        description: Result
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AptitudeSubmitResponse'
```

### 13.2 Pydantic Schemas (Key Models)

```python
# app/schemas/assessment.py
class SessionCreate(BaseModel):
    context_id: int

class SessionResponse(BaseModel):
    id: int
    user_id: int
    context_id: int
    status: str
    started_at: datetime
    expires_at: Optional[datetime]
    total_score: float
    
    class Config:
        from_attributes = True

class SessionDetailResponse(SessionResponse):
    context: AssessmentContextResponse
    rounds: List[AssessmentRoundResponse]

# app/schemas/aptitude.py
class AptitudeQuestionResponse(BaseModel):
    id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    difficulty: str
    topic: Optional[str]
    time_limit: int = 60

class AptitudeSubmitRequest(BaseModel):
    round_id: int
    question_id: int
    selected_option: Literal['A', 'B', 'C', 'D']
    response_time: float = Field(ge=0, le=300)

class AptitudeSubmitResponse(BaseModel):
    is_correct: bool
    correct_option: str
    reward: float
    next_difficulty: str
    score_so_far: float
    questions_remaining: int
    round_complete: bool

# app/schemas/interview.py
class InterviewQuestionResponse(BaseModel):
    id: int
    question_text: str
    competency_tags: List[str]
    difficulty: str
    question_type: str
    audio_base64: Optional[str]
    expected_duration: int

class InterviewAnalysisResponse(BaseModel):
    overall_score: float
    competency_scores: Dict[str, float]
    strengths: List[str]
    weaknesses: List[str]
    transcript: List[TranscriptEntry]
    recommendations: List[str]
```

---

## 14. Real-Time Communication Protocols

### 14.1 WebSocket Connection Lifecycle

```
CLIENT                                          SERVER
  │                                               │
  ├──── WebSocket Upgrade (with token) ─────────►│
  │                                               │
  │◄──── 101 Switching Protocols ────────────────┤
  │                                               │
  ├──── {type: "ping"} ─────────────────────────►│
  │                                               │
  │◄──── {type: "pong"} ─────────────────────────┤
  │                                               │
  ├──── {type: "audio_chunk", payload: {...}} ──►│
  │                                               │
  │◄──── {type: "question", payload: {...}} ─────┤
  │                                               │
  ├──── {type: "audio_chunk", payload: {...}} ──►│
  │                                               │
  │◄──── {type: "followup", payload: {...}} ─────┤
  │                                               │
  │         ... (continues) ...                   │
  │                                               │
  ├──── {type: "complete"} ─────────────────────►│
  │                                               │
  │◄──── {type: "complete", payload: {report}} ──┤
  │                                               │
  │◄──── Close (1000) ───────────────────────────┤
```

### 14.2 Message Envelope Format

```json
{
  "type": "message_type",
  "payload": { },
  "timestamp": 1700000000000,
  "sequence": 42,
  "correlation_id": "uuid-for-request-response"
}
```

### 14.3 Heartbeat & Reconnection

```python
# Server-side heartbeat
async def heartbeat_monitor(websocket: WebSocket, interval: int = 30):
    while True:
        try:
            await asyncio.sleep(interval)
            await websocket.send_json({"type": "ping", "timestamp": time.time()})
        except Exception:
            break

# Client-side reconnection with exponential backoff
const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 16000, 30000];

class ResilientWebSocket {
  constructor(url, protocols) {
    this.url = url;
    this.protocols = protocols;
    this.attempt = 0;
    this.connect();
  }
  
  connect() {
    this.ws = new WebSocket(this.url, this.protocols);
    this.ws.onopen = () => { this.attempt = 0; this.onOpen?.(); };
    this.ws.onmessage = (e) => this.onMessage?.(JSON.parse(e.data));
    this.ws.onclose = () => this.scheduleReconnect();
    this.ws.onerror = (e) => this.onError?.(e);
  }
  
  scheduleReconnect() {
    if (this.attempt < RECONNECT_DELAYS.length) {
      setTimeout(() => { this.attempt++; this.connect(); }, RECONNECT_DELAYS[this.attempt]);
    } else {
      this.onMaxRetriesReached?.();
    }
  }
}
```

### 14.4 Binary Data Handling (Audio/Video Frames)

```python
# For audio chunks - send as base64 in JSON (simpler, slightly larger)
await ws.send_json({
    "type": "audio_chunk",
    "payload": {
        "audio_base64": base64.b64encode(audio_bytes).decode(),
        "sample_rate": 16000,
        "encoding": "pcm16",
        "sequence_num": seq
    }
})

# For video frames - base64 JPEG
await ws.send_json({
    "type": "frame",
    "payload": {
        "image_base64": base64.b64encode(cv2.imencode('.jpg', frame)[1]).decode(),
        "timestamp": time.time(),
        "width": 640,
        "height": 480
    }
})

# Alternative: Binary WebSocket frames (more efficient)
await ws.send_bytes(audio_bytes)  # Requires custom protocol framing
```

---

## 15. AI/ML Pipeline Details

### 15.1 Embedding Service (`app/services/embedding_service.py`)

```python
class EmbeddingService:
    def __init__(self):
        self.model_name = "sentence-transformers/all-MiniLM-L6-v2"
        self.dimension = 384
        self._model = None
    
    def get_model(self) -> SentenceTransformer:
        if self._model is None:
            self._model = SentenceTransformer(self.model_name, device='cpu')
        return self._model
    
    def get_embedding(self, text: str) -> np.ndarray:
        model = self.get_model()
        embedding = model.encode(text, normalize_embeddings=True)
        return embedding.astype(np.float32)
    
    def get_embeddings_batch(self, texts: List[str]) -> np.ndarray:
        model = self.get_model()
        embeddings = model.encode(texts, normalize_embeddings=True, batch_size=32)
        return embeddings.astype(np.float32)
```

### 15.2 FAISS Knowledge Base (`app/services/retriever_service.py`)

```python
class RetrieverService:
    def __init__(self, embedding_service: EmbeddingService):
        self.embedding_service = embedding_service
        self.index: Optional[faiss.IndexFlatIP] = None
        self.documents: List[Document] = []
        self.index_path = "data/kb_index.faiss"
        self.docs_path = "data/kb_documents.pkl"
    
    def build_index(self, documents: List[Document]):
        """Build FAISS index from documents"""
        texts = [doc.content for doc in documents]
        embeddings = self.embedding_service.get_embeddings_batch(texts)
        
        # Normalize for cosine similarity (IndexFlatIP)
        faiss.normalize_L2(embeddings)
        
        self.index = faiss.IndexFlatIP(self.embedding_service.dimension)
        self.index.add(embeddings)
        self.documents = documents
        
        # Persist
        faiss.write_index(self.index, self.index_path)
        with open(self.docs_path, 'wb') as f:
            pickle.dump(self.documents, f)
    
    def load_index(self):
        """Load pre-built index"""
        self.index = faiss.read_index(self.index_path)
        with open(self.docs_path, 'rb') as f:
            self.documents = pickle.load(f)
    
    def query(self, query_text: str, top_k: int = 5) -> List[RetrievalResult]:
        if self.index is None:
            self.load_index()
        
        query_embedding = self.embedding_service.get_embedding(query_text)
        query_embedding = query_embedding.reshape(1, -1)
        faiss.normalize_L2(query_embedding)
        
        scores, indices = self.index.search(query_embedding, top_k)
        
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx != -1:
                results.append(RetrievalResult(
                    document=self.documents[idx],
                    score=float(score)
                ))
        return results
```

### 15.3 RAG Pipeline for Interview Context

```
┌─────────────────┐
│  USER QUERY     │
│  (Resume + JD)  │
└────────┬────────┘
         ▼
┌─────────────────┐     ┌─────────────────┐
│  EMBEDDING      │────►│  FAISS INDEX    │
│  (384-dim)      │     │  (Cosine Sim)   │
└─────────────────┘     └────────┬────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │  TOP-K RETRIEVAL        │
                    │  (k=10 default)         │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  CONTEXT ASSEMBLY       │
                    │  • Resume sections      │
                    │  • JD requirements      │
                    │  • Company knowledge    │
                    │  • Technical concepts   │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  LLM PROMPT INJECTION   │
                    │  (System + User prompt) │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  GROQ LLM GENERATION    │
                    │  (Llama-3-70B)          │
                    └─────────────────────────┘
```

### 15.4 Resume Parsing Pipeline

```python
# app/services/resume_service.py
class ResumeService:
    def __init__(self):
        self.embedding_service = EmbeddingService()
    
    def extract_text(self, file_path: str) -> str:
        """Extract text from PDF using PyMuPDF"""
        doc = fitz.open(file_path)
        text = ""
        for page in doc:
            text += page.get_text()
        doc.close()
        return text
    
    def parse_resume(self, text: str) -> ParsedResume:
        """Use LLM to extract structured data"""
        prompt = f"""
        Parse this resume into structured JSON:
        
        {text[:8000]}
        
        Return JSON:
        {{
            "skills": ["Python", "React", "PostgreSQL", ...],
            "projects": [
                {{"name": "...", "description": "...", "tech_stack": [...], "duration": "..."}}
            ],
            "experience": [
                {{"company": "...", "role": "...", "duration": "...", "description": "..."}}
            ],
            "education": [
                {{"degree": "...", "institution": "...", "year": ..., "cgpa": ...}}
            ],
            "summary": "..."
        }}
        """
        
        response = groq_service.complete(prompt, temperature=0.1, response_format={"type": "json_object"})
        return ParsedResume(**json.loads(response))
    
    def create_embeddings(self, parsed: ParsedResume) -> ResumeEmbeddings:
        """Create embeddings for semantic search"""
        skill_text = " ".join(parsed.skills)
        project_texts = [f"{p['name']}: {p['description']}" for p in parsed.projects]
        
        return ResumeEmbeddings(
            skills_embedding=self.embedding_service.get_embedding(skill_text),
            project_embeddings=[self.embedding_service.get_embedding(t) for t in project_texts],
            full_text_embedding=self.embedding_service.get_embedding(text)
        )
```

---

## 16. Deployment Architecture

### 16.1 Production Deployment Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              PRODUCTION ENVIRONMENT                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐                 │
│  │   NGINX      │────►│   FASTAPI    │────►│  POSTGRESQL  │                 │
│  │  (Reverse    │     │  (Gunicorn   │     │  (Primary +  │                 │
│  │   Proxy,     │     │   + Uvicorn  │     │   Replica)   │                 │
│  │   SSL,       │     │   Workers)   │     │              │                 │
│  │   Rate Limit)│     │              │     │              │                 │
│  └──────────────┘     └──────┬───────┘     └──────────────┘                 │
│                             │                                               │
│              ┌──────────────┼──────────────┐                               │
│              ▼              ▼              ▼                               │
│       ┌────────────┐ ┌────────────┐ ┌────────────┐                         │
│       │   REDIS    │ │   FAISS    │ │  JUDGE0 CE │                         │
│       │  (Cluster) │ │  (Volume)  │ │  (K8s/GCE) │                         │
│       └────────────┘ └────────────┘ └────────────┘                         │
│              │              │              │                               │
│              ▼              ▼              ▼                               │
│       ┌─────────────────────────────────────────┐                          │
│       │         EXTERNAL AI SERVICES             │                          │
│       │  • Groq API (LLM)                       │                          │
│       │  • Sarvam AI (STT/TTS)                  │                          │
│       │  • Retell AI (Voice - Optional)         │                          │
│       │  • YOLOv8n Model (Local GPU)            │                          │
│       └─────────────────────────────────────────┘                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 16.2 Docker Compose (Development)

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: ai_placement_platform
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  judge0:
    image: judge0/compute-engine:v1.13.1
    environment:
      - POSTGRES_HOST=postgres
      - POSTGRES_DB=judge0
      - POSTGRES_USER=judge0
      - POSTGRES_PASSWORD=judge0
    depends_on:
      - postgres
    ports:
      - "2358:2358"

  backend:
    build: .
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    volumes:
      - .:/app
      - ./uploads:/app/uploads
      - ./logs:/app/logs
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@postgres/ai_placement_platform
      - REDIS_URL=redis://redis:6379
      - JUDGE0_URL=http://judge0:2358
      - SKIP_HEAVY_STARTUP=true
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      judge0:
        condition: service_started
    env_file:
      - .env

volumes:
  postgres_data:
  redis_data:
```

### 16.3 Kubernetes Deployment (Production)

```yaml
# k8s/backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ai-placement-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ai-placement-backend
  template:
    metadata:
      labels:
        app: ai-placement-backend
    spec:
      containers:
      - name: backend
        image: your-registry/ai-placement-backend:v1.0.0
        ports:
        - containerPort: 8000
        envFrom:
        - secretRef:
            name: ai-placement-secrets
        - configMapRef:
            name: ai-placement-config
        resources:
          requests:
            memory: "1Gi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 10
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: ai-placement-backend
spec:
  selector:
    app: ai-placement-backend
  ports:
  - port: 8000
    targetPort: 8000
  type: ClusterIP
```

### 16.4 GPU Node for YOLO (Advanced Proctoring)

```yaml
# k8s/gpu-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: proctoring-gpu-worker
spec:
  replicas: 2
  selector:
    matchLabels:
      app: proctoring-gpu
  template:
    spec:
      containers:
      - name: proctoring
        image: your-registry/ai-placement-proctoring:v1.0.0
        resources:
          limits:
            nvidia.com/gpu: 1
            memory: "4Gi"
            cpu: "2000m"
          requests:
            nvidia.com/gpu: 1
            memory: "2Gi"
            cpu: "1000m"
        env:
        - name: CUDA_VISIBLE_DEVICES
          value: "0"
      nodeSelector:
        accelerator: nvidia-tesla-t4
      tolerations:
      - key: nvidia.com/gpu
        operator: Exists
        effect: NoSchedule
```

---

## 17. Security Considerations

### 17.1 Authentication Security

| Measure | Implementation |
|---------|----------------|
| **Password Hashing** | bcrypt with cost factor 12 |
| **JWT Signing** | HS256 with 32+ char secret |
| **Token Expiry** | Access: 120 min, Refresh: 30 days |
| **Token Storage** | HttpOnly Secure cookies (production) / localStorage (dev) |
| **Refresh Rotation** | New refresh token on each use, old revoked |
| **Rate Limiting** | 100 req/min per IP (middleware) |

### 17.2 Data Protection

```python
# Encryption at rest for sensitive fields
from cryptography.fernet import Fernet

class EncryptedField:
    def __init__(self, key: bytes):
        self.cipher = Fernet(key)
    
    def encrypt(self, value: str) -> str:
        return self.cipher.encrypt(value.encode()).decode()
    
    def decrypt(self, value: str) -> str:
        return self.cipher.decrypt(value.encode()).decode()

# Usage in models
class UserResumes(Base):
    # ...
    file_path = Column(Text)  # Encrypted in application layer
    parsed_skills = Column(JSONB)  # Not encrypted (needed for search)
```

### 17.3 Input Validation

```python
# Pydantic validation on all inputs
class CodeSubmitRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=50000)
    language: Literal['python', 'javascript', 'java', 'cpp']
    problem_id: int = Field(..., gt=0)
    
    @field_validator('code')
    @classmethod
    def validate_code(cls, v: str) -> str:
        # Basic sanitization
        forbidden = ['import os', 'import subprocess', '__import__', 'eval(', 'exec(']
        for f in forbidden:
            if f in v:
                raise ValueError(f"Forbidden pattern: {f}")
        return v
```

### 17.4 CORS Configuration

```python
# app/middleware/cors.py
def add_cors_middleware(app: FastAPI):
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,  # Exact origins, no wildcards in prod
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
        max_age=3600
    )
```

### 17.5 WebSocket Security

```python
# Token verification for WebSocket connections
async def verify_ws_token(token: str, db: AsyncSession) -> User:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(401, "Invalid token type")
        user = await db.get(User, payload["sub"])
        if not user or not user.is_active:
            raise HTTPException(401, "User not found or inactive")
        return user
    except JWTError:
        raise HTTPException(401, "Invalid token")
```

---

## 18. Performance Optimization

### 18.1 Database Optimization

| Technique | Implementation |
|-----------|----------------|
| **Connection Pooling** | SQLAlchemy async pool (5+10) |
| **Prepared Statements** | SQLAlchemy compiled cache |
| **Indexes** | On all FKs, status columns, query patterns |
| **Partial Indexes** | `one_active_session_per_user` |
| **JSONB Queries** | GIN indexes on `skills_json`, `portfolio_data` |
| **Read Replicas** | Route SELECT to replica (future) |

### 18.2 Caching Strategy

```python
# Redis caching layers
CACHE_TTL = {
    "user_profile": 300,           # 5 min
    "assessment_context": 600,     # 10 min
    "question_bank": 3600,         # 1 hour
    "rag_query": 1800,             # 30 min
    "company_data": 3600,          # 1 hour
}

async def get_cached(key: str, factory: Callable, ttl: int = 300):
    cached = await redis.get(key)
    if cached:
        return json.loads(cached)
    
    value = await factory()
    await redis.setex(key, ttl, json.dumps(value, default=str))
    return value

# Usage
user_profile = await get_cached(
    f"profile:{user_id}",
    lambda: fetch_profile_from_db(user_id),
    CACHE_TTL["user_profile"]
)
```

### 18.3 Async Processing

```python
# Background tasks for non-critical operations
from fastapi import BackgroundTasks

@router.post("/session/{session_id}/complete")
async def complete_session(
    session_id: int,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # ... complete session logic ...
    
    # Offload heavy operations
    background_tasks.add_task(generate_final_report, session_id, db)
    background_tasks.add_task(update_competency_scores, session_id, db)
    background_tasks.add_task(send_completion_email, user.email, session_id)
    
    return {"status": "completed"}

# Celery for heavier async (future)
# @celery_app.task
# def generate_final_report(session_id: int):
#     ...
```

### 18.4 Model Inference Optimization

```python
# YOLOv8n optimization
class PhoneDetectionService:
    def __init__(self):
        self.model = None
        self.half_precision = True  # FP16 inference
    
    def load_model(self):
        if self.model is None:
            self.model = YOLO("yolov8n.pt")
            if self.half_precision:
                self.model.model.half()  # Convert to FP16
            # TensorRT export for production (optional)
            # self.model.export(format="engine", device=0, half=True)
    
    def detect(self, frame: np.ndarray) -> List[Detection]:
        # Resize for faster inference
        input_size = 320  # Instead of 640
        frame_resized = cv2.resize(frame, (input_size, input_size))
        
        results = self.model(
            frame_resized, 
            verbose=False, 
            conf=0.5,
            iou=0.45,
            max_det=10,
            classes=[67]  # Only cell phone class
        )
        # Scale bboxes back to original frame size
        scale_x = frame.shape[1] / input_size
        scale_y = frame.shape[0] / input_size
        # ...
```

### 18.5 Load Testing Benchmarks

| Endpoint | Concurrent Users | Avg Latency | P99 Latency | Throughput |
|----------|------------------|-------------|-------------|------------|
| `/health` | 1000 | 2ms | 5ms | 5000 req/s |
| `/auth/login` | 200 | 150ms | 300ms | 130 req/s |
| `/aptitude/question` | 100 | 80ms | 200ms | 125 req/s |
| `/coding/submit` (sync) | 50 | 2.5s | 5s | 20 req/s |
| `/interview/ws` | 100 | N/A | N/A | 100 concurrent |
| `/proctoring/ws` | 200 | 50ms | 150ms | 200 concurrent |

---

## Appendix A: Configuration Reference

### Complete `.env` Template

```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Auth
SECRET_KEY=your-32-char-min-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=120

# CORS
ALLOWED_ORIGINS=["https://your-frontend.com","https://admin.your-frontend.com"]

# AI Services
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxx
SARVAM_API_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx

# Redis
REDIS_URL=redis://localhost:6379

# Retell AI (Optional)
RETELL_API_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
RETELL_AGENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
RETELL_LLM_WEBSOCKET_URL=wss://your-backend.com/api/v1/interview/retell/llm/{call_id}
INTERVIEW_VOICE_PROVIDER=legacy

# Judge0
JUDGE0_URL=http://judge0:2358
JUDGE0_API_KEY=
JUDGE0_HTTP_TIMEOUT=30
JUDGE0_AUTH_MODE=self-hosted
JUDGE0_LANGUAGE_MAP={"python":71,"javascript":63,"java":62,"cpp":54}

# Development
SKIP_HEAVY_STARTUP=false
```

---

## Appendix B: API Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `AUTH_001` | 401 | Invalid credentials |
| `AUTH_002` | 401 | Token expired |
| `AUTH_003` | 401 | Token invalid |
| `AUTH_004` | 403 | Insufficient permissions |
| `SESSION_001` | 409 | Active session exists |
| `SESSION_002` | 404 | Session not found |
| `SESSION_003` | 400 | Session expired |
| `ROUND_001` | 400 | Round not active |
| `ROUND_002` | 404 | Question not found |
| `PROCTOR_001` | 403 | Session terminated (violation) |
| `PROCTOR_002` | 400 | Invalid event type |
| `INTERVIEW_001` | 400 | Voice provider unavailable |
| `INTERVIEW_002` | 503 | LLM service error |
| `CODING_001` | 503 | Judge0 unavailable |
| `CODING_002` | 400 | Compilation error |
| `VALIDATION_001` | 422 | Request validation failed |

---

## Appendix C: Glossary

| Term | Definition |
|------|------------|
| **Assessment Context** | Configuration container defining assessment type, company, JD, policy |
| **Assessment Session** | A candidate's attempt at an assessment context |
| **Assessment Round** | Individual component (aptitude/coding/interview) within a session |
| **RL State** | Discretized representation of candidate performance for Q-learning |
| **Q-Table** | State-action value function for adaptive difficulty selection |
| **RAG** | Retrieval-Augmented Generation - combining retrieval with LLM generation |
| **FAISS** | Facebook AI Similarity Search - vector similarity search library |
| **Judge0** | Open-source code execution engine for competitive programming |
| **YOLOv8n** | You Only Look Once v8 nano - real-time object detection model |
| **WebRTC** | Web Real-Time Communication - peer-to-peer audio/video in browser |
| **Retell AI** | Managed conversational voice AI platform |

---

*Document Version: 1.0*  
*Last Updated: 2026*  
*Project: AI Placement Platform v8n*  
*Classification: Internal - Technical Specification*