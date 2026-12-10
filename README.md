# Ward Coordination

Hackathon prototype for a shared ward board, nurse task coordination, workload suggestions, and shift handover. The 12-phase delivery plan is in [the knowledgebase](knowledgebase/development-plan/12-phase-plan/README.md). The app currently includes the Phase 5 board, assigned-task list, task actions, and fictional demo framing; later feature areas still have placeholders.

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

Open `http://localhost:5173` for the frontend and `http://localhost:8000/health` for the API health response. The frontend routes `/ward` and `/tasks` show working views; `/handover` is a later-phase placeholder.

## Demo and configuration

The board shows a fictional 41-bed snapshot in guest/demo mode and authorized Supabase ward data for invited staff. Phase 5 adds Nurse Done/Delay actions and recurring tasks through a restricted Supabase RPC. The Supabase schema, seeds, and policies are in [supabase](supabase/README.md). The app has a local-only fictional demo role switcher and invited email sign-in. Put local Supabase values in the ignored `.env` files using the examples in each app. Never put service-role credentials in the frontend or commit secrets. See the [frontend](frontend/README.md) and [backend](backend/README.md) READMEs for app-specific notes.
