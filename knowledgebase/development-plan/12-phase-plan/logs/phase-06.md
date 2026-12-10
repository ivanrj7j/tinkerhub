# Phase 06 log — Workload suggestion and shift confirmation

## Work completed

- Cross-referenced the Phase 06 plan, domain rules, data model, UI flow, prior migrations, and Phase 05 future-shift correction before and during development. Rechecked the **Done when** criteria after implementation.
- Wrote backend workload tests first and saw the expected missing-function failure. Added a deterministic FastAPI `POST /workload/recommend` endpoint. It accepts pseudonymous Nurse/admission IDs, task category and estimated minutes, and optional historical category aggregates. It keeps an admission's work together, uses current task estimates as a cold start, factors historical category effort/delay/cover into estimated load when present, and returns current/recommended totals and plain-language reasons. It makes no assignment write and does not score individual staff.
- Wrote frontend assignment tests first and saw the expected missing-module failure. A later future-shift selection test also failed before the implementation. Added Admin review at `/admin` with current and draft estimated loads side by side, per-bed owner overrides, an explicit confirmation button, and current/future shift selection. The demo has a deliberately imbalanced fictional 9/3 split and two fictional historical-shift aggregates; its confirmation is local to that screen and never touches Supabase. The signed-in Admin path reads authorized shift, occupancy, staff, tasks, and past-shift task/cover aggregates. Only pseudonymous IDs and workload aggregates are sent to FastAPI; names and bed labels stay in the frontend.
- Added migration `202612100005_shift_assignment_review.sql`. It stores proposed and confirmed plans, proposer/confirmer, and timestamps under RLS. An Admin-only proposal RPC saves the suggestion without changing ownership. An Admin-only confirmation RPC checks complete occupied-bed coverage and active Nurse shift membership, then updates shift bed responsibility and pending/delayed task owners atomically. Pending recurring tasks with no shift are attached if due within the confirmed shift window. Every changed task gets an `ASSIGNED` event with previous and new shift/owner. Existing completed tasks are not rewritten. A second confirmation of the same review is rejected.
- Added optional repeatable fictional history seed with two closed shifts, discharged admissions, category effort, delayed tasks, and cover-request context. These admissions have no active bed placement, so their history is not shown on the live bed board. No invitation or email is sent.
- Added read-only SQL verification for RLS, RPC grants, and plan validation. Updated root, frontend, backend, and Supabase setup notes and linked this log from the phase index.

## Files changed

- Backend: `backend/main.py`, `backend/workload.py`, new `backend/test_workload.py`, and `backend/README.md`.
- Frontend: `frontend/src/App.tsx`, `frontend/src/index.css`, new `frontend/src/assignment/assignment.ts`, `assignment.test.ts`, `loadAssignment.ts`, `AssignmentReview.tsx`, and later `frontend/src/auth/passwordAuth.ts` and `passwordAuth.test.ts`, plus `frontend/package.json` and `frontend/README.md`.
- Supabase: new `supabase/migrations/202612100005_shift_assignment_review.sql`, `supabase/seed_phase06_history.sql`, `supabase/verify_phase06.sql`, and later `supabase/setup_phase06_real_accounts.sql`, plus updated `supabase/README.md`.
- Documentation: root `README.md`, phase index, and this log.

## Verification performed

