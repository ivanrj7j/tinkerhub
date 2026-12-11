# Phase 12 — Integration and presentation

## Changes

- Added the signed-in [demo runbook](../demo-runbook.md): exact main path, three-minute talk track, and fallback when a live step fails. Updated the old build sequence's fallback to use the current fictional accounts, not the retired role switcher.
- Hardened Doctor communication: when Realtime is Connecting or Reconnecting, writes pause and the view says why. A failed network request now clears the busy state and reports an error. Handover tolerates only a missing Phase 11 rule-event table while that migration is pending; other data errors remain visible.
- Reviewed the route and data paths. The ward loader selects bed/task/owner data without patient names or MRNs. Patient identity is requested only after an authorized bed detail action. Assignment remains a proposal until explicit Admin confirmation; medication reply and Nurse outcome remain separate.
- Changed `frontend/src/medication/medication.ts`, `medication.test.ts`, `MedicationWorkspace.tsx`, `frontend/src/handover/handover.ts`, `handover.test.ts`, `loadHandover.ts`, CSS, README, and planning docs. No dependency, FastAPI logic, or new Phase 12 feature was added.

## Verification

- Wrote two behavior tests first. The medication connection guard test failed on the missing export before implementation; the missing Phase 11 table fallback test did likewise. After fixes, frontend `npm.cmd run test:unit` passed **38 tests**, and `npm.cmd run build` passed with Vite's non-blocking bundle size warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests**; `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed (line-ending warnings only).
- Local FastAPI HTTP smoke on port 18080 returned `GET /health` **200** with `{"status":"ok"}`. A pseudonymous two-admission `POST /workload/recommend` returned **200**, assigning one admission to each Nurse, with basis `current tasks and baseline effort`.
- No connected Supabase SQL/Admin service or allowed browser automation was available. Migrations 012–013, reset, multi-role Realtime, rendered phone/tablet/desktop views, and the complete live story remain **unverified**. The runbook gives focused owner steps. This phase's live **Done when** criteria cannot be claimed yet.

## Try Phase 12

1. In the dedicated fictional Supabase SQL Editor, apply migrations 012 and 013 after 011; run `supabase/verify_phase11.sql`. Expect the Admin RPC and read-only grant checks to pass. Sign in with the already provisioned test accounts; no new invitation email is needed.
2. Follow the [demo runbook](../demo-runbook.md) from Admin reset through workload suggestion/confirmation, Nurse task update, two-Nurse emergency cover, Ward/Handover refresh, and optional fictional Doctor communication. Expect consistent task owner and status in all signed-in views. Check about 390 px phone width, tablet width, and desktop width manually; share only a focused observation or screenshot of any failure.
3. After the explicit in-app reset, run `supabase/verify_fresh_roster.sql`. Expect ten accounts, 41 beds, 21 admissions, 42 open tasks, four pending Doctor requests, and each of seven Nurses to have three beds and six tasks. If reset refuses the project, report its exact guard error; it should leave data intact.
4. From repository root on Windows PowerShell, run `cd frontend; npm.cmd run test:unit; npm.cmd run build`, then `cd ..\backend; uv --cache-dir ..\.uv-cache run python -m unittest discover; uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`. Expect **38 frontend tests**, successful build, **4 backend tests**, and silent compilation.

## Remaining

- Owner SQL and manual signed-in browser results are needed to close the live criteria. The prototype has not been piloted for clinical use. The workload result is advisory; Doctor communication does not make prescribing or safety decisions. No real patient or staff records should be used.

## Owner SQL observation — 2026-12-11

- The owner shared a Phase 11 verifier result for General Medicine Ward: zero demo offset, two templates, and zero admission overrides. This confirms the read-only verifier reached its result row after the Phase 11 RPC/grant checks. It does not verify reset, the signed-in UI, or the full two-role demo path; those checks remain open.
- A later `verify_fresh_roster.sql` run failed at the exact per-Nurse 3-bed/6-task assertion after total counts passed. Whether it followed an explicit reset is unknown. The read-only diagnostic and revised verifier are recorded in the Phase 11 log; the live reset path remains unverified.

## Owner UI report and refresh fix — 2026-12-11

- **Owner observed:** Routine UI actions repeatedly showed the full-page “Loading staff access…” state, making the app feel slow. The report did not identify a single route; it described actions generally.
- **Cause found in code:** `useIdentity` cleared the active identity and set global loading for every Supabase Auth event, including routine same-account events. It also returned a fresh identity object after each lookup, which restarted child view loaders. Separately, WardBoard set its initial loading state on every task, cover, or Realtime refresh and hid the existing board.
- **Fix:** Added `frontend/src/auth/sessionEvents.ts` and `sessionEvents.test.ts`. Same-account token refresh keeps the workspace; other same-account events revalidate in the background and preserve the identity object when its role, profile, and ward scope are unchanged. Actual account changes and sign-out still clear protected views. The route tree remounts when the identity's role or ward scope changes. WardBoard now displays initial loading only once, retains the last loaded board during background refresh, and shows a stale-data error with actions paused if refresh fails. Changed `useIdentity.ts`, `App.tsx`, `WardBoard.tsx`, `frontend/package.json`, and frontend README. No dependency, SQL, or FastAPI change.
- **Test-first verification:** The two new Auth event/reference tests failed on the missing module before implementation. After the fix, `npm.cmd run test:unit` passed **40 frontend tests** and `npm.cmd run build` passed (existing Vite bundle warning). Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests** and `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed.
- **Focused owner check:** In an existing signed-in Nurse session, open `/tasks` and use Done or Delay on an owned task, then request cover. Expect the header and task list to stay on screen; saved state should update without a full-page “Loading staff access…” screen. Repeat one Admin action at `/admin`. If a refresh fails, expect the old Ward board plus a stale-data error and paused actions. Rendered behavior remains unverified from this workspace because the owner requested no browser automation.

## Doctor communication UI follow-up — 2026-12-11

- The owner later showed a Live Nurse medication form with a generic request-save error. The Phase 8 log records the screenshot, code cause, duplicate-pending prevention, specific error display, tests, and focused owner check. The actual live database error remains unknown until the owner retries with the updated UI.
