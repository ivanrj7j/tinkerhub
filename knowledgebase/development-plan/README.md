# Feature development plan

This subgraph turns the current product decisions into a feature-focused plan for the 12-hour hackathon. It describes what users should be able to do and what the demo should prove. Its technical companion is [Technical planning](../technical-plan/README.md).

## Plan nodes

- [MVP scope and outcomes](mvp-scope.md) — the product promise, boundaries, and success criteria for the demo.
- [User journeys and feature behavior](user-journeys.md) — admin, nurse, and doctor experiences.
- [Feature requirements](feature-requirements.md) — behavior and acceptance criteria for each included capability.
- [12-hour build and demo sequence](build-and-demo-sequence.md) — feature priorities and the story shown to judges.

## Relationships

```mermaid
graph TD
  Scope[MVP scope] --> Journeys[User journeys]
  Journeys --> Requirements[Feature requirements]
  Requirements --> Sequence[Build and demo sequence]
  Sequence --> Scope
```

The plan follows the agreed [product objective](../product-objective.md), [ward workflow](../ward-workflow.md), [feature graph](../feature-graph.md), and [decisions and constraints](../decisions-and-constraints.md).
