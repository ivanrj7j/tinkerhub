import assert from 'node:assert/strict'
import test from 'node:test'
import { bedState, bedOwnership, boardLayouts, filterBeds, groupRounds, summarizeWard } from './board.ts'
import type { BoardBed } from './board.ts'

const now = Date.parse('2026-12-10T10:00:00Z')
const beds: BoardBed[] = [
  { id: 'b1', label: 'B01', admissionId: 'a1', acuity: 'HIGH', tasks: [
    { id: 't1', title: 'IV check', dueAt: '2026-12-10T09:40:00Z', status: 'PENDING', ownerId: 'n1', ownerName: 'Nurse A', priority: 'CRITICAL' },
    { id: 't2', title: 'Vitals', dueAt: '2026-12-10T10:20:00Z', status: 'PENDING', ownerId: 'n1', ownerName: 'Nurse A', priority: 'ROUTINE' },
  ] },
  { id: 'b2', label: 'B02', admissionId: 'a2', acuity: 'LOW', tasks: [
    { id: 't3', title: 'Medication round', dueAt: '2026-12-10T11:00:00Z', status: 'PENDING', ownerId: 'n2', ownerName: 'Nurse B', priority: 'ROUTINE' },
  ] },
  { id: 'b3', label: 'B03', admissionId: null, acuity: null, tasks: [] },
]

test('overdue is derived from pending status and due time', () => {
  assert.equal(bedState(beds[0], now), 'OVERDUE')
  assert.equal(bedState(beds[1], now), 'UPCOMING')
  assert.equal(bedState(beds[2], now), 'EMPTY')
  assert.equal(bedState({ ...beds[0], tasks: [{ ...beds[0].tasks[0], status: 'DONE' }] }, now), 'DONE')
  assert.equal(bedState({ ...beds[0], tasks: [{ ...beds[0].tasks[0], status: 'CANCELLED' }] }, now), 'CANCELLED')
})

test('nurse filter changes visible work without changing source beds', () => {
  const filtered = filterBeds(beds, 'n1')
  assert.deepEqual(filtered.map((bed) => bed.label), ['B01'])
  assert.equal(beds.length, 3)
  assert.deepEqual(filterBeds(beds, null).map((bed) => bed.label), ['B01', 'B02', 'B03'])
})

test('grid summary and rounds use the same pending tasks', () => {
  const summary = summarizeWard(beds, now, 2)
  const rounds = groupRounds(beds, now)
  assert.equal(summary.overdue, 1)
  assert.equal(summary.dueSoon, 1)
  assert.equal(summary.coverRequests, 2)
  assert.deepEqual(summary.workload, [{ ownerId: 'n1', ownerName: 'Nurse A', count: 2 }, { ownerId: 'n2', ownerName: 'Nurse B', count: 1 }])
  assert.deepEqual(rounds.flatMap((group) => group.tasks.map((task) => task.id)).sort(), ['t1', 't2', 't3'])
})

test('rounds retain delayed and done tasks as clearly labeled history', () => {
  const withHistory: BoardBed[] = [{ ...beds[0], tasks: [
    { ...beds[0].tasks[0], id: 'delayed', status: 'DELAYED' },
    { ...beds[0].tasks[1], id: 'done', status: 'DONE' },
  ] }]
  const rounds = groupRounds(withHistory, now)
  assert.deepEqual(rounds.map((group) => group.label), ['Delayed', 'Done'])
  assert.deepEqual(rounds.flatMap((group) => group.tasks.map((task) => task.id)), ['delayed', 'done'])
})

test('My Tasks has list and bed grid while Ward has bed grid and rounds', () => {
  assert.deepEqual(boardLayouts('MY'), ['LIST', 'GRID'])
  assert.deepEqual(boardLayouts('WARD'), ['GRID', 'ROUNDS'])
})

test('bed ownership distinguishes shift responsibility from several task owners and completed cover', () => {
  const bed: BoardBed = { ...beds[0], responsibleNurseId: 'n1', responsibleNurseName: 'Nurse A', tasks: [
    { ...beds[0].tasks[0], id: 'older', dueAt: '2026-12-10T09:00:00Z', ownerId: 'n1', ownerName: 'Nurse A' },
    { ...beds[0].tasks[1], id: 'covered', ownerId: 'n2', ownerName: 'Nurse B' },
  ] }
  assert.deepEqual(bedOwnership(bed), {
    responsibleNurseName: 'Nurse A', nextTaskId: 'older', openTaskOwners: ['Nurse A', 'Nurse B'],
  })
  assert.deepEqual(bedOwnership({ ...bed, tasks: [bed.tasks[0], { ...bed.tasks[1], status: 'DONE' }] }), {
    responsibleNurseName: 'Nurse A', nextTaskId: 'older', openTaskOwners: ['Nurse A'],
  })
})
