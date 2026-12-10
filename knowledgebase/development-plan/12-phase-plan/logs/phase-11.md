# Phase 11 — Admin controls, alerts, and demo utilities

## Changes

- Added Admin task template editing and admission-specific pause/interval overrides under `/admin`. The SQL RPCs validate active Admin role and hospital ward scope; browser table writes remain denied. Changes apply to future recurring occurrences, preserving existing task history. Each rule edit adds an attributed, read-only Handover activity event.
- Added a shared presentation clock offset to Ward and Handover due-state calculations. Stored due and activity timestamps remain unchanged. Strong in-app alerts appear only for open emergency cover and pending overdue `CRITICAL` tasks. They deduplicate per task and have acknowledge/dismiss controls; routine changes remain quiet. No sound or offline queue was added.
- Added a typed-confirmation Admin reset for the exact ten-account fictional project. The reset RPC retains Auth accounts and staff access, rebuilds 41 beds, 21 admissions, one fresh shift, 42 Nurse tasks, and four pending fictional Doctor requests, and clears the display offset. It refuses an unexpected project or partial roster.
- Added `frontend/src/admin/demo.ts`, `demo.test.ts`, `AdminControls.tsx`, Supabase migrations 012–013, `verify_phase11.sql`, and changed Ward/Handover data loading, views, CSS, test script, and setup docs. Handover tolerates only the specific missing-table response while migration 012 is pending. No dependency or FastAPI behavior changed.

## Verification

- Wrote three feature tests before implementation; `npm.cmd run test:unit` failed because `demo.ts` was absent. After implementation, **36 frontend tests passed** and `npm.cmd run build` passed with Vite's non-blocking bundle size warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed**. `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**. `git diff --check`: **passed** (line-ending warnings).
- PL/pgSQL behavior cannot be unit-tested from this workspace without a connected Supabase SQL service. The read-only verifier checks RPC installation and grants. Migrations, reset counts, Realtime updates, and rendered controls remain unverified live. No browser automation was used at the owner's direction.

## Try Phase 11

1. In the dedicated **fictional Supabase** SQL Editor, after migration 011, run `supabase/migrations/202612110012_admin_demo_controls.sql`, then `supabase/migrations/202612110013_demo_reset.sql`, then `supabase/verify_phase11.sql`. Expect the verifier to return the ward, offset, template count, and override count without an exception. The migrations do not reset data.
2. Sign in as `testadmin1@test.com` and open `/admin`. In **Recurring rules and demo state**, edit an interval template and save. Expect a saved message. Choose an occupied bed and template, pause or set its interval, and save. Expect future occurrences to follow the rule after task completion; existing occurrences and history should remain unchanged.
3. Select `+60 min` in **Presentation clock**. Open `/ward` and `/handover` in signed-in sessions. Expect a visible demo offset label and due/overdue counts calculated 60 minutes ahead. Stored activity timestamps should remain real. Select **Real time** to clear the offset.
4. From a Nurse session, send an Emergency cover request. Expect one strong alert on the Ward view. Routine completion should not produce one. Acknowledge and dismiss the alert, then resolve the cover request; expect the underlying task/cover state to remain visible until resolution. An overdue `CRITICAL` task should also produce one strong alert.
5. When ready to discard fictional work history, type `RESET` under **Reset fictional ward** and choose the reset button. Expect the page to reload with one fresh shift. Run `supabase/verify_fresh_roster.sql` in SQL Editor; expect ten accounts, seven Nurses with three beds and six open tasks each, and four pending Doctor requests. If the exact roster guard rejects the reset, leave the dataset intact and report the exact error.
6. From repository root on Windows PowerShell, run `cd frontend; npm.cmd run test:unit; npm.cmd run build`, then `cd ..\backend; uv --cache-dir ..\.uv-cache run python -m unittest discover; uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`. Expect **36 frontend tests**, successful build, **4 backend tests**, and silent compile.

## Gaps

- Live SQL and signed-in UI results require owner execution and observation. Until then, reset reliability and rendered alert/clock behavior are unverified. A database reset discards fictional history by design.

## Owner SQL observation — 2026-12-11

- **Owner observed:** A screenshot of the `verify_phase11.sql` result shows General Medicine Ward with `demo_offset_minutes = 0`, `template_count = 2`, and `admission_rule_count = 0`. Because the script reached its result query, its preceding read-only RPC installation and grant checks completed without raising an error.
- **Agent verification:** The repository tests and build results above were run locally. I did not execute the SQL in the owner's Supabase project or inspect the signed-in UI.
- **Follow-up:** The two templates match the fresh fictional starting scenario. No admission exception has been saved yet. The Admin template/clock controls, explicit reset, `verify_fresh_roster.sql` after reset, and rendered Ward/Handover updates still need owner observation. The verifier itself does not invoke the reset.

## Owner fresh-roster verifier error — 2026-12-11

- **Owner observed:** `verify_fresh_roster.sql` raised `Nurse jobs are not distributed 3 beds and 6 tasks each`. Its earlier total-count check did not raise, so the live project had the expected total beds, active admissions/assignments, pending tasks, pending Doctor requests, and role counts at the moment of this run. The error does not identify which Nurse differs.
- **Interpretation:** This verifier asserts the untouched seed split. A confirmed workload proposal, task actions, or other changes can leave the total counts intact while changing the per-Nurse split or adding historical assignment rows. The owner has not stated whether the explicit in-app reset was run immediately before this check, so reset success or failure cannot be inferred.
- **Repository correction:** The verifier now counts only active bed assignments and pending tasks for each of the seven Nurses, including Nurses with zero work; it uses null-safe owner comparison. Added read-only `supabase/diagnose_fresh_roster.sql` to show each Nurse's active beds, all assignment rows, pending/delayed tasks, all task rows, and confirmed review count. No feature unit test was added for this read-only SQL diagnostic.
- **Next check:** Run `supabase/diagnose_fresh_roster.sql` and share its rows. If the exact fresh distribution is required, use the explicit Admin reset only after deciding to discard the current fictional work history, then rerun the revised verifier immediately. If it fails immediately after a successful reset, report that sequence and the diagnostic rows as a reset defect.
