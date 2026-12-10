# Ward Coordination API

FastAPI service for custom application logic. Supabase remains responsible for authentication, Postgres data, access policies, and realtime updates where practical.

## Run locally

```powershell
Copy-Item .env.example .env
uv sync
uv run uvicorn main:app --reload --log-level debug --host 127.0.0.1 --port 8000
```

Fill in `.env` only if/when backend features need the Supabase settings. Keep secrets out of Git.

Open `http://localhost:8000/health` for the liveness endpoint and `http://localhost:8000/docs` for the generated API page. Phase 6 adds `POST /workload/recommend`, which accepts only pseudonymous staff/admission IDs and workload aggregates. It returns a read-only deterministic proposal; Supabase handles Admin confirmation.

## Notes

- Python version: 3.12 or newer.
- Use `uv add <package>` to add Python dependencies and update the lockfile.
- Do not put Supabase service-role credentials in the frontend or commit secrets.
- CORS currently allows the Vite development origin; adjust it for deployment.

## Verification

```powershell
uv run python -m unittest discover
uv run python -m compileall -q main.py workload.py
```

The backend has workload recommendation unit tests. The compilation command is its current build-equivalent check because this service is configured with `package = false` and has no distribution build.
