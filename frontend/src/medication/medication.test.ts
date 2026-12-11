import assert from 'node:assert/strict'
import test from 'node:test'
import { medicationErrorMessage, medicationStage, medicationWriteAllowed, pendingDoctorRequests, pendingItemForBed } from './medication.ts'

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

test('a bed cannot send the same catalog item while its Doctor request is pending', () => {
  const requests = [
    { admissionId: 'bed-1', catalogId: 'item-a', status: 'PENDING' },
    { admissionId: 'bed-1', catalogId: 'item-b', status: 'RESPONDED' },
  ]
  assert.equal(pendingItemForBed(requests, 'bed-1', 'item-a'), true)
  assert.equal(pendingItemForBed(requests, 'bed-1', 'item-b'), false)
  assert.equal(pendingItemForBed(requests, 'bed-2', 'item-a'), false)
})

test('database errors show the actual reason, with clear duplicate feedback', () => {
  assert.match(medicationErrorMessage({ code: '23505', message: 'duplicate key value violates unique constraint' }), /already waiting for a Doctor/)
  assert.match(medicationErrorMessage({ code: 'PGRST202', message: 'Function not found in schema cache' }), /verify_phase08[.]sql/)
  assert.match(medicationErrorMessage({ code: 'PGRST202', message: 'Function not found in schema cache' }), /schema cache/)
  assert.equal(medicationErrorMessage({ code: '42501', message: 'An active ward Nurse is required' }), 'An active ward Nurse is required')
  assert.equal(medicationErrorMessage({ message: 'Request was rejected' }), 'Request was rejected')
  assert.match(medicationErrorMessage(null), /could not be saved/)
})
