import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareShiftWindow, shiftCreationError } from './shiftSchedule.ts'

test('shift start and duration produce a real end time and active status', () => {
  const result = prepareShiftWindow('2026-12-11T10:00', 8, Date.parse('2026-12-11T10:00:00'))
  assert.equal(Date.parse(result.endsAt) - Date.parse(result.startsAt), 8 * 60 * 60_000)
  assert.equal(result.status, 'ACTIVE')
})

test('shift setup rejects an expired start and unsupported duration', () => {
  const now = Date.parse('2026-12-11T10:00:00')
  assert.throws(() => prepareShiftWindow('2026-12-11T09:00', 8, now), /start/)
  assert.throws(() => prepareShiftWindow('2026-12-11T11:00', 25, now), /duration/)
})

test('shift creation shows Supabase errors instead of a generic failure', () => {
  assert.equal(shiftCreationError({ code: '42501', message: 'Active Admin access is required' }), 'Active Admin access is required')
  assert.match(shiftCreationError({ code: 'PGRST202', message: 'Could not find the function' }), /migration 010/i)
  assert.equal(shiftCreationError({ unexpected: true }), 'Shift could not be created. Check the database migration and try again.')
})
