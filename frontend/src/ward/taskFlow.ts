import { taskDueState } from './board.ts'
import type { BoardBed, BoardTask } from './board'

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
