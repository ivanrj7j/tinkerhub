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
- The original Phase 3 fallback for unavailable email delivery was pre-created accounts. The owner later authorized a temporary Phase 6 signup path for the fictional hackathon project.
- Phase 6 owner update: the fictional hackathon project now has a temporary email/password signup path to create Admin and Nurse test Auth accounts without repeated invitation emails. Supabase Confirm email must be disabled during this setup, and no account receives a role or ward access until the owner runs the controlled provisioning SQL. This owner-directed exception does not change the invited-account model for a future pilot.

## Deliverables

Security follow-up: staff workspace URLs require an active signed-in staff profile and the matching role. An Auth account awaiting profile provisioning is directed to `/access-pending`; `/signin` and `/signup` are guest-only. Demo personas use separate `/demo/*` URLs with local data and cannot open staff URLs. The `/demo` chooser may retain an existing Auth session for convenient role previews, but it grants no staff access.

- Sign-in/invited account flow.
- Profile/role lookup and ward access behavior.
- Demo entry that consistently selects seeded roles and restores the intended view.

## Done when

- Signed-in users land on the correct role-appropriate experience.
- A nurse's name selection on a shared display only filters the view; it never grants access to protected patient details.
- Demo role switching can exercise all four personas without modifying real staff roles.

## Scope guard

No OAuth, hospital SSO, production staff directory integration, or public self-signup for a future hospital pilot. The Phase 6 hackathon signup exception grants no ward access by itself. Patient identifiers stay hidden on shared views.

## Knowledgebase references

- [System boundaries](../../technical-plan/system-boundaries.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
