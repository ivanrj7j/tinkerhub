import type { BoardBed, BoardTask } from './board'

const nurses = [
  { id: 'demo-nurse-a', name: 'Nurse A' },
  { id: 'demo-nurse-b', name: 'Nurse B' },
]

export function demoBeds(now = Date.now()): BoardBed[] {
  return Array.from({ length: 41 }, (_, index) => {
    const number = index + 1
    const label = `B${String(number).padStart(2, '0')}`
    if (number > 37) return { id: label, label, admissionId: null, acuity: null, tasks: [] }
    const nurse = nurses[index % 2]
    const offset = number === 1 ? -20 : number === 2 ? -8 : number <= 9 ? 12 : number <= 16 ? 25 : 60 + (number % 5) * 25
    const status: BoardTask['status'] = number === 19 ? 'DELAYED' : number % 11 === 0 ? 'DONE' : 'PENDING'
    return {
      id: label,
      label,
      admissionId: `demo-admission-${number}`,
      acuity: number % 9 === 0 ? 'HIGH' : number % 3 === 0 ? 'MED' : 'LOW',
      tasks: [{
        id: `demo-task-${number}`,
        title: number % 5 === 0 ? 'IV check' : number % 3 === 0 ? 'Vitals' : 'Medication round',
        dueAt: new Date(now + offset * 60_000).toISOString(),
        status,
        ownerId: nurse.id,
        ownerName: nurse.name,
        priority: number % 9 === 0 ? 'CRITICAL' : number % 5 === 0 ? 'HIGH' : 'ROUTINE',
      }],
    }
  })
}
