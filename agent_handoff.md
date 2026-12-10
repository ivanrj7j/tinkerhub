# Zero-Miss Ward Co-Pilot — Comprehensive Feature Specification

> **Handoff Note for Technical Planning Agent:**
> This document defines the complete functional scope for a **12-hour hackathon MVP**. Please use this specification to design the system architecture, database schema, API/realtime contracts, state management, and hour-by-hour implementation plan. Prioritize speed of execution, real-time reliability, and zero-friction mobile/tablet UX.

---

## 1. Project Context & Constraints

* **Problem Space:** Government medical college wards in Kerala where **2 nurses manage 41 beds** per shift on pen and paper, resulting in a **~5% routine task miss rate** (~20 missed/delayed tasks per shift) and bottlenecks when doctors are mid-lecture and unreachable by phone.
* **Core Objective:** Eliminate missed routine tasks via smart workload coverage and enable silent, asynchronous, zero-typing Nurse-to-Doctor medication approvals.
* **Privacy Constraint:** Store **Bed Numbers + Timers + Medication Logs only** (zero patient PII).
* **Strict Out-of-Scope (Do NOT Plan/Build):**
  * Handwriting / Prescription OCR
  * Bystander / Patient QR & PIN Portal
  * Ward Staff / Attender Task Queue
  * Full password-based auth, OAuth, or SMTP email verification

---

## 2. Roles, Onboarding & Access Control (RBAC)

