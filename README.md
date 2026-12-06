# AI Placement Platform - Multi-Round Assessment System

A comprehensive AI-driven assessment platform for placement preparation featuring adaptive aptitude testing, coding challenges, and AI-powered interview rounds with real-time proctoring.

## Overview

The AI Placement Platform is a FastAPI-based backend system designed to conduct multi-round assessments for student placement preparation. It supports three core assessment types:

- **Aptitude Round** - Adaptive difficulty questions using Reinforcement Learning (Q-Learning)
- **Coding Round** - Real-time code evaluation via Judge0 integration
- **Interview Round** - AI-driven voice interviews with contextual follow-up generation

## Key Features

### Assessment Rounds
| Round Type | Description | Key Technologies |
|------------|-------------|------------------|
| **Aptitude** | MCQ questions with RL-driven difficulty adaptation | Q-Learning, PostgreSQL, Redis |
| **Coding** | Programming problems with test case evaluation | Judge0 CE, FastAPI WebSockets |
| **Interview** | Voice-based AI interviewer with personalized questions | Groq LLM, Sarvam TTS/STT, Retell AI (optional) |

### Proctoring & Security
- **Basic Proctoring**: Tab switching, fullscreen exit, face detection
- **Advanced Proctoring**: YOLOv8n phone detection, gaze tracking, audio anomaly detection
- **Session Management**: JWT authentication, refresh tokens, role-based access control

### AI & Personalization
- **Resume Parsing**: PDF extraction with skill/project identification
- **RAG Pipeline**: FAISS + sentence-transformers for knowledge retrieval
- **Interview Personalization**: Context-aware question generation based on resume, JD, and company data
- **Competency Tracking**: Real-time skill assessment and competency mapping

### Additional Features
- **Mock Drives**: Company-specific practice simulations with historical data
- **Practice Mode**: Independent practice sessions for aptitude/coding
- **Faculty Dashboard**: Analytics and assessment management for educators
- **Reporting**: Detailed candidate reports with competency breakdowns

## Architecture

```
app/
├── main.py                 # FastAPI entry point with lifespan management
├── api/v1/router.py        # API route aggregation
├── config/settings.py      # Pydantic Settings (env-driven config)
├── database/               # SQLAlchemy models & session management
├── models/                 # ORM models (User, Assessment, Interview, etc.)
├── schemas/                # Pydantic request/response schemas
├── services/               # Business logic services
│   ├── embedding_service.py    # Sentence transformers + FAISS
│   ├── retriever_service.py    # RAG knowledge base
│   ├── phone_detection_service.py  # YOLOv8n proctoring
│   ├── interview_orchestrator.py   # Interview flow management
│   └── ... 20+ other services
├── modules/                # Feature modules
│   ├── aptitude/           # RL-driven adaptive testing
│   ├── coding/             # Judge0 code evaluation
│   ├── interview/          # AI voice interviews
│   ├── proctoring/         # Basic + advanced proctoring
│   ├── advanced_proctoring/# YOLO phone/gaze detection
│   ├── session/            # Assessment session management
│   ├── practice/           # Independent practice rounds
│   ├── report/             # Candidate reporting
│   └── auth/               # JWT authentication
└── middleware/             # CORS, rate limiting, request logging
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | FastAPI (Python 3.10+) |
| **Database** | PostgreSQL (SQLAlchemy 2.0 + Alembic) |
| **Cache/Queue** | Redis |
| **Auth** | JWT (python-jose), bcrypt |
| **AI/ML** | Groq (LLM), Sarvam (STT/TTS), sentence-transformers, FAISS, YOLOv8n |
| **Code Execution** | Judge0 CE |
| **Voice (Optional)** | Retell AI WebSocket |
| **File Processing** | PyMuPDF (PDF parsing) |
| **Testing** | pytest, pytest-asyncio, httpx |

## Prerequisites

- Python 3.10+
- PostgreSQL 14+
- Redis 7+
- Judge0 CE server (for coding round)
- GPU (optional, for YOLO phone detection)

## Installation

```bash
# Clone repository
git clone <repository-url>
cd Multi-Round-Assesment-v8n

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your credentials (see Configuration section)

# Run database migrations
alembic upgrade head

# Build knowledge base index (for RAG)
python scripts/build_kb_index.py

# Seed coding questions (optional)
python scripts/seed_coding_questions.py

