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
- `npm.cmd run test:unit` — run the focused access, board, task-flow, and assignment unit tests on Windows.

## UI setup

Tailwind CSS v4 and shadcn/ui configuration are included. Add only the shadcn components needed by the planned screens.

## Phase 3 access

`/signin` and `/signup` are guest-only. An authenticated account without an active staff profile goes to `/access-pending`, where it can check access again or sign out. Staff routes `/ward`, `/tasks`, `/doctor`, `/admin`, and `/handover` require the correct signed-in role. `/demo` offers four local role choices; their views live under `/demo/*` and read only local data. Demo selection can retain an existing staff browser session, but a demo persona cannot open a staff URL. **Exit demo** returns to the staff view, pending page, or sign-in as appropriate. Password sign-in is the default, with an explicit email-link option for existing invited accounts. Signup creates an Auth account but grants no staff role or ward access. For the no-email Phase 6 setup, disable **Confirm email** in the fictional Supabase project's Email Auth settings first. Keep **Allow new users to sign up** enabled only while creating test accounts. Configure Authentication Site URL as `http://localhost:5173` and allow `http://localhost:5173/auth/callback` as a Redirect URL for email-link testing. Staff roles and ward access are assigned by `../supabase/setup_phase06_real_accounts.sql` or the earlier provisioning script.

The pre-Phase 7 onboarding extension asks for a full name on `/signup` and submits a pending access request after sign-in. `/access-pending` can submit or correct that request if it was not saved yet. A signed-in Admin can open `/admin/staff` to see the whole hospital roster, approve a pending Nurse or Doctor for a ward, and add either a new or existing authorized Nurse to a current/planned shift. The new account must use **Check access again** after approval. Apply `../supabase/migrations/202612110006_staff_onboarding.sql`, then `../supabase/migrations/202612110007_staff_onboarding_followup.sql`, then run `../supabase/verify_phase06_onboarding.sql`; no extra invitation is needed. If 006 already succeeded, run only 007 and verification. Bootstrap Admin setup remains SQL-only.

Run `npm.cmd run test:unit` for the focused role and route access tests.

## Phase 4 ward board

The Ward route provides a bed grid, time-batched rounds, ward counts, nurse view filter, and an operational bed panel. Demo roles see a local snapshot at `/demo/ward`. Signed-in staff with ward access load locations, active placements, task occurrences, and owners from Supabase at `/ward`. The board data query never requests patient names or MRNs. An authorized signed-in staff member can explicitly reveal patient detail inside the bed panel; demo views cannot.

## Phase 5 task actions

My Tasks opens to a flat action queue ordered by urgency and due time for the current Nurse. It shows pending and delayed work with Done/Delay controls; Bed grid shows the same Nurse's work by location. Ward has the ward-wide Bed grid and time-grouped Rounds, where completed or cancelled work remains visible. Delay uses one of three preset reasons. In demo mode changes remain in the browser tab while navigating between routes and after a page refresh; they never write to Supabase. For signed-in staff the actions use the `act_on_task` Supabase RPC from the Phase 5 migration; the app refreshes after a saved action. The recurring B03 demo task creates one next occurrence when completed. The shared board still omits patient identifiers.

## Phase 6 workload review

Choose **Admin** at `/demo` to open `/demo/admin`. With the backend running at `VITE_API_BASE_URL` (default `http://localhost:8000`), **Suggest workload split** compares the imbalanced local current plan with a deterministic recommendation. Edit a draft owner, then confirm the local review in this screen only. No demo persona queries or mutates Supabase. A signed-in Admin sees available current/future shifts at `/admin` and the Supabase-backed review after migration 005. The proposal is saved separately; the confirmed plan updates shift and task ownership through the trusted RPC. No direct patient identifiers are sent to the backend.

For a signed-in Phase 6 check without new invitations, create separate Admin and second Nurse accounts at `/signup` with passwords after disabling email confirmation in the fictional project. If the original Nurse is still signed in, use a separate private browser window for signup to preserve that session. After creating an account, use **Sign out** on `/access-pending` before creating another. Keep the original Nurse account, then fill the three blank email fields in `../supabase/setup_phase06_real_accounts.sql` and run it in SQL Editor. Sign in as Admin with a password and confirm the shift; the new Nurse uses its password. This setup script does not create Auth users or reset tasks after a repeat run.
