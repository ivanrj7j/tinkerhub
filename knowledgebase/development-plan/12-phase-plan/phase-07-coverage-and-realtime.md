# Phase 7 — Emergency cover and live ownership updates

## Goal

Prerequisite: [staff onboarding and Admin roster](phase-06-staff-onboarding.md) must let an Admin add a second participating Nurse without repeated email invitations.

**Suggested timebox: 60 minutes.**

Enable nurses to ask each other for help and make task ownership changes visible across the ward immediately.

## Work

- Add emergency signal and explicit cover request for a task or a small selected set of tasks.
- Show the receiving nurse the bed/task, due time, urgency, and requesting nurse.
- Support accept, decline, requester cancellation, and expiration states.
- On accept, transfer the task owner once and retain the prior owner in history.
- Publish authorized task/cover/assignment changes to open ward and nurse views.
- Add visible connection status and a recover/refresh behavior for a dropped realtime connection.
- Prevent duplicate acceptance and stale state from silently overwriting newer ownership.

## Deliverables

- Cover request card and response actions.
- Live updated task owner and board status.
- Activity history for request and response.

## Done when

- Nurse A can request cover and Nurse B can accept or decline.
- Accepted ownership is consistent across views and the task timeline records both nurses.
- Repeated/competing actions resolve to one clear outcome.

## Scope guard

Do not add offline task writes or complex notification delivery. Demo alerts can be in-app and visible while the app is open.

## Knowledgebase references

- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