# Start server
uvicorn app.main:app --reload
```

## Configuration

All configuration is managed via `.env` file (see `.env.example`):

### Required Variables
```env
DATABASE_URL=postgresql://user:pass@localhost/dbname
SECRET_KEY=your-secure-random-key-min-32-chars
GROQ_API_KEY=your-groq-api-key
SARVAM_API_KEY=your-sarvam-api-key
```

### Optional Variables
```env
# Voice provider: "legacy" (Groq+Sarvam) or "retell"
INTERVIEW_VOICE_PROVIDER=legacy
RETELL_API_KEY=
RETELL_AGENT_ID=
RETELL_LLM_WEBSOCKET_URL=wss://your-domain.com/api/v1/interview/retell/llm/{call_id}

# Judge0 (Coding round)
JUDGE0_URL=http://your-judge0-server:2358
JUDGE0_API_KEY=
JUDGE0_AUTH_MODE=self-hosted

# Development
SKIP_HEAVY_STARTUP=true  # Skip model warmup for faster local dev
```

## API Endpoints

Base URL: `http://localhost:8000/api/v1`

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, returns access + refresh tokens |
| POST | `/auth/refresh` | Refresh access token |
| GET | `/auth/me` | Get current user profile |

### Assessment Sessions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/session/start` | Start new assessment session |
| GET | `/session/{session_id}` | Get session status |
| POST | `/session/{session_id}/complete` | Complete session |

### Aptitude Round
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/aptitude/start` | Start aptitude round |
| GET | `/aptitude/question` | Get next adaptive question |
| POST | `/aptitude/submit` | Submit answer |
| GET | `/aptitude/result` | Get round results |

### Coding Round
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/coding/start` | Start coding round |
| GET | `/coding/problem` | Get current problem |
| POST | `/coding/submit` | Submit code for evaluation |
| WS | `/coding/ws/{round_id}` | Real-time execution updates |

### Interview Round
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/interview/start` | Start interview session |
| WS | `/interview/ws/{session_id}` | Real-time voice transcript |
| POST | `/interview/submit-answer` | Submit answer (legacy mode) |
| GET | `/interview/report` | Get interview analysis |

### Proctoring
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/proctoring/event` | Log proctoring event |
| GET | `/proctoring/violations` | Get violations for session |
| WS | `/advanced-proctoring/ws` | Real-time phone/gaze detection |

### Practice Mode
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/practice/aptitude/start` | Start practice aptitude |
| POST | `/practice/coding/start` | Start practice coding |

### Mock Drives
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/mock-drive/list` | List available mock drives |
| POST | `/mock-drive/start` | Start mock drive session |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/report/candidate/{user_id}` | Candidate detailed report |
| GET | `/report/admin/dashboard` | Admin analytics dashboard |

## Database Schema

Key tables (see `database/complete_schema.sql` for full schema):

- **users** - Core user accounts with roles (student, faculty, tpo, admin)
- **student_profiles** - Extended profile with skills, CGPA, target role
- **assessment_contexts** - Assessment configuration (mode, company, JD, policy)
- **assessment_sessions** - Active/completed assessment sessions
- **assessment_rounds** - Individual rounds within a session
- **aptitude_questions/questions** - Question bank with difficulty/topics
- **rl_sessions** - Q-learning state for adaptive difficulty
- **interview_sessions** - Voice interview transcripts and metadata
- **proctoring_events/violations** - Security event logging
- **mock_drives** - Company-specific practice configurations

## Running Tests

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app

# Run specific module
pytest app/modules/aptitude/tests/
```

## Development Notes

### Model Warmup
On startup, the application warms up:
1. Sentence transformer embedding model
2. FAISS knowledge base index
3. YOLOv8n phone detection model

Set `SKIP_HEAVY_STARTUP=true` in `.env` to skip for faster local development.

### Voice Interview Modes
- **Legacy (Default)**: Groq LLM + Sarvam STT/TTS via WebSocket
- **Retell AI**: Managed real-time voice infrastructure (set `INTERVIEW_VOICE_PROVIDER=retell`)

### Coding Evaluation
Requires a running Judge0 CE instance. Configure `JUDGE0_URL` in `.env`. Supports Python, JavaScript, Java, C++.

## Project Structure Highlights

```
├── alembic/              # Database migrations
├── app/                  # Main application package
├── database/             # SQL schema files
├── debug/                # Debug scripts (development only)
├── scripts/              # Utility scripts (build_kb_index, seed_coding_questions)
├── uploads/              # User uploads (resumes, company docs)
├── verify/               # Verification scripts
├── .env.example          # Environment template
├── requirements.txt      # Python dependencies
└── README.md             # This file
```

## License

Internal project - AI Placement Platform v8n