### 2.1 Whitelist-Based Passwordless Onboarding
* **Mechanism:** Hospital Staff (Admin) pre-onboards clinicians by entering their `email`, `name`, and `role`. Clinicians simply enter their email on the login screen to authenticate—no signup forms or passwords.
* **Role-Based Views:**
  * **Hospital Staff (Admin):**
    * *Visibility:* Staff directory and full 41-bed overview.
    * *Capabilities:* Add/remove Doctors and Nurses by email; assign or re-assign bed ranges to nurses per shift; trigger "Discharge & Wipe Bed"; trigger "Reset Demo Data."
  * **Doctor:**
    * *Visibility:* **Full Ward View** (all 41 beds, both nurses' live workloads, all active emergencies, and the incoming PRN approval queue).
    * *Capabilities:* 1-tap Approve/Reject PRN requests, send 1-tap quick replies (*"Coming Now"*, *"Send Junior Resident"*), inspect bed medication timelines.
  * **Nurse:**
    * *Visibility:* **Scoped View** (only their assigned beds by default, plus a toggle to view all 41 beds, and any incoming "Emergency Cover" nudges from the other nurse).
    * *Capabilities:* Mark tasks Done/Delayed, submit 1-tap PRN requests, toggle *"I'm in an Emergency"*, accept/decline cover requests, generate Shift Handover Brief.

---

## 3. Detailed Feature List (Ordered by Priority)

### P0: Core Must-Haves (Critical Path)

#### Feature 1: 41-Bed Live Ward Grid & Time-Batched Rounds
* **Role:** Nurse (scoped), Doctor (all 41 beds).
* **Functional Details:**
  * Compact, color-coded 41-bed grid designed for touchscreens/tablets (**2-tap max** for any action).
  * **Tile Status Colors:** `Green` (All clear), `Yellow` (Task due soon), `Red` (Overdue or active emergency), `Blue` (Pending Doctor PRN approval).
  * **Dual View Toggle:** Switch between **Bed Grid View** (spatial overview) and **Time-Batched Rounds View** (e.g., *"10:00 AM Round: 6 meds due"*) to prevent hunting through 41 tiles.
  * **1-Tap Completion:** Tap a task to mark it `DONE` with an automatic timestamp.

#### Feature 2: 1-Tap PRN Approval Loop (Nurse ↔ Doctor)
* **Role:** Nurse → Doctor → Nurse (Real-time sync).
* **Functional Details:**
  * Nurse taps a bed → selects from a preset list of common standing medications (e.g., *Paracetamol 500mg*, *Ondansetron 4mg*, *Pantoprazole 40mg*) → taps **Request Approval**.
  * Doctor receives a silent, real-time card on their mobile view showing: Bed Number, Drug & Dosage, Safety Guardrail badge, and Requesting Nurse.
  * Doctor responds with **1 tap**: **Approve**, **Reject**, **Coming Now**, or **Send Junior Resident** (zero typing required).
  * Status updates instantaneously on the Nurse's screen (`PENDING` → `APPROVED` / `REJECTED`) and logs a timestamped audit trail (replacing unrecorded phone calls).

#### Feature 3: Deterministic PRN Safety & Dosage Guardrail Engine
* **Role:** System (runs before a PRN request is dispatched to the Doctor).
* **Functional Details:**
  * A fast, zero-hallucination, deterministic rule engine (no LLM) that evaluates every PRN request against the bed's **24-hour medication history**.
  * **Rules to Enforce:**
    1. *Minimum Interval Check:* e.g., Paracetamol requires a minimum 4-hour gap since the last dose.
    2. *24-Hour Max Cumulative Dose:* e.g., Paracetamol max 4,000mg per 24 hours.
    3. *Basic Conflict / Duplicate Pending Check:* Prevent duplicate pending requests for the same drug on the same bed.
  * **Outputs:**
    * **Unsafe:** Hard-blocks submission on the Nurse's UI with an explicit red warning (e.g., *"Blocked: Paracetamol given 2h ago; min interval 4h"*).
    * **Safe:** Attaches a green **"Safe to Approve (Last dose: 6h ago)"** verification badge visible to the Doctor.

#### Feature 4: 1-Tap "Emergency Cover" & Pre-Miss Nudge
* **Role:** Nurse A ↔ Nurse B (Real-time sync).
* **Functional Details:**
  * Nurse A taps a prominent **"I'm in an Emergency"** toggle.
  * The system automatically scans Nurse A's beds for upcoming or overdue high-priority tasks (e.g., IVs, insulin, overdue meds).
  * The system pushes a live **"Cover Bed X?"** nudge to Nurse B's screen.
  * Nurse B can tap **Accept Cover** (temporarily pulling that task into Nurse B's active queue and marking `covered_by_nurse_id`) or **Decline**.
  * Also triggers automatically when any critical task crosses its overdue threshold (`now > due_at`).

#### Feature 5: 2-Tier Alert Hierarchy (Anti-Alert-Fatigue)
* **Role:** Nurse & Doctor.
* **Functional Details:**
  * **Tier 1 (Silent / Visual Only):** Routine meds coming due, normal PRN requests/approvals, shift splits.
  * **Tier 2 (Audible / Flashing Banner):** Reserved strictly for **Emergency Cover nudges** and **critical overdue tasks** (e.g., >15 minutes past `due_at`).

---

### P1: Technical Differentiators & Operational Polish

#### Feature 6: Acuity-Weighted Load-Balancing Shift Split
* **Role:** Admin / Nurse.
* **Functional Details:**
  * Each occupied bed carries an acuity/task-density weight (`LOW`, `MED`, `HIGH`) based on active tasks (e.g., IV drips + frequent vitals = higher weight).
  * Instead of a naive 1–20 vs. 21–41 split, a greedy/bin-packing algorithm automatically partitions the 41 beds between Nurse A and Nurse B by **estimated workload minutes**.
  * Displays a live **Workload Balance Bar** (Nurse A vs. Nurse B) on the Admin and Doctor views, and dynamically recalculates recommended cover beds during an emergency.

#### Feature 7: Offline-First Conflict-Free Sync (Local-First PWA)
* **Role:** System / Infrastructure.
* **Functional Details:**
  * Designed for spotty government hospital Wi-Fi.
  * Persists active ward state locally (IndexedDB + CRDT library like Yjs or an optimistic offline mutation queue).
  * Allows nurses to keep marking tasks complete offline; automatically merges state with zero data loss or double-dosing once connectivity returns.

#### Feature 8: "Delayed — Busy with Emergency" Tag & 1-Tap Shift Handover Brief
* **Role:** Nurse.
* **Functional Details:**
  * Overdue tasks can be tagged **"Delayed — Busy with Emergency"** so the system acts as workload proof rather than punitive surveillance.
  * **1-Tap Handover Brief:** Auto-generates a clean, scannable end-of-shift summary containing only actionable exceptions: pending PRN approvals, overdue/delayed tasks, and high-acuity flagged beds.

#### Feature 9: 1-Tap Discharge & Wipe Bed
* **Role:** Admin / Nurse.
* **Functional Details:**
  * Clears all active tasks, timers, and PRN history for a specific bed number in one tap and sets status to `EMPTY`, ensuring newly admitted patients never inherit old orders.

---

### P2: Stretch Goal (Only If Ahead of Schedule)

#### Feature 10: Voice-to-SBAR Emergency Alert (Malayalam/English)
* **Role:** Nurse → Doctor.
* **Functional Details:**
  * Hold-to-speak button on a bed tile.
  * Transcribes rapid voice notes (supporting English, Malayalam, or Manglish) and uses an LLM to structure the note into a silent **SBAR card** (*Situation, Background, Assessment, Recommendation*) on the Doctor's phone with 1-tap quick replies.

---

## 4. Demo & Presentation Utilities (Mandatory for Hackathon Pitch)

To ensure a flawless 3-minute live demo without fumbling or waiting on real-time clocks, include these lightweight utilities:

1. **Pre-Seeded Realistic Ward Snapshot (`seed` script):**
   * 36–38 occupied beds split across Nurse A and Nurse B.
   * Mix of Green (done/upcoming), Yellow (due in 10 mins), and 1–2 Red (overdue) beds.
   * Pre-loaded 24-hour PRN history: at least one bed with a recent Paracetamol dose (2h ago) to immediately demonstrate a **Guardrail Hard-Block**, and one clean bed to demonstrate a **Safe Approval**.
2. **Hidden "Fast-Forward Time" Control (`timeOffsetMinutes`):**
   * All due/overdue calculations reference `Date.now() + timeOffsetMinutes`.
   * A discreet `+30 min` button in the UI corner lets presenters advance the ward clock live so judges watch beds shift Green → Yellow → Red and trigger Pre-Miss Cover nudges in real time.
3. **Hidden Quick Role-Switcher:**
   * A discreet corner dropdown (`Admin` / `Doctor` / `Nurse A` / `Nurse B`) for instant switching during testing/demoing alongside the real email login screen.
4. **1-Click "Reset Demo" Button:**
   * Located in the Admin panel; wipes current state and re-runs the realistic seed script before judges arrive.

---

## 5. High-Level Domain Entities (For Technical Planning)

* **`users`**: `id`, `email` (unique), `name`, `role` (`ADMIN | DOCTOR | NURSE`), `is_in_emergency` (boolean)
* **`beds`**: `bed_number` (1–41), `assigned_nurse_id`, `acuity_level` (`LOW | MED | HIGH`), `status` (`OCCUPIED | EMPTY`)
* **`tasks`**: `id`, `bed_number`, `title`, `category`, `due_at`, `status` (`PENDING | DONE | DELAYED | OVERDUE`), `delay_reason`, `covered_by_nurse_id`
* **`prn_requests`**: `id`, `bed_number`, `requested_by_nurse_id`, `drug_name`, `dosage_mg`, `safety_check_status` (`SAFE | BLOCKED`), `safety_notes`, `status` (`PENDING | APPROVED | REJECTED`), `doctor_reply`, `approved_by_doctor_id`, `created_at`
* **`medication_logs`**: `id`, `bed_number`, `drug_name`, `dosage_mg`, `administered_at` (queried by the Deterministic PRN Safety Guardrail)