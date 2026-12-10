# Feature graph

Features are grouped by their relationship to the core objective. The original specification is in [`../agent_handoff.md`](../agent_handoff.md).

## Core coordination loop

- **Central live ward board:** Bed grid and time-batched task view; role-aware scope.
- **Task status:** One-tap done/delayed updates with timestamps and an optional emergency-delay reason.
- **Emergency cover:** Nurse requests help; another nurse accepts or declines a specific task.
- **Tiered alerts:** Quiet visual updates for routine work; stronger alerts for narrowly defined urgent events.
- **Shift handover:** Summary of actionable exceptions.

Dependencies: the board needs a ward/bed setup, staff roles, task ownership, and clear task states. See [Ward workflow](ward-workflow.md).

## Workload assignment differentiator

- Estimate workload from task volume/weights and seeded past-shift patterns.
- Propose a split that keeps workload reasonably balanced.
- Show the reason and estimated workload for each nurse.
- Require a charge nurse/admin to review, edit, and confirm.

For a hackathon, this can be a transparent deterministic heuristic with fictional historical data. Do not claim a trained predictive model or clinically optimal assignment unless that is actually supported.

## Doctor communication

The handoff includes quick doctor replies and a PRN request/approval flow. For the demo, keep any medication workflow fictional and clearly non-clinical. The safest core demo can show a generic help/coordination request instead of medication authorization.

## Operational features

- Demo ward/staff/bed setup.
- Role switcher for judging and internal demo use.
- Seed/reset controls and a fast-forward demo clock.
- Mark bed empty / clear active demo tasks on discharge.
- Optional mobile layout for task updates and cover requests.

## Future / stretch

- Offline-first conflict-safe synchronization.
- Workload estimation from real historical data.
- Hospital identity, roster, and EHR/HIS integrations.
- Voice-to-SBAR communication.

These are not required for a credible 12-hour prototype.

## Related nodes

- [Product objective](product-objective.md)
- [Ward workflow](ward-workflow.md)
- [Decisions and constraints](decisions-and-constraints.md)
