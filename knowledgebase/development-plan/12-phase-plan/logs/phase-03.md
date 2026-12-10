# Phase 03 log — Invited sign-in, roles, and demo entry

## Work completed

- Cross-referenced the Phase 03 plan, access and data protection, UI flows, system boundaries, and current Supabase schema.
- Added test-first role parsing, role landing, and route access rules in `frontend/src/auth/access.ts`. The four focused unit tests in `access.test.ts` were run before implementation and failed because the module did not exist, then passed after implementation.
- Added a Supabase browser client and session/profile/ward access lookup. Only an active staff profile with a recognized role is accepted.
- Added invited email magic-link sign-in with `shouldCreateUser: false` and `/auth/callback`, role-specific landing pages and navigation, sign-out, and missing-profile feedback.
- Added four fictional demo personas (Admin, Doctor, Nurse A, Nurse B) with a visible demo label and role switcher. Demo selection changes local view state and does not create or alter a staff profile. A later Phase 04 correction preserved the existing staff session while keeping demo board data local, avoiding another email sign-in.
- Added the Phase 03 read-policy migration. Security-definer scope helpers avoid RLS recursion; active authenticated staff can read only their hospital and permitted wards. Patient identity reads require hospital admin or an admission in an authorized ward. Anon reads and all client writes remain denied.
- Added `supabase/provision_invited_staff.sql` as a controlled SQL Editor setup script for an invited Auth user, one role, and demo ward access. No personal email is stored in the repository.
- Updated the root, frontend, and Supabase setup documentation.

## Verification and current status

- `npm.cmd run test:unit`: 4 passed. The first run failed for the expected missing implementation.
- `npm.cmd run build`: passed. Vite reported a non-blocking bundle-size warning after Supabase was included.
- A direct read-only PostgREST request using the configured anon key returned zero `beds` rows, confirming the public key cannot read the seeded ward data under the current RLS policies.
- The owner reported sending an invitation and successfully running the read-policy migration and staff provisioning script. The accepted invitation opened the app on the Nurse **My Tasks** landing page. The owner also supplied screenshots of all four demo persona destinations.
- Browser UI inspection was unavailable to the agent. The owner can confirm the flow with the steps below.
- After the owner requested cross-project checks for every phase, the frontend unit tests were rerun (4 passed) and its build passed. The backend compilation check passed. Backend `unittest discover` found 0 tests and exited with “NO TESTS RAN”; no backend feature behavior was added in Phase 03.

## Try Phase 03 yourself

1. In Supabase **Authentication → URL Configuration**, set **Site URL** to `http://localhost:5173` and allow `http://localhost:5173/auth/callback` in **Redirect URLs**. Invite one email you control under **Authentication → Users**. Keep the address private.
2. In **SQL Editor**, run `supabase/migrations/202612100002_auth_read_policies.sql` once. Then open `supabase/provision_invited_staff.sql`, change its placeholder email to the invited address and choose a `staff_role` (`ADMIN`, `DOCTOR`, or `NURSE`), and run it. Expect a notice that the invited account has a profile and ward access. Existing roles are not overwritten.
3. From the repository root in PowerShell, run:

   ```powershell
   cd frontend
   npm.cmd ci
   npm.cmd run test:unit
   npm.cmd run build
   npm.cmd run dev
   ```

   Expect four passing access tests, a successful build, and a Vite URL at `http://localhost:5173`.
4. Open `/signin`, enter the invited email, and follow the received magic link. Expect the role landing page: `/admin` for Admin, `/doctor` for Doctor, `/tasks` for Nurse. The header should show the staff name and role. A missing profile should show an access message rather than a protected screen. Sign out when finished.
5. Open `/demo`, choose each fictional persona, and switch among them with the header selector. Expect Admin → `/admin`, Doctor → `/doctor`, Nurse A/B → `/tasks`. The header must say **Demo mode**. Exit demo to return to the guest Ward shell. Demo views contain placeholders and no patient identifiers.
6. As a guest, directly open `/admin`, `/doctor`, or `/tasks`. Expect a redirect to `/signin`. In a demo Nurse view, directly open `/admin`; expect a redirect to `/tasks`.

## Owner observations — 2026-12-10

- The owner sent an Auth invitation and asked about the redirect port. `5173` is the Vite port; local Site URL and callback redirect instructions were supplied.
- The owner reported both SQL Editor actions succeeded and displayed “Success. No rows returned,” which is normal for the migration and provisioning `DO` block. The signed-in role view has not yet been confirmed.
- The owner reported sending and accepting the invitation.
- The owner then confirmed the invitation opened the app on **My Tasks**, matching the configured `NURSE` landing route. The exact header text and ward-access indicator were not reported.
- The owner supplied screenshots for Admin, Doctor, Nurse A, and Nurse B in demo mode. They show **Admin workspace**, **Doctor requests**, and **My Tasks** for each nurse, with the matching route selected in navigation. The captures cut off the far-right header, so they do not visually confirm the **Demo mode** label; that label is present in the app code.
- During Phase 04 the owner reported limited invitation/email sends on the Supabase free plan. Demo entry was changed to preserve the existing session; the owner was not asked to resend an invitation.

## Knowledgebase confirmation and remaining work

- Auth identities map to one hospital role and ward access. Demo personas remain presentation state and cannot fetch protected records. The shared Ward route remains an identifier-free placeholder. No public signup, OAuth, or password flow was added.
- Phase 04 must build a deliberately sanitized shared ward data source. Task, cover, medication, and admin mutations remain denied until their later feature phases add reviewed transitions and policies.
- Phase 03 completion criteria are met for the invited Nurse flow and all four fictional demo personas. Real Admin and Doctor sign-in flows were not exercised because those Auth accounts have not been provisioned; role landing and route access for them are covered by unit tests. The shared nurse-name filter and sanitized live ward board belong to Phase 04.
