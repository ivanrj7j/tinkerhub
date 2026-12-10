# Phase 1 — Project foundation and app shell

## Goal

**Suggested timebox: 30 minutes.**

Create a runnable, organized starting point for the React application and FastAPI service, using the approved library set without implementing ward workflows yet.

## Work

- Create the frontend with Vite, React, and TypeScript.
- Add Tailwind CSS, initialize shadcn/ui, and add Lucide React.
- Establish a small app shell with responsive page frame, typography/color tokens, navigation placeholder, and a shared ward-screen route.
- Create the FastAPI app shell with a health endpoint and a clear place for workload logic.
- Add environment-variable examples for local configuration; do not commit secrets.
- Add a short project README that explains how to run each part and where demo configuration belongs.
- Keep folders shallow and aligned with screens/domain areas; avoid abstract frameworks before a feature needs them.

## Deliverables

- Frontend loads on desktop/tablet/mobile sizes with placeholder screens.
- FastAPI service starts and returns a basic health response.
- Approved baseline packages are installed; optional libraries can wait until their screen is built.
- No patient data or secrets are committed.

## Done when

- A teammate can start the frontend and backend using the documented commands.
- Main navigation placeholders render and can be switched without errors.
- The shared-screen layout can use full width while normal pages remain readable.

## Scope guard

Do not implement authentication, database tables, chart packages, or a full design system in this phase. Use only enough styling to establish the layout.

## Knowledgebase references

- [Approved libraries](../../technical-plan/approved-libraries.md)
- [System boundaries](../../technical-plan/system-boundaries.md)
- [UI/UX flows](../../technical-plan/ui-ux-flows.md)
