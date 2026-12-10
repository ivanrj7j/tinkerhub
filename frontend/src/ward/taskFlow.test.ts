import assert from 'node:assert/strict'
import test from 'node:test'
import { orderedTasks, taskListSections } from './taskFlow.ts'
import { groupRounds } from './board.ts'
import type { BoardBed } from './board.ts'

const beds: BoardBed[] = [{ id: 'bed-1', label: 'B01', admissionId: 'admission-1', acuity: 'LOW', tasks: [
  { id: 'task-1', title: 'Vitals', dueAt: '2026-12-10T10:00:00Z', status: 'PENDING', ownerId: 'nurse-a', ownerName: 'Nurse A', priority: 'ROUTINE' },
] }]

test('assigned list orders overdue, due soon, later, then completed work', () => {
  const mixed: BoardBed[] = [{ ...beds[0], tasks: [
    { ...beds[0].tasks[0], id: 'done', status: 'DONE' },
    { ...beds[0].tasks[0], id: 'later', dueAt: '2026-12-10T12:00:00Z' },
    { ...beds[0].tasks[0], id: 'overdue', dueAt: '2026-12-10T09:00:00Z' },
    { ...beds[0].tasks[0], id: 'soon', dueAt: '2026-12-10T10:10:00Z' },
  ] }]
  assert.deepEqual(orderedTasks(mixed, Date.parse('2026-12-10T10:00:00Z')).map((task) => task.id), ['overdue', 'soon', 'later', 'done'])
})

test('task list separates actionable work from history while rounds retain time groups', () => {
  const mixed: BoardBed[] = [{ ...beds[0], tasks: [
    { ...beds[0].tasks[0], id: 'done', status: 'DONE' },
    { ...beds[0].tasks[0], id: 'delayed', status: 'DELAYED' },
    { ...beds[0].tasks[0], id: 'soon', dueAt: '2026-12-10T10:10:00Z' },
    { ...beds[0].tasks[0], id: 'overdue', dueAt: '2026-12-10T09:00:00Z' },
  ] }]
  const sections = taskListSections(mixed, Date.parse('2026-12-10T10:00:00Z'))
  assert.deepEqual(sections.actionable.map((task) => task.id), ['overdue', 'soon', 'delayed'])
  assert.deepEqual(sections.history.map((task) => task.id), ['done'])
  assert.deepEqual(groupRounds(mixed, Date.parse('2026-12-10T10:00:00Z')).map((group) => group.label),
    ['Overdue', 'Due in the next 30 min', 'Delayed', 'Done'])
})
