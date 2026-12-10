export type Nurse = { id: string; name: string }
export type AdmissionWork = {
  id: string; bedId: string; bedLabel: string; currentOwnerId: string | null
  tasks: { category: string; estimatedMinutes: number }[]
}
export type CategoryHistory = {
  category: string; taskCount: number; estimatedMinutes: number; delayedCount: number; coverCount: number
}
export type AssignmentSnapshot = {
  nurses: Nurse[]; admissions: AdmissionWork[]; history: CategoryHistory[]
}
export type PlanItem = { admission_id: string; nurse_id: string }
export type AdmissionLoad = { admission_id: string; estimated_minutes: number; task_count?: number }
export type Recommendation = {
  basis: string; assignments: PlanItem[]; admission_loads: AdmissionLoad[]
  current_loads: { nurse_id: string; estimated_minutes: number }[]
  recommended_loads: { nurse_id: string; estimated_minutes: number }[]
  current_imbalance_minutes: number; recommended_imbalance_minutes: number
  unassigned_minutes: number; explanations: string[]
}

export type ReviewShift = { id: string; starts_at: string; ends_at: string; status: string }

export function chooseReviewShift(shifts: ReviewShift[], now: string, preferredId?: string | null): ReviewShift | null {
  const available = shifts.filter((shift) => shift.ends_at > now && (shift.status === 'ACTIVE' || shift.status === 'PLANNED'))
  return available.find((shift) => shift.id === preferredId)
    ?? available.find((shift) => shift.starts_at <= now && shift.ends_at > now && shift.status === 'ACTIVE')
    ?? [...available].sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0] ?? null
}

export function buildRecommendationInput(snapshot: AssignmentSnapshot) {
  return {
    nurses: snapshot.nurses.map(({ id }) => ({ id })),
    admissions: snapshot.admissions.map(({ id, currentOwnerId, tasks }) => ({
      id, current_owner_id: currentOwnerId,
      tasks: tasks.map(({ category, estimatedMinutes }) => ({ category, estimated_minutes: estimatedMinutes })),
    })),
    history: snapshot.history.map(({ category, taskCount, estimatedMinutes, delayedCount, coverCount }) => ({
      category, task_count: taskCount, estimated_minutes: estimatedMinutes,
      delayed_count: delayedCount, cover_count: coverCount,
    })),
  }
}

export function editPlan(plan: PlanItem[], admissionId: string, nurseId: string): PlanItem[] {
  return plan.map((item) => item.admission_id === admissionId ? { ...item, nurse_id: nurseId } : item)
}

export function planLoads(nurses: Nurse[], plan: PlanItem[], loads: AdmissionLoad[]) {
  const minutes = new Map(loads.map((item) => [item.admission_id, item.estimated_minutes]))
  return nurses.map((nurse) => {
    const mine = plan.filter((item) => item.nurse_id === nurse.id)
    return { nurseId: nurse.id, minutes: mine.reduce((total, item) => total + (minutes.get(item.admission_id) ?? 0), 0), admissions: mine.length }
  })
}

export async function requestRecommendation(snapshot: AssignmentSnapshot): Promise<Recommendation> {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  const response = await fetch(`${base.replace(/\/$/, '')}/workload/recommend`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildRecommendationInput(snapshot)),
  })
  if (!response.ok) throw new Error(`Recommendation service returned ${response.status}. Check that the backend is running.`)
  return await response.json() as Recommendation
}
