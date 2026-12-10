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
      }, ...(number === 3 ? [{
        id: 'demo-recurring-vitals-3', title: 'Vitals recheck',
        dueAt: new Date(now + 17 * 60_000).toISOString(),
        scheduledFor: new Date(now + 17 * 60_000).toISOString(),
        status: 'PENDING' as const, ownerId: nurse.id, ownerName: nurse.name,
        priority: 'ROUTINE' as const, templateId: 'demo-vitals-template', intervalMinutes: 30,
        events: [{ type: 'CREATED', at: new Date(now).toISOString(), actor: 'Demo system' }],
      }] : [])],
    }
  })
}

let currentDemoBeds: BoardBed[] | null = null
const demoStorageKey = 'ward-demo-beds-v1'
type DemoStore = Pick<Storage, 'getItem' | 'setItem'>

function browserDemoStore(): DemoStore | null {
  try { return sessionStorage } catch { return null }
}

export function demoSessionBeds(store: DemoStore | null = browserDemoStore()): BoardBed[] {
  try {
    const stored = store?.getItem(demoStorageKey)
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (Array.isArray(parsed) && parsed.length === 41 && parsed.every((bed) => bed && Array.isArray(bed.tasks))) {
        currentDemoBeds = parsed as BoardBed[]
        return currentDemoBeds
      }
    }
  } catch { /* A blocked or invalid tab store falls back to the in-memory demo. */ }
  currentDemoBeds ??= demoBeds()
  saveDemoSessionBeds(currentDemoBeds, store)
  return currentDemoBeds
}

export function saveDemoSessionBeds(beds: BoardBed[], store: DemoStore | null = browserDemoStore()): void {
  currentDemoBeds = beds
  try { store?.setItem(demoStorageKey, JSON.stringify(beds)) }
  catch { /* Demo actions still work in memory when tab storage is blocked. */ }
}
