# Phase 08 — Doctor communication

## Changes

- Added Nurse request controls to authorized bed detail, a Doctor pending queue at `/doctor`, separate Nurse outcome controls, and attributed event history. Queue cards show bed, fictional catalog item, requester, request time, response, and outcome. Doctor actions are approve, reject, coming now, and send junior resident. Response and outcome buttons ask for confirmation. A response does not mark administration.
- Added `supabase/migrations/202612110009_medication_communication.sql` with role- and ward-checked RPCs for the three transitions, row locks, a one-pending-item index, and Realtime publication. Direct browser writes stay denied. Added read-only `supabase/verify_phase08.sql`.
- Added `frontend/src/medication/medication.ts`, `medication.test.ts`, `loadMedication.ts`, `MedicationWorkspace.tsx`; changed `App.tsx`, `WardBoard.tsx`, CSS, test script, and READMEs. No new dependency, secret, or FastAPI behavior.
- The earlier fresh roster seed already includes two fictional catalog items and four pending requests. They remain informational communication examples, never prescriptions or safety decisions.

## Verification

- Wrote two feature tests first; they failed on the missing module. After implementation, `npm.cmd run test:unit` passed **32 tests** across all frontend features and `npm.cmd run build` passed with Vite's non-blocking bundle warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests**. `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed.
- `git diff --check` passed. SQL migration and its verifier could not run here: no connected project SQL tool or local Postgres. The complete live request → reply → outcome flow, Realtime behavior, and rendered desktop/mobile layout remain unverified. No browser automation was used at the owner's direction.

## Try Phase 08

1. In the **fictional Supabase project SQL Editor**, after migration 008, run `supabase/migrations/202612110009_medication_communication.sql`, then `supabase/verify_phase08.sql`. Expect success and two publication table names from the verifier. If the fresh roster seed has not run, run it first for fictional catalog and request data; all ten Auth accounts must exist.
2. From repository root on Windows PowerShell, run `cd frontend`, `npm.cmd run test:unit`, `npm.cmd run build`; then `cd ..\backend`, `uv --cache-dir ..\.uv-cache run python -m unittest discover`, `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`. Expect **32 frontend tests**, successful frontend build, **4 backend tests**, and silent compile.
3. Sign in as a Nurse and open an occupied bed on `/ward`. In **Medication communication**, select a fictional catalog item and send a request. Expect a Waiting for Doctor card with a REQUESTED event. If a pending request for that same bed/item already exists, choose another item or bed.
4. Sign in as a Doctor in another session, open `/doctor`, and answer that pending card. Expect it to move to responded history, with Doctor name, time, and DOCTOR_RESPONDED event. Open the bed link and expect patient identity to remain behind **Show patient details**.
5. Return to the Nurse's bed detail and choose one Nurse report. Expect its own actor/time and NURSE_REPORTED event, separate from the Doctor response. Refresh both sessions and expect the same state. Check desktop and narrow phone width; share one focused screenshot or any exact error.

## Remaining

- Owner must apply migration 009 and report the verifier/live flow result. A medication response is fictional coordination communication only. No prescribing, clinical validation, or real records are implemented.

## Owner request error and UI follow-up — 2026-12-11

- **Owner observed:** A Nurse bed-detail screenshot showed `Connection: Live`, a selected fictional catalog item, and the generic error `Request could not be saved. Refresh and try again.` after attempting **Send request**. The screenshot did not include the bed label or the database error code, so a duplicate pending request is plausible but not established as the live cause.
- **Cause found in code:** The RPC catch block accepted only `instanceof Error`. Supabase can return an error-shaped object with `message` and `code`, which fell through to the generic text. The UI also allowed choosing the same catalog item when a pending request for that admission and item was already loaded, although migration 009 has a unique pending-item constraint.
- **Fix:** `loadMedication.ts` now carries the catalog ID into request rows. `medication.ts` provides a pending-item check and extracts the Supabase message, with clear wording for unique-constraint (`23505`) and missing-RPC (`PGRST202`) errors. `MedicationWorkspace.tsx` disables **Send request** and explains an already-pending item, clears the selection after a successful send, and shows other returned database messages. CSS adds a compact explanation below the form. No SQL or backend behavior changed.
- **Test-first verification:** Two new behavior tests failed on the missing exports before implementation. After the fix, `npm.cmd run test:unit` passed **42 frontend tests** and `npm.cmd run build` passed with the existing non-blocking Vite bundle warning. Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests**; `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed.
- **Focused owner check:** Reopen the same bed and select the same item. If it already has a pending request, expect an explanatory note and a disabled Send button; choose another item or bed to send a new request. If Send still fails, the UI should now show the specific Supabase message. Share that exact text and bed label. The live cause and rendered outcome remain unverified here because the owner requested no browser automation.

## Missing request RPC response — 2026-12-11

- **Owner observed:** After the specific-error UI fix, the form reported `Medication communication is not installed. Apply migration 009 in Supabase, then retry.` This is the app's translation of Supabase `PGRST202`, meaning the request RPC was not visible to the API schema cache. It does not by itself distinguish an unapplied migration from a stale cache.
- **Repository check:** The frontend calls `request_medication_communication` with `p_admission_id` and `p_catalog_id`, matching migration 009's function signature. `supabase/verify_phase08.sql` checks all three medication RPCs, execute grants, the pending-item index, direct table writes, and Realtime publication. No connected Supabase SQL tool is available in this workspace, so the live installation cannot be read here.
- **Follow-up:** Run `supabase/verify_phase08.sql` in the same fictional Supabase project. If it reports missing functions or index, apply `supabase/migrations/202612110009_medication_communication.sql` once, then rerun the verifier. If the verifier passes but the app still reports `PGRST202`, run `NOTIFY pgrst, 'reload schema';` in SQL Editor and refresh the browser. Share the exact verifier error if it differs. Do not rerun migration 009 blindly when its objects already exist.
- **UI wording correction:** The `PGRST202` message now names both possibilities and directs the owner to the verifier. A feature test failed on the old definitive wording before the correction; its passing result is recorded with the repository checks below.
- **Repository checks after correction:** Frontend `npm.cmd run test:unit` passed **42 tests** and `npm.cmd run build` passed with the existing Vite bundle warning. Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests** and `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed (line-ending warnings only). Live Supabase installation is still unverified here.
