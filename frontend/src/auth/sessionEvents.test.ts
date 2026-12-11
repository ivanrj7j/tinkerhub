import assert from 'node:assert/strict'
import test from 'node:test'
import { authEventAction, stableIdentity } from './sessionEvents.ts'

test('routine auth events keep the signed-in workspace mounted', () => {
  assert.equal(authEventAction('INITIAL_SESSION', 'user-1', 'user-1'), 'IGNORE')
  assert.equal(authEventAction('TOKEN_REFRESHED', 'user-1', 'user-1'), 'KEEP')
  assert.equal(authEventAction('SIGNED_IN', 'user-1', 'user-1'), 'BACKGROUND_REFRESH')
  assert.equal(authEventAction('USER_UPDATED', 'user-1', 'user-1'), 'BACKGROUND_REFRESH')
  assert.equal(authEventAction('SIGNED_OUT', 'user-1', null), 'CLEAR')
  assert.equal(authEventAction('SIGNED_IN', 'user-1', 'user-2'), 'BLOCK_AND_REFRESH')
})

test('unchanged staff lookup preserves identity reference for child views', () => {
  const existing = { profile: { id: 'user-1', hospital_id: 'hospital-1', full_name: 'Nurse One', role: 'NURSE' as const, is_active: true as const }, wardIds: ['ward-1', 'ward-2'] }
  const same = { profile: { ...existing.profile }, wardIds: ['ward-2', 'ward-1'] }
  assert.strictEqual(stableIdentity(existing, same), existing)
  assert.notStrictEqual(stableIdentity(existing, { ...same, wardIds: ['ward-1'] }), existing)
  assert.notStrictEqual(stableIdentity(existing, { ...same, profile: { ...same.profile, full_name: 'Nurse Renamed' } }), existing)
})
