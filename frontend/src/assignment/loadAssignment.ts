import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { demoSessionBeds } from '../ward/demo'
import { chooseReviewShift } from './assignment'
import type { AssignmentSnapshot, CategoryHistory, ReviewShift } from './assignment'

export type AssignmentContext = AssignmentSnapshot & {
  shiftId: string | null; wardId: string | null; shiftLabel: string; lastConfirmed: string | null; lastConfirmedBy: string | null
  shifts: ReviewShift[]
}

const baselineMinutes = (title: string) => title.includes('Medication') ? 15 : title.includes('IV') ? 12 : 8
const categoryFor = (title: string) => title.includes('Medication') ? 'MEDICATION' : title.includes('IV') ? 'IV' : 'VITALS'

export function demoAssignment(): AssignmentContext {
  const beds = demoSessionBeds().filter((bed) => bed.admissionId)
  return {
    shiftId: null, wardId: null, shiftLabel: 'Shift review', lastConfirmed: null, lastConfirmedBy: null, shifts: [],
    nurses: [{ id: 'demo-nurse-a', name: 'Nurse A' }, { id: 'demo-nurse-b', name: 'Nurse B' }],
    admissions: beds.slice(0, 12).map((bed, index) => ({
      id: bed.admissionId!, bedId: bed.id, bedLabel: bed.label,
      currentOwnerId: index < 9 ? 'demo-nurse-a' : 'demo-nurse-b',
      tasks: bed.tasks.filter((task) => task.status === 'PENDING' || task.status === 'DELAYED')
        .map((task) => ({ category: categoryFor(task.title), estimatedMinutes: baselineMinutes(task.title) })),
    })),
    history: [
      { category: 'MEDICATION', taskCount: 26, estimatedMinutes: 390, delayedCount: 4, coverCount: 2 },
      { category: 'VITALS', taskCount: 18, estimatedMinutes: 144, delayedCount: 1, coverCount: 1 },
      { category: 'IV', taskCount: 10, estimatedMinutes: 120, delayedCount: 2, coverCount: 0 },
    ],
  }
}

