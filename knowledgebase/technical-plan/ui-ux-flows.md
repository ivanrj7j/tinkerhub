# UI/UX flow plan

## Three experience modes

### 1. Shared ward display

Designed for a nursing station display/tablet that can remain on the ward overview.

- Start at **Ward quick info**: beds needing attention, due soon, overdue, active cover requests, and workload per nurse.
- Provide a fast **My Tasks / Ward** switch. A nurse may select their name to filter the board to their assigned tasks; this is only a view filter.
- Show a compact all-ward grid with bed label, task state/urgency, next due task, and responsible nurse. Hide direct identifiers.
- Clicking a bed opens a side panel to preserve ward context. Authorized staff can open patient details from there.
- Include a toggle to **Bed Grid / Time-Batched Rounds**.
- Use explicit text labels/icons with status colors so color is not the only signal.
- Recent activity feed placement is intentionally unresolved until screen layout is prototyped; handover/history remains available as a dedicated view.

### 2. Regular web application

For active individual use, not necessarily left open all day.

- Persistent primary navigation: **My Tasks**, **Ward**, **Handover**.
- Admin views add staff/ward settings, recurring task templates, and shift assignment review.
- Doctor views add a full ward overview and medication request queue.
- Nurse views prioritize assigned tasks, task updates, coverage, emergency signal, and request status.
- Patient identifiers appear only inside an authorized patient detail view.

### 3. Mobile quick-action view

Keep text minimal. Default screen shows a nurse's assigned task list with only task label, bed number, due time/status, and the most relevant action. Patient identifiers remain hidden unless the user explicitly opens patient details.

Persistent/high-priority quick actions: **Done**, **Delay**, **Request Cover**, **Emergency**. Medication request status should be easy to find but should not dominate routine task actions.

## Screen inventory

1. Sign-in and invited account landing.
2. Clearly labeled demo role switcher/entry.
3. Shared ward quick-info board.
4. My Tasks view.
5. Ward grid and time-batched rounds.
6. Bed side panel and patient/admission detail.
7. Workload suggestion review/confirm screen.
8. Cover request/accept/decline surface.
9. Doctor medication request queue/detail/response.
10. Nurse medication outcome recording.
11. Handover and activity history.
12. Admin recurring task templates and shift configuration.

## Screen-by-screen specification

### A. Shared ward quick-info board

**Purpose:** Let staff see the ward's current coordination state at a glance.

**Header:** Hospital/ward name, active shift, connection indicator, and **My Tasks / Ward** view switch.

**Quick info row:** Due soon, overdue, open cover requests, and per-nurse estimated workload. Keep counts compact and pair them with labels.

**Main content:** Bed grid by default; optional time-batched rounds list. A bed tile shows local bed label, occupancy, highest-priority task state, next due time, and responsible nurse. Direct patient identifiers are never shown here.

**Actions:** Select nurse filter, switch grid/rounds, open a bed detail side panel, and switch to Handover. Nurse selection is a display filter only.

### B. My Tasks

Show the selected/authenticated nurse's work in due-time order, with overdue/due-soon tasks first. Each row includes task label, bed label, due time, status, and current owner. Primary actions are Done, Delay, and Request Cover. Show a clear empty state when the nurse has no assigned work.

On the shared screen, selecting a nurse filters the view but does not authorize patient-detail access or task edits. In the normal signed-in app, permissions determine which actions are enabled.

### C. Ward grid and rounds view

- **Bed Grid:** Spatial/compact overview for checking distribution across the ward.
- **Rounds:** Group tasks by next due window (for example, “Due in the next 30 min”) so nurses can plan a pass without opening each bed.
- Both views share the same filters, ownership labels, statuses, and side-panel behavior.
- Provide text and shape cues in addition to color: `Due`, `Overdue`, `Waiting for cover`, `Done`.

### D. Bed side panel and patient detail

The side panel preserves the board behind it and contains bed label, occupancy, assigned nurse, active tasks, due timeline, recent task events, cover state, and quick links. A separate patient detail section reveals the seeded name/MRN and admission context only to an authorized staff session. Keep the patient identity visually distinct from the physical bed label to avoid treating the bed number as identity.

### E. Workload recommendation review

Show current assignment and recommended assignment side by side. For each nurse show estimated workload and task mix. Explain the largest balancing factors in plain language (for example, task count, estimated effort, or recent cover load). Allow bed assignment edits, then require an explicit **Confirm shift assignments** action. After confirmation, show who confirmed and when.

### F. Cover request

