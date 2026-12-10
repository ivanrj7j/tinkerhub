# Phase 07 log — Emergency cover and live ownership updates

## Work completed

- Read the Phase 07 node, feature requirements, domain rules, data model, access rules, UI flows, and system boundaries. Rechecked the **Done when** criteria: Nurse-to-Nurse request/response, consistent accepted owner with both Nurses in history, and one outcome for repeated or competing actions.
- Wrote four frontend cover tests before the new module existed and observed the expected missing-module failure. Added deterministic demo request, accept, decline, cancel, and expiry transitions. Acceptance changes one task owner and records both Nurses; duplicate or stale responses fail clearly. Cover state stays in the demo browser tab across role switches and refreshes and never uses a retained staff session.
- Added normal and emergency **Request cover** controls on owned open tasks. The requester chooses another participating Nurse and an optional preset reason. My Tasks shows incoming and outgoing cards with bed, task, due time, urgency, requester, status, and Accept/Decline/Cancel actions. Ward shows open requests and a Waiting for cover label on affected beds and tasks. The task activity timeline displays request and response events.
- Added migration `202612110008_cover_and_realtime.sql`: emergency/expiry fields, one-task request and response RPCs, authorized expiry on ward refresh, and a task-change trigger that closes stale open cover. Request/response use row locks, active Nurse and shift membership checks, the existing one-open-request index, and event records. Acceptance transfers only the task owner. Direct browser table writes stay denied by RLS.
- Published tasks, task events, cover requests, and assignment reviews through Supabase Realtime. Signed-in Ward/My Tasks views reload authorized data after a change or reconnection, display Live/Connecting/Reconnecting, and pause actions when the live connection is unavailable. Manual Refresh remains available. No offline writes or external notification delivery were added.
- Added a read-only SQL catalog verifier, updated setup documentation, and linked this log from the phase index.
- Responded to the owner's Phase 06 roster screenshots: existing shift selectors now show start and end date/time, and a successful shift join links directly to that shift's assignment review. The related observation and follow-up are also recorded in the Phase 06 log.

## Files added or changed

- Frontend: `frontend/src/ward/coverFlow.ts`, `coverFlow.test.ts`, `WardBoard.tsx`, `board.ts`, `board.test.ts`, `demo.ts`, `loadWard.ts`, `frontend/src/index.css`, `frontend/package.json`.
- Shift review follow-up: `frontend/src/staff/onboarding.ts`, `onboarding.test.ts`, `StaffManagement.tsx`, `frontend/src/assignment/AssignmentReview.tsx`.
- Supabase: `supabase/migrations/202612110008_cover_and_realtime.sql`, `supabase/verify_phase07.sql`, `supabase/README.md`.
- Documentation: root and frontend READMEs, Phase 06 and 07 logs, phase index.
- Setup/dependencies: no new package or secret. Migration 008 must be applied to the owner's fictional Supabase project before signed-in cover controls can work.

## Verification performed

