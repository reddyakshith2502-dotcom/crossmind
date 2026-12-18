# CROSSMIND AI — Organizational Memory & Cross-Team Dependency Intelligence

CROSSMIND AI is an enterprise AI engineering intelligence agent powered by **Hindsight** persistent memory. It helps engineering organizations retain not only what was built, but **why technical decisions were made**, **what happened during past migrations or incidents**, **which services and teams depend on one another**, and **how newly confirmed outcomes improve future architectural guidance**.

## Core Capabilities

1. **Ask & Recall (Evidence-Backed Q&A)**
   - Natural-language retrieval across ADRs, GitHub PRs, Jira issues, Teams discussions, and incident post-mortems.
   - Structured briefings (*Historical Context*, *What Happened Previously*, *Suggested Next Step*) with explicit source citations, conflict alerts (`PR-1842` vs `TEAMS-104`), and superseded decision tracking (`ADR-008` → `ADR-019`).
2. **Permission-Aware Memory Filtering**
   - Live Role Switcher (`Alex Rivera · New Hire`, `Priya Nair · Core Payments`, `Maya Lin · Eng Lead`, `Marcus Vance · Security Architect`).
   - Enforces scope boundaries (`public_org`, `engineering`, `payments_core`, `security_restricted`) and surfaces redaction notices without leaking restricted records.
3. **Dependency Intelligence & Blast Radius Simulator**
   - Interactive cross-team service topology across 8 interconnected VelocePay microservices and 10 dependency edges.
   - Propose an API, schema, auth, or database change and trace multi-hop impact distinguishing **Verified**, **Inferred**, and **Unconfirmed** relationships, complete with required cross-team reviewers and pre-merge checks.
4. **Before vs. After Hindsight Learning Lab**
   - Live 3-step demonstration showing baseline recommendation → confirming a new production incident (`retain()`) → re-asking the same question and observing the updated recommendation side by side.
5. **Memory Bank & Trust Observability**
   - Filterable 4-category Hindsight memory explorer (`world_fact`, `experience`, `opinion_rationale`, `observation`), live artifact ingestion, answer traceability metrics, and retain/recall audit stream.

## Architecture

- **Backend (`backend/`)**: Python 3.12 + FastAPI + SQLite + Hindsight Hybrid Engine (with optional live **Hindsight Cloud** sync & **Groq** synthesis via `openai/gpt-oss-120b` / `qwen/qwen3-32b`).
- **Frontend (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 + interactive SVG topology visualization.

## Quick Start

### 1. Start the Backend (FastAPI on port 8000)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Start the Frontend (Vite on port 5173)
```powershell
cd frontend
npm run dev
```

Or run both together from the project root:
```powershell
.\start.ps1
```

### 3. Run Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Optional Hindsight Cloud & Groq Configuration

CROSSMIND works out of the box with zero external API keys. To connect live **Hindsight Cloud** and **Groq**:
- Copy `.env.example` to `.env` and fill in `HINDSIGHT_API_URL`, `HINDSIGHT_API_KEY`, and `GROQ_API_KEY`, **or**
- Click **Hindsight / Groq** in the top-right header of the web UI to configure them at runtime.
