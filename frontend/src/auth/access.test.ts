import assert from 'node:assert/strict'
import test from 'node:test'
import { canVisitRoute, landingPathForRole, parseStaffProfile } from './access.ts'

test('accepts only an active profile with a known hospital role', () => {
  const valid = { id: 'user-1', hospital_id: 'hospital-1', full_name: 'Demo Nurse', role: 'NURSE', is_active: true }
  assert.deepEqual(parseStaffProfile(valid), valid)
  assert.equal(parseStaffProfile({ ...valid, is_active: false }), null)
  assert.equal(parseStaffProfile({ ...valid, role: 'OWNER' }), null)
  assert.equal(parseStaffProfile({ ...valid, hospital_id: '' }), null)
})

test('each signed-in role has its own landing route', () => {
  assert.equal(landingPathForRole('ADMIN'), '/admin')
  assert.equal(landingPathForRole('DOCTOR'), '/doctor')
  assert.equal(landingPathForRole('NURSE'), '/tasks')
})

test('role routes cannot be opened by another role or a guest', () => {
  assert.equal(canVisitRoute({ kind: 'guest' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'NURSE' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'DOCTOR' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'ADMIN' }, '/admin'), true)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'DOCTOR' }, '/doctor'), true)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'NURSE' }, '/doctor'), false)
})

test('demo role selection changes only its matching placeholder and cannot open protected detail', () => {
  assert.equal(canVisitRoute({ kind: 'demo', role: 'ADMIN' }, '/admin'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'DOCTOR' }, '/doctor'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'NURSE' }, '/tasks'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'NURSE' }, '/patient/record'), false)
  assert.equal(canVisitRoute({ kind: 'guest' }, '/ward'), true)
})
