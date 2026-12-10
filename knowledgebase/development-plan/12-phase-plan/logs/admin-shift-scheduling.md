# Admin shift scheduling follow-up

## Owner request

After Phase 8 and Phase 9, the owner reported **No shifts** in Admin and asked for a date, time, and duration selector before assignment. The earlier staff workflow could only join existing shifts. This follow-up creates them.

## Changes

- Added `frontend/src/assignment/shiftSchedule.ts`, `shiftSchedule.test.ts`, and `ShiftScheduler.tsx` to `/admin`. The Admin chooses ward, local start date/time, duration of 0.5–24 hours, and participating Nurses. The form displays the end time after creation and selects the new shift for workload review.
- Added `supabase/migrations/202612110010_shift_scheduling.sql` and read-only `supabase/verify_shift_scheduling.sql`. The authenticated RPC checks active Admin hospital role, ward scope, active Nurse access, unique participants, duration, and no overlapping current/planned shift. Ward row locking serializes same-ward creation. Creating a shift adds membership only; bed and task ownership still require a proposal and explicit Admin confirmation.
- The migration also adds a ward-scoped shift transition RPC. On the next signed-in Ward, Handover, Staff, or Admin load, it advances planned shifts to active at their start and closes elapsed shifts. This is load-triggered, not a background scheduler. Until migration 010 is installed, the existing routes tolerate only the specific missing-RPC response so Phase 8 and 9 remain usable.
- Updated frontend CSS, README, Supabase setup, and phase index. No new dependency or FastAPI behavior.

## Verification

- Wrote two shift-window feature tests first; they failed on the missing module. Added a shift-sync response test first; it failed on the missing module, then passed. The full frontend suite later passed **32 tests** and build passed. Backend **4 tests** and syntax compilation passed. `git diff --check` passed.
- The SQL RPC and verifier cannot run from this workspace, and rendered Admin/Staff views were not inspected because the owner requested no computer/browser automation. Owner SQL and UI results are needed.

## Try shift scheduling

1. In the fictional Supabase SQL Editor, after migration 009, run `supabase/migrations/202612110010_shift_scheduling.sql`, then `supabase/verify_shift_scheduling.sql`. Expect success. Run the fresh roster seed before creating an additional shift if the public dataset is still empty; the seed itself creates one current shift.
2. Sign in as the Admin and open `/admin`. Expect **Create a ward shift** even if there are no existing shifts. Choose a ward, date/time, duration, and at least one active Nurse, then create. Expect the selected shift and its start/end time to appear in review. Overlapping shifts or unapproved Nurses should give a clear error.
3. Choose **Suggest workload split**, review/edit the plan, and **Confirm shift assignments**. Expect bed responsibility and pending task owners to update only after confirmation. At `/admin/staff`, expect the new shift in each participating Nurse's membership. A future shift may have no tasks yet due in its window; the proposal still covers occupied beds.
4. From repository root on Windows PowerShell, run `cd frontend`, `npm.cmd run test:unit`, `npm.cmd run build`; then `cd ..\backend`, `uv --cache-dir ..\.uv-cache run python -m unittest discover`, `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`. Expect **32 frontend tests**, successful build, **4 backend tests**, silent compile. Check Admin desktop/tablet and narrow screen layout manually.

## Remaining

- Migration and verifier outcomes are recorded in the follow-up sections below. Admin shift review and assignment confirmation still need an owner UI observation.

## Owner observation and follow-up — 2026-12-11