- Frontend `npm.cmd run test:unit`: **18 passed** (3 new assignment tests). New tests were run red before feature code.
- Frontend `npm.cmd run build`: **passed**. Vite reported its non-blocking bundle size warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed** (all new workload tests). New tests were run red before feature code.
- Backend `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**.
- `git -c safe.directory=D:/Projects/tinkerhub diff --check`: **passed** with Windows line-ending notices only.
- Supabase migration, seed, and SQL verification have **not** been run against the owner's project from this workspace. There is no connected Supabase SQL tool or local Postgres client. The Admin RPC and database persistence need the owner-run SQL checks below.
- Rendered desktop/mobile Admin routes were **not** visually inspected. A local preview attempt found frontend/backend processes already using ports 5173/8000; the browser action did not execute. The owner then asked that I not use their computer, so no further UI automation was attempted. Owner observations are requested below.

## Try Phase 06 yourself

1. In the **fictional Supabase project's SQL Editor**, run these repository files in order, using their contents as separate queries:

   1. `supabase/migrations/202612100005_shift_assignment_review.sql`
   2. `supabase/seed_phase06_history.sql` (optional but recommended for signed-in historical context)
   3. `supabase/verify_phase06.sql`

   Migrations 001–004 must already be applied. Expect **Success. No rows returned** for the migration and seed; verification should also finish without an exception or data changes. The seed is repeatable and sends no email. If any query fails, send its exact error before retrying or using the Admin confirmation button.

2. From the repository root in PowerShell, run the automated checks:

   ```powershell
   cd frontend
   npm.cmd run test:unit
   npm.cmd run build
   cd ..\backend
   uv --cache-dir ..\.uv-cache run python -m unittest discover
   uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py
   ```

   Expect **21 frontend tests**, a successful frontend build, **4 backend tests**, and a silent successful backend compile. The Vite bundle warning does not fail the build.

3. In one PowerShell terminal start the backend, and in another start the frontend:

   ```powershell
   cd backend
   uv --cache-dir ..\.uv-cache run uvicorn main:app --reload --log-level debug --host 127.0.0.1 --port 8000
   ```

   ```powershell
   cd frontend
   npm.cmd run dev
   ```

   Expect FastAPI at `http://localhost:8000/health` (`{"status":"ok"}`) and Vite at `http://localhost:5173`. If processes already occupy those ports, use the existing instances if they reload current code. The frontend's `VITE_API_BASE_URL` defaults to `http://localhost:8000`.

4. Open `http://localhost:5173/demo`, choose **Admin**, then open **Admin**. Click **Suggest workload split**. Expect 12 fictional occupied beds, Nurse A carrying 9 in the current plan and Nurse B carrying 3, a smaller suggested estimated-minute spread, and a plain-language explanation. Change the draft owner for one bed. Expect only the draft totals to change; the current column stays as it was. Click **Confirm shift assignments**. Expect a demo-only success message and a confirmation time. Reloading this fictional review resets it; Supabase and the ward task board are not changed by demo confirmation. Check the layout at desktop and a narrow mobile width for readable columns and usable owner selectors.

5. If an **existing signed-in Admin** account and a current or future shift with participating Nurse profiles are already available, open `/admin`, select that shift, suggest, edit one owner, and confirm. Before confirmation, refresh the Ward view and expect no ownership change. After confirmation, refresh Ward and expect pending/delayed task owners for the shift to match the confirmed bed plan. A pending recurring task that previously had no shift should now have the confirmed shift and Nurse owner when its due time falls in that shift's window; its task history should have an `ASSIGNED` event. The Admin page should show the confirmation time after refresh. A single participating Nurse can review/confirm but cannot demonstrate balancing between staff. **Do not send a new invitation or sign-in email solely to perform this check.**

## Owner action and remaining checks

