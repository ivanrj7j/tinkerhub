# Ward Coordination frontend

React and TypeScript app for the signed-in ward board, Nurse work queue, Doctor communication, handover, Admin shift scheduling and assignment review, and staff roster.

## Run

From `frontend` on Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
```

Copy `.env.example` to the ignored `.env` and set the Supabase URL and anon key. Never place a service role key in a `VITE_` variable or tracked file.

`npm.cmd run test:unit` runs the focused frontend tests. `npm.cmd run build` type-checks and bundles the app.

## Access and current workflow

`/signin` and `/signup` are guest routes. Password sign-in is the default. Auth users without an active staff profile go to `/access-pending`; an Admin can review those requests at `/admin/staff`. The current fresh roster is provisioned directly with ten confirmed Auth users, so those accounts sign in without email links or approval requests.

`/ward` is the shared board. It shows beds, shift responsibility, next open task, and task ownership without patient identifiers. An authorized staff member can reveal fictional patient identity in bed detail. `/tasks` is the current Nurse's actionable queue, with Done, Delay, and cover controls. Completed work stays in the bed timeline and Ward rounds. `/admin` suggests a workload split for an existing shift and requires Admin confirmation. `/admin/staff` lists staff and can add authorized Nurses to existing shifts. Adding a Nurse to a shift alone does not transfer task or bed ownership.

Cover requests are scoped to one task and another active Nurse on its shift. Acceptance transfers that task only. Live updates refresh board state; mutating controls pause when Realtime is unavailable. The old local `/demo` role switcher and browser fixture have been removed. All role views now use signed-in fictional accounts.

Routine Auth session events keep the current staff workspace mounted. Ward task and cover refreshes keep the last loaded board visible; if a refresh fails, the board identifies its stale state and pauses actions until Retry succeeds.

Nurses send fictional catalog requests from bed detail. Doctors answer at `/doctor`; Nurses report an outcome separately. `/handover` shows shift exceptions, completed work, descriptive Nurse counts, and read-only activity with links to bed detail. Admins create shifts with a start time, duration, and participating Nurses at `/admin`, then review and confirm bed and task ownership. The reset, ten-account roster, and migrations are in [the Supabase README](../supabase/README.md). Communication responses do not represent prescriptions or clinical safety decisions.

A bed cannot submit the same catalog item while its prior request is still pending. The Nurse form explains that state and keeps Send disabled until another item is chosen or the pending request is answered. Other Supabase request errors show their returned message.

On a narrow phone, Nurse `/tasks` puts the assigned queue first and gives Done, Delay, Request Cover, and Emergency larger controls. `/admin` also contains interval-based recurring template edits, admission-specific exceptions, a presentation clock, and a guarded reset for the exact fictional ten-account project. The clock changes due-state display on Ward and Handover without rewriting stored times. Apply Supabase migrations 012 and 013 before using these Admin controls. The [demo runbook](../knowledgebase/development-plan/12-phase-plan/demo-runbook.md) describes the main and fallback presentation paths.
