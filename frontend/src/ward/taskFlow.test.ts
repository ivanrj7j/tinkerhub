import assert from 'node:assert/strict'
import test from 'node:test'
import { applyDemoTaskAction, orderedTasks, taskListSections } from './taskFlow.ts'
import type { BoardBed } from './board.ts'
import { groupRounds } from './board.ts'
import { demoSessionBeds, saveDemoSessionBeds } from './demo.ts'

const beds: BoardBed[] = [{ id: 'bed-1', label: 'B01', admissionId: 'admission-1', acuity: 'LOW', tasks: [
  { id: 'task-1', title: 'Vitals', dueAt: '2026-12-10T10:00:00Z', scheduledFor: '2026-12-10T10:00:00Z', status: 'PENDING', ownerId: 'nurse-a', ownerName: 'Nurse A', priority: 'ROUTINE', templateId: 'template-1', intervalMinutes: 60 },
] }]

test('completion records a done state and creates exactly one next occurrence', () => {
  const once = applyDemoTaskAction(beds, 'task-1', 'DONE', '2026-12-10T10:05:00Z')
  const twice = applyDemoTaskAction(once, 'task-1', 'DONE', '2026-12-10T10:06:00Z')
  assert.equal(once[0].tasks[0].status, 'DONE')
  assert.deepEqual(once[0].tasks[0].events?.map((event) => event.type), ['DONE'])
  assert.equal(once[0].tasks[1].dueAt, '2026-12-10T11:05:00.000Z')
  assert.equal(twice[0].tasks.length, 2)
  assert.equal(beds[0].tasks[0].status, 'PENDING')
})

test('delay records a preset reason and can later be completed', () => {
  const delayed = applyDemoTaskAction(beds, 'task-1', 'DELAYED', '2026-12-10T10:05:00Z', 'Busy with emergency')
  assert.equal(delayed[0].tasks[0].status, 'DELAYED')
  assert.equal(delayed[0].tasks[0].delayReason, 'Busy with emergency')
  assert.deepEqual(delayed[0].tasks[0].events?.map((event) => event.type), ['DELAYED'])
  const done = applyDemoTaskAction(delayed, 'task-1', 'DONE', '2026-12-10T10:10:00Z')
  assert.equal(done[0].tasks[0].status, 'DONE')
  assert.equal(done[0].tasks.length, 2)
})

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

test('demo task changes remain available when switching board routes', () => {
  const current = demoSessionBeds()
  const updated = applyDemoTaskAction(current, 'demo-task-1', 'DONE', '2026-12-10T10:05:00Z')
  saveDemoSessionBeds(updated)
  assert.equal(demoSessionBeds()[0].tasks[0].status, 'DONE')
  saveDemoSessionBeds(current)
})

test('demo task changes survive a browser refresh in the same tab', () => {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  }
  const original = demoSessionBeds(storage)
  const updated = applyDemoTaskAction(original, 'demo-task-1', 'DONE', new Date().toISOString())
  saveDemoSessionBeds(updated, storage)
  saveDemoSessionBeds(original)
  assert.equal(demoSessionBeds(storage)[0].tasks[0].status, 'DONE')
})
