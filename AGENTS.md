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
- Demo role switching may preserve a staff browser session to avoid repeated sign-in emails. Every demo view must still use fictional local data and must never use that retained session to fetch or mutate protected records under a demo persona.
- Treat workload assignment as a transparent recommendation for staff review and confirmation, not a clinical staffing decision.
- Medication communication is a fictional demo workflow. Do not implement prescribing, clinical dose validation, medication safety decisions, or claims that an approval proves a medication is safe.
- Do not claim that the prototype eliminates missed tasks or is ready for clinical use.
- Keep the central desktop/tablet ward board as the primary experience and support nurse quick actions on mobile.
- Follow the approved phase plan and preserve a working end-to-end core workflow as features are added.

## Implementation practices

- Keep changes aligned with the existing React + TypeScript, FastAPI, and Supabase architecture and the project knowledgebase.
- Before starting each phase, read its phase node and the relevant product and technical knowledgebase pages. During implementation, cross-reference them whenever a data field, behavior, permission, or boundary is uncertain; do not invent missing product details. After implementation, compare the result with the phase's **Done when** criteria and relevant knowledgebase rules, and record gaps in the phase log.
- Prefer small, reviewable changes within the current phase. Avoid adding dependencies or abstractions without a concrete feature need.
- Keep credentials and service-role secrets out of frontend code and version control.
- Update relevant documentation when a feature changes setup, behavior, data assumptions, or the phase plan.
- In the completion summary, state what changed and what verification was performed; identify any unverified behavior plainly.
- When changing views or navigation, check the rendered routes and mode switches at relevant screen sizes. Unit tests for data and available controls do not establish that two views look or behave distinctly. If direct visual inspection is unavailable, record that limit in the phase log and ask the owner for a focused observation.

## Working with the project owner

- After completing each phase, write `knowledgebase/development-plan/12-phase-plan/logs/phase-NN.md` before reporting completion. Record every meaningful change, files added or changed, setup or dependency changes, verification performed and its result, and any unfinished or unverified item.
- Each phase log must give the owner copyable commands and manual steps to try that phase, followed by the expected result for each step. Include the platform or prerequisite when it matters. Link the log from the phase plan index.
- When the owner later reports test results, screenshots, bugs, or other observations for a phase, append them to that phase's log with the date, distinguish observed behavior from agent verification, and record any follow-up or unresolved check. Update the log again after a fix.
- State clearly when a phase adds no feature unit tests under the test-first rule, or list the feature tests written and run.
- At the end of every development phase, run both projects' unit-test and build checks, even if the phase changed only one project. For the frontend run `npm.cmd run test:unit` and `npm.cmd run build`. For the backend run `uv run python -m unittest discover` and the current build-equivalent syntax check `uv run python -m compileall -q main.py workload.py` (expand the Python file list as the backend grows). If the backend later becomes a distributable package, replace the syntax check with its actual build command. Record each command's result and the number of tests discovered; never describe a zero-test run as test coverage.
- Until a backend feature has unit tests, `unittest discover` may exit with “NO TESTS RAN.” Record that as no backend coverage, not a passing suite. Any phase that adds or changes backend feature behavior must add its unit tests first and finish with a passing backend suite.
- At the end of each phase, summarize what was completed and list any concrete actions, information, screenshots, or access the project owner needs to provide for the next work.
- If owner input, a screenshot, sample data, or access to an external admin console is needed to proceed, ask during the phase as soon as the dependency is clear. State why it is needed and continue independent work while waiting.
- Do not ask the owner to perform actions that can be completed safely in the repository or through already available tools.
- For API checks, send local HTTP requests yourself and report the actual response; do not ask the owner to use Swagger for requests that you can send. The owner asked not to use their computer or browser for UI automation. Give them manual browser steps and review their observations instead.
- Before a phase that requires Supabase project setup or dashboard interaction, inspect the repository and available configuration first, then request only the missing project-specific values or owner-only action. Never ask the owner to share service-role secrets in chat or commit them.
- Treat Supabase invitation and sign-in email sends as limited on the owner's free plan. Reuse the existing invited account and browser session when possible. Do not ask for repeated invitations or sign-in emails merely to repeat a visual check; record the unverified result and use available read-only checks instead.
