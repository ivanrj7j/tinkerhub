# Normalized data model

The model should represent a hospital as a tenant and keep reusable patient identity separate from a time-bounded admission. A bed is a location; an admission records which bed is assigned at a given time. Task and staff actions are retained as history instead of being overwritten.

## Core entities

| Entity | Purpose | Main relationships |
|---|---|---|
| `hospitals` | Tenant boundary and hospital-level settings | Has wards, staff accounts, and patients |
| `wards` | Hospital department/unit | Belongs to a hospital; has beds, shifts, templates, and ward staff access |
| `beds` | Physical bed/location within a ward | Belongs to one ward; can have successive admissions over time |
| `staff_profiles` | Application profile mapped to Supabase Auth identity | Belongs to one hospital; has one role; can access multiple wards |
| `staff_onboarding_requests` | Pending self-signup request for the single-hospital demo | Links an Auth identity to a self-reported name; Admin approval creates profile and ward access |
| `ward_access` | Staff-to-ward scope | Connects staff to authorized wards; can contain shift-specific access/assignment context |
| `patients` | Hospital-scoped identity/demographic record | Belongs to one hospital; can have many admissions |
| `admissions` | One inpatient stay/encounter | Belongs to patient and ward; has bed assignment history, tasks, and medication activity |
| `bed_assignments` | Time-bounded placement of an admission in a bed | Belongs to an admission and bed; records start/end and who recorded the move |
| `shifts` | A ward staffing period | Belongs to ward; groups assigned staff and bed/task responsibility |
| `shift_staff` | Staff scheduled in a shift | Connects a shift to each participating nurse/doctor/admin as applicable |
| `shift_bed_assignments` | Nurse responsibility for an admission/bed during a shift | Connects shift, admission/bed, and responsible nurse; supports reassignment history |
| `task_templates` | Recurring task definition at ward level | Belongs to ward; can be overridden for a specific admission |
| `admission_task_overrides` | Admission-specific schedule or instruction override | Connects an admission to a task template or customized rule |
| `tasks` | One scheduled task occurrence | Belongs to admission and shift; has due time, status, and current owner |
| `task_events` | Append-only audit of task lifecycle | Belongs to task; records actor, event type, timestamp, and relevant changed values |
| `cover_requests` | Offer for another nurse to take a task | References task, requesting nurse, responding nurse, and status history |
| `medication_catalog` | Predefined demo medication options | Hospital-scoped or seed catalog; no “Other” option in current scope |
| `medication_requests` | Nurse-to-doctor communication request | Belongs to admission; records requester, chosen catalog item, response, and status |
| `medication_events` | Append-only request/response/administered/held/cancelled events | Belongs to medication request and records actor/time |
| `shift_summaries` | Optional stored handover snapshot | Belongs to shift; can alternatively be derived from tasks and events |
| `demo_clock` / demo settings | Presenter-only time offset and reset settings | Scoped to the seeded demo environment |

## Important fields and constraints

- `hospitals`: stable id, display name, timezone, status.
- `wards`: hospital id, name, ward type, status. Ward names need only be unique within a hospital.
- `beds`: ward id, local bed label/number, status. Bed labels are unique within the ward, not globally.
- `staff_profiles`: auth user id, hospital id, full name, role (`ADMIN`, `DOCTOR`, `NURSE`), active status. One hospital per account in the current product model.
- `staff_onboarding_requests`: Auth user id, hospital id, Auth email, self-reported full name, pending/approved status, approval actor/time. It grants no role or ward access by itself.
- `ward_access`: staff id + ward id, unique pair. Nurses may access multiple wards in one hospital.
- `patients`: hospital id, full name, local medical record number, optional demographic fields. Enforce uniqueness of MRN within a hospital; never assume it is globally unique.
- `admissions`: patient id, ward id, local visit/admission identifier if available, admitted at, discharged at, admission reason, acuity, status.
- `bed_assignments`: admission id, bed id, assigned from, assigned until, recorded by. At most one active bed assignment per admission and at most one active admission per bed.
- `shifts`: ward id, start/end time, status. Assignment records reference a shift so later shifts do not overwrite earlier ones.
- `tasks`: admission id, shift id, template id where applicable, title/category, due time, current owner, status, completed/delayed metadata, created source.
- `task_events` and `medication_events`: actor id, event type, timestamp, before/after or event payload sufficient to reconstruct the meaningful activity timeline.

## Normalization choices

- Patient identity is separate from admission. Admission-specific condition, acuity, and care context belong to the admission; allergies may be patient-level or admission-verified records with source and review status rather than a copied free-text field on every task.
- Bed history is represented by `bed_assignments`, not by attaching a permanent patient to a bed.
- A recurring template is not a task occurrence. A template defines the rule; each due instance is its own task and history.
- Current task status/owner is stored for fast board reads, while append-only events preserve who changed what and when.
- Medication request approval and medication administration are separate events and states.
- Workload analytics should be derived from task/cover/shift events for the MVP rather than maintaining a second manually updated analytics ledger.

## Domain model details

### Hospital, ward, and bed

`Hospital` is the tenant boundary. A `Ward` belongs to one hospital; a `Bed` belongs to one ward and uses a ward-local label. Bed state describes the physical location (for example, available or in use), while patient stay and placement are represented by admissions and bed-assignment records. Do not store a permanent patient reference directly on a bed.

