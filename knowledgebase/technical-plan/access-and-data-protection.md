# Access and data protection

This plan covers fictional demo records and a future hospital pilot. The hackathon must not use real patient records. A pilot with real identifiers requires hospital approval, policy review, and a security/privacy design before data is entered.

## Account and role model

- Admin invites staff through the hospital's approved account process.
- Each staff account belongs to one hospital and has one hospital role: `ADMIN`, `DOCTOR`, or `NURSE`.
- Staff can have access to one or more wards in that hospital.
- Nurses see assigned beds/tasks by default; they can open the ward overview according to the agreed role policy.
- Doctors see all beds and requests in wards they are authorized to access.
- Admins manage staff, recurring task templates, and shift assignments across the hospital.
- Current planning assumption: all staff with ward access can contribute patient/admission updates; detailed field-level editing permissions are intentionally not a hackathon focus and must be reviewed before pilot use.

## Central screen and patient identifiers

- Shared central board never displays patient name, hospital MRN, date of birth, or other direct identifiers.
- Bed selection on the shared display is a filter, not authentication. Tapping a nurse's name only selects “My Tasks.”
- Protected patient detail requires an authenticated and authorized staff session.
- Do not leave an authenticated personal session open on an unattended shared station. The pilot needs a clear screen lock/session timeout policy.
- Mobile details follow the same role restrictions; compact presentation does not remove access checks.

## Hospital and ward boundaries

- Every hospital-owned record must carry or inherit a hospital scope.
- Ward-owned records must be limited to staff with ward access, except hospital admins.
- Access checks must apply on the data service as well as in the UI.
- A hospital-scoped MRN is unique within its hospital; the same value may exist at a different hospital.

## Append-only activity history

Record actor, timestamp, entity, event type, and relevant old/new values for task changes, assignment confirmation, bed moves, cover requests/responses, medication request/response, and administration outcomes. Ordinary product flows cannot edit or delete these history events. Corrections should be represented as a new correcting event.

## Data scope and future pilot prerequisites

- Demo environment: synthetic direct identifiers and fictional clinical data only.
- Future pilot: confirm lawful basis, data minimization, retention/deletion rules, breach handling, access auditing, backups, encryption, and hospital data ownership with the hospital before loading real records.
- Avoid analytics that expose more identifiable detail than necessary. Nurse analytics should be operational summaries, not punitive rankings.
- Define user offboarding, lost device/session handling, and staff role changes before pilot.

## Related nodes

- [System boundaries](system-boundaries.md)
- [Normalized data model](data-model.md)
- [UI/UX flow plan](ui-ux-flows.md)
- [Delivery and recovery](seed-recovery-delivery.md)
