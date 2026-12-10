import assert from 'node:assert/strict'
import test from 'node:test'
import { medicationStage, medicationWriteAllowed, pendingDoctorRequests } from './medication.ts'

test('request, response, and nurse outcome remain distinct stages', () => {
  assert.equal(medicationStage({ status: 'PENDING', doctor_reply: null, nurse_outcome: null }), 'WAITING_FOR_DOCTOR')
  assert.equal(medicationStage({ status: 'RESPONDED', doctor_reply: 'APPROVED', nurse_outcome: null }), 'AWAITING_NURSE_REPORT')
  assert.equal(medicationStage({ status: 'RESPONDED', doctor_reply: 'APPROVED', nurse_outcome: 'HELD' }), 'REPORTED')
})

test('doctor queue contains only unanswered requests in request order', () => {
  const rows = [
    { id: 'late', status: 'PENDING', requestedAt: '2026-12-11T11:00:00Z' },
    { id: 'answered', status: 'RESPONDED', requestedAt: '2026-12-11T09:00:00Z' },
    { id: 'early', status: 'PENDING', requestedAt: '2026-12-11T10:00:00Z' },
  ]
  assert.deepEqual(pendingDoctorRequests(rows).map((row) => row.id), ['early', 'late'])
})

test('communication writes pause until the live connection returns', () => {
  assert.equal(medicationWriteAllowed('CONNECTING', false), false)
  assert.equal(medicationWriteAllowed('RECONNECTING', false), false)
  assert.equal(medicationWriteAllowed('LIVE', true), false)
  assert.equal(medicationWriteAllowed('LIVE', false), true)
})
