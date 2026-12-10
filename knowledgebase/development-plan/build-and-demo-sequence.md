# 12-hour build and demo sequence

This is a feature priority and presentation sequence, not a technical task breakdown. Keep time for connecting and polishing the main workflow; reduce stretch scope if the core loop is not reliable.

## Priority order

### P0 — Complete core coordination loop

1. Seeded ward board with role-based views and no identifiers on the central screen.
2. Nurse task status changes with clear due/overdue states.
3. Emergency cover request with accept/decline and visible ownership change.
4. Handover exceptions and nurse-work activity history.

### P1 — Judge-facing differentiator and communication

5. Workload assignment suggestion using current task weights and fictional past-shift patterns; show rationale and confirm/edit action.
6. Doctor request queue with quick response and separate administration update in a fictional medication flow.
7. Admin management of recurring templates and task exceptions.

### P2 — Presentation polish

8. Phone quick-action layout.
9. Fast-forward demo clock and reset-to-seed action.
10. Clear labels, empty states, loading/error states, and a short explanation of the assignment suggestion.

## Suggested time boxes

- **Hour 0–1:** Agree the main demo story, seed scenario, terminology, and visible success criteria.
- **Hours 1–3:** Establish central ward board, role-specific views, and seeded fictional data.
- **Hours 3–5:** Add task states, recurring task behavior, activity history, and handover exceptions.
- **Hours 5–7:** Add cover workflow and the workload suggestion with visible rationale and human confirmation.
- **Hours 7–8:** Add doctor quick response and the clearly fictional medication request/administration sequence.
- **Hours 8–9:** Add mobile quick-action layout and admin template editing if the core loop is working.
- **Hours 9–10:** Add demo reset/time controls and tune the starting scenario.
- **Hours 10–12:** Walk through the full demo, fix confusing states, prepare the pitch, and retain a fallback path if a stretch feature fails.

The schedule is a guide. If time slips, protect the central ward board, task/cover loop, assignment suggestion, and handover. The mobile layout can be simplified to a focused responsive view; detailed analytics, offline behavior, voice features, and full hospital setup should be deferred.

## Three-minute demo story

1. **Set the scene:** Two nurses are covering a busy fictional ward. The central board shows work and ownership without exposing patient identifiers.
2. **Show the assignment insight:** A simple bed-number split is unbalanced. The system recommends a workload-based split using current tasks and past patterns; the charge nurse reviews and confirms.
3. **Show coordination:** A nurse handles an emergency, requests cover for a due task, and the other nurse accepts. Both the board and nurse workload update.
4. **Show task completion and handover:** The task is completed or delayed, and the handover summary reflects the outstanding exceptions and activity history.
5. **Optional medication flow:** Nurse submits a fictional request; doctor responds; nurse separately records administration status. State that this is a communication demo, not a medication safety system.

## Fallback demo

If a feature is unstable, use the seeded starting state and the existing signed-in fictional accounts to show the workflow in sequence. The old local role switcher was retired after Phase 7. Do not rely on live time passing, external email delivery, or real patient information during judging. See the [current demo runbook](12-phase-plan/demo-runbook.md).

## Related nodes

- [MVP scope and outcomes](mvp-scope.md)
- [User journeys and feature behavior](user-journeys.md)
- [Feature requirements](feature-requirements.md)
