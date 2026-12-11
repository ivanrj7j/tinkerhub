# Supabase data setup

The migrations in `migrations/` are the schema and access history through Phase 7. The earlier cumulative demo seeds have been retired. Use only the fresh roster workflow below in the dedicated fictional project. Never run a reset against real records.

## Fresh roster workflow

1. Run `preview_fictional_reset.sql` in the Supabase SQL Editor. Review every Auth email and count. The reset removes **all** app Auth users and public records in this dedicated project.
2. Run `reset_fictional_project.sql` in the same project. Its guard requires the known single fictional hospital ID. It preserves schema, policies, functions, and migrations.
3. In a local PowerShell terminal, run `node scripts/provision-test-accounts.mjs --dry-run` from `frontend` to preview the ten addresses. Set `SUPABASE_SERVICE_ROLE_KEY` and `WARD_TEST_PASSWORD` as local process environment variables, then run `node scripts/provision-test-accounts.mjs --apply`. The script reads the project URL from `frontend/.env` unless `SUPABASE_URL` is set. Use the password agreed with the owner locally. The service role key must never go into `frontend/.env`, source control, browser code, or chat. **Alternative:** create the Admin Auth user first, then run `bootstrap_test_admin.sql` to create only the fictional hospital, ward, Admin profile and ward access. The Admin can then approve the other signed-up users at `/admin/staff`.
4. Run `seed_fresh_roster.sql` in the SQL Editor once all ten named Auth identities exist. It accepts either a fully empty public dataset or the Admin bootstrap above, with no bed/work data yet. It creates one fictional hospital and ward, 41 beds, one active 12-hour shift, 21 admissions, three bed assignments and six open tasks for each of seven Nurses, and four pending fictional medication communication requests for the shared Doctor queue.
5. Run `verify_fresh_roster.sql`. It checks counts and that each Nurse task owner matches bed responsibility. The four requests appear in the Doctor communication queue after migration 009 and the Phase 8 frontend are deployed.

The ten accounts are `testadmin1@test.com`, `testdoctor1@test.com` through `testdoctor2@test.com`, and `testnurse1@test.com` through `testnurse7@test.com`. The root README documents the disposable Nurse judge account at the owner's request; other account passwords are not stored in this repository. Existing browser sessions for deleted Auth users should be signed out and replaced with a new test-account sign-in.

## Boundaries

Patient names and identifiers are fictional and appear only in authorized detail requests. The shared ward board loads bed and task data without patient identity. Shift assignments and workload suggestions remain subject to Admin review. The medication rows are communication examples; they do not represent prescriptions or clinical safety decisions.

The migration files remain for schema history. Reset and reseed are one-time owner-run SQL Editor operations because this workspace has no authorized SQL connection to the Supabase project.

## Phase 8, Phase 9, and shift scheduling

After Phase 7 migration 008, apply `migrations/202612110009_medication_communication.sql` and run `verify_phase08.sql`. It adds role-checked Nurse request, Doctor reply, and separate Nurse outcome RPCs with append-only events. The existing fictional catalog and four pending requests from the fresh seed can be used to try the flow. The UI does not create prescriptions or judge medication safety.

If the app reports that the medication request function is unavailable (`PGRST202`), run `verify_phase08.sql` in the same project first. Apply migration 009 only if its functions or index are missing. If the verifier passes, run `NOTIFY pgrst, 'reload schema';` in SQL Editor and refresh the app; a stale API schema cache can cause the same response.

Phase 9 handover uses the existing ward, shift, task, cover, and medication tables; no new migration is needed. It derives counts and history from those records.

Then apply `migrations/202612110010_shift_scheduling.sql` and run `verify_shift_scheduling.sql`. The verifier checks the RPC and returns each ward's active Nurse and current/planned shift counts. The Admin-only RPC creates a shift with a chosen start, duration of 30 minutes to 24 hours, and active Nurses with ward access. It refuses overlapping current/planned shifts. A new shift only establishes membership; the Admin must use the existing workload review to confirm bed and task owners. Run the fresh roster seed before creating an additional shift, because the seed expects no work shifts yet.

Apply `migrations/202612110011_shift_read_only_grants.sql` after migration 010, then rerun `verify_shift_scheduling.sql`. Supabase's table defaults may grant direct write privileges even when row security blocks them. Migration 011 leaves signed-in staff with read access to shift tables and routes shift changes through the reviewed RPCs. It can be run after migration 010 without changing shift data.

For Phase 11, apply `migrations/202612110012_admin_demo_controls.sql`, then `migrations/202612110013_demo_reset.sql`, and run the read-only `verify_phase11.sql`. Migration 012 provides Admin-only template, admission override, and presentation clock RPCs; direct client writes to those tables are denied. Migration 013 adds an Admin-only reset RPC that refuses any project outside the exact ten-account fictional roster. It retains Auth accounts while rebuilding the known ward, tasks, shift, Doctor requests, and zero display-clock offset. **Applying the migration does not run the reset.** The Admin must explicitly type `RESET` in the app to invoke it. After a reset, run `verify_fresh_roster.sql` to confirm counts and owners. Reset deliberately erases fictional work history, so capture any demo observations first.

`verify_fresh_roster.sql` asserts the untouched starting distribution, so it may fail after staff actions or Admin assignment confirmation. Run the read-only `diagnose_fresh_roster.sql` to inspect the current per-Nurse distribution without resetting anything.
