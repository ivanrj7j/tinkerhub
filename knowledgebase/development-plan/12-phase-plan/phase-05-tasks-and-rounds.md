# Phase 5 — Admissions, recurring tasks, and nurse task actions

## Goal

**Suggested timebox: 90 minutes.**

Make the board operational by showing real task occurrences and letting nurses update them with minimal interaction.

## Work

- Load seeded patient/admission details in the authorized detail view and associate active tasks with admissions, not bare bed numbers.
- Add ward-level recurring task templates and admission-specific overrides.
- Show upcoming, due, overdue, done, delayed, and cancelled display states. Store overdue as a derived state from pending status and due time.
- Let nurses mark tasks done or delayed; capture actor, timestamp, and optional preset delay reason.
- On completion of a recurring task, schedule the next occurrence from its template.
- Add admin editing of a template or a single admission's future task pattern if time permits.
- Record task creation, edit, completion, delay, cancellation, and owner changes in immutable task history.

## Deliverables

- Task timeline on a bed detail panel.
- My Tasks list ordered by urgency/due time.
- Task action flow and recurring next-occurrence behavior.

## Done when

- A nurse can complete or delay a seeded task and see the board and task timeline update.
- Completing a recurring task creates the next due occurrence once, without duplicating it on repeat requests.
- Past task events remain visible after template changes.

## Scope guard

Keep task categories to a seeded set suitable for demonstration. Do not build arbitrary workflow scripting or real medication schedules.

## Knowledgebase references

- [Data model](../../technical-plan/data-model.md)
- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
- [Ward workflow](../../ward-workflow.md)
