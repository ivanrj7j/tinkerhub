# Post-Phase 07 — Fresh fictional roster and demo removal

## Owner direction — 2026-12-11

The owner asked to clear accumulated demo accounts and rows after observing overlapping B03 tasks, remove the browser-only demo role switcher, and replace the dataset with ten accounts. The confirmed mix is one Admin, two Doctors, seven Nurses. Emails follow `test<role><number>@test.com`. The owner specified a shared password; it is not written in this repository. The owner chose to seed pending Doctor requests now and build the Doctor action queue in Phase 8.

## Changes

- Removed `/demo` role selection, browser fixture, demo-only cover/task mutations, and demo assignment review. The signed-in routes remain. Deleted old cumulative SQL seed and old account provisioning files so they cannot accidentally reintroduce overlapping phase data.
- Added `supabase/preview_fictional_reset.sql`, `reset_fictional_project.sql`, `seed_fresh_roster.sql`, and `verify_fresh_roster.sql`. The reset is restricted to the known single fictional hospital and clears all public data and app Auth users in that dedicated project. It retains schema and migrations. The new seed creates one ward, 41 beds, 21 active admissions, one active shift, 10 role profiles, 21 bed assignments, two recurring task templates, 42 Nurse tasks, four fictional medication requests, and their creation events. Each Nurse receives three beds and six open tasks. The Admin can review the existing shift; both Doctors have access to the shared pending request records for Phase 8.
- Added `frontend/scripts/provision-test-accounts.mjs`. It uses Supabase's server-only Admin API to create confirmed Auth users without sign-in emails. It reads the service role key and password from local process environment variables, never from frontend Vite variables or tracked files. It supports a dry run and can resume after partial account creation.
- Updated root, frontend, Supabase, phase index, seed/recovery, and Phase 11 docs to describe the owner-approved revision. Phase 8 remains the Doctor communication UI phase.
- No dependency or backend feature changed. A route access test was written first, failed because `/demo` remained open, and passed after implementation. Demo-only unit tests were retired with the local feature. Data setup scripts are administrative fixtures rather than app feature behavior, so no unit test was added for their SQL; their live verification is the supplied SQL verifier.

## Verification performed