- **Owner observed:** The Admin shift form returned only “Shift could not be created.” The staff roster screenshot shows four active Nurses (Adela, Ariana, Kanye, Lindsay) and one active Admin, all with zero current or planned shifts. An earlier form screenshot showed only Lindsay, but the later roster establishes that four Nurses were approved. No successful shift creation has been observed.
- **Fix:** The form now displays the actual Supabase error message, including a specific migration 010 instruction for a missing RPC. `verify_shift_scheduling.sql` now returns each ward's active Nurse and current/planned shift counts after its privilege checks.
- **Test-first check:** The new error-display unit test failed because `shiftCreationError` did not exist, then passed after implementation. The live RPC and rendered Admin view remain unverified because this workspace has no Supabase admin connection and the owner asked us not to automate their browser.
- **Owner step:** Apply migration 010 if it has not been applied, then run `supabase/verify_shift_scheduling.sql` in the SQL Editor. Expect the ward row to show four active Nurses and zero current/planned shifts before creation. Reload `/admin`, select the intended Nurses, and create a shift. If it still fails, share the exact new error text. Creating a shift establishes membership; it does not seed beds, admissions, or tasks.
- **Follow-up repository checks:** Frontend `npm.cmd run test:unit` passed **33 tests** and `npm.cmd run build` passed. Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests** and `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed (line-ending warnings only).

## Missing shift RPC observed — 2026-12-11

- **Owner observed:** The improved Admin form now says “Shift scheduling is not installed. Apply migration 010 in Supabase, then try again.” Seven Nurses (Nurse One through Nurse Seven) are available in the participant list, and Nurse Five was selected. This confirms that the frontend can see seven active ward Nurses; it does not by itself verify the task, bed, or Doctor seed counts.
- **Interpretation:** The browser received the missing-RPC response (`PGRST202`). Migration 010 is the likely missing setup step, though a stale PostgREST schema cache can produce the same response. The live database has not been inspected from this workspace.
- **Owner step:** In the same Supabase project, run `supabase/verify_shift_scheduling.sql`. If it reports the function missing, run `supabase/migrations/202612110010_shift_scheduling.sql` once, then rerun the verifier. If the verifier passes while the app still reports `PGRST202`, run `notify pgrst, 'reload schema';` in SQL Editor and refresh `/admin`. Expect shift creation to succeed for an available window and the selected Nurses to appear in its membership. Share the SQL error or the new form error if the result differs.

## Direct table grants found by verifier — 2026-12-11

- **Owner observed:** Migration 010 succeeded, but `verify_shift_scheduling.sql` raised `Direct shift table writes must remain denied`. The owner also ran `NOTIFY pgrst, 'reload schema';`. No post-migration shift creation result was reported yet.
- **Cause:** Supabase's default table privileges can grant direct writes to `authenticated` and `anon`. RLS still restricts ordinary row writes, but the verifier intentionally requires the shift tables to be read-only at the grant layer. The verifier was checking a real privilege state, not whether migration 010 created its functions.
- **Fix:** Added `supabase/migrations/202612110011_shift_read_only_grants.sql`. It revokes all direct table privileges on `shifts` and `shift_staff` from `PUBLIC`, `anon`, and `authenticated`, then grants `SELECT` back to `authenticated`. The security-definer scheduling and shift-membership RPCs remain the write path. Expanded the verifier to check read grants and deny all direct non-read privileges for both client roles.
- **Owner steps:** Run migration 011 once in the same Supabase SQL Editor, then rerun `supabase/verify_shift_scheduling.sql`. Expect one ward row with seven active Nurses and its current/planned shift count. Refresh `/admin` and try the shift again. If the fresh seed already made an active shift, use that shift or select a non-overlapping time. Share any new error text.
- **Verification limit:** This is a database grant/setup correction, so no feature unit test was added. SQL execution and the signed-in UI result require owner verification; no Supabase admin connection is available here.
- **Repository checks after fix:** Frontend `npm.cmd run test:unit` passed **33 tests**; `npm.cmd run build` passed. Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests**; `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed. Live results were pending at the time of this check; see the next owner report.

## Shift grant verifier succeeded — 2026-12-11

- **Owner observed:** `verify_shift_scheduling.sql` completed and returned General Medicine Ward with **7 active Nurses with ward access** and **1 current or planned shift**. This is live evidence that the scheduling RPC and expected grants passed the verifier after the owner's SQL steps. The screenshot does not distinguish a seeded shift from a newly created shift, or establish bed and task assignments.
- **Next owner check:** Refresh `/admin` and use the existing shift shown in the review. Expect its time window and participating Nurse count. If the fresh roster seed was applied, run `supabase/verify_fresh_roster.sql` to check the ten accounts and their work rows. Review a workload proposal before confirming; do not create another overlapping shift. Report the exact error or a focused screenshot if the review still says no shift or cannot load assignments.
