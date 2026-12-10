# Technical planning

This subgraph translates the product decisions into a technical blueprint for React, FastAPI, and Supabase. It plans responsibilities and behavior without attempting to implement the application. Database design is the first detailed artifact; UI states and workflows are planned around that model.

## Plan nodes

- [Approved libraries](approved-libraries.md) — lean library set for the current React, FastAPI, and Supabase work.
- [System boundaries and responsibilities](system-boundaries.md) — how React, FastAPI, and Supabase divide work.
- [Normalized data model](data-model.md) — entities, relationships, key fields, and lifecycle rules.
- [Access and data protection](access-and-data-protection.md) — roles, hospital/ward scope, direct identifiers, and activity history.
- [UI/UX flow plan](ui-ux-flows.md) — shared ward screen, regular web application, mobile quick actions, and navigation.
- [Domain rules and live behavior](domain-rules-and-live-behavior.md) — recurring tasks, workload suggestions, task ownership, medication requests, and alerts.
- [Seed data, recovery, and delivery plan](seed-recovery-delivery.md) — demo dataset, failure behavior, deferred work, and planning sequence.
- [12-phase development plan](../development-plan/12-phase-plan/README.md) — implementation sequence with one detailed node per phase.

## Relationship graph

```mermaid
graph TD
  Boundaries[System boundaries] --> Model[Normalized data model]
  Model --> Access[Access and data protection]
  Model --> UX[UI/UX flows]
  Model --> Rules[Domain rules and live behavior]
  Access --> UX
  Rules --> UX
  Model --> Delivery[Seed, recovery, delivery]
  Rules --> Delivery
```

The product foundation is in [MVP scope](../development-plan/mvp-scope.md), [feature requirements](../development-plan/feature-requirements.md), [decisions and constraints](../decisions-and-constraints.md), and [ward workflow](../ward-workflow.md).

## Planning principles

- Prioritize a complete ward coordination loop over broad coverage.
- Keep the data model normalized and hospital-scoped; use explicit relationships for admissions, bed moves, staff assignments, and audit events.
- Use Supabase for standard hosted capabilities where practical; reserve FastAPI for custom application logic such as workload recommendations.
- Use fictional seeded patient data for the hackathon. A future pilot with real identifiers requires a separate security, privacy, governance, and clinical workflow review.
- Treat the workload result as an explainable suggestion and medication context as informational only.
- The app may indicate connectivity state; the hackathon version does not accept offline edits.