- **2026-12-11 — Owner observation:** The Phase 06 migration, fictional history seed, and verification SQL all ran successfully in Supabase SQL Editor. This confirms the database setup and the verification script's assertions. The API response, rendered Admin review, and signed-in confirmation still need observation.
- **2026-12-11 — Owner API observation and follow-up:** An initial `/docs` screenshot showed only `/health` while an older process occupied port 8000. The owner later reached `POST /workload/recommend` and shared Swagger's one-Nurse/one-admission example response. I sent two identical four-admission HTTP requests to the live API on port 8000: both returned the same plan, reducing estimated load spread from 70 to 0 minutes, with 35 minutes per Nurse. A separate request with historical category aggregates returned the history-based explanation and adjusted a 10-minute Vitals task to 26 estimated minutes. This verifies the running endpoint and repeatability; it does not verify the signed-in Admin database confirmation.
- **2026-12-11 — Owner copy direction and update:** The owner asked that the demo and application stop displaying “fictional” and read like an actual app. Removed that word from all frontend source strings and the API's recommendation basis, replaced forward-looking demo copy with ward-workspace language, and kept the short **Demo mode** indicator and local-save messages so local data is not confused with live records. No new feature unit tests were needed for this copy change; the existing backend basis assertion was updated. Frontend **18 tests/build**, backend **4 tests/compile**, and `git diff --check` all passed. A live API request returned the revised “current tasks and shift history” basis. Browser appearance remains for the owner to observe; no UI automation was used.
- **2026-12-11 — Signed-in setup request:** The owner asked for a SQL setup with a real Admin account and a second Nurse, and then requested UI signup to avoid invitation email. Added `/signup` with email/password Auth signup, default password sign-in at `/signin`, and an explicit optional email-link mode for older invited accounts. New feature tests first failed on the missing helper and route, then passed. The helper reports when Supabase still requires email confirmation; the no-email route requires that setting to be disabled in this fictional project before signup. Added `setup_phase06_real_accounts.sql` with three blank email fields for existing Admin, Nurse A, and Nurse B Auth identities. It provisions roles/ward access, a current shift, and pending ward tasks without sending email or resetting prior task state. Updated the access knowledgebase and setup READMEs. The owner has not yet run this new SQL script or tested signup and signed-in confirmation.
- **2026-12-11 — Follow-up verification:** After signup and SQL setup changes, frontend `npm.cmd run test:unit` passed **21 tests** and `npm.cmd run build` passed; backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests** and `compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed with line-ending notices. The new SQL setup was reviewed against the schema but cannot be executed locally because this workspace has no connected Supabase SQL tool or local Postgres client. Its actual run and the browser signup/confirmation path remain owner checks. No UI automation was used.
- If you can, share a desktop and narrow-screen observation of the fictional Admin review after Suggest, including whether an owner edit changes only the draft and whether Confirm behaves as described.
- A signed-in Admin confirmation and rendered browser layout remain unverified until an existing Admin session and shift with Nurse membership are available. No additional invitation is requested. The history uses stored task estimates because the schema does not record observed task duration; delay and cover counts are contextual category adjustments.
- Confirmation updates this browser's view after saving; realtime propagation to other open clients is Phase 07. The recommendation is a coordination estimate, not a clinical staffing determination.
- Owner results, screenshots, errors, and fixes will be appended here with their date as required by `AGENTS.md`.

## Signed-in setup added after initial Phase 06 delivery

1. In the fictional Supabase project, check **Authentication → Providers → Email**. To create test accounts without email, disable **Confirm email** and allow new signups before using `/signup`. Supabase controls whether signup sends a confirmation message; the frontend cannot override that setting. Restore the desired signup/confirmation settings after creating the accounts. Do not change these settings in a real hospital project.
2. Keep the existing Nurse A Auth account. If its browser session is still active, open a separate private browser window to preserve it. At `http://localhost:5173/signup`, create a separate Admin account with a password, then use **Sign out to create another account** and create Nurse B. Expect an account-created message for each. Do not use real patient information. If the screen says confirmation is required, stop and inspect the Supabase Email setting; the account may already have been created but cannot sign in yet. No invitation call is made by this page.
3. Open `supabase/setup_phase06_real_accounts.sql` in SQL Editor. Fill `admin_email`, `nurse_a_email`, and `nurse_b_email` with the three distinct Auth account addresses there, then run it. Keep the personalized copy out of Git. Expect a notice with one shift ID, the occupied-bed count, and new assignment/task counts; on a repeat run the new task count should be **0** while existing tasks remain unchanged. If the script reports a missing or unconfirmed Auth account, resolve that before retrying. It does not create sign-in accounts or send email.
4. Sign in at `/signin` as Admin using the password, open `/admin`, and choose **Suggest workload split**. Expect both Nurses in the current comparison. Change a draft owner and confirm; only then should task owners update. Sign out and use Nurse B's password to open My Tasks. The existing Nurse A can reuse its current session. Refresh the Ward view and confirm that pending tasks and the latest assignment review reflect the confirmed owners. Report the result or exact error; no browser automation will be used.

## Owner observation and access follow-up — 2026-12-11

- **Owner observation:** The Admin screenshot shows one participating Nurse, 37 occupied beds, and a 419-minute estimated load assigned entirely to Demo Staff. Current and suggested spread are both 0 minutes because there is only one participant. The recommendation cannot split the work until a second Nurse belongs to the selected shift. The owner has not reported running `supabase/setup_phase06_real_accounts.sql` or confirming a two-Nurse assignment.
- **Security change:** Demo Admin now opens `/demo/admin`; signed-in Admin remains at `/admin`. Demo and staff Ward, tasks, doctor, and handover views have similarly separate URLs. Signed-in users cannot revisit `/signin` or `/signup`; a new signed-in account without an active profile goes to `/access-pending` and can sign out there before another signup. This replaces the earlier instruction above to use the signup page's **Sign out to create another account** button.
- **Verification:** The new access tests failed first, then the completed frontend suite passed **23 tests** and built successfully. Backend suite passed **4 tests** and syntax compilation passed. Browser route behavior remains owner-observed only, in line with the owner's no-computer-use request. Manual commands and expected redirects are in the [Phase 03 security follow-up](phase-03.md#security-follow-up--2026-12-11). No new invitation, signup, or SQL action is required for the access check.

