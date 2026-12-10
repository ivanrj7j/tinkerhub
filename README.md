# Ward Coordination

Hackathon prototype for a shared ward board, nurse task coordination, workload suggestions, cover requests, Doctor communication, and shift handover. The 12-phase delivery plan is in [the knowledgebase](knowledgebase/development-plan/12-phase-plan/README.md). The repository now includes mobile quick actions and Admin template, alert, demo-clock, and fictional reset controls; the new Phase 11 SQL migrations still need to be applied and verified in the fictional Supabase project.

The [demo runbook](knowledgebase/development-plan/12-phase-plan/demo-runbook.md) describes the signed-in presentation path and fallback. The workload result is an advisory estimate for staff review; this prototype has not been piloted for clinical use.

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

Open `http://localhost:5173` for the frontend and `http://localhost:8000/health` for the API health response. Sign in for staff routes such as `/ward`, `/tasks`, `/doctor`, `/handover`, and `/admin`.

## Data and configuration

The board shows authorized Supabase ward data on signed-in staff routes. Phase 5 adds Nurse Done/Delay actions and recurring tasks through a restricted Supabase RPC. Phase 6 adds a read-only FastAPI recommendation and an Admin-only Supabase confirmation RPC. Phase 7 adds Nurse cover requests, guarded transfer, and live ward refresh. The [Supabase setup](supabase/README.md) describes the new ten-account fictional roster, clean reset, seed, and verification. Put local Supabase values in the ignored `.env` files using the examples in each app. Never put service-role credentials in the frontend or commit secrets. See the [frontend](frontend/README.md) and [backend](backend/README.md) READMEs for app-specific notes.

The [staff onboarding extension](knowledgebase/development-plan/12-phase-plan/phase-06-staff-onboarding.md) adds name capture, pending requests, and an Admin hospital roster before Phase 7 cover work. Apply Supabase migration 006 before using `/admin/staff`; the existing Admin account is still bootstrapped by SQL.
