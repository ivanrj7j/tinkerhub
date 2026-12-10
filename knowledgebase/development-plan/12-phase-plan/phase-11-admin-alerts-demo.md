# Phase 11 — Admin controls, alerts, and demo utilities

> **Owner revision, 2026-12-11:** The local demo role switcher and its browser dataset were removed after Phase 7. Revisit the demo-clock and reset items below against the signed-in fictional roster before implementing this phase.

## Goal

**Suggested timebox: 45 minutes.**

Complete the configuration and presentation controls needed to make the seeded workflow reliable and understandable during a judge demo.

## Work

- Add admin edits for recurring task templates and admission-specific overrides if not completed earlier.
- Add shift selection/reassignment review and explicit confirmation.
- Implement due-soon and overdue thresholds from the agreed demo rules.
- Use quiet visual changes for routine events; reserve prominent banner/optional station sound for emergency cover and critically overdue tasks.
- Deduplicate active alerts for the same task and provide acknowledge/dismiss behavior without erasing the underlying event.
- Add a fast-forward clock offset for the demo; ensure it affects display-state calculations consistently.
- Add reset-to-seed action and protect it as a demo/admin control.
- Display “Live/Reconnecting” state; block or clearly label unavailable writes while disconnected.

## Deliverables

- Admin template and shift controls needed by the demo.
- Tiered in-app alerts and fast-forward/reset controls.
- Stable known starting state for the presenter.

## Done when

- The presenter can trigger due/overdue and cover states without waiting.
- Reset returns patient/task/assignment/demo-clock data to the known seed.
- Routine updates do not all behave like emergencies.

## Scope guard

Do not create an offline sync system or production alerting service. Keep sound optional, bounded, and demo-only.

## Knowledgebase references

- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
- [Seed data and recovery](../../technical-plan/seed-recovery-delivery.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
