import assert from 'node:assert/strict'
import test from 'node:test'
import { assertShiftSyncResult } from './shiftSchedule.ts'

test('shift sync tolerates only a migration-not-installed response', () => {
  assert.doesNotThrow(() => assertShiftSyncResult({ code: 'PGRST202', message: 'Function not found' }))
  assert.throws(() => assertShiftSyncResult({ code: '42501', message: 'Access denied' }), /Access denied/)
})
