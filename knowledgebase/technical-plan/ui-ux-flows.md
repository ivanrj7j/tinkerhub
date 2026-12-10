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
