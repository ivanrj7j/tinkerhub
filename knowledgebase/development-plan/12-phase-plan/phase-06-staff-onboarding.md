# Phase 6 extension — Staff onboarding before cover work

## Why this is before Phase 7

The initial sign-up flow created an Auth account without a name or an in-app way to request staff access. SQL setup could provision two Nurses, but the Admin screen showed only participants of one shift. Phase 7 cover needs real participating Nurses who can be found and assigned without repeated invitations or SQL for every account.

## Work

- Collect a full name during password sign-up. Treat self-reported name and Auth metadata as untrusted display input, never as a role or access grant.
- Store a pending onboarding request tied to the Auth user and the single seeded hospital. A signed-in account without a staff profile remains on `/access-pending` and can submit or correct its request.
- Add a signed-in Admin roster of all staff profiles in the Admin's hospital, including people outside the selected shift. Show ward and current/planned shift membership.
- Let an active Admin approve a pending request as Nurse or Doctor for one ward, optionally placing a Nurse on a current or planned shift. The database validates the Admin, hospital, ward, shift, and pending state atomically.
- Let an Admin add an existing active Nurse to a current or planned shift only when that Nurse already has access to the shift's ward. This does not change bed or task ownership.
- Keep bootstrap Admin creation in the controlled SQL setup. No self-signup, browser role selector, or demo persona grants Admin rights.
- Keep the fixed Nurse A/B personas only in the local demo. Signed-in pages use staff profiles and shift membership.

## Done when

- A new account can supply a name and see a pending access request without gaining a staff route.
- The Admin roster shows all hospital staff, including a Nurse not on the selected shift.
- An Admin can approve a pending Nurse with ward and optional shift membership; that Nurse can reload and enter the staff workspace.
- An Admin can add an existing authorized Nurse who is not yet on the selected shift, then use the Phase 6 workload review to confirm any bed/task reassignment.
- A non-Admin cannot approve or choose their own role, ward, or shift.
- Phase 7 can choose from Nurses participating in a shift. Bed/task responsibility still changes only through the confirmed assignment workflow.

## Scope guard

This self-signup path is for the one-hospital fictional hackathon project. A multi-hospital or real deployment needs an invitation or hospital-code enrollment design and a security review. Do not add service-role credentials to the browser. In-app editing, deactivation, or invitation of existing staff is later Admin work.

## Knowledgebase references

- [Phase 3 access](phase-03-auth-and-demo-entry.md)
- [Phase 6 workload](phase-06-workload-assignment.md)
- [Phase 7 cover](phase-07-coverage-and-realtime.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [Data model](../../technical-plan/data-model.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