- Frontend `npm.cmd run test:unit`: **25 passed**. The new removed-demo route test was observed failing before implementation.
- Frontend `npm.cmd run build`: **passed**, with Vite's existing large-bundle warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed**.
- Backend `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**.
- `node --check scripts/provision-test-accounts.mjs` and `node scripts/provision-test-accounts.mjs --dry-run`: **passed**; dry run listed the ten expected addresses.
- No SQL execution or live account creation occurred from this workspace: it has no connected Supabase SQL/Admin access or local PostgreSQL client. The SQL seed, Auth creation, and rendered signed-in routes are **unverified** until the owner runs the steps below. No browser automation was used, per owner instruction.

## Try the fresh roster

1. In the dedicated fictional Supabase project's **SQL Editor**, run `supabase/preview_fictional_reset.sql`. Expect one known fictional hospital, the old ward/accounts, and counts for the accumulated data. Review the listed emails: the next step deletes every app Auth user in this project. Do not run it in another project.
2. Run `supabase/reset_fictional_project.sql`. Expect `remaining_auth_users = 0` and no error. The script also clears all 22 public tables while preserving schema and migrations. Existing browser sessions will need a new sign-in.
3. In **Windows PowerShell**, from `frontend`, run:

   ```powershell
   node scripts/provision-test-accounts.mjs --dry-run
   $env:SUPABASE_SERVICE_ROLE_KEY = [System.Net.NetworkCredential]::new('', (Read-Host 'Service role key' -AsSecureString)).Password
   $env:WARD_TEST_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Agreed test password' -AsSecureString)).Password
   node scripts/provision-test-accounts.mjs --apply
   Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY
   Remove-Item Env:WARD_TEST_PASSWORD
   ```

   Expect ten `Created:` lines, or `Already exists:` on a rerun. `frontend/.env` must contain the correct `VITE_SUPABASE_URL`; otherwise set `SUPABASE_URL` only in the local shell. Find the service role key in the project's Supabase settings and keep it out of chat and files.
4. Run `supabase/seed_fresh_roster.sql` in SQL Editor. Expect success. Then run `supabase/verify_fresh_roster.sql`. Expect ten rows: one Admin and two Doctors with zero Nurse tasks, seven Nurses with **3 assigned beds and 6 open tasks each**. The verifier raises an error if any count or task owner is wrong.
5. Start the frontend and backend. Sign in as `testnurse1@test.com` at `/signin`; expect six tasks at `/tasks`, 21 occupied of 41 beds at `/ward`, and three shift beds for Nurse One. Sign in as `testadmin1@test.com` in another browser session; expect all ten staff at `/admin/staff` and the current shift at `/admin`. Use **Suggest workload split** and review before confirming. Sign in as either Doctor; `/doctor` is still a placeholder until Phase 8, while four pending fictional requests exist in the database.

## Follow-up and limits

- Owner must run the reset, account provisioning, seed, and verifier in the dedicated project because the required Supabase admin connection is unavailable here. Share the SQL verifier result or exact error, plus a focused screenshot of a Nurse My Tasks view and Admin staff roster. The Doctor UI is intentionally left to Phase 8.
- The seed creates a shift lasting 11 hours from seeding. Reseed after a later reset when a fresh current shift is needed; rerunning the seed on populated data correctly refuses to duplicate work.
- Direct visual inspection is unavailable by owner instruction. The signed-in desktop ward view and mobile Nurse task view need owner observation after setup.

## Owner bootstrap error and correction — 2026-12-11

- **Owner report:** The owner ran the earlier Admin-only SQL after resetting public data. It raised `Seed the fictional hospital and ward first`. This was expected from the SQL's location precondition, but it left no route for an Admin to approve accounts before the full seed. The preview screenshot had shown 41 patients, 41 admissions, five shifts, 104 tasks, and three cover requests before the reset; it did not establish that the reset had run.
- **Correction:** Added `supabase/bootstrap_test_admin.sql` to create the known fictional hospital and ward and attach an existing `testadmin1@test.com` Auth user as active Admin with ward access. The fresh seed now accepts this Admin-only bootstrap and any newly approved test profiles while refusing populated bed/work data. The account provisioning script likewise accepts the known bootstrap location with zero beds. No dependency changed. The SQL remains unverified until the owner executes it and reports the result.
- **Follow-up verification:** Account script syntax check, 25 frontend unit tests, frontend build, four backend unit tests, and backend syntax compilation passed. The bootstrap and revised seed cannot be executed from this workspace; owner SQL Editor result is still needed.

## Partial roster observation — 2026-12-11

- **Owner observed:** The current Staff and access page lists four active Nurses (Adela, Ariana, Kanye, Lindsay) and Ward Admin One, each with zero current or planned shifts. This is a five-person partial roster, not evidence that the ten specified test Auth accounts and their work data were seeded. The owner clarified that four Nurses were included.
- **Follow-up:** The requested ten-account fixture remains available as the guarded reset, Auth provisioning script, transactional seed, and count/ownership verifier above. It has not been applied to the live project from this workspace. The owner should preview the existing Auth emails before the approved reset, then run the provisioning and seed steps in order. The reset will delete the five current accounts and their sessions if they are in this dedicated fictional project.
- **Follow-up repository checks:** The account provisioning script passed `node --check` and `--dry-run`, listing exactly the ten requested addresses. The frontend suite passed **33 tests** and build passed; the backend suite passed **4 tests** and syntax compilation passed. No live Supabase provisioning or SQL verification was performed.

## Seven Nurse roster observed — 2026-12-11

- **Owner observed:** A later Admin shift form lists Nurse One through Nurse Seven as available participants. This supersedes the earlier five-person roster observation for Nurse availability. The screenshot does not establish when the new accounts or fixture were created, nor whether beds, tasks, and Doctor requests match the seed verifier; those remain unverified here.
