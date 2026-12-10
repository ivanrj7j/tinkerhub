# Phase 6 — Workload suggestion and shift confirmation

## Goal

**Suggested timebox: 60 minutes.**

Show a transparent, data-informed workload split that a charge admin can review, edit, and confirm.

## Work

- Seed past shifts with task frequency, estimated effort, delay, and cover activity.
- Define a cold-start path that uses current tasks and baseline effort weights when there is no app history.
- Implement a deterministic recommendation using current shift workload and historical patterns where available.
- Keep an admission/bed's workload together where practical; balance estimated minutes/points across participating nurses.
- Build a side-by-side current/recommended assignment review with estimated load per nurse.
- Explain main recommendation drivers in plain language; do not market it as a clinical staffing decision.
- Allow the admin to edit the suggestion and explicitly confirm assignments for the shift.
- When confirming a shift, attach pending recurring occurrences with no shift that fall in its due window, assign their confirmed Nurse owner, and record the shift/owner change as a task event.
- Record proposed plan, confirmed plan, confirmer, and time.

## Deliverables

- FastAPI workload recommendation behavior and response containing recommendation plus explanation.
- Assignment review UI and confirmation flow.
- Seed scenario where a naive split is visibly imbalanced and the suggestion improves balance.

## Done when

- The same seed produces a repeatable suggestion.
- A user can understand why the split changed and override it.
- No assignment becomes active until a staff member confirms it.

## Scope guard

Do not train a model, claim optimized clinical staffing, or send direct patient identifiers to the recommendation logic. Use pseudonymous IDs and workload aggregates.

## Knowledgebase references

Before Phase 7, complete the [staff onboarding extension](phase-06-staff-onboarding.md) so signed-in Nurses can join shifts through an Admin-reviewed flow.

- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
- [Data model](../../technical-plan/data-model.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
