# Phase 10 — Mobile quick actions

## Changes

- Made the signed-in Nurse My Tasks screen put assigned work before ward counts and cover history at phone width. The Nurse sees connection state beside the task heading.
- Gave Done, Delay, Request Cover, Emergency, cover response, and bed-detail controls at least 44–48 px touch height on narrow screens. The task row keeps bed, title, due state/time, and owner text. The cover form and bed side panel use the full narrow width. Main Nurse navigation remains visible.
- Changed `frontend/src/ward/WardBoard.tsx` and `frontend/src/index.css`. No dependency, database, FastAPI, or permission change.

## Verification

- This phase changes responsive presentation and control placement, with no new domain behavior. No feature unit tests were added: unit tests cannot establish phone layout or touch reachability.
- Frontend `npm.cmd run test:unit`: **33 passed**. `npm.cmd run build`: **passed** with a non-blocking Vite bundle size warning.
- Backend `uv --cache-dir ..\.uv-cache run python -m unittest discover`: **4 passed**. `uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`: **passed**. `git diff --check`: **passed** (line-ending warnings).
- Source review confirms the same task and cover actions use the existing owner, role, and Live guards on both layouts. Rendered phone/tablet views and cross-device Realtime consistency remain unverified because the owner requested no browser automation.

## Try Phase 10

1. On Windows PowerShell, start the frontend (`cd frontend; npm.cmd run dev`) and backend (`cd backend; uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000`). Sign in as a fictional Nurse. Expect `/tasks` to show assigned work.
2. In a browser at about **390 px** width, open `/tasks`. Expect the assigned task list before cover history and ward counts; each row shows bed, task, due state/time, owner, and large quick actions. Patient name and MRN should be absent until the authorized bed detail is opened and **Show patient details** is chosen.
3. Choose **Request cover** or **Emergency** on a task, select a participating Nurse, and send. Expect a clear saved message and the request in My cover requests. In the recipient Nurse's session, accept or decline; expect ownership/status to refresh on phone and desktop. Use Done or Delay on an owned task and expect the same saved state on both layouts.
4. Open a bed detail and try the task controls and close button at phone width. Move between My Tasks, Ward, and Handover using the visible navigation. Expect no horizontal page scrolling or clipped controls. Share a focused phone observation or screenshot, especially if a control is hard to reach.
5. From repository root, run `cd frontend; npm.cmd run test:unit; npm.cmd run build`, then `cd ..\backend; uv --cache-dir ..\.uv-cache run python -m unittest discover; uv --cache-dir ..\.uv-cache run python -m compileall -q main.py workload.py test_workload.py`. Expect **33 frontend tests**, a successful build, **4 backend tests**, and silent compilation.

## Gaps

- Owner visual observation is needed for the phone and tablet layout and the two-session update sequence. Until then, the rendered portion of the **Done when** criteria is unverified.