## Staff onboarding extension before Phase 07 — 2026-12-11

### Work completed

- Cross-referenced the Phase 03/06/07 nodes, account and ward access rules, staff/shift data model, and Admin UI flow before implementation. Added [the onboarding prerequisite](../phase-06-staff-onboarding.md) to the 12-phase plan and rechecked its **Done when** criteria after implementation.
- Wrote frontend feature tests first. The initial run failed because signup omitted the name and the roster helper did not exist; a later route test failed because `/admin/staff` was blocked; an existing-Nurse shift test failed before that helper existed. Implemented name normalization and Supabase Auth signup metadata, a full-hospital Admin roster mapper, approval input validation, and eligible shift filtering. Demo Nurse A/B names remain local fixtures.
- Added `/admin/staff` for signed-in Admins only. It reads all staff profiles in the Admin's hospital, wards, current/planned shift membership, and pending requests. The Admin can approve a pending Nurse or Doctor for one ward, optionally adding a Nurse to a shift, or add an existing authorized Nurse to a shift. Adding shift membership does **not** transfer beds or task owners; the Phase 06 assignment confirmation remains the separate step.
- Added a full-name field to `/signup` and a pending request form on `/access-pending` for existing or newly signed-up accounts. Signup tries to save the request after Auth returns a session; the pending page can submit/correct it if that request was not saved. New accounts cannot choose their role or ward.
- Added migration `202612110006_staff_onboarding.sql`: RLS-scoped pending request reads and security-definer request/approval functions with actor, hospital, ward, role, and shift checks. Direct browser writes to staff/access/shift tables are still denied. Added follow-up migration `202612110007_staff_onboarding_followup.sql` because 006 was already applied in the owner's project during this work: it replaces a `min(uuid)` call that PostgreSQL may not support and adds the restricted existing-Nurse shift RPC. Added a read-only `verify_phase06_onboarding.sql`. No SQL file sends email or includes real account data.
- Updated root, frontend, and Supabase setup notes; technical access/data/UI knowledgebase; and the Phase 06/07 plan links. Existing Admin bootstrap remains the controlled SQL process. This signup workflow is limited to the current single-hospital project; multi-hospital enrollment and existing-staff edits are outside this extension.

### Files added or changed

- Frontend: `frontend/src/App.tsx`, `frontend/src/auth/access.ts`, `access.test.ts`, `passwordAuth.ts`, `passwordAuth.test.ts`, `frontend/src/staff/onboarding.ts`, `onboarding.test.ts`, `StaffManagement.tsx`, `frontend/src/index.css`, `frontend/package.json`, `frontend/README.md`.
- Supabase: new `supabase/migrations/202612110006_staff_onboarding.sql`, `202612110007_staff_onboarding_followup.sql`, `supabase/verify_phase06_onboarding.sql`; updated `supabase/README.md`.
- Documentation: root `README.md`, `knowledgebase/development-plan/12-phase-plan/README.md`, new `phase-06-staff-onboarding.md`, Phase 06/07 nodes, access/data/UI knowledgebase, and this log.

### Verification and limits

