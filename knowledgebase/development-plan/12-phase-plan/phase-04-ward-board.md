# Phase 4 — Central ward board and view navigation

## Goal

**Suggested timebox: 75 minutes.**

Deliver the first visible product feature: one central board that quickly communicates ward state and supports switching between personal and ward-wide views.

## Work

- Build the Ward quick-info header with due soon, overdue, active cover requests, and nurse workload counts.
- Build the bed grid using seeded bed/admission/task state, with clear text status and ownership labels.
- Add the My Tasks / Ward view switch and nurse-name filter as a view preference only.
- Add Bed Grid / Time-Batched Rounds toggle and group rounds by due window.
- Add persistent My Tasks, Ward, and Handover navigation for the regular web app.
- Add a bed side panel that preserves the board context; show patient details only when opened by an authorized staff session.
- Ensure patient name, MRN, and direct identifiers never render on the shared board.

## Deliverables

- Desktop/tablet-first shared ward board.
- Nurse-filtered task view and ward-wide view.
- Bed detail side panel with a clear detail boundary.

## Done when

- A viewer can identify urgent beds and task owners at a glance.
- Grid and rounds views show consistent state.
- Switching a nurse filter does not change authorization or leak patient identifiers.

## Scope guard

Do not build every admin or doctor screen yet. Use realistic seeded statuses; polish task actions in the next phase.

## Knowledgebase references

- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
- [Feature requirements](../feature-requirements.md)
- [Normalized data model](../../technical-plan/data-model.md)