### Patient and admission

`Patient` is the hospital-scoped identity record. It contains the hospital-issued medical record number and direct identifying/demographic fields needed by the future product. The MRN is unique only within its hospital. `Admission` represents one stay and holds time-sensitive clinical context, ward, admission/discharge times, acuity, and status. The same patient can have multiple admissions. An admission may have multiple sequential `BedAssignment` records as the patient moves.

### Staff, shift, and responsibility

`StaffProfile` maps one authenticated account to one hospital and one role. `WardAccess` gives the staff member access to one or more wards. `Shift` defines a ward's staffing period. `ShiftStaff` records who is working; `ShiftBedAssignment` records which nurse is responsible for which active admission/bed during that shift. A responsibility can be reassigned, with the change recorded in history. Accepted emergency cover can transfer a single task without changing the nurse's other bed assignments.

### Recurring task template and task occurrence

`TaskTemplate` defines a ward-level task pattern: title, category, schedule/interval, priority, estimated effort, and active state. An `AdmissionTaskOverride` can change or pause that pattern for one admission. A `Task` is one actual scheduled occurrence and has its own due time, current owner, state, and shift context. The task keeps a reference to its originating template when applicable, but remains independently auditable after the template changes.

A recurring occurrence due beyond configured shifts can exist with no `shift_id` and no current owner. This keeps it visible as unassigned ward work without attributing it to an ended shift or Nurse. Shift setup must explicitly attach it to the appropriate shift and confirm ownership; the creation event records the initial unassigned state.

### Task state and event history

`Task` stores the current state for efficient board display. `TaskEvent` stores every meaningful action: task created/edited, assigned/reassigned, marked done/delayed/cancelled, or covered. Events include actor, timestamp, event type, and relevant old/new values. The event trail is append-only through normal product behavior; corrections are new events, not edits to old events.

### Medication communication model

`MedicationCatalog` provides the predefined choices. `MedicationRequest` captures a nurse's request for an admission and the doctor's response. `MedicationEvent` records each transition and the separate nurse-reported outcome (administered, held, not administered, or cancelled). Request approval and administration remain distinct concepts. No model state should imply the app itself placed a clinical order or validated safety.

### Analytics model

For the MVP, compute small nurse-work summaries from `Task`, `TaskEvent`, `CoverRequest`, and `ShiftBedAssignment` records. Useful measures include assigned/completed/delayed/overdue counts, estimated load, cover requested/accepted, and shift-level totals. Historical data should be grouped by hospital/ward/shift; avoid storing a duplicate aggregate until performance requires it.

## Data integrity and deletion behavior

- Hospital/ward ownership is required on every record, directly or through a parent relationship.
- Use restrictive delete behavior for patients, admissions, tasks, and audit events. Prefer discharge, deactivation, or cancellation states over destructive deletion.
- A bed must not have two active admissions at once; an admission must not have two active bed placements at once.
- A task must have one current owner when assigned. Cover acceptance updates that owner once and records the transition.
- Recurring task instances must be unique for their template/admission/scheduled occurrence to avoid duplicates after retries.
- Authenticated user identity is referenced by staff/action records; audit history should survive staff deactivation.
- The demo clock offset is presentation state and must not rewrite clinical/task timestamps.

## Lifecycle rules

1. Admission creates/links a patient and begins with no bed or one bed assignment.
2. A bed move closes the previous assignment and creates a new one; do not rewrite the old location.
3. Discharge closes the current bed assignment, ends the admission, and cancels/archives future tasks according to policy; retain relevant history.
4. Each recurring task occurrence is independently completed, delayed, or cancelled. Completion may create its next occurrence from the template.
5. Task ownership changes are events. A cover acceptance records the previous owner and new owner.
6. Audit events are not editable through normal application flows.

## Entity relationship sketch

```mermaid
erDiagram
  HOSPITAL ||--o{ WARD : contains
  WARD ||--o{ BED : contains
  HOSPITAL ||--o{ STAFF_PROFILE : employs
  STAFF_PROFILE ||--o{ WARD_ACCESS : granted
  WARD ||--o{ WARD_ACCESS : permits
  HOSPITAL ||--o{ PATIENT : registers
  PATIENT ||--o{ ADMISSION : has
  WARD ||--o{ ADMISSION : receives
  ADMISSION ||--o{ BED_ASSIGNMENT : moves_through
  BED ||--o{ BED_ASSIGNMENT : hosts
  WARD ||--o{ SHIFT : schedules
  SHIFT ||--o{ SHIFT_BED_ASSIGNMENT : allocates
  STAFF_PROFILE ||--o{ SHIFT_BED_ASSIGNMENT : responsible
  ADMISSION ||--o{ TASK : requires
  TASK_TEMPLATE ||--o{ TASK : generates
  TASK ||--o{ TASK_EVENT : records
  TASK ||--o{ COVER_REQUEST : offered_for
  ADMISSION ||--o{ MEDICATION_REQUEST : receives
  MEDICATION_REQUEST ||--o{ MEDICATION_EVENT : records
```

## Related nodes

- [System boundaries](system-boundaries.md)
- [Access and data protection](access-and-data-protection.md)
- [Domain rules and live behavior](domain-rules-and-live-behavior.md)
- [Seed data and delivery](seed-recovery-delivery.md)
