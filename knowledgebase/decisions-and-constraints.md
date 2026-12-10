# Decisions and constraints

## Agreed product direction

- Main objective: help an understaffed ward coordinate tasks and reduce missed or delayed work.
- Primary product surface: central web ward board for desktop/tablet.
- Optional companion: mobile-friendly nurse interaction for updates and accepting coverage.
- Include an automatic workload assigner as a judge-visible differentiator, presented as a recommendation using past-pattern data and reviewed by staff.
- Build one responsive web app for the hackathon rather than separate web and mobile products.
- Intended stack: React frontend, FastAPI backend, and Supabase for as much authentication, data, access control, and realtime work as practical.
- Product should support multiple hospitals. A staff account belongs to one hospital and may access multiple wards; each account has one hospital role.
- The central display hides direct patient identifiers. Selecting a nurse filters the view; selection does not authenticate the nurse.
- Patient identity is hospital-scoped and separate from admission. Admissions have time-bounded bed assignments, and bed moves are retained.
- Staff activity history is append-only from the product's perspective. Patient/admission editing is not a hackathon focus; permissions need review before a pilot.
- Ward activity, handover, and small nurse-work analytics are visible to ward staff for now.
- Support invited sign-in alongside a clearly marked seeded demo role switcher.
- Owner-authorized Phase 6 demo setup also supports temporary email/password self-signup for test Auth identities without invitation email. Signup alone grants no staff profile or ward access; the pilot account model remains invitation-based.

## 12-hour demo scope

Recommended demo path: **set up one demo ward → review a workload-balanced assignment suggestion → nurse sees due work → request/accept task coverage → update status → view handover exceptions.**

Use fictional seeded data, including direct identifiers only in authorized detail views. Keep configuration, assignment logic, and task coordination deterministic and explainable. Prefer a complete central workflow over broad feature coverage.

## Constraints and safety boundaries

- No real patient data or real hospital deployment in the hackathon prototype. Future hospital data needs a separate approved deployment and governance plan.
- Bed number is a location label, not patient identity.
- Do not claim “zero missed tasks” or a measured miss-rate reduction without evidence.
- Do not present a partial medication rule engine as proving that a medication is safe.
- Do not silently assign clinical responsibility; show a recommendation for staff review and confirmation.
- Real deployment would need hospital-approved privacy, security, identity, workflow, reliability, and integration review.

## Explicitly deferred for 12 hours

- EHR/HIS integration and automated ward import.
- Real medication ordering, clinical administration, or dose approval. A fictional request/response/status flow is included in the demo only.
- True offline multi-device conflict resolution.
- Validated clinical workload prediction.
- Voice transcription and SBAR generation.

## Related nodes

- [Feature graph](feature-graph.md)
- [Ward workflow](ward-workflow.md)
- [Evidence and assumptions](evidence-and-assumptions.md)
- [Technical planning](technical-plan/README.md)
