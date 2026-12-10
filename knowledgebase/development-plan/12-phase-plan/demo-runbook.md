# Ward Coordination demo runbook

Use the dedicated fictional Supabase project only. The presenter uses signed-in test accounts; the old local role switcher was retired. Apply migrations through 013 and run `supabase/verify_phase11.sql` before rehearsing. If resetting, confirm the exact ten-account roster and run `supabase/verify_fresh_roster.sql` afterward. The reset keeps Auth accounts and discards fictional work history.

## Main path

1. Sign in as the fictional Admin. On `/admin`, type `RESET` and reset the ward. The page should reload with a fresh active shift. Open `/ward`: expect 41 beds, 21 occupied, and no patient identifiers on the board.
2. On `/admin`, choose the active shift, select **Suggest workload split**, explain the displayed estimated-minute rationale, edit one draft bed owner if useful, and choose **Confirm shift assignments**. The proposal alone should not change ownership; confirmation should update bed responsibility and pending task owners.
3. Sign in as Nurse One in another browser session. On `/tasks`, inspect assigned work and use Done or Delay on an owned task. Open `/handover` to show the attributed change and unresolved work. At phone width, use the same task actions from the compact list.
4. From a Nurse task, send an Emergency cover request to another participating Nurse. In that Nurse's session, accept it. Refresh `/ward` and `/handover`: expect the task owner and cover history to agree. Use the visible connection label; writes pause during Reconnecting.
5. Back in Admin, advance the presentation clock by 60 minutes. On `/ward` and `/handover`, show changed due/overdue display states while stored task and activity timestamps remain real. Return the clock to Real time.
6. Optional fictional communication: a Nurse sends a catalog request from an authorized bed detail; a Doctor answers it at `/doctor`; a Nurse separately records an outcome. A Doctor reply does not record administration or prove medication safety.

## Three-minute talk track

- **0:00–0:30 — Problem:** A busy ward needs a shared view of tasks, ownership, and exceptions. This prototype uses fictional records and has not been piloted in clinical care.
- **0:30–1:00 — Ward board:** Show bed labels, urgency, owner, and due work without patient identifiers. Open an authorized detail only when needed.
- **1:00–1:35 — Workload review:** Show the estimated load and rationale, adjust a draft, and explicitly confirm. The result is an advisory coordination recommendation for staff review, not a clinical staffing decision.
- **1:35–2:25 — Task and cover loop:** Nurse updates a task, requests emergency cover, and another Nurse accepts. Show the owner and activity update on Ward and Handover.
- **2:25–3:00 — Handover and next validation:** Show unresolved work and attributed history. Explain that a future pilot needs ward staff, hospital IT, privacy, and clinical workflow validation before real records or care use.

## Fallback

If a live two-session step fails, do not claim it succeeded. Show the populated Ward, an unconfirmed workload proposal, the current Nurse task list, and Handover. Describe the intended cover transition and report the exact failed action. The reset and presentation clock require migrations 012–013; if they are unavailable, use the current seeded state and real timestamps. Avoid repeated sign-in emails: use the existing fictional password accounts and sessions.
