# Phase 8 — Doctor communication and medication request flow

## Goal

**Suggested timebox: 45 minutes.**

Demonstrate an auditable nurse-to-doctor request and response workflow using fictional data, without presenting the product as a medication safety system.

## Work

- Add a small predefined medication catalog in the seeded ward/admissions.
- Let a nurse select an item and submit a request from an authorized admission detail view.
- Show the request in the doctor's ward request queue with requester, bed, request time, and fictional context.
- Support approve, reject, and quick coordination replies.
- Let the nurse separately record administered, held, not administered, or cancelled outcome and time where relevant.
- Record every transition in medication event history.
- If a recent-dose/duplicate example is included, label it as informational demo context; no “safe to approve” badge.

## Deliverables

- Nurse request form and pending state.
- Doctor request queue and response card.
- Separate nurse outcome entry and event timeline.

## Done when

- Demo can show request → doctor response → nurse-reported outcome without conflating the three.
- All data is fictional and every action is attributed and timestamped.

## Scope guard

No prescribing, medication order creation, clinical dose validation, interaction checking, or real patient medication use. If this feature threatens the core workflow timeline, simplify it to a communication card.

## Knowledgebase references

- [MVP scope](../mvp-scope.md)
- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
