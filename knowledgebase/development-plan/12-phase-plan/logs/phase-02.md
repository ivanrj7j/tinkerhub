# Phase 02 log — Data model and Supabase foundation

## Work completed

- Cross-referenced the Phase 02 plan, normalized data model, access plan, system boundaries, domain rules, seed plan, and project decisions before and during schema design.
- Confirmed the local frontend and backend `.env` files contain matching, well-formed HTTPS Supabase project URLs and anon-key settings without exposing their values.
- Created the repeatable migration `supabase/migrations/202612100001_foundation.sql` with 20 tables covering hospitals, wards, beds, auth-linked staff, ward access, patients, admissions, bed placements, shifts, assignments, task templates/overrides/occurrences/events, cover requests, medication catalog/requests/events, and demo settings.
- Added foreign keys, required fields, status checks, hospital-scoped MRN uniqueness, ward-scoped bed labels, one active placement per admission and bed, one active shift bed/admission assignment, and one template occurrence per scheduled time.
- Kept patient identity in `patients`, encounter state in `admissions`, and bed history in `bed_assignments`. A bed can be reused after its prior placement closes; tasks remain linked to the prior admission.
- Enabled RLS on every table with no client policies yet. Documented the role, ward, transition, and event-write policies to review in Phase 03 in `supabase/README.md`.
- Created repeatable `supabase/seed.sql` for one fictional hospital, one ward, 41 available beds, and a zero-offset demo clock. No real patient or staff data was added.
- Created `supabase/verify_phase02.sql` to check seed counts, RLS, bed reuse, and active placement uniqueness in a rollback-only transaction.
- Updated the root README with the Phase 02 schema location and access state.
- Updated `AGENTS.md` to require knowledgebase cross-references before, during, and after implementation.

## Verification and deployment status

- The project owner reported that the migration and seed both ran successfully in the hackathon Supabase project's SQL Editor.
- The project owner also reported successful execution of the rollback-only verification script in SQL Editor. Its temporary rows were rolled back.
- The Docker daemon was unavailable locally, so the agent could not run the migration against a local Postgres instance. No application unit tests were added: Phase 02 establishes schema and seed rather than a user-facing feature. The SQL verification script checks database constraints directly.

## Try Phase 02 yourself

1. In the hackathon Supabase project, open **SQL Editor**. Run `supabase/migrations/202612100001_foundation.sql` on a fresh project, then `supabase/seed.sql`. The owner has already reported both succeeded for this project; do not rerun the migration on the same database because `CREATE TABLE` is not idempotent.
2. Run `supabase/verify_phase02.sql` in SQL Editor. Expect the notice `Phase 02 checks passed: seed, RLS, bed reuse, active-bed and admission uniqueness` and no error. The script ends with `ROLLBACK`; its two fictional verification patients and admissions are not retained.
3. In **Table Editor**, inspect `hospitals`, `wards`, and `beds` using admin access. Expect one `Demo Teaching Hospital`, one `General Medicine Demo Ward`, and 41 beds labeled `B01` through `B41` in that ward. Other tables can be empty at this phase.
4. Client reads with the anon key should return no protected rows because RLS is enabled without policies. Staff sign-in, role access, ward board data, and full demo admissions/tasks arrive in later phases.

## Owner observations — 2026-12-10

- The owner reported successful execution of the migration and seed in the Supabase SQL Editor.
- The owner reported that the verification script succeeded. The exact SQL Editor notice text was not supplied.
- The owner supplied Supabase Table Editor screenshots showing the new table inventory, a `Demo Teaching Hospital` row with timezone `Asia/Kolkata`, and seeded bed labels including `B02`, `B07`, `B22`, and `B41`. These screenshots confirm the schema and sample seed rows are visible in the project dashboard; the SQL verification result is the evidence for the full 41-bed count and constraints.

## Knowledgebase confirmation and remaining work

- Phase 02 matches the planned hospital tenant boundary, ward-local beds, separate patient/admission/placement records, reusable beds, immutable event-table separation, and deny-by-default RLS baseline.
- Phase 03 must add reviewed RLS policies and trusted profile/role provisioning. The schema alone does not authorize a shared board or enforce every task/cover/medication transition. It does not yet validate the historical time range of every bed move or shift assignment.
- No further owner data or dashboard action is needed to close Phase 02. Phase 03 will require decisions about invited accounts and reviewed access policies.
