# System boundaries and responsibilities

## Intended stack

- **React:** responsive web experience for the shared ward display, regular staff web use, and mobile quick actions.
- **Supabase Auth:** invited staff sign-in and user sessions. A seeded demo role switcher is a separate, clearly labeled presentation path, not a production authentication mechanism.
- **Supabase Postgres:** normalized application records and constraints.
- **Supabase Row Level Security (RLS):** hospital and ward data boundaries as a second enforcement layer for client data access.
- **Supabase Realtime:** live changes to board-relevant records.
- **FastAPI:** custom workload recommendation logic and any orchestration that needs a trusted server-side boundary. It should not duplicate standard auth/database services without a reason.
- **Supabase Storage:** not needed for the MVP; defer unless a later requirement introduces files.

## Ownership rules

- Supabase Auth establishes the signed-in identity. Application records map that identity to one hospital role and ward access.
- Supabase RLS is responsible for protecting data even if the frontend is modified or a request is made outside the UI.
- FastAPI validates workload suggestion inputs, runs the deterministic scoring/balancing logic, and returns a proposed plan with rationale. The authorized user confirms the result through the application workflow.
- Standard task and cover state changes should have one clear source of truth in Postgres. Use database constraints/transactions for transitions where duplicate or racing actions would create confusion.
- The UI does not make clinical safety decisions. A medication request status is communication state; it does not equal an order or administration.

## Authentication and demo mode

- Production-style demo path: admin-invited staff accounts authenticate through Supabase Auth.
- Demo path: seeded role switching lets judges walk through admin, doctor, Nurse A, and Nurse B views quickly.
- The demo switcher must be visibly marked as demo-only and must never be described as the hospital's access-control mechanism.
- A nurse selection on the shared display only filters the view. It does not authenticate the nurse or authorize access to protected details.

## Scope boundary

For the hackathon, support one seeded hospital and ward while keeping organization and ward identifiers in the model so the product can scale to multiple hospitals. Manual admin setup is the future pilot baseline; automated hospital-system integration is deferred.

## Related nodes

- [Normalized data model](data-model.md)
- [Access and data protection](access-and-data-protection.md)
- [Domain rules and live behavior](domain-rules-and-live-behavior.md)
