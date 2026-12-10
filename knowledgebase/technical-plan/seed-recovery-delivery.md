# Seed data, recovery, and delivery plan

> **Owner revision, 2026-12-11:** The cumulative demo seeds and local role switcher were retired after Phase 7. The active fictional scenario is the ten-account roster in [the Supabase setup](../../supabase/README.md): one Admin, two Doctors, seven Nurses, 21 occupied of 41 beds, six open tasks per Nurse, and four pending shared Doctor requests. The older scenario below is planning history, not an instruction to rerun old seed scripts. Phase 8 still owns the Doctor request UI.

## Seeded demo data

Seed one fictional hospital and ward with:

- around 36–38 occupied beds and a few empty beds;
- two nurses, one doctor, and one admin with invited/demo roles;
- fictional patient names and hospital-scoped record numbers visible only in detail views;
- a mix of low/medium/high acuity and varied task schedules;
- completed, due-soon, overdue, delayed, and covered tasks;
- past shifts with varied task effort, delay, and coverage patterns to explain the workload recommendation;
- one medication request waiting for response, one completed request with a separately recorded outcome, and one informational recent-dose/duplicate example if included.

Avoid actual names or records copied from a real hospital. Reset should restore a deterministic starting state.

## Recovery and edge cases

- **Expired session:** Return to sign-in; do not keep a personal patient detail view exposed on a shared display.
- **No ward/shift assignment:** Explain that no work is assigned and provide the appropriate admin next step.
- **Concurrent task updates:** Show the latest status and actor; prevent stale edits from silently overwriting the newer state.
- **Duplicate cover acceptance:** Only one acceptance wins; the other user gets a clear update.
- **Recurring template changed:** Apply change to future occurrences and retain prior task history.
- **Bed move or discharge:** Close the prior bed assignment and preserve event/task history; prevent new admission from inheriting active tasks.
- **Realtime interruption:** Show disconnected/stale state, disable or clearly guard changes, then refresh/resubscribe when reconnected. No offline mutation queue in MVP.
- **Demo time fast-forward:** Recalculate display due states and alert thresholds; resetting the demo returns the clock and data to baseline.

## Delivery phases

### Planning artifacts (this subgraph)

1. Confirm product and scope decisions.
2. Agree normalized entities and access boundaries.
3. Define user journeys/screens and state transitions.
4. Define recurrence, assignment, coverage, medication communication, alert, and analytics rules.
5. Define seed scenario and demo acceptance path.

### 12-hour implementation priority

1. Seeded ward and role views, with central board and identifier hiding.
2. Task list/grid, due display, task status changes, and activity history.
3. Cover request/accept/decline and ownership transfer.
4. Assignment recommendation and confirmation, with rationale.
5. Handover summary and small nurse-work analytics.
6. Doctor request response and separate nurse medication outcome flow.
7. Mobile quick-action layout, admin recurring-template edits, fast-forward clock, and reset if time permits.

If time is constrained, preserve the shared ward board, task/cover loop, workload suggestion, and handover. Keep medication flow clearly fictional and simplify it before compromising the core coordination loop.

## Pilot path after hackathon

- Start with one willing hospital/ward and manual configuration.
- Validate workflow with nurses, doctors, and hospital IT/administration before handling real records.
- Agree identity source, staff access, retention, downtime procedures, data ownership, incident response, training, and support.
- Run alongside existing processes first; do not replace official medication or patient records without formal approval and integration validation.
- Only after workflow and governance review, plan import/integration with the hospital's existing system.

## Related nodes

- [Data model](data-model.md)
- [Domain rules and live behavior](domain-rules-and-live-behavior.md)
- [Access and data protection](access-and-data-protection.md)
- [UI/UX flow plan](ui-ux-flows.md)
