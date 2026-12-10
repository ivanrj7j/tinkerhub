import { supabase } from '../lib/supabase'
import type { BoardBed, BoardTask } from './board'

export async function loadWard(wardId: string): Promise<{ beds: BoardBed[]; coverRequests: number }> {
  if (!supabase) throw new Error('Supabase is not configured')
  const [bedsResult, placementResult, admissionResult, taskResult, staffResult, coverResult] = await Promise.all([
    supabase.from('beds').select('id,label').eq('ward_id', wardId).order('label'),
    supabase.from('bed_assignments').select('bed_id,admission_id').eq('ward_id', wardId).is('assigned_until', null),
    supabase.from('admissions').select('id,acuity').eq('ward_id', wardId).eq('status', 'ACTIVE'),
    supabase.from('tasks').select('id,admission_id,title,due_at,scheduled_for,status,current_owner_id,priority,template_id,delay_reason').eq('ward_id', wardId),
    supabase.from('staff_profiles').select('id,full_name'),
    supabase.from('cover_requests').select('id', { count: 'exact', head: true }).eq('status', 'OPEN'),
  ])
  for (const result of [bedsResult, placementResult, admissionResult, taskResult, staffResult, coverResult]) {
    if (result.error) throw result.error
  }

  const placements = new Map((placementResult.data ?? []).map((row) => [row.bed_id, row.admission_id]))
  const admissions = new Map((admissionResult.data ?? []).map((row) => [row.id, row]))
  const staff = new Map((staffResult.data ?? []).map((row) => [row.id, row.full_name]))
  const taskIds = (taskResult.data ?? []).map((row) => row.id)
  const eventResult = taskIds.length
    ? await supabase.from('task_events').select('task_id,event_type,occurred_at,actor_id,after_state').in('task_id', taskIds).order('occurred_at')
    : { data: [], error: null }
  if (eventResult.error) throw eventResult.error
  const eventsByTask = new Map<string, BoardTask['events']>()
  for (const row of eventResult.data ?? []) {
    const events = eventsByTask.get(row.task_id) ?? []
    events.push({
      type: row.event_type, at: row.occurred_at,
      actor: row.actor_id ? staff.get(row.actor_id) ?? 'Ward staff' : 'System',
      ...(row.after_state && typeof row.after_state === 'object' && 'reason' in row.after_state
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
      ownerName: row.current_owner_id ? staff.get(row.current_owner_id) ?? 'Assigned nurse' : null,
      priority: row.priority as BoardTask['priority'],
      scheduledFor: row.scheduled_for,
      templateId: row.template_id,
      delayReason: row.delay_reason,
      events: eventsByTask.get(row.id) ?? [],
    })
    tasksByAdmission.set(row.admission_id, tasks)
  }
  return {
    beds: (bedsResult.data ?? []).map((bed) => {
      const admissionId = placements.get(bed.id) ?? null
      const admission = admissionId ? admissions.get(admissionId) : null
      return {
        id: bed.id,
        label: bed.label,
        admissionId: admission ? admissionId : null,
        acuity: (admission?.acuity ?? null) as BoardBed['acuity'],
        tasks: admissionId ? tasksByAdmission.get(admissionId) ?? [] : [],
      }
    }),
    coverRequests: coverResult.count ?? 0,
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