- Frontend `npm.cmd run test:unit`: **33 passed**, including four new cover tests, one shift-window/review-link test, and the later bed/task ownership distinction test. Each new behavior's test was run red for its missing implementation or export first.
- Frontend `npm.cmd run build`: **passed**. Vite reported its existing non-blocking large-bundle warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed**; no backend feature changed, so no new backend unit test was added.
- Backend `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**.
- `git -c safe.directory=D:/Projects/tinkerhub diff --check`: **passed** with Windows line-ending notices only.
- The migration and SQL verifier could not be executed from this workspace. There is no connected Supabase SQL tool or local Postgres client, and the Docker daemon is unavailable. **Owner report, 2026-12-11:** migration 008 and `verify_phase07.sql` both succeeded in the project's SQL Editor. This confirms installation and the verifier's catalog assertions. The owner later observed a live request and acceptance, detailed below.
- No browser automation was used, per the owner's instruction. The rendered cover cards, mode switch, and desktop/narrow layout need owner observation. Unit tests establish the deterministic cover behavior but cannot establish rendered appearance or live subscriptions.

## Try Phase 07 yourself

1. In the **fictional Supabase project's SQL Editor**, run `supabase/migrations/202612110008_cover_and_realtime.sql` after migrations 001–007, then run `supabase/verify_phase07.sql` as a separate query. Expect **Success. No rows returned** for each. The verifier is read-only. Neither query sends email. If one fails, share the exact error before trying signed-in cover.
2. From the repository root on Windows PowerShell, run:

   ```powershell
   cd frontend
   npm.cmd run test:unit
   npm.cmd run build
   cd ..\backend
   uv --cache-dir ..\.uv-cache run python -m unittest discover
   uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py
   ```

   Expect **33 frontend tests**, a successful frontend build, **4 backend tests**, and a silent successful compile. The Vite bundle warning does not fail the build.
3. Start the frontend with `cd frontend` and `npm.cmd run dev`. For a signed-in check, keep one existing Nurse session open as Nurse A and a separate session or private window as Nurse B. Both must already belong to the same active shift, with at least one pending or delayed task owned by Nurse A. No new invitation or sign-in email is required if those sessions/accounts already exist. If a Nurse is not on the shift, the Admin can add them at `/admin/staff`; this changes membership only. To change initial task owners, follow the success link to `/admin?shift=...`, suggest, edit, and confirm the plan.
4. In Nurse A's `/tasks`, choose **Request cover** or **Emergency** on one owned open task, select Nurse B, and send it. Expect a cover card with Waiting for cover. In Nurse B's `/tasks`, expect the same card to arrive while the page is open, showing the bed, task, due time, urgency, and Nurse A. Accept it. Expect the task to move to Nurse B's list, disappear from Nurse A's owned list, and show a `COVER_ACCEPTED` activity entry with the prior and new owner in Ward bed detail. Refresh both views and expect the same owner.
5. Repeat with a second open task and **Decline** it; expect Nurse A to retain ownership. Try another request and **Cancel** it as Nurse A; expect no owner change. A second response to a resolved request should show a clear stale/open-state error instead of changing ownership again. For an expired request, leaving it open for one hour and refreshing should show Expired and no owner change. Check the Live/Reconnecting indicator and manual Refresh behavior if the network disconnects.
6. For the local demo without extra accounts, open `/demo`, choose Nurse A, and request cover on `/demo/tasks`; switch to Nurse B with the role selector and accept or decline. Expect the Ward owner/timeline to change only on acceptance. Refresh the browser tab and expect the demo result to remain. Check the cards and controls at desktop and narrow phone width. Demo actions must never change the signed-in ward.
7. On `/admin/staff`, expect each existing shift option to show both start and end date/time. After adding a Nurse, use **Review this shift's assignments**. Expect `/admin` to open with that shift selected; beds and tasks stay with their old owner until **Confirm shift assignments**.

## Owner action and remaining checks

- **SQL setup is complete by owner report:** migration 008 and its verifier succeeded. No additional SQL or account invitation is needed for the live cover check.
- The owner observed one live two-Nurse request and acceptance and later confirmed the accepted owner history and Done event in B03's bed timeline. Decline, cancellation, expiry, competing responses, Realtime reconnect, and narrow layout remain unverified. Record later results here with the date and distinguish them from the automated checks above.
- New shift creation with editable start/end date and time is outside this phase. The current Staff selector joins an **existing** current or planned shift; the owner raised the need for a clearer scheduling workflow, which remains a later Admin feature decision.

## Owner browser observation — 2026-12-11

- The owner shared desktop screenshots of `/demo/tasks` as Nurse A and Nurse B. The lists are distinct: Nurse A has 18 actionable tasks and Nurse B has 17 in the shown demo snapshot. Both screens show the Shift cover section, zero cover requests, and Request cover/Emergency controls. This confirms rendered role switching and the initial cover controls in the local demo; no request or response is shown.
- The owner also shared a signed-in Nurse A `/tasks` screenshot. It shows a **Live** indicator, 25 actionable tasks for Nurse A in the shown ward state, zero cover requests, and Request cover/Emergency controls. The signed-in counts and owners differ from the local demo snapshot, as expected for separate data sources. This is owner-observed rendering, not an agent browser check.
- Still unverified: opening and sending a request, Nurse B receiving it, Accept/Decline/Cancel, owner change and timeline, narrow-screen usability, and reconnect behavior. The next focused check is to request cover for one task in Nurse A's signed-in view and inspect Nurse B's signed-in view.

## Owner live cover observation and layout follow-up — 2026-12-11

- **Owner observation:** In signed-in Nurse A's view, the owner opened a B03 Vitals cover form, selected Big Nurse and the preset reason **Temporary unavailability**, and sent the request. Big Nurse's live My Tasks view displayed the B03 request with bed/task, overdue due time, routine priority, requester, reason, and Accept/Decline controls. The owner accepted it. The card became **Accepted**, Big Nurse's task list gained B03, Big Nurse showed one pending task, and Nurse A's pending count fell from 25 to 24. This confirms live request delivery and one accepted ownership transfer in the owner's browser. It does not yet confirm the previous/new owner text in the bed timeline after refresh, decline/cancel/expiry, competing responses, or reconnection.
- **Agent follow-up from screenshot:** The open form squeezed the B03 task detail row. Changed the expanded row to place task details on a full-width line with actions and the form below it, and updated the list description to mention cover. This is a layout/copy correction, so no new feature unit test was added. The revised rendered layout still needs owner observation; no browser automation was used.
- **Follow-up verification:** Frontend **32 tests** and build passed; backend **4 tests** and syntax compilation passed; `git diff --check` passed with Windows line-ending notices. The result establishes static correctness of the layout edit, not its rendered appearance.

## Owner ward ownership observation and follow-up — 2026-12-11

- **Owner observation:** After Big Nurse marked the covered B03 Vitals task Done, it disappeared from Big Nurse's actionable My Tasks list. The Ward screenshot still showed B03 with a Vitals task owned by Demo Staff and a different due time. This is the next separate pending task for that bed; completing the covered occurrence does not complete or transfer other B03 tasks. The old tile displayed only that next task's owner, which made the distinction hard to see.
- **Feature correction:** Wrote a board ownership test first; it failed on the missing helper. The board now derives the next open task and distinct open task owners separately from shift bed responsibility. The signed-in loader reads the current active shift's confirmed `shift_bed_assignments`; demo beds retain their local bed responsibility across task cover and refresh. Bed tiles label **Next task**, **Shift bed**, and **Open task owners** when several Nurses own open work. Bed detail repeats the shift responsibility and open task owners while retaining completed task events in the timeline. Accepted cover still transfers one task only.
- **Verification:** Frontend **33 tests** and build, backend **4 tests** and syntax compilation, and `git diff --check` all passed after the correction. At that point the revised Ward tile and bed panel had not yet been visually observed; the later panel observation is recorded below. No new SQL migration is required because the shift bed assignment read policy already exists.

## Owner B03 timeline observation — 2026-12-11

- **Owner observation:** The revised B03 panel shows **Shift bed responsibility: Nurse A**, **Open task owners: Demo Staff**, and four task records. The completed Vitals record shows owner Big Nurse with `COVER_REQUESTED` by Nurse A, `COVER_ACCEPTED` by Big Nurse with Nurse A → Big Nurse, and `DONE` by Big Nurse. This confirms the signed-in cover transfer and preserved activity history after refresh. The other three B03 records remain open and are why B03 still appears overdue.
- **Repository trace:** The open B03 Vitals came from the Phase 04 ward seed, Vitals recheck from the Phase 05 recurrence seed, and `Account demo: Vitals recheck` from the optional Phase 05 account-task seed. The completed Vitals came from the Phase 06 real-account setup. These scripts add distinct task records to the same active fictional admission at different due times; the signed-in ward loads them from Supabase. They are not local `/demo/*` persona state. Their overlap makes the test ward busy and can look like duplicate work, but the cover transfer changed only the selected Phase 06 task.
- **Follow-up:** The owner can continue using this fictional project for the Phase 07 check. No task rows were deleted or silently hidden; a later controlled demo reset/archival flow should address accumulated phase-seed work before a clean presentation. The revised bed detail is owner-observed; the full revised tile at narrow width is still unverified.

## Subsequent owner reset direction — 2026-12-11

- After the B03 explanation, the owner explicitly requested removal of all prior fictional app accounts and cumulative seed rows, removal of the local `/demo` role switcher, and a clean ten-account scenario. This supersedes the prior suggestion to keep the accumulated Phase 7 dataset for presentation. The repository reset and new setup workflow are recorded in [post-Phase 07 roster reset](post-07-roster-reset.md). Live execution remains owner-only until the dedicated project's SQL/Admin access is available.
