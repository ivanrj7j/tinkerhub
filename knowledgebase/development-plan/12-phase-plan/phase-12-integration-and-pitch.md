# Phase 12 — End-to-end hardening and presentation

## Goal

**Suggested timebox: 75 minutes.**

Make the complete demo flow coherent, recoverable, and easy for judges to understand.

## Work

- Walk through the demo from seeded sign-in to ward board, assignment suggestion, task update, cover request, and handover.
- Include medication communication only as a clearly fictional optional segment.
- Check that role-specific views, patient identifier hiding, and ward access behave consistently across desktop and mobile.
- Review empty, loading, error, stale-connection, duplicate-action, and no-assignment states.
- Verify seed reset, time fast-forward, and two-role interaction sequence.
- Remove placeholder controls that do not work; label any simplified behavior honestly.
- Prepare a three-minute pitch: understaffed ward problem, shared coordination board, visible workload recommendation, cover workflow, and intended next validation with ward staff.
- State that the prototype has not been piloted in clinical use and that the assignment engine is advisory.

## Deliverables

- Reliable end-to-end demo path and fallback path.
- Clear seeded scenario and presentation script.
- Honest limitations and next-step validation story.

## Done when

- A presenter can reset and perform the main demo without improvising data entry.
- The main outcome—shared awareness and task coverage—is obvious.
- No UI implies that the system guarantees no missed tasks or determines medication safety.

## Scope guard

Do not start new features in this phase. Fix confusing or broken parts of the main path, and defer anything else.

## Knowledgebase references

- [MVP scope](../mvp-scope.md)
- [Feature requirements](../feature-requirements.md)
- [Seed data and recovery](../../technical-plan/seed-recovery-delivery.md)
- [Evidence and assumptions](../../evidence-and-assumptions.md)
