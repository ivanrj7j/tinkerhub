export type HandoverTask = {
  id: string; admissionId: string; status: string; dueAt: string; ownerId: string | null
  ownerName: string | null; estimatedMinutes: number; acuity: string
}
export type HandoverCover = { status: string; requestedBy: string; recipientId: string | null }
export type NurseSummary = {
  id: string; name: string; assigned: number; completed: number; delayed: number; overdue: number
  estimatedMinutes: number; coverRequested: number; coverAccepted: number
}

export function ruleEventTableUnavailable(code: string): boolean {
  return code === '42P01' || code === 'PGRST205'
}

export function summarizeHandover(tasks: HandoverTask[], medication: Array<{ status: string }>, covers: HandoverCover[], now: number,
  participants: Array<{ id: string; name: string }> = []) {
  const open = tasks.filter((task) => task.status === 'PENDING' || task.status === 'DELAYED')
  const nurses = new Map<string, NurseSummary>()
  for (const person of participants) nurses.set(person.id, { id: person.id, name: person.name, assigned: 0,
    completed: 0, delayed: 0, overdue: 0, estimatedMinutes: 0, coverRequested: 0, coverAccepted: 0 })
  for (const task of tasks) {
    if (!task.ownerId) continue
    const row = nurses.get(task.ownerId) ?? { id: task.ownerId, name: task.ownerName ?? 'Nurse', assigned: 0,
      completed: 0, delayed: 0, overdue: 0, estimatedMinutes: 0, coverRequested: 0, coverAccepted: 0 }
    row.assigned += 1
    row.completed += Number(task.status === 'DONE')
    row.delayed += Number(task.status === 'DELAYED')
    row.overdue += Number(task.status === 'PENDING' && Date.parse(task.dueAt) < now)
    row.estimatedMinutes += task.estimatedMinutes
    nurses.set(row.id, row)
  }
  for (const cover of covers) {
    const requester = nurses.get(cover.requestedBy)
    if (requester) requester.coverRequested += 1
    if (cover.status === 'ACCEPTED' && cover.recipientId) {
      const recipient = nurses.get(cover.recipientId)
      if (recipient) recipient.coverAccepted += 1
    }
  }
  return {
    counts: {
      open: open.length,
      overdue: open.filter((task) => task.status === 'PENDING' && Date.parse(task.dueAt) < now).length,
      delayed: open.filter((task) => task.status === 'DELAYED').length,
      pendingMedication: medication.filter((item) => item.status === 'PENDING').length,
      openCover: covers.filter((cover) => cover.status === 'OPEN').length,
      highAcuity: new Set(open.filter((task) => task.acuity === 'HIGH').map((task) => task.admissionId)).size,
    },
    nurses: [...nurses.values()].sort((a, b) => a.name.localeCompare(b.name)),
  }
}