Request card identifies the task/bed, urgency, requesting nurse, and optional preset reason. The receiving nurse sees **Accept** and **Decline**. Once accepted, show the new owner on the task and the previous owner in the event history. Make it clear if a request is already accepted, declined, cancelled, or expired.

### G. Doctor request queue

Group fictional medication requests by pending/responded state and ward. A request detail displays bed, authorized patient details, selected predefined medication, requester, and relevant informational context. Actions: Approve, Reject, or quick coordination reply. Display a clear note that approval is not medication administration. The nurse outcome control is a separate action in the nurse's view.

### H. Handover and activity history

Handover is scoped to a ward and shift. Show unresolved tasks, overdue/delayed items, open medication responses, accepted coverage transfers, and a small nurse-work summary. Include an activity timeline with actor and timestamp for meaningful actions. The exact placement of a compact “recent activity” strip on the central board remains a later layout decision; detailed history lives here or in a task/admission detail.

### I. Admin recurring task and shift setup

The Phase 6 onboarding extension adds **Staff and access** before Phase 7: a hospital-wide roster, pending request list, and Admin approval of a Nurse or Doctor into a ward and optional current/planned Nurse shift. An account with no profile stays on the access-pending screen and can submit or correct its name. The roster includes staff outside the selected workload-review shift. Signup never selects its own role or ward.

Admins can edit ward-level recurring templates, pause or change a template for an individual admission, and review the effect on future task occurrences. Shift setup selects participating nurses and opens the workload recommendation. Mock ward creation/bed setup is outside the hackathon interaction; the demo opens a pre-seeded ward.

### J. Mobile quick-action view

Use a single-column task list with short labels, large touch targets, minimal explanatory copy, and sticky/high-priority Done, Delay, Request Cover, Emergency actions. Show bed label and due/status information; hide names/MRNs until the nurse opens patient details. Make the ward/task/handover switch accessible without deep menus.

## Role and view matrix

| Role/view | Default landing | Main actions | Patient identifier visibility |
|---|---|---|---|
| Shared ward display | Ward quick info | Filter My Tasks, open ward details, review urgent work | Hidden |
| Nurse | My Tasks | Done, delay, request cover, emergency signal, medication outcome | Authorized detail view only |
| Doctor | Ward overview/request queue | Respond to medication communication, send quick reply, inspect authorized ward details | Authorized detail view |
| Admin | Ward overview/shift setup | Manage staff access, templates, assignment suggestion, confirm shift | Authorized detail view |

## Navigation and feedback

- Persistent primary navigation: **My Tasks**, **Ward**, **Handover**.
- Contextual actions appear in the bed/task side panel rather than creating deep page stacks.
- After a write, keep the user in context and show a concise confirmation with the updated state/owner.
- On failure, retain form values when safe, explain the issue in plain language, and offer retry or refresh.
- Show “Live” or “Reconnecting” status. While disconnected, make unavailable writes visibly disabled or clearly unsaved.

## Key interaction flows

### Select own task view

From shared board → choose **My Tasks** → select nurse/profile filter → see assigned tasks → switch back to **Ward** without losing the selected shift context. A filter does not grant additional access.

### Open a bed

Tap bed tile → side panel shows bed status, current task/owner/timeline and safe operational context → choose patient details if authorized → return to board with context preserved.

### Request cover

Open task → Request Cover → optional preset reason → urgent/normal indication → other nurse sees request → accepts/declines → requester sees result and owner updates.

### Complete or delay task

Task action → Done or Delay → timestamp and actor recorded → completion schedules next recurring instance when applicable → board and handover refresh.

### Doctor request

Nurse opens admission detail → selects a predefined medication → submits request → doctor opens queue item and approves/rejects/sends quick response → nurse separately records administered/held/not administered/cancelled outcome as applicable.

### Shift setup

Admin selects shift and nurses → asks for a workload suggestion → compares recommended workload to current/simple split → reviews rationale → edits/accepts → confirms assignments → staff views refresh.

## Interaction and accessibility rules

- Every actionable status has text, not color alone.
- Keep primary nurse actions reachable with one or two taps.
- Confirm consequential changes such as assignment confirmation, medication response, bed move, discharge, and task cancellation.
- Show action success/failure feedback and preserve user context after updates.
- Avoid long text on mobile; use detail views for explanation.

## Related nodes

- [MVP scope](../development-plan/mvp-scope.md)
- [Access and data protection](access-and-data-protection.md)
- [Domain rules and live behavior](domain-rules-and-live-behavior.md)
