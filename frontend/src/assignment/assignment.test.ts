import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRecommendationInput, chooseReviewShift, editPlan, planLoads } from './assignment.ts'

const snapshot = {
  nurses: [{ id: 'n1', name: 'Nurse 1' }, { id: 'n2', name: 'Nurse 2' }],
  admissions: [
    { id: 'a1', bedId: 'b1', bedLabel: 'B01', currentOwnerId: 'n1', tasks: [{ category: 'IV', estimatedMinutes: 20 }] },
    { id: 'a2', bedId: 'b2', bedLabel: 'B02', currentOwnerId: 'n1', tasks: [{ category: 'VITALS', estimatedMinutes: 10 }] },
  ],
  history: [{ category: 'IV', taskCount: 3, estimatedMinutes: 60, delayedCount: 1, coverCount: 0 }],
}

test('recommendation input contains only pseudonymous IDs and workload aggregates', () => {
  assert.deepEqual(buildRecommendationInput(snapshot), {
    nurses: [{ id: 'n1' }, { id: 'n2' }],
    admissions: [
      { id: 'a1', current_owner_id: 'n1', tasks: [{ category: 'IV', estimated_minutes: 20 }] },
      { id: 'a2', current_owner_id: 'n1', tasks: [{ category: 'VITALS', estimated_minutes: 10 }] },
    ],
    history: [{ category: 'IV', task_count: 3, estimated_minutes: 60, delayed_count: 1, cover_count: 0 }],
  })
})

test('an override changes draft loads without changing the prior proposal', () => {
  const proposed = [{ admission_id: 'a1', nurse_id: 'n1' }, { admission_id: 'a2', nurse_id: 'n1' }]
  const edited = editPlan(proposed, 'a2', 'n2')
  assert.deepEqual(proposed, [{ admission_id: 'a1', nurse_id: 'n1' }, { admission_id: 'a2', nurse_id: 'n1' }])
  assert.deepEqual(planLoads(snapshot.nurses, edited, [{ admission_id: 'a1', estimated_minutes: 20 }, { admission_id: 'a2', estimated_minutes: 10 }]), [
    { nurseId: 'n1', minutes: 20, admissions: 1 }, { nurseId: 'n2', minutes: 10, admissions: 1 },
  ])
})

test('an Admin can choose a future planned shift while current shift remains active', () => {
  const shifts = [
    { id: 'future', starts_at: '2026-12-12T00:00:00Z', ends_at: '2026-12-12T12:00:00Z', status: 'PLANNED' },
    { id: 'current', starts_at: '2026-12-11T00:00:00Z', ends_at: '2026-12-11T12:00:00Z', status: 'ACTIVE' },
  ]
  assert.equal(chooseReviewShift(shifts, '2026-12-11T06:00:00Z')?.id, 'current')
  assert.equal(chooseReviewShift(shifts, '2026-12-11T06:00:00Z', 'future')?.id, 'future')
})
