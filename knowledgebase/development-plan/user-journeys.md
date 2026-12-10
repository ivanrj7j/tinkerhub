# User journeys and feature behavior

## Admin / charge nurse: prepare a shift

1. Sign in through an invited staff account or enter the clearly marked demo experience.
2. Open the pre-seeded ward and review its staff, beds, fictional patient details, scheduled tasks, and past-shift workload patterns.
3. Request a workload-balanced assignment suggestion.
4. Review estimated workload per nurse and the main reasons behind the suggestion.
5. Edit the proposal if needed, then confirm the assignment for the shift.
6. Adjust ward-level recurring task templates or edit a task for an individual bed/patient.

Ward setup itself is mocked for the hackathon; admins start from the seeded ward rather than creating a production hospital.

## Nurse: coordinate assigned work

1. See assigned beds and the next tasks due on the central board or mobile quick-action view.
2. Open a bed to view authorized patient details and its task timeline.
3. Mark a task done or delayed. A delay can include a brief reason such as being occupied with an emergency.
4. If overloaded or responding to an emergency, request cover for a specific task.
5. See whether another nurse accepted or declined and who now owns the work.
6. Submit a medication request through the fictional doctor communication flow; do not treat approval as proof that the medication was administered.
7. At shift end, review exceptions in the handover and activity history.

The mobile view prioritizes: see assigned work, update a task, request/accept cover, signal an emergency, and view request status.

## Doctor: respond to ward requests

1. See the full ward overview, active urgent items, and incoming fictional medication requests.
2. Open a request to see its bed, medication request details, requesting nurse, and relevant fictional history.
3. Approve or reject the request, or send a quick coordination response such as “Coming now” or “Send junior resident.”
4. See a timestamped record of the response. A nurse separately records administration if applicable.

## Activity history

Record the staff member and timestamp for meaningful workflow events: task creation/edit, assignment confirmation, completion/delay, cover request and response, medication request and doctor response, and administration status update. The history should make handover and coordination easier to understand, not rank nurses.

## Related nodes

- [MVP scope and outcomes](mvp-scope.md)
- [Feature requirements](feature-requirements.md)
