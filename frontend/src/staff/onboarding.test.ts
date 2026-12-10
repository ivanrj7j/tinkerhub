import assert from 'node:assert/strict'
import test from 'node:test'
import { approvalPayload, availableShiftsForNurse, buildStaffRoster, normalizeStaffName, shiftReviewPath, shiftWindowLabel } from './onboarding.ts'

test('name is trimmed and empty or oversized names are rejected', () => {
  assert.equal(normalizeStaffName('  Maya Nurse  '), 'Maya Nurse')
  assert.throws(() => normalizeStaffName(' '), /name/i)
  assert.throws(() => normalizeStaffName('a'.repeat(101)), /name/i)
})

test('admin roster includes every hospital profile, including staff outside the selected shift', () => {
  const roster = buildStaffRoster([
    { id: 'nurse-a', full_name: 'Nurse A', role: 'NURSE', is_active: true },
    { id: 'nurse-b', full_name: 'Nurse B', role: 'NURSE', is_active: true },
  ], [{ staff_id: 'nurse-a', ward_id: 'ward-1' }, { staff_id: 'nurse-b', ward_id: 'ward-1' }],
  [{ staff_id: 'nurse-a', shift_id: 'shift-1' }])
  assert.deepEqual(roster.map((person) => [person.name, person.shiftIds]), [
    ['Nurse A', ['shift-1']], ['Nurse B', []],
  ])
})

test('approval builds a ward-scoped request and rejects unsupported privilege choices', () => {
  assert.deepEqual(approvalPayload('request-1', 'NURSE', 'ward-1', 'shift-1'), {
    p_request_id: 'request-1', p_role: 'NURSE', p_ward_id: 'ward-1', p_shift_id: 'shift-1',
  })
  assert.throws(() => approvalPayload('request-1', 'ADMIN', 'ward-1', null), /role/i)
  assert.throws(() => approvalPayload('request-1', 'DOCTOR', 'ward-1', 'shift-1'), /shift/i)
  assert.throws(() => approvalPayload('request-1', 'NURSE', '', null), /ward/i)
})

test('an existing Nurse can be offered only shifts in authorized wards that they have not joined', () => {
  const nurse = { id: 'nurse-b', name: 'Nurse B', role: 'NURSE' as const, active: true,
    wardIds: ['ward-1'], shiftIds: ['shift-old'] }
  const shifts = [
    { id: 'shift-old', ward_id: 'ward-1' },
    { id: 'shift-new', ward_id: 'ward-1' },
    { id: 'other-ward', ward_id: 'ward-2' },
  ]
  assert.deepEqual(availableShiftsForNurse(nurse, shifts).map((shift) => shift.id), ['shift-new'])
  assert.deepEqual(availableShiftsForNurse({ ...nurse, role: 'DOCTOR' }, shifts), [])
})

test('shift membership shows the whole window and links to that shift review', () => {
  const shift = { id: 'shift-1', status: 'ACTIVE', starts_at: '2026-12-11T02:00:00Z', ends_at: '2026-12-11T14:00:00Z' }
  assert.match(shiftWindowLabel(shift, 'en-IN', 'Asia/Kolkata'), /07:30.*19:30/)
  assert.equal(shiftReviewPath(shift.id), '/admin?shift=shift-1')
})
