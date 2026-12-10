import { supabase } from '../lib/supabase'
import type { BoardBed, BoardTask } from './board'
import type { CoverRequest } from './coverFlow'
import { syncWardShifts } from '../assignment/syncShifts'

export type ShiftNurse = { id: string; name: string }
export type WardSnapshot = { beds: BoardBed[]; covers: CoverRequest[]; shiftNurses: Record<string, ShiftNurse[]>; demoOffsetMinutes: number }

export async function loadWard(wardId: string): Promise<WardSnapshot> {
  if (!supabase) throw new Error('Supabase is not configured')
  await syncWardShifts(wardId)
  const expiry = await supabase.rpc('expire_task_covers', { p_ward_id: wardId })
  if (expiry.error) throw expiry.error
  const now = new Date().toISOString()
  const [bedsResult, placementResult, admissionResult, taskResult, staffResult, currentShiftResult, demoResult] = await Promise.all([
    supabase.from('beds').select('id,label').eq('ward_id', wardId).order('label'),
    supabase.from('bed_assignments').select('bed_id,admission_id').eq('ward_id', wardId).is('assigned_until', null),
    supabase.from('admissions').select('id,acuity').eq('ward_id', wardId).eq('status', 'ACTIVE'),
    supabase.from('tasks').select('id,admission_id,shift_id,title,due_at,scheduled_for,status,current_owner_id,priority,template_id,delay_reason').eq('ward_id', wardId),
    supabase.from('staff_profiles').select('id,full_name,role,is_active'),
    supabase.from('shifts').select('id').eq('ward_id', wardId).eq('status', 'ACTIVE')
      .lte('starts_at', now).gt('ends_at', now).order('starts_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('demo_settings').select('time_offset_minutes').eq('ward_id', wardId).maybeSingle(),
  ])
  for (const result of [bedsResult, placementResult, admissionResult, taskResult, staffResult, currentShiftResult, demoResult]) {
    if (result.error) throw result.error
  }

  const placements = new Map((placementResult.data ?? []).map((row) => [row.bed_id, row.admission_id]))
  const admissions = new Map((admissionResult.data ?? []).map((row) => [row.id, row]))
  const staff = new Map((staffResult.data ?? []).map((row) => [row.id, row]))
  const taskIds = (taskResult.data ?? []).map((row) => row.id)
  const shiftIds = [...new Set((taskResult.data ?? []).map((row) => row.shift_id).filter((id): id is string => Boolean(id)))]
  const activeShiftResult = shiftIds.length ? await supabase.from('shifts').select('id').in('id', shiftIds).eq('status', 'ACTIVE') : { data: [], error: null }
  if (activeShiftResult.error) throw activeShiftResult.error
  const activeShiftIds = (activeShiftResult.data ?? []).map((row) => row.id)
  const [eventResult, coverResult, shiftStaffResult, bedResponsibilityResult] = await Promise.all([
    taskIds.length ? supabase.from('task_events').select('task_id,event_type,occurred_at,actor_id,before_state,after_state').in('task_id', taskIds).order('occurred_at') : Promise.resolve({ data: [], error: null }),
    taskIds.length ? supabase.from('cover_requests').select('id,task_id,requested_by,recipient_id,requested_at,responded_at,status,is_emergency,reason,expires_at').in('task_id', taskIds).order('requested_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
    activeShiftIds.length ? supabase.from('shift_staff').select('shift_id,staff_id').in('shift_id', activeShiftIds) : Promise.resolve({ data: [], error: null }),
    currentShiftResult.data?.id ? supabase.from('shift_bed_assignments').select('admission_id,nurse_id')
      .eq('shift_id', currentShiftResult.data.id).is('ended_at', null) : Promise.resolve({ data: [], error: null }),
  ])
  for (const result of [eventResult, coverResult, shiftStaffResult, bedResponsibilityResult]) if (result.error) throw result.error
  const responsibleByAdmission = new Map((bedResponsibilityResult.data ?? []).map((row) => [row.admission_id, row.nurse_id]))
  const eventsByTask = new Map<string, BoardTask['events']>()
  for (const row of eventResult.data ?? []) {
    const events = eventsByTask.get(row.task_id) ?? []
    events.push({
      type: row.event_type, at: row.occurred_at,
      actor: row.actor_id ? staff.get(row.actor_id)?.full_name ?? 'Ward staff' : 'System',
      ...(row.event_type === 'COVER_ACCEPTED' && row.before_state && row.after_state
        ? { reason: `${staff.get(String(row.before_state.owner_id))?.full_name ?? 'Previous owner'} → ${staff.get(String(row.after_state.owner_id))?.full_name ?? 'New owner'}` }
        : row.after_state && typeof row.after_state === 'object' && 'reason' in row.after_state && row.after_state.reason
          ? { reason: String(row.after_state.reason) } : {}),
    })
    eventsByTask.set(row.task_id, events)
  }
  const tasksByAdmission = new Map<string, BoardTask[]>()
  for (const row of taskResult.data ?? []) {
    const tasks = tasksByAdmission.get(row.admission_id) ?? []
    tasks.push({
      id: row.id,
      title: row.title,
      dueAt: row.due_at,
      status: row.status as BoardTask['status'],
      ownerId: row.current_owner_id,
      ownerName: row.current_owner_id ? staff.get(row.current_owner_id)?.full_name ?? 'Assigned nurse' : null,
      priority: row.priority as BoardTask['priority'],
      shiftId: row.shift_id,
      scheduledFor: row.scheduled_for,
      templateId: row.template_id,
      delayReason: row.delay_reason,
      events: eventsByTask.get(row.id) ?? [],
    })
    tasksByAdmission.set(row.admission_id, tasks)
  }
  const shiftNurses: Record<string, ShiftNurse[]> = {}
  for (const row of shiftStaffResult.data ?? []) {
    const person = staff.get(row.staff_id)
    if (person?.role !== 'NURSE' || !person.is_active) continue
    ;(shiftNurses[row.shift_id] ??= []).push({ id: person.id, name: person.full_name })
  }
  const covers: CoverRequest[] = (coverResult.data ?? []).filter((row) => row.recipient_id).map((row) => ({
    id: row.id, taskId: row.task_id, requestedBy: row.requested_by,
    requesterName: staff.get(row.requested_by)?.full_name ?? 'Nurse',
    recipientId: row.recipient_id!, recipientName: staff.get(row.recipient_id!)?.full_name ?? 'Nurse',
    requestedAt: row.requested_at, respondedAt: row.responded_at, expiresAt: row.expires_at,
    status: row.status as CoverRequest['status'], emergency: row.is_emergency, reason: row.reason,
  }))
  return {
    beds: (bedsResult.data ?? []).map((bed) => {
      const admissionId = placements.get(bed.id) ?? null
      const admission = admissionId ? admissions.get(admissionId) : null
      const responsibleNurseId = admissionId ? responsibleByAdmission.get(admissionId) ?? null : null
      return {
        id: bed.id,
        label: bed.label,
        admissionId: admission ? admissionId : null,
        acuity: (admission?.acuity ?? null) as BoardBed['acuity'],
        responsibleNurseId,
        responsibleNurseName: responsibleNurseId ? staff.get(responsibleNurseId)?.full_name ?? 'Assigned nurse' : null,
        tasks: admissionId ? tasksByAdmission.get(admissionId) ?? [] : [],
      }
    }),
    covers, shiftNurses, demoOffsetMinutes: demoResult.data?.time_offset_minutes ?? 0,
  }
}

export async function loadPatientDetail(admissionId: string): Promise<{ name: string; mrn: string; visit: string | null }> {
  if (!supabase) throw new Error('Supabase is not configured')
  const admissionResult = await supabase.from('admissions').select('patient_id,visit_label').eq('id', admissionId).single()
  if (admissionResult.error) throw admissionResult.error
  const patientResult = await supabase.from('patients').select('full_name,mrn').eq('id', admissionResult.data.patient_id).single()
  if (patientResult.error) throw patientResult.error
  return { name: patientResult.data.full_name, mrn: patientResult.data.mrn, visit: admissionResult.data.visit_label }
}
