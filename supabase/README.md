# Supabase foundation

Phase 02 defines the schema in `migrations/202612100001_foundation.sql` and a repeatable fictional location seed in `seed.sql`. Apply the migration before the seed in a dedicated hackathon Supabase project. Keep migration history in the repository; do not make undocumented dashboard-only schema changes.

After applying both files, run `verify_phase02.sql` in the SQL Editor. It checks the seed, RLS, and bed reuse inside a transaction that ends with `ROLLBACK`.

The seed creates one fictional hospital, one General Medicine ward, 41 available beds labeled `B01`–`B41`, and a zero-offset demo clock. Staff Auth identities, patient admissions, tasks, and full presentation data belong to later phases. No real hospital data belongs in this project.

Phase 04 adds `seed_phase04.sql` for 37 fictional admissions, active bed placements, a shift, and scheduled task occurrences. It uses the first active invited Nurse profile in the demo ward as the current task owner. If no Nurse profile exists, tasks are left unassigned. The script is transactional and repeatable, though rerunning it does not reset task due times or statuses. Later phases add task actions and a deliberate reset flow.

Phase 05 adds `migrations/202612100003_task_actions.sql` and `seed_phase05.sql`. Apply the migration first, then the seed, in the same fictional project after Phase 04. The migration adds a trusted `act_on_task` RPC for the owning active Nurse to mark a task done or delayed. It records events, uses a row lock and the existing occurrence uniqueness rule to avoid duplicate recurring tasks, and derives the next future due time from the template and any admission override. Direct table writes remain denied to browser clients. The repeatable seed adds a Vitals recheck template, a 30-minute B03 override, a paused B05 override, a current demo shift, and one B03 recurring occurrence. Running these SQL files sends no invitation email.

`seed_phase05_account_tasks.sql` is an optional repeatable SQL Editor seed for one existing invited Nurse. Fill in the blank `account_email` value in SQL Editor without saving the personalized copy to Git. It checks the active Nurse profile and demo-ward access, adds the Nurse to a current fictional shift, and creates five task occurrences across B01–B05, including one recurring and one paused-template example. Rerunning the script does not reset those tasks or send email.

After Phase 05, apply `migrations/202612100004_future_task_shift.sql`. It corrects recurrence when no shift covers the next due time: the new task remains ward-visible with no shift or owner until future shift setup confirms responsibility. It also reconciles previously created future, pending template tasks that were attached to a shift outside their due window, recording an event rather than changing completed history. Then run `verify_phase05_future_shift.sql` in SQL Editor; its test changes end in `ROLLBACK`. No invitation or sign-in email is needed.

Phase 06 adds `migrations/202612100005_shift_assignment_review.sql`. Apply it after migration 004, then run `verify_phase06.sql`. The new review table records the proposal, final edited plan, proposer, confirmer, and timestamps. The Admin-only `save_shift_proposal` and `confirm_shift_assignments` RPCs validate a complete plan against current occupied beds and participating active Nurses. Confirmation updates shift bed assignments and pending/delayed tasks due during the selected shift, including unassigned recurring occurrences, with `ASSIGNED` task events. Direct browser writes to these tables remain denied. The optional, repeatable `seed_phase06_history.sql` adds two fictional closed shifts and historical task/delay/cover context on discharged fictional admissions; it sends no invitation and leaves the live board's occupied beds unchanged. It cannot create another actual Nurse account. If only one Nurse account participates, the recommendation shows a single-person estimate until another authorized staff account already exists.

