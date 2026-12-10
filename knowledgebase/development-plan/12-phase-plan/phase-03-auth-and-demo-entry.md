# Phase 3 — Invited sign-in, roles, and seeded demo entry

## Goal

**Suggested timebox: 60 minutes.**

Let invited staff sign in and enter the correct role view, while preserving a fast and clearly marked judging path through seeded demo roles.

## Work

- Configure Supabase Auth for invited accounts; admin invitation is the intended account creation path.
- Map authenticated identities to a staff profile, one hospital role, and ward access.
- Add route guards and role-aware navigation for admin, doctor, and nurse views.
- Add seeded fictional users and a demo role switcher for Admin, Doctor, Nurse A, and Nurse B.
- Keep the role switcher visibly in demo mode and prevent it from being confused with actual account authorization.
- If email delivery/invitation setup is unavailable during the hackathon, document a controlled demo fallback using pre-created accounts rather than open public signup.

## Deliverables

- Sign-in/invited account flow.
- Profile/role lookup and ward access behavior.
- Demo entry that consistently selects seeded roles and restores the intended view.

## Done when

- Signed-in users land on the correct role-appropriate experience.
- A nurse's name selection on a shared display only filters the view; it never grants access to protected patient details.
- Demo role switching can exercise all four personas without modifying real staff roles.

## Scope guard

No OAuth, hospital SSO, production staff directory integration, or public self-signup. Patient identifiers stay hidden on shared views.

## Knowledgebase references

- [System boundaries](../../technical-plan/system-boundaries.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
