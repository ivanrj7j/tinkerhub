# Ward Coordination Frontend

React + TypeScript responsive web app for the shared ward board, regular staff views, and mobile quick actions.

## Run locally

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in Supabase project values when the Supabase project is ready:

```powershell
Copy-Item .env.example .env
```

Do not add service-role secrets to Vite environment variables; `VITE_` variables are exposed to browser code.

## Available scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — type-check and create a production bundle.
- `npm run preview` — serve the production bundle locally.
- `npm run typecheck` — run the TypeScript compiler checks.
- `npm.cmd run test:unit` — run the focused access, board, and task-flow unit tests on Windows.

## UI setup

Tailwind CSS v4 and shadcn/ui configuration are included. Add only the shadcn components needed by the planned screens.

## Phase 3 access

The public `/ward` route uses fictional demo data. `/demo` offers four local fictional personas for presentation and never grants database access. Switching to demo preserves any existing staff session while the demo view reads only local fixture data; **Exit demo** returns to that staff view. `/signin` sends a magic link only to an existing invited Supabase account (`shouldCreateUser: false`). Configure Supabase Authentication Site URL as `http://localhost:5173` and allow `http://localhost:5173/auth/callback` as a Redirect URL for local testing. The invited account also needs a `staff_profiles` row and `ward_access`; see `../supabase/provision_invited_staff.sql`.

Run `npm.cmd run test:unit` for the focused role and route access tests.

## Phase 4 ward board

The Ward route provides a bed grid, time-batched rounds, ward counts, nurse view filter, and an operational bed panel. Guest and demo roles see a local fictional snapshot. Signed-in staff with ward access load locations, active placements, task occurrences, and owners from Supabase. The board data query never requests patient names or MRNs. An authorized signed-in staff member can explicitly reveal patient detail inside the bed panel; demo/guest views cannot.

## Phase 5 task actions

My Tasks opens to a flat action queue ordered by urgency and due time for the current Nurse. It shows pending and delayed work with Done/Delay controls; Bed grid shows the same Nurse's work by location. Ward has the ward-wide Bed grid and time-grouped Rounds, where completed or cancelled work remains visible. Delay uses one of three preset reasons. In demo mode changes remain in the browser tab while navigating between routes and after a page refresh; they never write to Supabase. For signed-in staff the actions use the `act_on_task` Supabase RPC from the Phase 5 migration; the app refreshes after a saved action. The recurring B03 demo task creates one next occurrence when completed. The shared board still omits patient identifiers.
