# 12-phase development plan

This plan sequences the approved React + FastAPI + Supabase work into twelve reviewable milestones. Each phase is a separate node and links to its supporting product and technical knowledgebase pages. Early phases prepare the project, model, and access foundation; visible product features begin after that setup.

## Phase index

1. [Project foundation and app shell](phase-01-project-foundation.md)
2. [Data model and Supabase foundation](phase-02-data-model-and-supabase.md)
3. [Invited sign-in, roles, and seeded demo entry](phase-03-auth-and-demo-entry.md)
4. [Central ward board and view navigation](phase-04-ward-board.md)
5. [Admissions, recurring tasks, and nurse task actions](phase-05-tasks-and-rounds.md)
6. [Workload suggestion and shift confirmation](phase-06-workload-assignment.md)
   - [Staff onboarding prerequisite before Phase 7](phase-06-staff-onboarding.md)
7. [Emergency cover and live ownership updates](phase-07-coverage-and-realtime.md)
   - [Post-Phase 07 fresh roster and demo removal](logs/post-07-roster-reset.md)
8. [Doctor communication and medication request flow](phase-08-medication-communication.md)
9. [Handover, activity history, and nurse-work summaries](phase-09-handover-and-analytics.md)
   - [Admin shift scheduling follow-up](logs/admin-shift-scheduling.md)
10. [Mobile quick-action experience](phase-10-mobile-quick-actions.md)
11. [Admin controls, alerts, and demo utilities](phase-11-admin-alerts-demo.md)
12. [End-to-end hardening and presentation](phase-12-integration-and-pitch.md)

## Implementation logs

- [Phase 01 — Project foundation and app shell](logs/phase-01.md)
- [Phase 02 — Data model and Supabase foundation](logs/phase-02.md)
- [Phase 03 — Invited sign-in, roles, and demo entry](logs/phase-03.md)
- [Phase 04 — Central ward board and navigation](logs/phase-04.md)
- [Phase 05 — Admissions, recurring tasks, and nurse task actions](logs/phase-05.md)
- [Phase 06 — Workload suggestion and shift confirmation](logs/phase-06.md)
- [Phase 07 — Emergency cover and live ownership updates](logs/phase-07.md)
- [Post-Phase 07 — Fresh roster and demo removal](logs/post-07-roster-reset.md)
- [Phase 08 — Doctor communication](logs/phase-08.md)
- [Phase 09 — Handover and activity](logs/phase-09.md)
- [Admin shift scheduling follow-up](logs/admin-shift-scheduling.md)
- [Phase 10 — Mobile quick actions](logs/phase-10.md)
- [Phase 11 — Admin controls, alerts, and demo utilities](logs/phase-11.md)
- [Phase 12 — Integration and presentation](logs/phase-12.md)

The [current demo runbook](demo-runbook.md) gives the signed-in main and fallback paths.

## How to use the phases

- A phase is complete when its **Done when** criteria are met and the core flow still works.
- Keep each phase bounded. Move any unfinished stretch item to a later phase rather than expanding the current phase.
- The exact order can flex if a dependency blocks work, but preserve the data/access foundation before building feature screens.
- Owner direction on 2026-12-11 retired the local demo role switcher and cumulative phase seeds. The new signed-in fictional roster is documented in the post-Phase 07 log; the Doctor queue remains Phase 8.
- A 12-hour hackathon may require trimming phases 8, 10, or 11. Preserve the ward board, task/coverage loop, workload suggestion, and handover before optional polish.
- This is a feature delivery plan, not a claim that the prototype is ready for clinical use.

## Suggested time budget

| Phase | Timebox |
|---|---:|
| 01 Project foundation | 30 min |
| 02 Data model and Supabase foundation | 90 min |
| 03 Invited sign-in and demo entry | 60 min |
| 04 Central ward board | 75 min |
| 05 Tasks and rounds | 90 min |
| 06 Workload suggestion | 60 min |
| 07 Coverage and realtime | 60 min |
| 08 Medication communication | 45 min |
| 09 Handover and analytics | 45 min |
| 10 Mobile quick actions | 45 min |
| 11 Admin, alerts, and demo utilities | 45 min |
| 12 Integration and pitch | 75 min |
| **Total** | **12 hours** |

These are planning limits, not guarantees. If a phase overruns, cut optional detail from later phases rather than sacrificing the end-to-end core loop; see [phase 12](phase-12-integration-and-pitch.md).

## Knowledgebase references

- Product and boundaries: [MVP scope](../mvp-scope.md), [feature requirements](../feature-requirements.md), [decisions and constraints](../../decisions-and-constraints.md).
- Data and access: [normalized data model](../../technical-plan/data-model.md), [access and data protection](../../technical-plan/access-and-data-protection.md), [system boundaries and libraries](../../technical-plan/system-boundaries.md), [approved libraries](../../technical-plan/approved-libraries.md).
- Experience and behavior: [UI/UX flows](../../technical-plan/ui-ux-flows.md), [domain rules and live behavior](../../technical-plan/domain-rules-and-live-behavior.md), [seed data and recovery](../../technical-plan/seed-recovery-delivery.md).

## Phase graph

```mermaid
graph LR
  P1[01 Foundation] --> P2[02 Data model]
  P2 --> P3[03 Auth and demo]
  P3 --> P4[04 Ward board]
  P4 --> P5[05 Tasks]
  P5 --> P6[06 Assignment]
  P5 --> P7[07 Cover and live updates]
  P6 --> P7
  P7 --> P8[08 Doctor communication]
  P5 --> P9[09 Handover and analytics]
  P8 --> P9
  P4 --> P10[10 Mobile]
  P7 --> P10
  P9 --> P11[11 Admin and demo controls]
  P10 --> P11
  P11 --> P12[12 Hardening and pitch]
```
