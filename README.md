# Cyber4All System

AI-powered, context-aware cybersecurity decision support system. It gives users preventive and detective security guidance at the moment risk shows up during everyday digital activities.

- **Frontend:** React 19 + Vite + Tailwind CSS v4 (dark mode, mobile responsive), Recharts, lucide-react (`frontend/`)
- **Backend:** FastAPI + SQLAlchemy 2 (`src/`)
- **Database:** PostgreSQL via `DB_URL` (e.g. Neon). If `DB_URL` is not set, it falls back to a local SQLite file
- **AI layer:** OpenAI or Ollama, with a built-in rule-based coach when neither is configured
- **Threat intel:** VirusTotal (optional) and Have I Been Pwned Pwned Passwords (k-anonymity, no key needed)

## Core modules

| Module | Where |
| --- | --- |
| Security Posture Profiler: a 13-question assessment across 5 categories, with a score, risk level and recommendations | `src/services/posture.py`, `/posture` |
| Context-Aware Intervention Engine: just-in-time warnings personalised by posture and behaviour | `src/services/interventions.py`, `/interventions` |
| AI Threat Analysis Engine: URL analyzer, phishing detector, password analyzer, download and Wi-Fi checks | `src/services/*.py`, `/url`, `/phishing`, `/password`, `/context` |
| Behavioral Learning Module: learns from how users respond to warnings and adjusts the intervention threshold and tone | `src/services/behavior.py`, `/insights` |
| Security Assistant: AI chat coach that gets the user's posture profile as context | `src/services/ai.py`, `/assistant` |
| Risk Dashboard: overall risk built from posture, exposure and behaviour | `src/routers/dashboard.py`, `/` |

### How adaptive interventions work
Each analysis produces a risk score from 0 to 100. If the score is at or above the user's **adaptive threshold**, an intervention is raised:
- The default threshold is 30. It drops by 10 for users whose posture is high or critical risk, and by another 5 for users who often click "Proceed anyway".
- The tone becomes **firm** for users who often accept risk, and **brief** for users who consistently follow advice.
- Messages are personalised from posture answers. For example, a weak-password alert for someone who reuses passwords mentions the reuse risk.

## Setup

Prerequisites: Python 3.11+ and Node 20+.

```bash
# Backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env   # then fill in DB_URL, JWT_SECRET, and optionally OPENAI_API / VIRUSTOTAL_API_KEY

# Frontend
cd frontend && npm install
```

## Run (development)

```bash
# Terminal 1: API on :8000 (tables are created automatically on startup)
.venv/bin/uvicorn src.main:app --reload --port 8000

# Terminal 2: UI on :5173 (proxies /api to :8000)
cd frontend && npm run dev
```

Open http://localhost:5173. Interactive API docs are at http://localhost:8000/docs.

## Run (single server / production)

```bash
cd frontend && npm run build && cd ..
.venv/bin/uvicorn src.main:app --host 0.0.0.0 --port 8000
```

FastAPI serves the built SPA from `frontend/dist` at http://localhost:8000.

## Environment variables

See `.env.example`. Key variables:

| Variable | Purpose |
| --- | --- |
| `DB_URL` | PostgreSQL connection string. Falls back to SQLite if empty |
| `JWT_SECRET` | Signing key for auth tokens. Set it so sessions survive restarts |
| `OPENAI_API` / `OPENAI_MODEL` | Enables OpenAI for chat and AI scan explanations |
| `OLLAMA_URL` / `OLLAMA_MODEL` | Local LLM alternative to OpenAI |
| `VIRUSTOTAL_API_KEY` | Adds VirusTotal reputation to URL analysis |
| `CORS_ORIGINS` | Allowed dev origins, comma separated |

## Privacy notes
- Passwords sent to the analyzer are never stored or logged. Only the length is recorded. Breach checks send only the first 5 characters of the SHA-1 hash to HIBP.
- Account passwords are hashed with bcrypt.

## API overview
`POST /api/auth/register|login`, `GET /api/auth/me` ·
`GET /api/posture/questions`, `POST|GET /api/posture/assessments`, `GET /api/posture/latest` ·
`POST /api/analyze/{url|email|password|download|wifi}`, `GET /api/analyze/history` ·
`GET /api/interventions`, `POST /api/interventions/{id}/respond` ·
`GET /api/insights` · `GET|POST|DELETE /api/chat` · `GET /api/dashboard` · `GET /api/health`