export async function loadAssignment(identity: Identity, requestedShiftId?: string | null): Promise<AssignmentContext> {
  if (!supabase) throw new Error('Supabase is not configured')
  const wardResult = identity.wardIds.length ? null : await supabase.from('wards').select('id')
    .eq('hospital_id', identity.profile.hospital_id).limit(1).maybeSingle()
  if (wardResult?.error) throw wardResult.error
  const wardId = identity.wardIds[0] ?? wardResult?.data?.id
  if (!wardId) throw new Error('This Admin has no ward in the current hospital.')
  const now = new Date().toISOString()
  const shiftResult = await supabase.from('shifts').select('id,starts_at,ends_at,status')
    .eq('ward_id', wardId).in('status', ['ACTIVE', 'PLANNED'])
    .gt('ends_at', now).order('starts_at', { ascending: true })
  if (shiftResult.error) throw shiftResult.error
  const shifts = shiftResult.data ?? []
  const shift = chooseReviewShift(shifts, now, requestedShiftId)
  if (!shift) throw new Error('No current or future shift exists. Configure a shift before reviewing assignments.')

  const [staffResult, placementResult, taskResult, historyShiftResult, confirmationResult] = await Promise.all([
    supabase.from('shift_staff').select('staff_id').eq('shift_id', shift.id),
    supabase.from('bed_assignments').select('admission_id,bed_id').eq('ward_id', wardId).is('assigned_until', null),
    supabase.from('tasks').select('admission_id,shift_id,current_owner_id,category,estimated_minutes,status,due_at')
      .eq('ward_id', wardId).in('status', ['PENDING', 'DELAYED'])
      .gte('due_at', shift.starts_at).lt('due_at', shift.ends_at),
    supabase.from('shifts').select('id').eq('ward_id', wardId).lt('ends_at', now)
      .order('ends_at', { ascending: false }).limit(4),
    supabase.from('shift_assignment_reviews').select('confirmed_at,confirmed_by').eq('shift_id', shift.id)
      .not('confirmed_at', 'is', null).order('confirmed_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  for (const result of [staffResult, placementResult, taskResult, historyShiftResult, confirmationResult]) if (result.error) throw result.error
  const nurseIds = (staffResult.data ?? []).map((row) => row.staff_id)
  if (!nurseIds.length) throw new Error('No nurses are participating in this shift.')
  const [profilesResult, bedsResult, assignmentsResult] = await Promise.all([
    supabase.from('staff_profiles').select('id,full_name,role,is_active').in('id', nurseIds),
    supabase.from('beds').select('id,label').eq('ward_id', wardId),
    supabase.from('shift_bed_assignments').select('admission_id,nurse_id').eq('shift_id', shift.id).is('ended_at', null),
  ])
  for (const result of [profilesResult, bedsResult, assignmentsResult]) if (result.error) throw result.error
  const nurses = (profilesResult.data ?? []).filter((row) => row.role === 'NURSE' && row.is_active)
    .map((row) => ({ id: row.id, name: row.full_name })).sort((a, b) => a.name.localeCompare(b.name))
  if (!nurses.length) throw new Error('No active Nurse profiles are participating in this shift.')
  const bedLabels = new Map((bedsResult.data ?? []).map((row) => [row.id, row.label]))
  const currentOwners = new Map((assignmentsResult.data ?? []).map((row) => [row.admission_id, row.nurse_id]))
  const currentTasks = (taskResult.data ?? []).filter((task) => task.shift_id === shift.id || task.shift_id === null)
  const admissions = (placementResult.data ?? []).map((placement) => {
    const tasks = currentTasks.filter((task) => task.admission_id === placement.admission_id)
    const owner = currentOwners.get(placement.admission_id) ?? tasks.find((task) => task.current_owner_id)?.current_owner_id ?? null
    return {
      id: placement.admission_id, bedId: placement.bed_id, bedLabel: bedLabels.get(placement.bed_id) ?? 'Bed',
      currentOwnerId: nurses.some((nurse) => nurse.id === owner) ? owner : null,
      tasks: tasks.map((task) => ({ category: task.category, estimatedMinutes: task.estimated_minutes })),
    }
  }).sort((a, b) => a.bedLabel.localeCompare(b.bedLabel))

  const pastShiftIds = (historyShiftResult.data ?? []).map((row) => row.id)
  const historyRows = pastShiftIds.length ? await supabase.from('tasks')
    .select('id,category,estimated_minutes,status').in('shift_id', pastShiftIds) : { data: [], error: null }
  if (historyRows.error) throw historyRows.error
  const historicalTasks = historyRows.data ?? []
  const coverResult = historicalTasks.length ? await supabase.from('cover_requests')
    .select('task_id').in('task_id', historicalTasks.map((task) => task.id)) : { data: [], error: null }
  if (coverResult.error) throw coverResult.error
  const coverCounts = new Map<string, number>()
  for (const cover of coverResult.data ?? []) coverCounts.set(cover.task_id, (coverCounts.get(cover.task_id) ?? 0) + 1)
  const history = new Map<string, CategoryHistory>()
  for (const task of historicalTasks) {
    const group = history.get(task.category) ?? { category: task.category, taskCount: 0, estimatedMinutes: 0, delayedCount: 0, coverCount: 0 }
    group.taskCount += 1; group.estimatedMinutes += task.estimated_minutes
    group.delayedCount += Number(task.status === 'DELAYED'); group.coverCount += coverCounts.get(task.id) ?? 0
    history.set(task.category, group)
  }
  return { nurses, admissions, history: [...history.values()], shiftId: shift.id, wardId, shifts,
    shiftLabel: `${shift.status.toLowerCase()} shift · ${new Date(shift.starts_at).toLocaleString()}`,
    lastConfirmed: confirmationResult.data?.confirmed_at ?? null,
    lastConfirmedBy: confirmationResult.data?.confirmed_by ?? null }
}
