# Ward Coordination

**A shared ward workspace for seeing who owns each task, reviewing workload, arranging cover, and handing over a shift.** This hackathon prototype follows one fictional General Medicine Ward across Admin, Nurse, and Doctor views. The central board is designed for desktop or tablet use; Nurses also have quick actions on a phone.

The project addresses a coordination problem: task lists, staff responsibility, urgent changes, and handover information can be hard to see together. Ward Coordination brings those events into one attributed workflow. It uses fictional data and has not been piloted in clinical care.

## Why I built it

This project began with a conversation with my mom, who is a nurse. I asked her what makes a shift harder to coordinate and used that conversation to shape a prototype around visibility of work, clear ownership, cover, and a useful handover. The product starts from her day-to-day perspective: when a ward is busy, staff need to know what is due, who is responsible, and what changed since they last looked. The demo turns those coordination moments into a visible workflow using fictional records.

## How a shift moves through the product

1. **Start with a shared picture.** The Ward board shows the active shift, beds, urgent and upcoming work, and the current owner of each task. Staff can switch between a bed overview and a rounds view without exposing patient identifiers on the shared screen.
2. **Review the load.** An Admin schedules participating Nurses and asks for a workload suggestion. The recommendation explains estimated effort; the Admin reviews it, makes edits, and confirms. This keeps the decision with staff.
3. **Record work where it happens.** A Nurse sees an assigned queue, marks a task Done or Delay, and can use the same actions in a phone layout. Completing a recurring task creates the next occurrence according to the applicable rule.
4. **Handle exceptions together.** A Nurse requests cover for a specific task when needed. The receiving Nurse accepts or declines. An accepted request changes task ownership and appears in the shared views and activity history.
5. **Close the loop at handover.** The next team sees what remains unresolved, what became overdue, which cover requests changed hands, and what was completed. A Doctor communication request has its own request, response, and Nurse-reported outcome trail.

This is a coordination workflow for a fictional ward. It does not replace local clinical judgment or clinical systems.

## What judges can see

| Area | Implemented experience |
| --- | --- |
| Shared ward board | Bed labels, occupancy, responsible Nurse, next open task, urgency, and due state, without patient identifiers on the shared board. Authorized staff can open bed detail for fictional identity, tasks, and history. |
| Nurse work | A personal task queue with Done and Delay, recurring tasks from rules, and completed work in the bed timeline. The phone layout puts the queue and larger quick actions first. |
| Workload review | A read-only FastAPI suggestion based on current tasks and baseline effort, with estimated minutes and a rationale. Admins can edit the draft and explicitly confirm bed and pending-task ownership. A suggestion alone changes nothing. |
| Shift and staff administration | Admin shift scheduling with participating Nurses, staff access requests and roster review, and adding authorized Nurses to an existing shift. Shift membership alone does not reassign work. |
| Cover and live coordination | A Nurse can request task-specific cover, including Emergency cover. Another participating Nurse can accept or decline; acceptance transfers that task. Ward and Handover refresh through Supabase Realtime, with a connection state and paused writes during reconnection. |
| Doctor communication | A Nurse sends a fictional catalog-item request from an authorized bed detail. A Doctor answers from a shared queue; a Nurse records the later outcome separately. Requests, replies, outcomes, and event history stay distinct. |
| Handover | Shift counts, unresolved and overdue work, delayed tasks, pending Doctor communication, cover, high-acuity work, completed work, Nurse summaries, and attributed activity. |
| Alerts and demo controls | Focused alerts for open Emergency cover and overdue critical tasks; Admin recurring-template and admission-specific rule controls; a presentation clock that changes displayed due states without changing stored times; and a guarded, explicit fictional-ward reset. |
| Access and data boundaries | Supabase sign-in, staff roles, ward-scoped row-level security, and identity lookup only in authorized detail views. The old local role switcher is retired; the demo uses signed-in fictional accounts. |

Workload suggestions are for staff review, not clinical staffing decisions. Doctor communication is an informational fictional workflow; it does not prescribe, validate a dose, or establish medication safety. The prototype does not guarantee that tasks will be completed or never missed.

## Judge access

Sign in at `/signin` with this fictional Nurse account:

```text
Username: testnurse1@test.com
Password: password69
```

This account can try the Nurse task queue, ward board, cover controls, and handover. Admin and Doctor actions in the full demo require their respective role accounts.

## Three-minute demo path

1. **Admin:** In the dedicated fictional project, use the guarded reset only when ready to discard demo work history. Open `/ward` to show the shared board. A fresh seed has 41 beds, 21 occupied beds, one active shift, and seven Nurses.
2. **Admin:** Open `/admin`, request a workload suggestion, review its estimated-minute rationale, optionally edit a draft owner, and confirm assignments. Show that confirmation changes ownership.
3. **Nurse:** Open `/tasks`, complete or delay an owned task, then open `/handover` to show attributed history. At phone width, show the same quick actions in the compact queue.
4. **Two Nurses:** Request Emergency cover on a task and accept it in the second Nurse's signed-in session. Show the resulting owner on Ward and Handover.
5. **Admin:** Advance the presentation clock by 60 minutes to show due and overdue states, then return it to real time. Optionally show a fictional Nurse request, Doctor reply, and separate Nurse outcome.

The [demo runbook](knowledgebase/development-plan/12-phase-plan/demo-runbook.md) includes the talk track, exact path, and fallback if a live step fails. The [12-phase plan and logs](knowledgebase/development-plan/12-phase-plan/README.md) document delivery and verification.

## Architecture

| Layer | Responsibility |
| --- | --- |
| React + TypeScript + Vite | Signed-in role views, ward board, quick actions, Admin review, and handover. |
| FastAPI + Python | Read-only workload recommendation and health endpoint. |
| Supabase Auth + Postgres + RLS + Realtime | Fictional accounts and ward data, role and ward permissions, guarded write functions, and live update signals. |

The browser uses the public Supabase anon key. Keep service-role credentials out of browser code, `VITE_` variables, and version control.

## Try it locally

Use Node.js with npm, Python 3.12 or newer, `uv`, and a dedicated fictional Supabase project. The [Supabase setup guide](supabase/README.md) covers migrations, ten fictional accounts, seed data, and verification. Put the public project URL and anon key in the frontend's ignored `.env` file. The judge credential above is for a disposable fictional account; keep service-role credentials and other account passwords out of Git.

```powershell
cd frontend
Copy-Item .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm.cmd install
npm.cmd run dev
```

In another PowerShell terminal:

```powershell
cd backend
uv sync
uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open `http://localhost:5173` and sign in. The main views are `/ward`, `/tasks`, `/doctor`, `/handover`, `/admin`, and `/admin/staff`; access depends on the signed-in role. The API health check is at `http://localhost:8000/health`. See the [frontend](frontend/README.md) and [backend](backend/README.md) guides for app details and [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel setup.

## Validation status

The repository contains the 12-phase implementation and automated frontend and backend tests; the [phase logs](knowledgebase/development-plan/12-phase-plan/README.md) record their results. The owner confirmed the Phase 11 read-only SQL verifier output. The explicit reset, complete multi-role live path, rendered phone/tablet/desktop views, and Doctor communication flow still need observation in the fictional Supabase project. A later fresh-roster verifier reported an uneven per-Nurse distribution; the sequence relative to a reset is unknown. The [read-only diagnostic](supabase/diagnose_fresh_roster.sql) can inspect that state.
