# Ward Coordination Knowledgebase

This directory is a lightweight, linked knowledge graph for the hackathon product. Each page is a node; **Related nodes** and inline Markdown links represent relationships.

## Nodes

- [Product objective](product-objective.md) — problem framing, primary users, and product shape.
- [Ward workflow](ward-workflow.md) — how setup and day-to-day coordination fit together.
- [Feature graph](feature-graph.md) — feature inventory, priorities, and dependencies.
- [Decisions and constraints](decisions-and-constraints.md) — agreed direction, demo boundaries, risks, and 12-hour scope.
- [Evidence and assumptions](evidence-and-assumptions.md) — what has been informed by a nurse, what web research suggests, and what remains unverified.
- [Feature development plan](development-plan/README.md) — the approved feature-focused plan subgraph for the hackathon MVP.
- [Technical planning](technical-plan/README.md) — data model, UI/UX flows, system responsibilities, domain rules, privacy boundaries, and delivery phases.
- [12-phase development plan](development-plan/12-phase-plan/README.md) — phase index and detailed implementation milestones.

## Graph overview

```mermaid
graph TD
  Objective[Product objective] --> Workflow[Ward workflow]
  Workflow --> Features[Feature graph]
  Features --> Decisions[Decisions and constraints]
  Evidence[Evidence and assumptions] --> Objective
  Evidence --> Decisions
  Decisions --> Workflow
  Decisions --> Plan[Feature development plan]
  Decisions --> Tech[Technical planning]
  Plan --> Workflow
  Plan --> Features
  Tech --> Plan
  Tech --> Workflow
  Tech --> Evidence
  Tech --> Phases[12-phase development plan]
  Phases --> Tech
```

## Suggested reading order

1. [Product objective](product-objective.md)
2. [Feature development plan](development-plan/README.md)
3. [Technical planning](technical-plan/README.md)
4. [12-phase development plan](development-plan/12-phase-plan/README.md)

## Source of truth

The original feature specification is [`../agent_handoff.md`](../agent_handoff.md). This knowledgebase summarizes the product discussion and adds explicit decisions and caveats; when a detail conflicts, consult the handoff and the latest team decision.