`setup_phase06_real_accounts.sql` prepares a signed-in review with one Admin and two Nurses. It requires **three distinct, existing, confirmed Supabase Auth accounts**; fill its three blank email fields in SQL Editor only. The file sets their roles in the demo hospital, grants ward access, puts both Nurses on a current shift, and adds pending tasks across occupied beds. It is repeatable: existing tasks, due times, and statuses are not reset. The script sends no email and never inserts directly into `auth.users`. To create the new Admin and second Nurse without invitation email, first enable signups and disable **Confirm email** in the fictional project's Auth Email settings, then use the frontend `/signup` password form. [Supabase's Auth settings](https://supabase.com/docs/guides/auth/general-configuration) determine whether signup needs email verification; restore the desired setting after creating accounts. Existing invited Nurse accounts can keep their current session by opening signup in a separate private browser window.

Before Phase 07, apply `migrations/202612110006_staff_onboarding.sql` and then `migrations/202612110007_staff_onboarding_followup.sql`; run the read-only `verify_phase06_onboarding.sql` last. If 006 has already succeeded, run only 007 and the updated verification. These add a pending request table and restricted RPCs: a signed-in account can request access with a name but cannot assign its own role; an active hospital Admin can approve a request as Nurse or Doctor in one ward, optionally add a new Nurse to a shift, or add an existing authorized Nurse to a current/planned shift. Shift membership itself does not transfer tasks or beds. The signed-in Admin UI at `/admin/staff` lists all staff profiles in the hospital, including those not on the selected review shift. Existing Admin bootstrap still uses controlled SQL. This self-signup queue expects the single seeded hospital; multi-hospital enrollment is outside this prototype. These SQL files send no email. The owner must run migrations in Supabase SQL Editor; frontend code alone cannot install them.

## Entity relationship map

```mermaid
erDiagram
  HOSPITALS ||--o{ WARDS : contains
  HOSPITALS ||--o{ STAFF_PROFILES : employs
  HOSPITALS ||--o{ PATIENTS : registers
  WARDS ||--o{ BEDS : contains
  WARDS ||--o{ WARD_ACCESS : grants
  STAFF_PROFILES ||--o{ WARD_ACCESS : receives
  PATIENTS ||--o{ ADMISSIONS : has
  WARDS ||--o{ ADMISSIONS : receives
  ADMISSIONS ||--o{ BED_ASSIGNMENTS : placed_in
  BEDS ||--o{ BED_ASSIGNMENTS : hosts
  WARDS ||--o{ SHIFTS : schedules
  SHIFTS ||--o{ SHIFT_STAFF : includes
  SHIFTS ||--o{ SHIFT_BED_ASSIGNMENTS : allocates
  ADMISSIONS ||--o{ TASKS : requires
  TASK_TEMPLATES ||--o{ TASKS : generates
  TASKS ||--o{ TASK_EVENTS : records
  TASKS ||--o{ COVER_REQUESTS : offered_for
  ADMISSIONS ||--o{ MEDICATION_REQUESTS : receives
  MEDICATION_CATALOG ||--o{ MEDICATION_REQUESTS : selected_in
  MEDICATION_REQUESTS ||--o{ MEDICATION_EVENTS : records
```

Patient identity is in `patients`. Each stay is in `admissions`; its bed moves are time-bounded `bed_assignments`. A bed has no patient column, so a later admission can use it without inheriting the prior admission's tasks. Two partial unique indexes prevent simultaneous active placements for one bed or one admission. Template occurrences are unique per admission, template, and scheduled time. Events remain separate from mutable task and medication request state.

## Access baseline and Phase 03 read policies

Every public table has RLS enabled. Phase 03 adds `migrations/202612100002_auth_read_policies.sql`: signed-in active staff can read their hospital and authorized wards, with patient identity scoped through authorized admissions. Anon reads and all client writes remain denied. The demo role switcher reads no protected database records.

After inviting an account in Authentication > Users, use `provision_invited_staff.sql` in SQL Editor to give it one hospital role and ward access. Edit the placeholder email and desired role only in the SQL Editor; do not commit personal email edits. The script preserves an existing role rather than silently changing it.

The following work remains in later feature phases:

- In-app approval of new Nurse/Doctor requests is available after migration 006. Existing-staff edits/deactivation, Admin invitation, and multi-hospital enrollment remain future work; SQL Editor remains the controlled bootstrap Admin path.
- Limit cover, medication, shift, and demo-setting mutations by role and ward. Task Done/Delay now use a trusted transition; cancellation, template editing, and owner transfer need their own audited transitions in later phases.
- Review role checks for nurse assignment, doctor reply, and patient/admission edits. The schema enforces relationships and uniqueness but does not yet validate every workflow transition or overlapping time range.
- Replace the public Ward placeholder with a deliberately sanitized shared-board data source. No anon policy exposes patient records.

Apply migrations and seeds with project admin access through the Supabase CLI or SQL editor. Do not place database passwords or service-role keys in tracked files or frontend environment variables.
