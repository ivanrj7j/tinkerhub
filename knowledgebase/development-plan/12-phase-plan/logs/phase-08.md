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