- Frontend `npm.cmd run test:unit`: **27 passed**. New feature tests were observed failing before the relevant implementations. `npm.cmd run build`: **passed**; Vite emitted its existing non-blocking bundle-size warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed**. `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**. No backend feature changed and no new backend unit test was needed.
- `git -c safe.directory=D:/Projects/tinkerhub diff --check`: **passed** (Windows line-ending notices only).
- SQL is verified by the read-only catalog assertions and owner browser flow below, rather than unit tests; this workspace has no Postgres/Supabase SQL connector. The agent did not automate the owner's browser. Rendered desktop/mobile roster layout, live RLS behavior, and approval/shift RPCs remain unverified until owner observation.
- **Owner report during this work:** Migration 006 ran, but the first verification attempt failed with `Onboarding RPCs require SECURITY DEFINER and an empty search_path`. The check assumed PostgreSQL stored the empty setting as `search_path=`; PostgreSQL can serialize it with quotes. The verifier now normalizes those quotes. Do not rerun 006 in the already migrated project.
- **2026-12-11 — Owner observation:** Migration 007 and the corrected verification both ran successfully in Supabase SQL Editor. This confirms the schema/RPC installation and the verifier's RLS, grants, and function-setting assertions. The owner has not yet reported a rendered roster, request approval, or shift join; those live behaviors remain unverified by observation.

### Try the onboarding extension

1. In the **fictional Supabase project's SQL Editor**, run `supabase/migrations/202612110007_staff_onboarding_followup.sql`, then `supabase/verify_phase06_onboarding.sql`. Migration 006 already ran in this project. Expect **Success. No rows returned** for both. Neither sends email. If either fails, report the exact error before using approval controls.
2. From the repository root in PowerShell, run these checks:

   ```powershell
   cd frontend
   npm.cmd run test:unit
   npm.cmd run build
   cd ..\backend
   uv --cache-dir ..\.uv-cache run python -m unittest discover
   uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py
   ```

   Expect **27 frontend tests**, a successful frontend build, **4 backend tests**, and a silent backend compile. No Python package build exists yet.
3. Start the frontend with `cd frontend` and `npm.cmd run dev`. Sign in with the **existing Admin** account and open `/admin/staff`. Expect a hospital-wide roster, including Nurses who are not on the shift selected at `/admin`, plus a pending request count. On a narrow screen, each roster/request should remain readable and approval controls usable. No new invitation is required for this roster check.
4. If an existing Nurse profile has ward access but is missing from a current/planned shift, use **Add to shift** on that Nurse's roster row. Expect their shift count to increase after refresh. Open `/admin`, choose the matching shift, and expect the Nurse to appear as a participant. Bed/task owners should stay unchanged until you confirm a workload proposal.
5. For a full new-account check, use an **already pending Auth account** if one exists. Otherwise, only if email/password signups are enabled with **Confirm email** disabled in this fictional project, create one new test account at `/signup` in a separate private window; enter a name, email, and password. Expect `/access-pending` with the saved request or a form to submit it. Signing up alone should not open `/ward`. In the existing Admin session, refresh `/admin/staff`, choose Nurse, ward, and an optional current/planned shift, then **Approve access**. Expect the pending count to fall and the Nurse to appear in the roster. In the new account's window click **Check access again**; expect the Nurse workspace. Do not send an invitation or sign-in email solely for this check.

### Owner action for the next work

- **Supabase setup is complete:** the owner reported success for migration 007 and the corrected verification. No further SQL or invitation is required for the roster check.
- A browser observation of `/admin/staff` and, if an existing pending account is available, one approval/refresh flow will confirm the live integration. No screenshot is required unless the roster or approval layout is unclear. Phase 07 can then use the participating Nurse accounts for cover requests.

### Owner roster observation and follow-up — 2026-12-11

- **Owner observation:** Screenshots of `/admin/staff` show five hospital staff (four active Nurses and one active Admin), zero pending requests, and the existing-shift selector. The owner added Big Nurse to a shift; the UI reported success and Big Nurse's current/planned shift count rose from two to three. This verifies the roster rendering and one existing-Nurse shift join in the owner's browser. It does not verify a new-account approval or a two-Nurse assignment confirmation.
- **Owner question:** The owner expected to choose a date and time to assign a shift and found the success message unclear. The dropdown had been selecting an existing shift by start time only. It was not a shift-creation form, and joining a shift did not assign bed/task ownership.
- **Follow-up change during Phase 07:** The roster and Admin review selectors now show each existing shift's start and end date/time. The Staff page explains membership versus ownership; the success message links directly to the selected shift's assignment review. A feature test for the shift window label and review link failed before implementation and passed afterward. Creating a new shift remains a later Admin workflow, and the owner has not yet observed the revised page.
## Owner shift creation follow-up — 2026-12-11

- **Owner report:** The Admin sees no selectable shifts and needs to set a shift's date, time, and duration. The earlier Staff page only joined an existing shift; that left the empty-shift state without a creation action.
- **Follow-up:** After Phase 8 and 9, the Admin `/admin` page now includes a create-shift form with ward, start time, duration, and participating Nurses, backed by migration 010. It opens the new shift in the workload review; ownership still changes only on confirmation. The implementation and remaining owner SQL/visual checks are recorded in [Admin shift scheduling](admin-shift-scheduling.md).
