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

- Owner must apply migration 010 and report the verifier result and one Admin shift creation/assignment observation. SQL validation cannot be claimed until then.

## Owner observation and follow-up — 2026-12-11

- **Owner observed:** The Admin shift form returned only “Shift could not be created.” The staff roster screenshot shows four active Nurses (Adela, Ariana, Kanye, Lindsay) and one active Admin, all with zero current or planned shifts. An earlier form screenshot showed only Lindsay, but the later roster establishes that four Nurses were approved. No successful shift creation has been observed.
- **Fix:** The form now displays the actual Supabase error message, including a specific migration 010 instruction for a missing RPC. `verify_shift_scheduling.sql` now returns each ward's active Nurse and current/planned shift counts after its privilege checks.
- **Test-first check:** The new error-display unit test failed because `shiftCreationError` did not exist, then passed after implementation. The live RPC and rendered Admin view remain unverified because this workspace has no Supabase admin connection and the owner asked us not to automate their browser.
- **Owner step:** Apply migration 010 if it has not been applied, then run `supabase/verify_shift_scheduling.sql` in the SQL Editor. Expect the ward row to show four active Nurses and zero current/planned shifts before creation. Reload `/admin`, select the intended Nurses, and create a shift. If it still fails, share the exact new error text. Creating a shift establishes membership; it does not seed beds, admissions, or tasks.
- **Follow-up repository checks:** Frontend `npm.cmd run test:unit` passed **33 tests** and `npm.cmd run build` passed. Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover` passed **4 tests** and `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py` passed. `git diff --check` passed (line-ending warnings only).
