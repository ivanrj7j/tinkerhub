export type TaskStatus = 'PENDING' | 'DONE' | 'DELAYED' | 'CANCELLED'
export type Acuity = 'LOW' | 'MED' | 'HIGH'
export type BoardTask = {
  id: string
  title: string
  dueAt: string
  status: TaskStatus
  ownerId: string | null
  ownerName: string | null
  priority: 'ROUTINE' | 'HIGH' | 'CRITICAL'
  shiftId?: string | null
  scheduledFor?: string
  templateId?: string | null
  intervalMinutes?: number | null
  delayReason?: string | null
  events?: Array<{ type: string; at: string; actor: string; reason?: string }>
}
export type BoardBed = {
  id: string
  label: string
  admissionId: string | null
  acuity: Acuity | null
  responsibleNurseId?: string | null
  responsibleNurseName?: string | null
  tasks: BoardTask[]
}
export type BedState = 'EMPTY' | 'OVERDUE' | 'DUE_SOON' | 'DELAYED' | 'UPCOMING' | 'DONE' | 'CANCELLED' | 'CLEAR'
export type RoundGroup = { label: string; tasks: Array<BoardTask & { bedLabel: string; bedId: string }> }
export type BoardLayout = 'LIST' | 'GRID' | 'ROUNDS'

export function boardLayouts(scope: 'WARD' | 'MY'): BoardLayout[] {
  return scope === 'MY' ? ['LIST', 'GRID'] : ['GRID', 'ROUNDS']
}

export function taskDueState(task: BoardTask, now: number): 'OVERDUE' | 'DUE_SOON' | 'UPCOMING' | TaskStatus {
  if (task.status !== 'PENDING') return task.status
  const due = Date.parse(task.dueAt)
  if (due < now) return 'OVERDUE'
  if (due <= now + 30 * 60_000) return 'DUE_SOON'
  return 'UPCOMING'
}

export function bedState(bed: BoardBed, now: number): BedState {
  if (!bed.admissionId) return 'EMPTY'
  const states = bed.tasks.map((task) => taskDueState(task, now))
  if (states.includes('OVERDUE')) return 'OVERDUE'
  if (states.includes('DUE_SOON')) return 'DUE_SOON'
  if (states.includes('DELAYED')) return 'DELAYED'
  if (states.includes('UPCOMING')) return 'UPCOMING'
  if (states.includes('DONE')) return 'DONE'
  if (states.includes('CANCELLED')) return 'CANCELLED'
  return 'CLEAR'
}

export function bedOwnership(bed: BoardBed): {
  responsibleNurseName: string | null; nextTaskId: string | null; openTaskOwners: string[]
} {
  const open = bed.tasks.filter((task) => task.status === 'PENDING' || task.status === 'DELAYED')
  const next = [...open].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))[0]
  return {
    responsibleNurseName: bed.responsibleNurseName ?? null,
    nextTaskId: next?.id ?? null,
    openTaskOwners: [...new Set(open.map((task) => task.ownerName ?? 'Unassigned'))].sort(),
  }
}

export function filterBeds(beds: BoardBed[], nurseId: string | null): BoardBed[] {
  if (!nurseId) return beds
  return beds
    .map((bed) => ({ ...bed, tasks: bed.tasks.filter((task) => task.ownerId === nurseId) }))
    .filter((bed) => bed.tasks.length > 0)
}

export function summarizeWard(beds: BoardBed[], now: number, coverRequests: number) {
  const pending = beds.flatMap((bed) => bed.tasks).filter((task) => task.status === 'PENDING')
  const workload = new Map<string, { ownerId: string; ownerName: string; count: number }>()
  for (const task of pending) {
    if (!task.ownerId) continue
    const current = workload.get(task.ownerId)
    workload.set(task.ownerId, {
      ownerId: task.ownerId,
      ownerName: task.ownerName ?? 'Assigned nurse',
      count: (current?.count ?? 0) + 1,
    })
  }
  return {
    dueSoon: pending.filter((task) => taskDueState(task, now) === 'DUE_SOON').length,
    overdue: pending.filter((task) => taskDueState(task, now) === 'OVERDUE').length,
    coverRequests,
    occupied: beds.filter((bed) => bed.admissionId !== null).length,
    totalBeds: beds.length,
    workload: [...workload.values()].sort((a, b) => a.ownerName.localeCompare(b.ownerName)),
  }
}

export function groupRounds(beds: BoardBed[], now: number): RoundGroup[] {
  const groups: RoundGroup[] = [
    { label: 'Overdue', tasks: [] },
    { label: 'Due in the next 30 min', tasks: [] },
    { label: 'Later', tasks: [] },
    { label: 'Delayed', tasks: [] },
    { label: 'Done', tasks: [] },
    { label: 'Cancelled', tasks: [] },
  ]
  for (const bed of beds) {
    for (const task of bed.tasks) {
      const state = taskDueState(task, now)
      const index = state === 'OVERDUE' ? 0 : state === 'DUE_SOON' ? 1 : state === 'UPCOMING' ? 2
        : state === 'DELAYED' ? 3 : state === 'DONE' ? 4 : 5
      groups[index].tasks.push({ ...task, bedLabel: bed.label, bedId: bed.id })
    }
  }
  for (const group of groups) group.tasks.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
  return groups.filter((group) => group.tasks.length > 0)
}
