# Feature requirements

These requirements describe observable product behavior, without prescribing how it is implemented.

## 1. Seeded ward and staff experience

- Start with one demo ward, beds, invited-role examples, fictional patient records, two nurses, a doctor, recurring tasks, and historical shifts.
- Provide a reset and restore action for the demo.
- Include a role switcher for presentation/testing and mark it as demo-only.
- Patient detail views may show the seeded direct identifiers to authorized roles. The central ward board must hide them.

**Acceptance:** A presenter can begin from the populated ward without entering a large amount of setup data, and can restore the same starting state.

## 2. Central ward board

- Show all beds with clear occupancy, task urgency, task ownership, and next due work.
- Provide both a spatial bed view and a time-batched task/rounds view.
- Use simple, consistent status labels and visual cues; do not rely on color alone.
- Nurses see their assigned work by default, with a ward-wide overview available according to role.
- Keep direct patient identifiers off this shared screen.

**Acceptance:** Staff can identify what needs attention and who owns it without opening every bed.

## 3. Recurring tasks and edits

- Seed each fictional patient/bed with scheduled tasks.
- Admins can manage ward-level task templates and make individual-bed/patient exceptions.
- Completing a recurring task schedules its next occurrence according to the configured interval.
- Admin edits to schedules or task details should be visible as activity history.

**Acceptance:** The demo can show a task completed and its next due occurrence appearing, without waiting for real-world hours.

## 4. Workload-based assignment suggestion

- Consider current task load plus fictional past-shift patterns, including task frequency, estimated effort, and cover activity where available.
- Propose a bed split and show an understandable workload estimate for each nurse.
- Explain the main drivers behind the suggestion.
- Let an admin/charge nurse edit and confirm the proposal; do not silently assign work.
- Describe the result as a suggestion, not a clinically optimal assignment.

**Acceptance:** A demo can compare a naive split with a visibly better-balanced suggestion and show why it changed.

## 5. Task updates and emergency coverage

- Nurses can mark tasks done or delayed and see timestamps.
- Nurses can flag that they are handling an emergency and offer selected upcoming/overdue work for cover.
- Another nurse can accept or decline; accepted cover changes visible ownership.
- Routine changes remain quiet; stronger alerts are reserved for the small set of urgent scenarios.

**Acceptance:** Two roles can see a cover request and its resolution reflected on the ward board.

## 6. Doctor communication and medication request

- Nurse submits a request from a bed's fictional patient view using a predefined medication choice.
- The doctor sees the request and can approve, reject, or send a quick reply.
- A limited duplicate/recent-dose check may be displayed as informational context only.
- Do not display a “safe to approve” or equivalent clinical guarantee.
- Approval is not administration. The nurse records a separate administration outcome and time where the demo flow calls for it.
- Every state change appears in the activity history.

**Acceptance:** The demo shows the full request, response, and separate administration-status sequence without implying clinical decision support is validated.

## 7. Shift handover and nurse-work analytics

- Handover highlights pending requests, overdue/delayed tasks, coverage transfers, and high-acuity flags.
- Provide concise shift summaries: tasks assigned/completed/delayed/overdue, cover requests, and estimated workload by nurse.
- Use descriptive operational summaries; avoid leaderboards or punitive individual scoring.
- Keep a timestamped activity history for meaningful actions.

**Acceptance:** A user can review what remains unresolved and what changed during the shift.

## 8. Mobile quick actions and demo controls

- Mobile layout focuses on assigned work, task update, cover request/response, emergency signal, and request status.
- Demo time can be advanced so due and overdue states appear during the presentation.
- Admin can reset demo state to the seeded scenario.

**Acceptance:** The core nurse actions remain usable on a phone-sized screen, and the demo can reach key states on cue.

## Related nodes

- [MVP scope and outcomes](mvp-scope.md)
- [User journeys and feature behavior](user-journeys.md)
- [Build and demo sequence](build-and-demo-sequence.md)
