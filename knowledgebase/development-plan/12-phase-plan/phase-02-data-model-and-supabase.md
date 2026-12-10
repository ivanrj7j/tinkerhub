# Phase 2 — Data model and Supabase foundation

## Goal

**Suggested timebox: 90 minutes.**

Establish the normalized hospital/ward data foundation before feature screens depend on it.

## Work

- Create a Supabase project for the hackathon environment and configure the approved local environment variables.
- Create the core tables for hospitals, wards, beds, staff profiles, ward access, patients, admissions, bed assignments, shifts, shift staff, and shift bed assignments.
- Add task templates, admission overrides, task occurrences, task events, cover requests, medication catalog/requests/events, and demo settings needed by later phases.
- Add foreign keys, required fields, timestamps, status constraints, and key uniqueness constraints (hospital-scoped MRN; ward-scoped bed label; no duplicate active bed/admission placement).
- Enable RLS for hospital/ward scoped records and begin with deny-by-default policies where access is not yet defined.
- Use migration/seed files or a repeatable SQL setup so the schema can be recreated; avoid relying only on dashboard edits.
- Keep audit/event records separate from mutable current-state records.

## Deliverables

- A documented ER model consistent with the knowledgebase.
- Re-creatable schema and initial fictional hospital/ward/bed seed.
- RLS baseline and a list of policies still needing review.

## Done when

- Seed rows respect all relationships and constraints.
- Patient identity, admission, and bed assignment are separate records.
- A bed can be reused after a previous admission ends without inheriting that admission's tasks.

## Scope guard

Do not enter real hospital records. Avoid adding fields without a screen or workflow that needs them. RLS is a security boundary and must not be skipped just because the demo has seeded data.

## Knowledgebase references

- [Normalized data model](../../technical-plan/data-model.md)
- [Access and data protection](../../technical-plan/access-and-data-protection.md)
- [Decisions and constraints](../../decisions-and-constraints.md)
