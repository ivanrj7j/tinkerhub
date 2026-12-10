# Ward workflow

## Initial ward setup

For the hackathon demo, an admin creates one fictional ward, chooses its bed count, adds demo staff roles, and assigns nurses to beds. Seeded data fills the ward with example tasks and workload history. This is a demonstration setup, not a complete hospital onboarding or integration process.

A real deployment would require the hospital to agree on workflows, roles, location/bed structure, data handling, infrastructure, training, testing, and go-live support. See [Evidence and assumptions](evidence-and-assumptions.md).

## Shift assignment

1. Admin selects staff for the shift.
2. The system estimates workload using the task/acuity weights and available past-shift patterns.
3. The system proposes a bed split and explains the estimated load per nurse.
4. The charge nurse reviews and confirms or edits the split.
5. Nurses see their assigned work on the central board and optional mobile layout.

## During the shift

1. The ward board presents upcoming, due, completed, delayed, and overdue tasks.
2. A nurse marks a task done or delayed, or asks the other nurse to cover a specific task.
3. The other nurse accepts or declines; accepted cover is visible to both nurses.
4. The ward overview updates so staff can see task status and ownership.
5. Urgent alerts are reserved for emergency cover or critical overdue work; routine changes remain visual.

## Handover and bed turnover

At shift end, the nurse produces a concise exceptions summary: pending requests, delayed/overdue tasks, and high-acuity flags. For demo bed turnover, mark a bed empty and clear its active demo tasks while retaining the event/audit trail where practical.

## Safety boundary

The prototype coordinates fictional tasks by bed/location. A bed number is not a patient identifier. Do not use the prototype to identify patients, administer medications, or replace an eMAR, prescribing workflow, or local clinical policy.

## Related nodes

- [Product objective](product-objective.md)
- [Feature graph](feature-graph.md)
- [Decisions and constraints](decisions-and-constraints.md)
