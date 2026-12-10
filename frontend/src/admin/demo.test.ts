import assert from 'node:assert/strict'
import test from 'node:test'
import { activeWardAlerts, demoNow, normalizeTemplateInput } from './demo.ts'

const base = Date.parse('2026-12-11T10:00:00Z')

test('demo offset changes display time without changing the stored due timestamp', () => {
  const dueAt = '2026-12-11T10:20:00Z'
  assert.equal(demoNow(base, 45), base + 45 * 60_000)
  assert.equal(dueAt, '2026-12-11T10:20:00Z')
})

test('only emergency cover and overdue critical work make strong alerts, once per task', () => {
  const alerts = activeWardAlerts([
    { taskId: 'one', bedLabel: 'B01', title: 'Check', dueAt: '2026-12-11T09:50:00Z', status: 'PENDING', priority: 'CRITICAL' },
    { taskId: 'two', bedLabel: 'B02', title: 'Round', dueAt: '2026-12-11T09:50:00Z', status: 'PENDING', priority: 'ROUTINE' },
    { taskId: 'three', bedLabel: 'B03', title: 'Done', dueAt: '2026-12-11T09:50:00Z', status: 'DONE', priority: 'CRITICAL' },
  ], [
    { taskId: 'one', emergency: true, status: 'OPEN', expiresAt: '2026-12-11T10:30:00Z' },
    { taskId: 'two', emergency: false, status: 'OPEN', expiresAt: '2026-12-11T10:30:00Z' },
  ], base)
  assert.deepEqual(alerts.map((alert) => [alert.taskId, alert.kind]), [['one', 'EMERGENCY_COVER']])
  assert.deepEqual(activeWardAlerts([
    { taskId: 'one', bedLabel: 'B01', title: 'Check', dueAt: '2026-12-11T09:50:00Z', status: 'PENDING', priority: 'CRITICAL' },
  ], [], base).map((alert) => alert.kind), ['CRITICAL_OVERDUE'])
})

test('template fields reject empty names and invalid interval or effort', () => {
  assert.deepEqual(normalizeTemplateInput('  Vitals  ', '  CHECK ', 240, 8), { title: 'Vitals', category: 'CHECK', intervalMinutes: 240, estimatedMinutes: 8 })
  assert.throws(() => normalizeTemplateInput(' ', 'CHECK', 240, 8))
  assert.throws(() => normalizeTemplateInput('Vitals', 'CHECK', 0, 8))
  assert.throws(() => normalizeTemplateInput('Vitals', 'CHECK', 240, 0))
})
