# Ward Coordination

Hackathon prototype for a shared ward board, nurse task coordination, workload suggestions, and shift handover. The 12-phase delivery plan is in [the knowledgebase](knowledgebase/development-plan/12-phase-plan/README.md). The app currently includes the ward board, assigned-task list, task actions, and Phase 6 workload assignment review; later feature areas still have placeholders.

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

Open `http://localhost:5173` for the frontend and `http://localhost:8000/health` for the API health response. Sign in for staff routes such as `/ward` and `/tasks`, or choose a local role at `/demo`. Demo Admin opens `/demo/admin` for Phase 6 assignment review. `/handover` is a later-phase placeholder.

## Demo and configuration

The board shows a local 41-bed snapshot on `/demo/*` routes and authorized Supabase ward data on signed-in staff routes. Phase 5 adds Nurse Done/Delay actions and recurring tasks through a restricted Supabase RPC. Phase 6 adds a read-only FastAPI recommendation and an Admin-only Supabase confirmation RPC. The Supabase schema, seeds, and policies are in [supabase](supabase/README.md). The app supports a local demo role switcher, email/password signup and sign-in, and an optional email-link sign-in. The Phase 6 signed-in setup uses [a repeatable SQL script](supabase/setup_phase06_real_accounts.sql) after the three Auth accounts exist. Put local Supabase values in the ignored `.env` files using the examples in each app. Never put service-role credentials in the frontend or commit secrets. See the [frontend](frontend/README.md) and [backend](backend/README.md) READMEs for app-specific notes.

The [staff onboarding extension](knowledgebase/development-plan/12-phase-plan/phase-06-staff-onboarding.md) adds name capture, pending requests, and an Admin hospital roster before Phase 7 cover work. Apply Supabase migration 006 before using `/admin/staff`; the existing Admin account is still bootstrapped by SQL.
