import assert from 'node:assert/strict'
import test from 'node:test'
import { canVisitRoute, landingPathForAccess, landingPathForRole, parseStaffProfile } from './access.ts'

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
  assert.equal(canVisitRoute({ kind: 'guest' }, '/signup'), true)
  assert.equal(canVisitRoute({ kind: 'guest' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'NURSE' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'DOCTOR' }, '/admin'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'ADMIN' }, '/admin'), true)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'ADMIN' }, '/admin/staff'), true)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'NURSE' }, '/admin/staff'), false)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'DOCTOR' }, '/doctor'), true)
  assert.equal(canVisitRoute({ kind: 'signed-in', role: 'NURSE' }, '/doctor'), false)
})

test('guest and profileless sessions cannot open staff or demo workspaces', () => {
  for (const path of ['/ward', '/tasks', '/doctor', '/admin', '/handover', '/demo/ward', '/demo/admin']) {
    assert.equal(canVisitRoute({ kind: 'guest' }, path), false, `guest ${path}`)
    assert.equal(canVisitRoute({ kind: 'pending' }, path), false, `pending ${path}`)
  }
  assert.equal(canVisitRoute({ kind: 'guest' }, '/admin/staff'), false)
  assert.equal(canVisitRoute({ kind: 'guest' }, '/signin'), true)
  assert.equal(canVisitRoute({ kind: 'guest' }, '/signup'), true)
  assert.equal(canVisitRoute({ kind: 'guest' }, '/auth/callback'), true)
  assert.equal(canVisitRoute({ kind: 'pending' }, '/access-pending'), true)
  assert.equal(canVisitRoute({ kind: 'pending' }, '/signin'), false)
  assert.equal(canVisitRoute({ kind: 'pending' }, '/signup'), false)
  assert.equal(landingPathForAccess({ kind: 'guest' }), '/signin')
  assert.equal(landingPathForAccess({ kind: 'pending' }), '/access-pending')
})

test('signed-in staff cannot open guest entry or demo workspaces', () => {
  const admin = { kind: 'signed-in', role: 'ADMIN' } as const
  for (const path of ['/signin', '/signup', '/demo/admin', '/demo/ward', '/access-pending']) {
    assert.equal(canVisitRoute(admin, path), false, path)
  }
  assert.equal(canVisitRoute(admin, '/ward'), true)
  assert.equal(canVisitRoute(admin, '/handover'), true)
  assert.equal(canVisitRoute(admin, '/demo'), true)
  assert.equal(canVisitRoute(admin, '/auth/callback'), false)
  assert.equal(landingPathForAccess(admin), '/admin')
})

test('demo personas use local demo URLs and never unlock signed-in URLs', () => {
  const admin = { kind: 'demo', role: 'ADMIN' } as const
  for (const path of ['/ward', '/tasks', '/doctor', '/admin', '/handover', '/signin', '/signup']) {
    assert.equal(canVisitRoute(admin, path), false, path)
  }
  assert.equal(canVisitRoute(admin, '/admin/staff'), false)
  assert.equal(canVisitRoute(admin, '/demo/ward'), true)
  assert.equal(canVisitRoute(admin, '/demo/admin'), true)
  assert.equal(canVisitRoute(admin, '/demo/tasks'), false)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'DOCTOR' }, '/demo/doctor'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'NURSE' }, '/demo/tasks'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'NURSE' }, '/demo/handover'), true)
  assert.equal(canVisitRoute({ kind: 'demo', role: 'NURSE' }, '/patient/record'), false)
  assert.equal(landingPathForAccess(admin), '/demo/admin')
})
