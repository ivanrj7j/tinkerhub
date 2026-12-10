import { supabase } from '../lib/supabase'
import { ruleEventTableUnavailable } from './handover'
import type { HandoverCover, HandoverTask } from './handover'
import { syncWardShifts } from '../assignment/syncShifts'

export type ShiftRow = { id: string; ward_id: string; starts_at: string; ends_at: string; status: string }
export type HandoverWork = HandoverTask & { title: string; bedLabel: string; priority: string }
export type Activity = { id: string; at: string; actor: string; action: string; bedLabel: string; detail: string }
export type HandoverSnapshot = {
  shifts: ShiftRow[]; shift: ShiftRow | null; tasks: HandoverWork[]
  demoOffsetMinutes: number
  nurses: Array<{ id: string; name: string }>
  medication: Array<{ id: string; status: string; bedLabel: string; item: string }>
  covers: Array<HandoverCover & { id: string; bedLabel: string; taskTitle: string }>
  activity: Activity[]
}

export async function loadHandover(wardId: string, hospitalId: string, shiftId?: string | null): Promise<HandoverSnapshot> {
  if (!supabase) throw new Error('Supabase is not configured')
  await syncWardShifts(wardId)
  const demoResult = await supabase.from('demo_settings').select('time_offset_minutes').eq('ward_id', wardId).maybeSingle()
  if (demoResult.error) throw demoResult.error
  const demoOffsetMinutes = demoResult.data?.time_offset_minutes ?? 0
  const shiftsResult = await supabase.from('shifts').select('id,ward_id,starts_at,ends_at,status')
    .eq('ward_id', wardId).order('starts_at', { ascending: false }).limit(12)
  if (shiftsResult.error) throw shiftsResult.error
  const shifts = shiftsResult.data ?? []
  const now = Date.now()
  const shift = shifts.find((item) => item.id === shiftId) ?? shifts.find((item) => Date.parse(item.starts_at) <= now && Date.parse(item.ends_at) > now) ?? shifts[0] ?? null
  if (!shift) return { shifts, shift: null, tasks: [], nurses: [], medication: [], covers: [], activity: [], demoOffsetMinutes }

  const [tasksResult, admissionsResult, placementsResult, bedsResult, staffResult, medicationResult, catalogResult, shiftStaffResult, ruleEventsResult] = await Promise.all([
    supabase.from('tasks').select('id,admission_id,title,status,due_at,current_owner_id,estimated_minutes,priority').eq('shift_id', shift.id),
    supabase.from('admissions').select('id,acuity').eq('ward_id', wardId),
    supabase.from('bed_assignments').select('admission_id,bed_id,assigned_from').eq('ward_id', wardId).order('assigned_from', { ascending: false }),
    supabase.from('beds').select('id,label').eq('ward_id', wardId),
    supabase.from('staff_profiles').select('id,full_name,role').eq('hospital_id', hospitalId),
    supabase.from('medication_requests').select('id,admission_id,catalog_id,status,requested_at').eq('ward_id', wardId),
    supabase.from('medication_catalog').select('id,label'),
    supabase.from('shift_staff').select('staff_id').eq('shift_id', shift.id),
    supabase.from('admin_rule_events').select('id,admission_id,actor_id,event_type,detail,occurred_at')
      .eq('ward_id', wardId).gte('occurred_at', shift.starts_at).lt('occurred_at', shift.ends_at),
  ])
  for (const result of [tasksResult, admissionsResult, placementsResult, bedsResult, staffResult, medicationResult, catalogResult, shiftStaffResult]) if (result.error) throw result.error
  if (ruleEventsResult.error && !ruleEventTableUnavailable(ruleEventsResult.error.code)) throw ruleEventsResult.error
  const names = new Map((staffResult.data ?? []).map((item) => [item.id, item.full_name]))
  const nurseIds = new Set((staffResult.data ?? []).filter((item) => item.role === 'NURSE').map((item) => item.id))
  const beds = new Map((bedsResult.data ?? []).map((item) => [item.id, item.label]))
  const admissionBed = new Map<string, string>()
  for (const placement of placementsResult.data ?? []) if (!admissionBed.has(placement.admission_id)) admissionBed.set(placement.admission_id, beds.get(placement.bed_id) ?? 'Bed')
  const acuity = new Map((admissionsResult.data ?? []).map((item) => [item.id, item.acuity]))
  const tasks: HandoverWork[] = (tasksResult.data ?? []).map((item) => ({
    id: item.id, admissionId: item.admission_id, title: item.title, status: item.status, dueAt: item.due_at,
    ownerId: item.current_owner_id, ownerName: item.current_owner_id ? names.get(item.current_owner_id) ?? 'Nurse' : null,
    estimatedMinutes: item.estimated_minutes, acuity: acuity.get(item.admission_id) ?? 'LOW',
    bedLabel: admissionBed.get(item.admission_id) ?? 'Bed', priority: item.priority,
  }))
  const taskIds = tasks.map((item) => item.id)
  const medicationIds = (medicationResult.data ?? []).map((item) => item.id)
  const [coversResult, eventsResult, medicationEventsResult] = await Promise.all([
    taskIds.length ? supabase.from('cover_requests').select('id,task_id,status,requested_by,recipient_id,expires_at').in('task_id', taskIds) : { data: [], error: null },
    taskIds.length ? supabase.from('task_events').select('id,task_id,actor_id,event_type,occurred_at,after_state').in('task_id', taskIds) : { data: [], error: null },
    medicationIds.length ? supabase.from('medication_events').select('id,request_id,actor_id,event_type,occurred_at,event_data')
      .in('request_id', medicationIds) : { data: [], error: null },
  ])
  for (const result of [coversResult, eventsResult, medicationEventsResult]) if (result.error) throw result.error
  const taskById = new Map(tasks.map((task) => [task.id, task]))
  const covers = (coversResult.data ?? []).map((cover) => ({
    id: cover.id, status: cover.status === 'OPEN' && Date.parse(cover.expires_at) <= Date.now() ? 'EXPIRED' : cover.status,
    requestedBy: cover.requested_by, recipientId: cover.recipient_id,
    bedLabel: taskById.get(cover.task_id)?.bedLabel ?? 'Bed', taskTitle: taskById.get(cover.task_id)?.title ?? 'Task',
  }))
  const catalog = new Map((catalogResult.data ?? []).map((item) => [item.id, item.label]))
  const medicationRows = (medicationResult.data ?? []).filter((item) => item.status === 'PENDING'
    || (Date.parse(item.requested_at) >= Date.parse(shift.starts_at) && Date.parse(item.requested_at) < Date.parse(shift.ends_at)))
  const medication = medicationRows.map((item) => ({ id: item.id, status: item.status,
    bedLabel: admissionBed.get(item.admission_id) ?? 'Bed', item: catalog.get(item.catalog_id) ?? 'Catalog item' }))
  const medicationById = new Map(medication.map((item) => [item.id, item]))
  const activity: Activity[] = [
    ...(ruleEventsResult.data ?? []).map((event) => ({ id: event.id, at: event.occurred_at,
      actor: names.get(event.actor_id) ?? 'Admin', action: event.event_type,
      bedLabel: event.admission_id ? admissionBed.get(event.admission_id) ?? 'Bed' : 'Ward', detail: event.detail })),
    ...(eventsResult.data ?? []).map((event) => ({ id: event.id, at: event.occurred_at,
      actor: event.actor_id ? names.get(event.actor_id) ?? 'Ward staff' : 'System', action: event.event_type,
      bedLabel: taskById.get(event.task_id)?.bedLabel ?? 'Bed', detail: taskById.get(event.task_id)?.title ?? 'Task' })),
    ...(medicationEventsResult.data ?? []).filter((event) => medicationById.has(event.request_id)).map((event) => ({
      id: event.id, at: event.occurred_at, actor: event.actor_id ? names.get(event.actor_id) ?? 'Ward staff' : 'System',
      action: event.event_type, bedLabel: medicationById.get(event.request_id)?.bedLabel ?? 'Bed',
      detail: medicationById.get(event.request_id)?.item ?? 'Catalog item',
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  return { shifts, shift, tasks, nurses: (shiftStaffResult.data ?? []).filter((row) => nurseIds.has(row.staff_id))
    .map((row) => ({ id: row.staff_id, name: names.get(row.staff_id) ?? 'Nurse' })), medication, covers, activity, demoOffsetMinutes }
}
