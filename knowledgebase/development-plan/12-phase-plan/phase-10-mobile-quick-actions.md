# Phase 10 — Mobile quick-action experience

## Goal

**Suggested timebox: 45 minutes.**

Make the core nurse workflow usable from a phone while keeping the shared ward web board as the primary product surface.

## Work

- Refine the responsive nurse My Tasks view for a narrow viewport.
- Keep the mobile task row minimal: task, bed label, due time/status, and current owner when useful.
- Make Done, Delay, Request Cover, and Emergency easy to reach with large touch targets.
- Keep identifiers hidden in the list; reveal patient detail only after explicit open and authorization.
- Keep navigation between My Tasks, Ward, and Handover simple without deep menus.
- Ensure the task action feedback and connection status are clear on mobile.

## Deliverables

- Mobile task list and quick-action layout.
- Responsive bed detail and cover response interactions.

## Done when

- A nurse can see assigned work and complete/request cover in a small-screen view with minimal text.
- The view remains understandable without relying on color alone.
- Mobile and desktop show consistent task/owner state.

## Scope guard

Do not build a separate native application, offline queue, push notifications, or every admin/doctor screen for mobile.

## Knowledgebase references

- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [Domain rules](../../technical-plan/domain-rules-and-live-behavior.md)
