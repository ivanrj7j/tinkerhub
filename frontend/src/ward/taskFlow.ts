import { taskDueState } from './board.ts'
import type { BoardBed, BoardTask } from './board'

export function applyDemoTaskAction(
  beds: BoardBed[], taskId: string, action: 'DONE' | 'DELAYED', at: string, reason?: string,
): BoardBed[] {
  return beds.map((bed) => {
    const target = bed.tasks.find((task) => task.id === taskId)
    if (!target || target.status === 'DONE' || target.status === 'CANCELLED') return bed
    if (action === 'DELAYED' && target.status === 'DELAYED') return bed
    const updated: BoardTask = {
      ...target,
      status: action,
      delayReason: action === 'DELAYED' ? reason ?? 'Busy with emergency' : target.delayReason,
      events: [...(target.events ?? []), { type: action, at, actor: target.ownerName ?? 'Demo nurse', ...(reason ? { reason } : {}) }],
    }
    const tasks = bed.tasks.map((task) => task.id === taskId ? updated : task)
    if (action === 'DONE' && target.templateId && target.intervalMinutes) {
      const nextAt = new Date(Math.max(Date.parse(target.scheduledFor ?? target.dueAt), Date.parse(at)) + target.intervalMinutes * 60_000).toISOString()
      if (!tasks.some((task) => task.templateId === target.templateId && (task.scheduledFor ?? task.dueAt) === nextAt)) {
        tasks.push({ ...target, id: `${taskId}:next:${nextAt}`, dueAt: nextAt, scheduledFor: nextAt, status: 'PENDING', delayReason: null, events: [{ type: 'CREATED', at, actor: 'Demo system' }] })
      }
    }
    return { ...bed, tasks }
  })
}

export function orderedTasks(beds: BoardBed[], now: number): Array<BoardTask & { bedId: string; bedLabel: string }> {
  const rank: Record<string, number> = { OVERDUE: 0, DUE_SOON: 1, UPCOMING: 2, DELAYED: 3, DONE: 4, CANCELLED: 5 }
  return beds.flatMap((bed) => bed.tasks.map((task) => ({ ...task, bedId: bed.id, bedLabel: bed.label })))
    .sort((a, b) => (rank[taskDueState(a, now)] ?? 6) - (rank[taskDueState(b, now)] ?? 6)
      || Date.parse(a.dueAt) - Date.parse(b.dueAt))
}

export function taskListSections(beds: BoardBed[], now: number) {
  const ordered = orderedTasks(beds, now)
  return {
    actionable: ordered.filter((task) => task.status === 'PENDING' || task.status === 'DELAYED'),
    history: ordered.filter((task) => task.status === 'DONE' || task.status === 'CANCELLED'),
  }
}
