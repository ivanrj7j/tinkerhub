import assert from 'node:assert/strict'
import test from 'node:test'
import { ruleEventTableUnavailable, summarizeHandover } from './handover.ts'

test('handover remains available while the optional rule-event migration is pending', () => {
  assert.equal(ruleEventTableUnavailable('42P01'), true)
  assert.equal(ruleEventTableUnavailable('PGRST205'), true)
  assert.equal(ruleEventTableUnavailable('42501'), false)
})

test('handover counts unresolved work and descriptive nurse loads for one shift', () => {
  const now = Date.parse('2026-12-11T10:00:00Z')
  const result = summarizeHandover([
    { id: 't1', admissionId: 'a1', status: 'PENDING', dueAt: '2026-12-11T09:00:00Z', ownerId: 'n1', ownerName: 'Nurse One', estimatedMinutes: 8, acuity: 'HIGH' },
    { id: 't2', admissionId: 'a1', status: 'DELAYED', dueAt: '2026-12-11T09:30:00Z', ownerId: 'n1', ownerName: 'Nurse One', estimatedMinutes: 12, acuity: 'HIGH' },
    { id: 't3', admissionId: 'a2', status: 'DONE', dueAt: '2026-12-11T08:00:00Z', ownerId: 'n2', ownerName: 'Nurse Two', estimatedMinutes: 6, acuity: 'LOW' },
  ], [{ status: 'PENDING' }], [{ status: 'OPEN', requestedBy: 'n1', recipientId: 'n2' }], now)
  assert.deepEqual(result.counts, { open: 2, overdue: 1, delayed: 1, pendingMedication: 1, openCover: 1, highAcuity: 1 })
  assert.deepEqual(result.nurses.find((row) => row.id === 'n1'), { id: 'n1', name: 'Nurse One', assigned: 2, completed: 0, delayed: 1, overdue: 1, estimatedMinutes: 20, coverRequested: 1, coverAccepted: 0 })
})

test('participating nurses with no assigned tasks remain visible with zero counts', () => {
  const result = summarizeHandover([], [], [], 0, [{ id: 'n3', name: 'Nurse Three' }])
  assert.equal(result.nurses[0].name, 'Nurse Three')
  assert.equal(result.nurses[0].assigned, 0)
})
