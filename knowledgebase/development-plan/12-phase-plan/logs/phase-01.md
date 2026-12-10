# Phase 01 log — Project foundation and app shell

## Work completed

- Used the existing Vite, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, React Router, and TanStack Query scaffold. Installed frontend dependencies and created `frontend/package-lock.json` so installs are repeatable.
- Added switchable `/ward`, `/tasks`, and `/handover` placeholder routes in `frontend/src/App.tsx`. The navigation stays visible on each route. The ward page retains the quick-info and central-board placeholders; no real bed or task data is shown yet.
- Updated `frontend/src/index.css` so the shared ward layout can use a wider screen, regular pages stay narrower, and the header/navigation wrap on small screens. Navigation has text and keyboard focus styling.
- Removed the obsolete TypeScript `baseUrl` option and made the `@/` path alias relative in `frontend/tsconfig.app.json`. This resolved the build failure with the installed TypeScript version.
- Used the existing FastAPI shell and `/health` endpoint. Installed backend dependencies, created `backend/uv.lock`, and added `backend/workload.py` as the location for the Phase 6 recommendation logic.
- Added the root `README.md` with local run commands and the demo/configuration boundary.
- Updated `AGENTS.md` with the owner handoff rule and the standing requirement to write a phase log with test instructions and expected results.

## Verification performed

- `npm.cmd run build` passed after the TypeScript configuration fix.
- Vite started and returned HTTP 200 for `/ward`, `/tasks`, and `/handover`.
- Uvicorn started and `GET /health` returned `{"status":"ok"}`.
- I could not perform a visual click-through because the browser inspection host was unavailable. The owner later supplied desktop and narrow-screen screenshots that confirm the three placeholder pages render, navigation selection changes, and the responsive layout remains readable.
- No unit tests were added: this phase provides scaffolding and navigation placeholders, with no ward feature logic to test.

## Try Phase 01 yourself

Run these commands in **PowerShell** from the repository root. Use two terminals. Node.js/npm, Python 3.12+, and `uv` must be installed.

**Terminal 1 — frontend**

```powershell
cd frontend
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

Expect the build to finish without TypeScript errors and Vite to print a local URL, normally `http://localhost:5173/`. Open that URL in a browser. The Ward page should show a header, navigation, four quick-info cards with dash values, and a central-board placeholder. Click **My Tasks**, **Ward**, and **Handover**. Each should show its own placeholder, with the navigation highlight following the selected page. Resize the browser to a phone-width window; the cards should form two columns and the header/navigation should wrap without horizontal scrolling.

**Terminal 2 — backend**

```powershell
cd backend
uv sync
uv run uvicorn main:app --host 127.0.0.1 --port 8000
```

Expect Uvicorn to report that application startup is complete. Open `http://127.0.0.1:8000/health` and expect:

```json
{"status":"ok"}
```

Stop each server with **Ctrl+C** when finished. Local `.env` files are optional for Phase 01 and should remain uncommitted.

The API has no `/` route in Phase 01. Opening `http://127.0.0.1:8000/` returns `{"detail":"Not Found"}` as expected. Use `/health` for the health check or `/docs` for the generated API page.

## Owner observations — 2026-12-10

- The owner supplied desktop screenshots of `/ward`, `/tasks`, and `/handover`. All three show their intended placeholders, and each screenshot shows the matching navigation item selected.
- The owner reported that the backend is running and returns `{"detail":"Not Found"}`. This is consistent with opening the API root `/`, which has no route. The `/health` response still needs owner confirmation if they want to check it locally; the agent previously observed `{"status":"ok"}` there.
- The owner subsequently supplied narrow-screen screenshots of `/ward`, `/tasks`, and `/handover` using browser inspection tools. The header and navigation wrap, the Ward quick-info cards form two columns, and the placeholder pages remain readable with the selected navigation state visible. No horizontal overflow is visible in the supplied captures. This closes the Phase 01 visual check.

## Owner input and next phase

- The desktop and narrow-screen screenshot checks are complete. No further Phase 01 screenshots are needed.
- Phase 02 will add the Supabase schema and seed. Local Supabase URL and anon-key fields are configured, but schema deployment needs project admin access or an owner-run migration. The exact request will be made after checking the available project access at the start of that phase. Do not send service-role secrets in chat.
