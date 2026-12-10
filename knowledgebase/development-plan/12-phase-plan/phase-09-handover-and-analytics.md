# Phase 9 — Handover, activity history, and nurse-work summaries

## Goal

**Suggested timebox: 45 minutes.**

Make the shift's unresolved work and coordination history easy to pass forward and review.

## Work

- Build handover by ward and shift.
- Summarize pending requests, overdue/delayed tasks, active cover transfers, and high-acuity flags.
- Show small operational nurse-work summaries: assigned/completed/delayed/overdue counts, estimated load, and cover requested/accepted.
- Add a chronological activity history with actor, action, time, and relevant task/bed context.
- Make the summary visible to ward staff according to the current agreed access policy.
- Ensure the data is descriptive and does not rank or score nurses.

## Deliverables

- Handover screen with actionable exceptions.
- Shift summary cards and activity timeline.
- Link from summary items back to the relevant task/admission detail.

## Done when

- A user can quickly see what needs follow-up and what has already been handed over.
- Summary counts match the underlying seeded tasks/events.
- Activity entries cannot be edited through the product.

## Scope guard

Do not build exports or a broad analytics/reporting suite during the hackathon. Do not infer staff quality from task counts.

## Knowledgebase references

- [Data model](../../technical-plan/data-model.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
