# MVP scope and outcomes

## Product promise

Give an understaffed ward one shared place to see work, understand who owns it, rebalance a shift, and ask for cover. The product should help staff coordinate routine tasks and make exceptions visible; it does not promise to eliminate all misses.

## Primary experience

- A central desktop/tablet-first ward board is the primary product surface.
- A mobile layout supports quick nurse actions while moving around the ward.
- Patient identifiers are hidden on the central board. Authorized staff can open a patient detail view.
- The demo begins with a seeded, fictional ward, staff roster, patient records, recurring tasks, and past-shift activity.

## Included outcomes

1. A charge nurse/admin can review a suggested nurse-to-bed workload split and confirm or edit it.
2. Nurses can see their assigned tasks, mark work complete or delayed, and request cover.
3. Another nurse can accept or decline a cover request; ownership and status are visible to the ward.
4. A doctor can review and respond to a fictional medication request. Approval and administration are separate events.
5. Staff can review a shift handover summary and a timestamped activity history.
6. The demo can be reset and advanced without waiting for real time.

## Data and safety boundaries

- All patient, medication, task, and historical activity records used in the hackathon are fictional.
- The demo may show realistic direct identifiers in an authorized patient detail view, but must not show them on the central ward board.
- A bed number identifies a location, not a patient.
- Medication checks, if shown, are informational examples only. The application does not decide that a medication is safe and is not an administration record or replacement for local clinical workflows.
- Nurse activity history supports coordination and handover. Avoid presenting it as an individual performance score.

## Out of scope for this phase

- Production hospital onboarding or integration.
- Real patient data or live clinical use.
- A validated clinical assignment model or claim of optimal staffing.
- Offline multi-device conflict handling.
- Voice-to-SBAR.
- A broad analytics suite beyond a few clear nurse-work summaries.

## Demo success criteria

- A judge can understand the ward problem and the shared-board concept quickly.
- The assignment recommendation visibly responds to workload and explains its rationale.
- A task can move from assigned to completed/delayed, or be offered for cover and accepted.
- The board and handover reflect those changes consistently.
- A medication request can be followed from nurse submission through doctor response to a separate administration update, using fictional data.

## Related nodes

- [User journeys and feature behavior](user-journeys.md)
- [Feature requirements](feature-requirements.md)
- [Build and demo sequence](build-and-demo-sequence.md)
