# Development Guide

## Project

This repository contains the Ward Coordination prototype: a React + TypeScript frontend, a FastAPI backend, and a planned Supabase data and auth layer. The product helps ward staff coordinate task ownership, workload, coverage, and shift handover. The approved delivery sequence is documented in `knowledgebase/development-plan/12-phase-plan/README.md`.

## Feature work is test-first

- For every feature, write the relevant unit tests before implementing the feature.
- Run the new tests and confirm they fail for the expected reason before writing the implementation.
- Implement the smallest change that makes those tests pass, then rerun the relevant tests.
- Keep unit tests focused on feature behavior and deterministic domain logic. Do not add unit tests for documentation edits, formatting, dependency/configuration changes, or other work that does not add or change a feature.
- Do not create tests solely to increase coverage. Add tests when the work is feature development or changes feature behavior.
- If a feature cannot reasonably be covered by unit tests, explain why in the change summary and use an appropriate manual or static verification instead.

## Project boundaries

- Use fictional data only. Do not add real patient, staff, or hospital records or secrets to the repository.
- Keep direct patient identifiers off the shared ward board; reveal them only in an authorized detail view when the planned workflow requires it.
- Treat workload assignment as a transparent recommendation for staff review and confirmation, not a clinical staffing decision.
- Medication communication is a fictional demo workflow. Do not implement prescribing, clinical dose validation, medication safety decisions, or claims that an approval proves a medication is safe.
- Do not claim that the prototype eliminates missed tasks or is ready for clinical use.
- Keep the central desktop/tablet ward board as the primary experience and support nurse quick actions on mobile.
- Follow the approved phase plan and preserve a working end-to-end core workflow as features are added.

## Implementation practices

- Keep changes aligned with the existing React + TypeScript, FastAPI, and Supabase architecture and the project knowledgebase.
- Prefer small, reviewable changes within the current phase. Avoid adding dependencies or abstractions without a concrete feature need.
- Keep credentials and service-role secrets out of frontend code and version control.
- Update relevant documentation when a feature changes setup, behavior, data assumptions, or the phase plan.
- In the completion summary, state what changed and what verification was performed; identify any unverified behavior plainly.
