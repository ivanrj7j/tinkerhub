export type AlertTask = { taskId: string; bedLabel: string; title: string; dueAt: string; status: string; priority: string }
export type AlertCover = { taskId: string; emergency: boolean; status: string; expiresAt: string }
export type WardAlert = { taskId: string; bedLabel: string; title: string; kind: 'EMERGENCY_COVER' | 'CRITICAL_OVERDUE' }

export function demoNow(realNow: number, offsetMinutes: number): number {
  return realNow + offsetMinutes * 60_000
}

export function activeWardAlerts(tasks: AlertTask[], covers: AlertCover[], now: number, realNow = now): WardAlert[] {
  const byTask = new Map(tasks.map((task) => [task.taskId, task]))
  const alerts = new Map<string, WardAlert>()
  for (const cover of covers) {
    const task = byTask.get(cover.taskId)
    if (!task || !cover.emergency || cover.status !== 'OPEN' || Date.parse(cover.expiresAt) <= realNow) continue
    alerts.set(task.taskId, { taskId: task.taskId, bedLabel: task.bedLabel, title: task.title, kind: 'EMERGENCY_COVER' })
  }
  for (const task of tasks) {
    if (alerts.has(task.taskId) || task.status !== 'PENDING' || task.priority !== 'CRITICAL' || Date.parse(task.dueAt) >= now) continue
    alerts.set(task.taskId, { taskId: task.taskId, bedLabel: task.bedLabel, title: task.title, kind: 'CRITICAL_OVERDUE' })
  }
  return [...alerts.values()]
}

export function normalizeTemplateInput(title: string, category: string, intervalMinutes: number, estimatedMinutes: number) {
  const normalized = { title: title.trim(), category: category.trim(), intervalMinutes, estimatedMinutes }
  if (!normalized.title || !normalized.category || !Number.isInteger(intervalMinutes) || intervalMinutes <= 0
    || !Number.isInteger(estimatedMinutes) || estimatedMinutes <= 0) throw new Error('Enter a title, category, positive interval, and positive effort.')
  return normalized
}
