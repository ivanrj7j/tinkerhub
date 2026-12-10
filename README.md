# Ward Coordination

Hackathon prototype for a shared ward board, nurse task coordination, workload suggestions, and shift handover. The 12-phase delivery plan is in [the knowledgebase](knowledgebase/development-plan/12-phase-plan/README.md). The current app is a Phase 1 shell with placeholder screens and fictional demo framing.

## Requirements

- Node.js and npm for the React frontend
- Python 3.12 or newer and `uv` for the FastAPI backend

## Run locally

In one terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

In another terminal:

```powershell
cd backend
Copy-Item .env.example .env
uv sync
uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open `http://localhost:5173` for the frontend and `http://localhost:8000/health` for the API health response. The frontend routes `/ward`, `/tasks`, and `/handover` are navigation placeholders at this stage.

## Demo and configuration

The demo role switcher, fictional admissions/tasks, and reset controls are planned for later phases. The Phase 2 Supabase schema and initial fictional location seed are in [supabase](supabase/README.md). Client access is intentionally blocked by RLS until reviewed role policies are added in Phase 3. Put local Supabase values in the ignored `.env` files using the examples in each app. Never put service-role credentials in the frontend or commit secrets. See the [frontend](frontend/README.md) and [backend](backend/README.md) READMEs for app-specific notes.
