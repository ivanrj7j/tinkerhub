# Domain rules and live behavior

## Recurring tasks

- Ward-level task templates define task name/category, interval or scheduled times, priority, estimated effort, and whether a completion triggers the next occurrence.
- Admissions inherit ward defaults. Admins may override or pause a template for a specific admission.
- Generate task occurrences for the active admission/shift. Completing a recurring occurrence creates the next one from the template, with the next due time calculated from the configured schedule.
- Admin edits affect future occurrences unless explicitly stated otherwise; do not silently rewrite completed history.
- Demo clock offset should influence due/overdue presentation consistently, not alter stored historical timestamps.

## Task lifecycle

- Stored statuses: `PENDING`, `DONE`, `DELAYED`, `CANCELLED`.
- Display states: upcoming, due, overdue, done, delayed, cancelled. `OVERDUE` is derived from pending state and due time, not stored as a competing status.
- Each status/owner change creates an immutable task event with actor and time.
- Duplicate completion requests should be idempotent or rejected with clear feedback.
- Cancelling a task requires a reason or a clear system event and should not erase prior activity.

## Workload assignment recommendation

### Cold-start behavior

When a hospital has no in-product history, use current task counts and transparent baseline effort weights. The demo uses fictional historical shifts.

### Inputs

- Current active tasks and their due windows.
- Task type and estimated effort.
- Historical task frequency and observed completion effort when available.
- Delays/overdues and cover activity as workload context, not as punitive staff scoring.
- Nurse availability and shift membership.

### Output and workflow

- Propose a bed-to-nurse assignment that balances estimated total workload while keeping a bed/admission's tasks together where practical.
- Present estimated load per nurse, the main drivers, and a comparison with the current split.
- Allow edit and explicit confirmation by admin/charge staff.
- Store the proposed result, confirmed result, editor, and confirmation time for audit/analytics.
- Label as an estimate/recommendation, not a clinical staffing determination.

## Coverage transfer

- A request references a specific task (or a small explicit set), requesting nurse, and optional preset reason.
- States: `OPEN`, `ACCEPTED`, `DECLINED`, `CANCELLED`, `EXPIRED`.
- One nurse accepts; acceptance updates current owner atomically and creates an event with previous and new owner.
- The original owner remains visible in history. Declining or expiration leaves task owner unchanged.
- Prevent two simultaneous accepts from both becoming owners.

## Medication request and administration

- Nurse selects a predefined catalog item scoped to the admission and submits a communication request.
- Doctor may approve, reject, or send a quick coordination response.
- Approval does not equal an order, and does not mark a medication administered.
- Nurse separately records administered, held, not administered, or cancelled with actor and time when relevant.
- Duplicate pending/recent-dose context may be displayed only as an informational demo check; never show a “safe to approve” guarantee.
- Every transition is retained as an append-only event.

## Realtime update expectations

Changes that should appear promptly on authorized open views:

- task status, due state, and owner;
- cover request and response;
- shift assignment suggestion confirmation;
- medication request/doctor response/administration outcome;
- admission bed move/discharge;
- recurring template changes affecting upcoming tasks.

The UI should show connection state. For the hackathon, if disconnected, disable writes or show that changes cannot be saved; do not imply offline synchronization.

## Alert policy

- Quiet visual update: routine tasks becoming due, normal task completion, routine doctor response, shift changes.
- Strong banner/optional station sound: emergency cover request and critically overdue task.
- Avoid repeated alert loops: acknowledge/dismiss behavior, deduplicate repeated alert for the same task, and show active alert state until resolved.

## Related nodes

- [Normalized data model](data-model.md)
- [UI/UX flow plan](ui-ux-flows.md)
- [Seed data and delivery](seed-recovery-delivery.md)
