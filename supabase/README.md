# Supabase foundation

Phase 02 defines the schema in `migrations/202612100001_foundation.sql` and a repeatable fictional location seed in `seed.sql`. Apply the migration before the seed in a dedicated hackathon Supabase project. Keep migration history in the repository; do not make undocumented dashboard-only schema changes.

After applying both files, run `verify_phase02.sql` in the SQL Editor. It checks the seed, RLS, and bed reuse inside a transaction that ends with `ROLLBACK`.

The seed creates one fictional hospital, one General Medicine ward, 41 available beds labeled `B01`–`B41`, and a zero-offset demo clock. Staff Auth identities, patient admissions, tasks, and full presentation data belong to later phases. No real hospital data belongs in this project.

Phase 04 adds `seed_phase04.sql` for 37 fictional admissions, active bed placements, a shift, and scheduled task occurrences. It uses the first active invited Nurse profile in the demo ward as the current task owner. If no Nurse profile exists, tasks are left unassigned. The script is transactional and repeatable, though rerunning it does not reset task due times or statuses. Later phases add task actions and a deliberate reset flow.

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

- Build a trusted in-app admin invitation and profile-management path; SQL Editor provisioning is the controlled hackathon setup path.
- Limit task, cover, medication, shift, and demo-setting mutations by role and ward. Enforce actor attribution and append-only event writes through trusted transitions.
- Review role checks for nurse assignment, doctor reply, and patient/admission edits. The schema enforces relationships and uniqueness but does not yet validate every workflow transition or overlapping time range.
- Replace the public Ward placeholder with a deliberately sanitized shared-board data source. No anon policy exposes patient records.

Apply migrations and seeds with project admin access through the Supabase CLI or SQL editor. Do not place database passwords or service-role keys in tracked files or frontend environment variables.
